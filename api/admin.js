// Admin-only server features: two-factor login, database overview/export, roulette and price settings, overview numbers.
import { newSecret, verify, otpauth } from './totp.js';
import { PLANS } from './economy.js';
import { staffLead } from './roles.js';
import { DEFAULT_PRIZES } from './pconfig.js';

// tables the admin can download; secrets and password hashes are never exported
const EXPORTS = {
  users: "SELECT id, username, email, display_name, role, points, banned, created_at FROM users WHERE username_lower <> 'satool_ai' ORDER BY id",
  points_log: 'SELECT id, user_id, delta, reason, actor_id, created_at FROM points_log ORDER BY id DESC LIMIT 50000',
  chat_messages: 'SELECT * FROM chat_messages ORDER BY id DESC LIMIT 50000',
  tool_purchases: 'SELECT * FROM tool_purchases',
  user_plans: 'SELECT * FROM user_plans',
  learn_exams: 'SELECT user_id, scope, best, passed, attempts, passed_at, cert_no FROM learn_exams',
  user_files: 'SELECT id, user_id, name, type, created_at, updated_at FROM user_files',
  event_entries: 'SELECT id, event_id, user_id, status, created_at FROM event_entries',
  shared_items: "SELECT key, item_id, owner_id, audience_id, data, updated_at FROM shared_items WHERE key <> 'config' OR item_id <> 'weekly_event_secret'",
};

export function mountAdmin(app, { db, auth, adminOnly, wrap, pconfig }) {
  const n = async (sql, p = []) => Number((await db.query(sql, p)).rows[0]?.n || 0);

  // ---- two-factor sign-in (TOTP) ----
  app.get('/api/auth/2fa', auth, wrap(async (req, res) => {
    const r = (await db.query('SELECT enabled FROM user_2fa WHERE user_id = $1', [req.user.id])).rows[0];
    res.json({ enabled: Boolean(r?.enabled) });
  }));
  app.post('/api/auth/2fa/setup', auth, wrap(async (req, res) => {
    const cur = (await db.query('SELECT enabled FROM user_2fa WHERE user_id = $1', [req.user.id])).rows[0];
    if (cur?.enabled) return res.status(409).json({ error: 'already_enabled' });
    const secret = newSecret();
    await db.query('DELETE FROM user_2fa WHERE user_id = $1', [req.user.id]);
    await db.query('INSERT INTO user_2fa (user_id, secret, enabled, last_step) VALUES ($1,$2,0,0)', [req.user.id, secret]);
    res.json({ secret, uri: otpauth(secret, req.user.username) });
  }));
  app.post('/api/auth/2fa/enable', auth, wrap(async (req, res) => {
    const r = (await db.query('SELECT secret, enabled, last_step FROM user_2fa WHERE user_id = $1', [req.user.id])).rows[0];
    if (!r || r.enabled) return res.status(409).json({ error: 'not_pending' });
    const step = verify(r.secret, String(req.body?.code || '').trim(), r.last_step);
    if (!step) return res.status(400).json({ error: 'invalid_code' });
    const enabled = await db.query(
      'UPDATE user_2fa SET enabled = 1, last_step = $1 WHERE user_id = $2 AND enabled = 0 AND last_step < $1 RETURNING user_id',
      [step, req.user.id]);
    if (!enabled.rows[0]) return res.status(409).json({ error: 'not_pending' });
    res.json({ enabled: true });
  }));
  app.post('/api/auth/2fa/disable', auth, wrap(async (req, res) => {
    const r = (await db.query('SELECT secret, enabled, last_step FROM user_2fa WHERE user_id = $1', [req.user.id])).rows[0];
    if (!r?.enabled) return res.status(409).json({ error: 'not_enabled' });
    const step = verify(r.secret, String(req.body?.code || '').trim(), r.last_step);
    if (!step) return res.status(400).json({ error: 'invalid_code' });
    const removed = await db.query(
      'DELETE FROM user_2fa WHERE user_id = $1 AND enabled = 1 AND last_step < $2 RETURNING user_id',
      [req.user.id, step]);
    if (!removed.rows[0]) return res.status(409).json({ error: 'not_enabled' });
    res.json({ enabled: false });
  }));

  // ---- database overview and export ----
  app.get('/api/admin/database', auth, adminOnly, wrap(async (_req, res) => {
    const tables = [];
    for (const t of ['users', 'user_kv', 'shared_items', 'points_log', 'chat_messages', 'notifications', 'tool_purchases', 'user_plans', 'learn_progress', 'learn_exams', 'user_files', 'team_members', 'event_entries', 'visitors']) {
      try { tables.push({ name: t, rows: await n(`SELECT COUNT(*) AS n FROM ${t}`), exportable: t in EXPORTS }); } catch { /* table missing on an old database */ }
    }
    res.json({ tables, exportable: Object.keys(EXPORTS) });
  }));
  // everything exportable in one file: for the owner's records, not a restore point (hashes and 2FA secrets are left out)
  app.get('/api/admin/database/backup', auth, adminOnly, wrap(async (_req, res) => {
    const tables = {};
    for (const [t, sql] of Object.entries(EXPORTS)) { try { tables[t] = (await db.query(sql)).rows; } catch { tables[t] = null; } }
    res.json({ exportedAt: new Date().toISOString(), tables });
  }));
  app.get('/api/admin/database/export/:table', auth, (req, res, next) => req.params.table === 'points_log' ? staffLead(req, res, next) : adminOnly(req, res, next), wrap(async (req, res) => {
    const sql = EXPORTS[req.params.table];
    if (!sql) return res.status(404).json({ error: 'not_found' });
    res.json({ table: req.params.table, exportedAt: new Date().toISOString(), rows: (await db.query(sql)).rows });
  }));

  // ---- roulette ----
  app.get('/api/admin/roulette', auth, staffLead, wrap(async (_req, res) => {
    const c = await pconfig.get('roulette', {});
    const today = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10);
    res.json({
      enabled: c.enabled !== false, prizes: Array.isArray(c.prizes) && c.prizes.length >= 4 ? c.prizes : DEFAULT_PRIZES,
      playedToday: await n(`SELECT COUNT(*) AS n FROM claims WHERE kind = 'roulette' AND day = $1`, [today]),
      players: await n(`SELECT COUNT(*) AS n FROM claims WHERE kind = 'roulette'`),
      paidTotal: await n(`SELECT COALESCE(SUM(delta),0) AS n FROM points_log WHERE reason = 'roulette'`),
    });
  }));
  app.put('/api/admin/roulette', auth, staffLead, wrap(async (req, res) => {
    const { enabled, prizes } = req.body || {};
    if (typeof enabled !== 'boolean' || !Array.isArray(prizes) || prizes.length < 4 || prizes.length > 16 || !prizes.every((p) => Number.isInteger(p) && p >= 0 && p <= 500)) return res.status(400).json({ error: 'invalid_request' });
    await pconfig.set('roulette', { enabled, prizes }, req.user.id);
    res.json({ ok: true });
  }));

  // ---- plan prices and the WhatsApp number (overrides of the built-in defaults) ----
  const DEFAULTS = JSON.parse(JSON.stringify(PLANS));
  const apply = (o) => {
    for (const id of Object.keys(PLANS)) {
      if (id === 'free') continue;
      const v = o?.plans?.[id] || {};
      for (const k of ['days', 'points', 'usd']) PLANS[id][k] = typeof v[k] === 'number' && v[k] > 0 ? v[k] : DEFAULTS[id][k];
    }
  };
  app.locals.refreshEconomy = async () => { const o = await pconfig.get('economy', {}); apply(o); app.locals.whatsapp = o.whatsapp || null; };
  app.get('/api/admin/economy', auth, staffLead, wrap(async (_req, res) => {
    const o = await pconfig.get('economy', {});
    res.json({ plans: Object.fromEntries(Object.entries(DEFAULTS).filter(([id]) => id !== 'free').map(([id, d]) => [id, { days: o.plans?.[id]?.days ?? d.days, points: o.plans?.[id]?.points ?? d.points, usd: o.plans?.[id]?.usd ?? d.usd, defaults: d }])), whatsapp: o.whatsapp || process.env.WHATSAPP_NUMBER || '584262704288' });
  }));
  app.put('/api/admin/economy', auth, staffLead, wrap(async (req, res) => {
    const { plans, whatsapp } = req.body || {};
    if (!plans || typeof plans !== 'object' || (whatsapp !== undefined && !/^\d{8,15}$/.test(String(whatsapp)))) return res.status(400).json({ error: 'invalid_request' });
    const out = {};
    for (const id of ['basic', 'pro', 'elite']) {
      const v = plans[id];
      if (!v || !Number.isInteger(v.days) || v.days < 1 || v.days > 3650 || !Number.isInteger(v.points) || v.points < 1 || v.points > 1_000_000 || typeof v.usd !== 'number' || v.usd <= 0 || v.usd > 10000) return res.status(400).json({ error: 'invalid_request' });
      out[id] = { days: v.days, points: v.points, usd: v.usd };
    }
    await pconfig.set('economy', { plans: out, whatsapp: whatsapp ? String(whatsapp) : undefined }, req.user.id);
    await app.locals.refreshEconomy();
    res.json({ ok: true });
  }));
  app.use('/api/economy', wrap(async (_req, _res, next) => { await app.locals.refreshEconomy(); next(); }));
  app.locals.refreshEconomy().catch(() => {});
}
