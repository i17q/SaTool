import pg from 'pg';
import { createApp, ensureAdmin } from './app.js';
import { SCHEMA, MIGRATIONS } from './schema.js';
import cyberBasics from './content/cyber-basics.js';
import pythonCore from './content/python-core.js';
import webDev from './content/web-dev.js';
import aiBasics from './content/ai-basics.js';
import cloudBasics from './content/cloud-basics.js';
import { SPECIALTY_TRACKS, appliedWorkshop } from './content/specialty-tracks.js';
import { ADVANCED_CURRICULUM } from './content/advanced-curriculum.js';
import { REMAINING_CURRICULA } from './content/remaining-curricula.js';
import { applyPractice } from './content/phase3-practice-2.js';
import { DEEPENED_CURRICULA } from './content/deepened-curricula.js';
import { PROFESSIONAL_CURRICULA } from './content/professional-curricula.js';
import { MASTERY_CURRICULA } from './content/mastery-curricula.js';
import { generateMonthlyStaffReports } from './staff.js';

const { DATABASE_URL, JWT_SECRET, ALLOWED_ORIGINS = '', ADMIN_USERNAME, ADMIN_PASSWORD, PORT = 3000 } = process.env;
if (!DATABASE_URL) throw new Error('DATABASE_URL is required');
if (!JWT_SECRET) throw new Error('JWT_SECRET is required');

const databaseHost = new URL(DATABASE_URL).hostname;
const databaseIsPrivate = databaseHost === 'localhost' || databaseHost === '127.0.0.1' || databaseHost.endsWith('.internal') || !databaseHost.includes('.');
// TLS to Postgres. Default: private/internal hosts use no TLS, public hosts verify the server certificate.
// DATABASE_SSL overrides this when the default does not fit the host:
//   off     - no TLS (only on a private network)
//   require - encrypted, but the certificate chain is not verified (use for Render's external URL, whose CA is not in Node's trust store)
//   verify  - encrypted and verified (default for public hosts); add DATABASE_CA_CERT (PEM) for a private CA
// Preferred on Render: set DATABASE_URL to the service's *Internal* URL, which needs none of this.
const sslMode = (process.env.DATABASE_SSL || '').toLowerCase();
const databaseSsl =
  sslMode === 'off' ? false
  : sslMode === 'require' ? { rejectUnauthorized: false }
  : sslMode === 'verify' ? { rejectUnauthorized: true, ...(process.env.DATABASE_CA_CERT ? { ca: process.env.DATABASE_CA_CERT.replace(/\\n/g, '\n') } : {}) }
  : databaseIsPrivate ? false
  : { rejectUnauthorized: true, ...(process.env.DATABASE_CA_CERT ? { ca: process.env.DATABASE_CA_CERT.replace(/\\n/g, '\n') } : {}) };
const pool = new pg.Pool({ connectionString: DATABASE_URL, ssl: databaseSsl, max: 10 });
const db = {
  query: (sql, params) => pool.query(sql, params),
  async transaction(work) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const tx = { query: (sql, params) => client.query(sql, params) };
      const result = await work(tx);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  },
};

for (const stmt of SCHEMA) await db.query(stmt);
for (const stmt of MIGRATIONS) await db.query(stmt);
console.log('admin bootstrap:', await ensureAdmin(db, { username: ADMIN_USERNAME, password: ADMIN_PASSWORD, reset: process.env.ADMIN_RESET === '1' }));

const app = createApp({ db, jwtSecret: JWT_SECRET, allowedOrigins: ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean) });
const bundledCurricula = [cyberBasics, pythonCore, webDev, aiBasics, cloudBasics, ...SPECIALTY_TRACKS, ...ADVANCED_CURRICULUM, ...REMAINING_CURRICULA, ...DEEPENED_CURRICULA, ...PROFESSIONAL_CURRICULA];
const expandedCurricula = applyPractice([
  ...bundledCurricula.map((pack) => {
    if (pack.lessons.some((lesson) => lesson.id.endsWith('-applied-workshop'))) return pack;
    return appliedWorkshop({ ...pack, specId: pack.specId || pack.track.id });
  }),
  ...MASTERY_CURRICULA,
]);
// Open the API as soon as the schema is ready. Importing the bundled learning
// curriculum can take time on the free database tier, so it must not block the port.
app.listen(Number(PORT), () => console.log(`API listening on ${PORT}`));
app.locals.learn.seed(expandedCurricula)
  .then(() => console.log('learn seed complete'))
  .catch((e) => console.error('learn seed', e.message));
setTimeout(() => app.locals.runReminders().catch((e) => console.error('reminders', e.message)), 60_000);
setInterval(() => app.locals.runReminders().catch((e) => console.error('reminders', e.message)), 3_600_000);
// Run the daily support report at 00:00 Asia/Dubai, covering the previous UAE day.
const scheduleDailyAdminReport = () => {
  const now = new Date();
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(now).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
  const currentDayStart = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) - 4 * 60 * 60 * 1000;
  const elapsed = now.getTime() - currentDayStart;
  const delay = elapsed < 5 * 60 * 1000 ? 0 : currentDayStart + 24 * 60 * 60 * 1000 - now.getTime();
  setTimeout(() => {
    app.locals.runDailyAdminReport?.().catch((e) => console.error('daily admin report', e.message));
    setInterval(() => app.locals.runDailyAdminReport?.().catch((e) => console.error('daily admin report', e.message)), 24 * 60 * 60 * 1000);
  }, delay);
};
scheduleDailyAdminReport();


const scheduleMonthlyStaffReports = () => {
  const now = new Date();
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(now).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
  const year = Number(parts.year), month = Number(parts.month);
  const nextMonthStartDubai = Date.UTC(year, month, 1) - 4 * 60 * 60 * 1000;
  const target = nextMonthStartDubai + 10 * 60 * 1000;
  setTimeout(async () => {
    if (Date.now() < target) { scheduleMonthlyStaffReports(); return; }
    const key = `${year}-${String(month).padStart(2, '0')}`;
    try {
      const reports = await generateMonthlyStaffReports(db, key);
      console.log(`monthly staff reports complete: ${key}, ${reports.length} staff`);
    } catch (e) { console.error('monthly staff reports', e.message); }
    scheduleMonthlyStaffReports();
  }, Math.min(2_000_000_000, Math.max(1000, target - Date.now())));
};
scheduleMonthlyStaffReports();

// Catch up the last completed UAE month if the service was offline during the monthly boundary.
setTimeout(async () => {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit' }).formatToParts(new Date()).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
    const previous = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, 1) - 86400000).toISOString().slice(0, 7);
    const count = Number((await db.query('SELECT COUNT(*) AS n FROM staff_monthly_reports WHERE month_key = $1', [previous])).rows[0]?.n || 0);
    if (!count) await generateMonthlyStaffReports(db, previous);
  } catch (e) { console.error('monthly staff report catch-up', e.message); }
}, 20_000);
