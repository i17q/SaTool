import { staffModerate } from './roles.js';
// Public site counters: members, visitors (distinct devices ever) and devices active in the last 2 minutes.
const ONLINE_MS = 120_000;
const DEVICE_RE = /^[A-Za-z0-9_-]{8,64}$/;

const pj = (t, fb) => { try { return JSON.parse(t); } catch { return fb; } };
const day = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const raw = value instanceof Date ? (Number.isFinite(value.getTime()) ? value.toISOString() : '') : String(value).trim();
  if (!raw) return null;
  const hasZone = /[zZ]|[+-]\d\d:?\d\d$/.test(raw);
  const normalized = hasZone ? raw : (/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00Z` : `${raw.replace(' ', 'T')}Z`);
  const date = new Date(normalized);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : null;
};

export function mountStats(app, { db, wrap, auth, adminOnly }) {
  // tool id -> number of users who opened/bought it (from every user's purchased list), cached for a minute
  let purchasesCache = { at: 0, data: {} };
  const purchases = async () => {
    if (Date.now() - purchasesCache.at < 60_000) return purchasesCache.data;
    const { rows } = await db.query("SELECT value FROM user_kv WHERE key LIKE 'satool_purchased_tools_%' LIMIT 20000");
    const counts = {};
    for (const r of rows) { const a = pj(r.value, []); if (Array.isArray(a)) for (const id of new Set(a)) if (typeof id === 'number' || typeof id === 'string') counts[id] = (counts[id] || 0) + 1; }
    purchasesCache = { at: Date.now(), data: counts };
    return counts;
  };

  const seen = new Map(); // deviceId -> last ping
  const ipHits = new Map();

  app.post('/api/stats/ping', wrap(async (req, res) => {
    const id = req.body?.deviceId;
    if (typeof id !== 'string' || !DEVICE_RE.test(id)) return res.status(400).json({ error: 'invalid_request' });
    const now = Date.now();
    const hits = (ipHits.get(req.ip) || []).filter((t) => now - t < 60_000);
    if (hits.length >= 30) return res.status(429).json({ error: 'rate_limited' });
    hits.push(now); ipHits.set(req.ip, hits);
    if (!seen.has(id) && seen.size < 20000) {
      await db.query('INSERT INTO visitors (device_id) VALUES ($1) ON CONFLICT (device_id) DO NOTHING', [id]);
    }
    seen.set(id, now);
    res.json({ ok: true });
  }));

  app.get('/api/stats', wrap(async (_req, res) => {
    const now = Date.now();
    let online = 0;
    for (const [id, t] of seen) { if (now - t > ONLINE_MS) seen.delete(id); else online++; }
    const members = Number((await db.query('SELECT COUNT(*) AS n FROM users WHERE username_lower <> $1', ['satool_ai'])).rows[0].n);
    const visitors = Number((await db.query('SELECT COUNT(*) AS n FROM visitors')).rows[0].n);
    res.json({ members, visitors, online, toolPurchases: await purchases() });
  }));

  // full admin overview, computed from the database (not from this browser)
  app.get('/api/admin/stats', auth, staffModerate, wrap(async (req, res) => {
    // Points totals, the treasury and points earned are financial: only the admin receives them.
    const isAdmin = req.user?.role === 'admin';
    const users = (await db.query('SELECT id, role, points, created_at FROM users WHERE username_lower <> $1 LIMIT 20000', ['satool_ai'])).rows;
    const totalPoints = users.reduce((s, u) => s + (u.points || 0), 0);
    const roles = {};
    for (const u of users) roles[u.role] = (roles[u.role] || 0) + 1;
    const today = new Date(); const daily = {};
    for (let i = 13; i >= 0; i--) daily[new Date(today.getTime() - i * 86_400_000).toISOString().slice(0, 10)] = 0;
    for (const u of users) { const dateKey = day(u.created_at); if (dateKey && Object.prototype.hasOwnProperty.call(daily, dateKey)) daily[dateKey]++; }
    const kv = async (like) => (await db.query('SELECT user_id, value FROM user_kv WHERE key LIKE $1 LIMIT 20000', [like])).rows;
    const pro = Number((await db.query('SELECT COUNT(*) AS n FROM user_plans WHERE plan <> $1 AND (expires_at IS NULL OR expires_at > $2)', ['free', new Date().toISOString()])).rows[0].n);
    const count = async (like) => (await kv(like)).reduce((s, r) => { const a = pj(r.value, []); return s + (Array.isArray(a) ? a.length : 0); }, 0);
    const shared = async (key) => (await db.query('SELECT data FROM shared_items WHERE key = $1', [key])).rows.map((r) => pj(r.data, {}));
    const configList = async (name) => { const r = (await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['config', name])).rows[0]; const v = r ? pj(r.data, []) : []; return Array.isArray(v) ? v : []; };
    const tickets = await shared('satool_tickets');
    const earned = Number((await db.query('SELECT COALESCE(SUM(delta),0) AS n FROM points_log WHERE delta > 0')).rows[0].n);
    const entries = Number((await db.query('SELECT COUNT(*) AS n FROM event_entries')).rows[0].n);
    const financial = isAdmin ? {
      totalPoints, avgPoints: users.length ? Math.floor(totalPoints / users.length) : 0, pointsEarned: earned,
      treasury: Number((await db.query('SELECT balance AS n FROM treasury WHERE id = 1')).rows[0]?.n || 0),
    } : {};
    res.json({
      users: users.length, roles, ...financial, proUsers: pro,
      newLast7: Object.values(daily).slice(-7).reduce((a, b) => a + b, 0), registrationsByDay: daily,
      communityTools: (await shared('satool_user_tools')).length,
      tools: (await configList('satool_uploaded_tools')).length, categories: (await configList('satool_categories')).length,
      chatMessages: Number((await db.query('SELECT COUNT(*) AS n FROM chat_messages')).rows[0].n),
      bannedUsers: Number((await db.query('SELECT COUNT(*) AS n FROM users WHERE banned = 1 AND username_lower <> $1', ['satool_ai'])).rows[0].n),
      tickets: tickets.length, openTickets: tickets.filter((t) => t.status !== 'closed' && t.status !== 'resolved').length,
      certificatesCompleted: Number((await db.query('SELECT COUNT(*) AS n FROM learn_exams WHERE cert_no IS NOT NULL')).rows[0].n), coursesCompleted: await count('completed_courses_%'),
      toolOpens: Object.values(await purchases()).reduce((a, b) => a + b, 0), eventEntries: entries,
    });
  }));
}
