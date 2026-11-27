import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const USERNAME_RE = /^[\p{L}\p{N}_.-]{3,32}$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const KEY_RE = /^[A-Za-z0-9_.:-]{1,100}$/;
const RESERVED = ['admin', 'administrator', 'root', 'superuser', 'moderator'];
// Keys the client may never write through the generic store: identity and balance live on the server.
const PROTECTED_KEY = /^(user_points|app_user|app_users|satool_token)/;
const MAX_VALUE = 256 * 1024;
const MAX_KEYS = 500;
const MAX_AWARD = 500;          // max points a single client-initiated award may add
const MAX_AWARD_PER_HOUR = 2000;

const publicUser = (r) => ({
  id: r.id,
  username: r.username,
  displayName: r.display_name,
  email: r.email || '',
  role: r.role,
  points: r.points,
  specializations: safeJson(r.specializations, []),
  createdAt: r.created_at,
});
const listUser = (r) => ({ id: r.id, username: r.username, displayName: r.display_name, role: r.role, points: r.points });
function safeJson(s, d) { try { return JSON.parse(s); } catch { return d; } }
const isInt = (n) => Number.isInteger(n) && Math.abs(n) < 1e9;

export function createApp({ db, jwtSecret, allowedOrigins = [], bcryptRounds = 10 }) {
  if (!jwtSecret || jwtSecret.length < 16) throw new Error('JWT secret is missing or too short');
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-store'); next(); });
  app.use(cors({
    origin(origin, cb) { cb(null, !origin || allowedOrigins.includes(origin)); },
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  }));

  // ---- simple in-memory throttles (single instance) ----
  const loginFails = new Map();
  const awardWindow = new Map();
  const tooMany = (ip, name) => { const e = loginFails.get(`${ip}|${name}`); return e && e.count >= 8 && Date.now() - e.first < 15 * 60_000; };
  const noteFail = (ip, name) => {
    const k = `${ip}|${name}`; const e = loginFails.get(k);
    if (!e || Date.now() - e.first > 15 * 60_000) loginFails.set(k, { count: 1, first: Date.now() }); else e.count++;
  };

  const sign = (id) => jwt.sign({ sub: id }, jwtSecret, { algorithm: 'HS256', expiresIn: '7d' });
  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch((e) => { console.error(e); res.status(500).json({ error: 'server_error' }); });

  const auth = wrap(async (req, res, next) => {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : '';
    let payload;
    try { payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }); } catch { return res.status(401).json({ error: 'unauthorized' }); }
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [payload.sub]);
    if (!rows[0]) return res.status(401).json({ error: 'unauthorized' });
    req.user = rows[0];
    next();
  });
  const adminOnly = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'forbidden' }));

  app.get('/healthz', (_req, res) => res.json({ ok: true }));

  // ---- auth ----
  app.post('/api/auth/register', wrap(async (req, res) => {
    const { username, password, displayName, email, specializations } = req.body || {};
    if (typeof username !== 'string' || !USERNAME_RE.test(username)) return res.status(400).json({ error: 'invalid_username' });
    if (RESERVED.includes(username.toLowerCase())) return res.status(400).json({ error: 'reserved_username' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) return res.status(400).json({ error: 'weak_password' });
    const mail = typeof email === 'string' ? email.trim() : '';
    if (mail && !EMAIL_RE.test(mail)) return res.status(400).json({ error: 'invalid_email' });
    const name = (typeof displayName === 'string' && displayName.trim() ? displayName.trim() : username).slice(0, 60);
    const specs = Array.isArray(specializations) ? specializations.filter((s) => typeof s === 'string').slice(0, 20) : [];
    const hash = await bcrypt.hash(password, bcryptRounds);
    try {
      const { rows } = await db.query(
        `INSERT INTO users (username, username_lower, email, display_name, password_hash, points, specializations)
         VALUES ($1,$2,$3,$4,$5,100,$6) RETURNING *`,
        [username, username.toLowerCase(), mail || null, name, hash, JSON.stringify(specs)]);
      return res.status(201).json({ token: sign(rows[0].id), user: publicUser(rows[0]) });
    } catch (e) {
      if (/unique|duplicate/i.test(String(e.message))) return res.status(409).json({ error: 'already_exists' });
      throw e;
    }
  }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'invalid_request' });
    const key = username.toLowerCase().slice(0, 64);
    if (tooMany(req.ip, key)) return res.status(429).json({ error: 'too_many_attempts' });
    const { rows } = await db.query('SELECT * FROM users WHERE username_lower = $1', [key]);
    // compare against a dummy hash when the user is missing to keep timing similar
    const hash = rows[0]?.password_hash || '$2a$10$CwTycUXWue0Thq9StjUM0uJ8.4wZ1JkG0yR8v6v3r0KQwF3xX6bAe';
    const ok = await bcrypt.compare(password.slice(0, 128), hash);
    if (!rows[0] || !ok) { noteFail(req.ip, key); return res.status(401).json({ error: 'invalid_credentials' }); }
    loginFails.delete(`${req.ip}|${key}`);
    res.json({ token: sign(rows[0].id), user: publicUser(rows[0]) });
  }));

  app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

  app.post('/api/auth/change-password', auth, wrap(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) return res.status(400).json({ error: 'weak_password' });
    if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword.slice(0, 128), req.user.password_hash))) return res.status(401).json({ error: 'invalid_credentials' });
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(newPassword, bcryptRounds), req.user.id]);
    res.json({ ok: true });
  }));

  // ---- public directory (no emails) ----
  app.get('/api/users', auth, wrap(async (_req, res) => {
    const { rows } = await db.query('SELECT id, username, display_name, role, points FROM users ORDER BY id LIMIT 5000');
    res.json({ users: rows.map(listUser) });
  }));

  // ---- per-user data store ----
  app.get('/api/data', auth, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT key, value FROM user_kv WHERE user_id = $1', [req.user.id]);
    res.json({ data: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
  }));

  app.put('/api/data/:key', auth, wrap(async (req, res) => {
    const key = req.params.key;
    const { value } = req.body || {};
    if (!KEY_RE.test(key) || PROTECTED_KEY.test(key)) return res.status(400).json({ error: 'invalid_key' });
    if (typeof value !== 'string' || value.length > MAX_VALUE) return res.status(400).json({ error: 'invalid_value' });
    const existing = await db.query('SELECT 1 AS x FROM user_kv WHERE user_id = $1 AND key = $2', [req.user.id, key]);
    if (!existing.rows[0]) {
      const c = await db.query('SELECT COUNT(*) AS n FROM user_kv WHERE user_id = $1', [req.user.id]);
      if (Number(c.rows[0].n) >= MAX_KEYS) return res.status(413).json({ error: 'too_many_keys' });
    }
    await db.query(
      `INSERT INTO user_kv (user_id, key, value) VALUES ($1,$2,$3)
       ON CONFLICT (user_id, key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`,
      [req.user.id, key, value]);
    res.json({ ok: true });
  }));

  app.delete('/api/data/:key', auth, wrap(async (req, res) => {
    if (!KEY_RE.test(req.params.key)) return res.status(400).json({ error: 'invalid_key' });
    await db.query('DELETE FROM user_kv WHERE user_id = $1 AND key = $2', [req.user.id, req.params.key]);
    res.json({ ok: true });
  }));

  // ---- points: the server owns the balance ----
  app.post('/api/points/delta', auth, wrap(async (req, res) => {
    const { delta, reason } = req.body || {};
    if (!isInt(delta) || delta === 0) return res.status(400).json({ error: 'invalid_delta' });
    if (delta > 0) {
      if (delta > MAX_AWARD) return res.status(400).json({ error: 'award_too_large' });
      const now = Date.now();
      const w = awardWindow.get(req.user.id);
      if (!w || now - w.start > 3_600_000) awardWindow.set(req.user.id, { start: now, total: delta });
      else if (w.total + delta > MAX_AWARD_PER_HOUR) return res.status(429).json({ error: 'award_rate_limited' });
      else w.total += delta;
    }
    const { rows } = await db.query('UPDATE users SET points = points + $1 WHERE id = $2 AND points + $1 >= 0 RETURNING points', [delta, req.user.id]);
    if (!rows[0]) return res.status(400).json({ error: 'insufficient_points' });
    await db.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [req.user.id, delta, String(reason || '').slice(0, 120), req.user.id]);
    res.json({ points: rows[0].points });
  }));

  // ---- admin ----
  app.get('/api/admin/users', auth, adminOnly, wrap(async (_req, res) => {
    const { rows } = await db.query('SELECT * FROM users ORDER BY id LIMIT 5000');
    res.json({ users: rows.map(publicUser) });
  }));

  app.patch('/api/admin/users/:id', auth, adminOnly, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid_id' });
    const target = (await db.query('SELECT * FROM users WHERE id = $1', [id])).rows[0];
    if (!target) return res.status(404).json({ error: 'not_found' });
    const { role, displayName, points } = req.body || {};
    if (role !== undefined) {
      if (!['user', 'admin'].includes(role)) return res.status(400).json({ error: 'invalid_role' });
      if (target.role === 'admin' && role !== 'admin') {
        const n = Number((await db.query(`SELECT COUNT(*) AS n FROM users WHERE role = 'admin'`)).rows[0].n);
        if (n <= 1) return res.status(400).json({ error: 'last_admin' });
      }
      await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
    }
    if (displayName !== undefined) {
      if (typeof displayName !== 'string' || !displayName.trim()) return res.status(400).json({ error: 'invalid_name' });
      await db.query('UPDATE users SET display_name = $1 WHERE id = $2', [displayName.trim().slice(0, 60), id]);
    }
    if (points !== undefined) {
      if (!isInt(points) || points < 0) return res.status(400).json({ error: 'invalid_points' });
      await db.query('UPDATE users SET points = $1 WHERE id = $2', [points, id]);
      await db.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [id, points - target.points, 'admin set', req.user.id]);
    }
    const out = (await db.query('SELECT * FROM users WHERE id = $1', [id])).rows[0];
    res.json({ user: publicUser(out) });
  }));

  app.post('/api/admin/users/:id/points', auth, adminOnly, wrap(async (req, res) => {
    const id = Number(req.params.id);
    const { delta, reason } = req.body || {};
    if (!Number.isInteger(id) || !isInt(delta) || delta === 0) return res.status(400).json({ error: 'invalid_request' });
    const { rows } = await db.query('UPDATE users SET points = points + $1 WHERE id = $2 AND points + $1 >= 0 RETURNING points', [delta, id]);
    if (!rows[0]) return res.status(400).json({ error: 'invalid_request' });
    await db.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [id, delta, String(reason || 'admin').slice(0, 120), req.user.id]);
    res.json({ points: rows[0].points });
  }));

  app.delete('/api/admin/users/:id', auth, adminOnly, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id === req.user.id) return res.status(400).json({ error: 'invalid_id' });
    await db.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ ok: true });
  }));

  app.use((_req, res) => res.status(404).json({ error: 'not_found' }));
  return app;
}

// Create the first admin from env when no admin exists yet.
export async function ensureAdmin(db, { username, password }, rounds = 10) {
  if (!username || !password) return 'skipped';
  const has = await db.query(`SELECT 1 AS x FROM users WHERE role = 'admin' LIMIT 1`);
  if (has.rows[0]) return 'exists';
  const taken = await db.query('SELECT id FROM users WHERE username_lower = $1', [username.toLowerCase()]);
  if (taken.rows[0]) { await db.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [taken.rows[0].id]); return 'promoted'; }
  await db.query(
    `INSERT INTO users (username, username_lower, display_name, password_hash, role, points) VALUES ($1,$2,$3,$4,'admin',0)`,
    [username, username.toLowerCase(), username, await bcrypt.hash(password, rounds)]);
  return 'created';
}
