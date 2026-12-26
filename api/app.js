import express from 'express';
import { adminOnly, staffModerate, staffLead } from './roles.js';
import { weeklyEventProblems } from './weekly-config.js';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomInt, randomBytes, createHash } from 'node:crypto';
import { mountAuthExtras } from './auth-extra.js';
import { mountChat } from './chat.js';
import { mountStats } from './stats.js';
import { makeNotifier, mountNotifications } from './notifications.js';
import { mountEvents } from './events.js';
import { mountLearn } from './learn.js';
import { mountEconomy, PLANS } from './economy.js';
import { mountMissions } from './missions.js';
import { mountTeams } from './teams.js';
import { mountAi } from './ai.js';
import { makeAiMeter } from './ai-meter.js';
import { makeEntitlements, mountEntitlements } from './entitlements.js';
import { mountCourses } from './course-catalog.js';
import { makeConfig, DEFAULT_PRIZES } from './pconfig.js';
import { verify as verifyTotp } from './totp.js';
import { mountAdmin } from './admin.js';
import { mountMaintenance } from './maintenance.js';
import { mountAudit } from './audit.js';
import { mountFeatures } from './features.js';
import { makeMailer, DISPOSABLE } from './mail.js';
import { mountFiles } from './files.js';
import { mountToolFiles } from './toolfiles.js';
import { mountSecurityLab, scanClear } from './security/routes.js';
import { runScan, toolContent } from './security/engine.js';
import { mountProfile } from './profile.js';
import { BOUNTY_TARGETS } from './content/bounty-lab.js';
import { mountBountyV2 } from './bounty-v2.js';
import { mountCasesLab } from './cases-lab.js';
import { mountStaff } from './staff.js';

const USERNAME_RE = /^[\p{L}\p{N}_.-]{3,32}$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const KEY_RE = /^[A-Za-z0-9_.:-]{1,100}$/;
const RESERVED = ['admin', 'administrator', 'root', 'superuser', 'moderator', 'satool_ai'];
// Keys the client may never write through the generic store: identity and balance live on the server.
const PROTECTED_KEY = /^(satool_user_plan_|user_plan_|user_points|app_user|app_users|satool_token|daily_reward_|satool_roulette_last|satool_guess_last|satool_quiz_last|ai_staff_questions:|ent:)/;
const MAX_VALUE = 256 * 1024;
const MAX_KEYS = 500;

const deviceOf = (ua = '') => {
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'جهاز غير معروف';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'متصفح';
  return `${br} على ${os}`.slice(0, 60);
};
const publicUser = (r) => ({
  id: r.id,
  username: r.username,
  displayName: r.display_name,
  email: r.email || '',
  emailVerified: r.email_verified !== 0,
  avatarV: Number(r.avatar_v) || 0,
  bio: r.bio || '',
  privacy: r.privacy || 'members',
  showActivity: r.show_activity !== 0,
  role: r.role,
  banned: Boolean(r.banned),
  points: r.points,
  specializations: safeJson(r.specializations, []),
  createdAt: r.created_at,
});
const listUser = (r) => ({ id: r.id, username: r.username, displayName: r.display_name, role: r.role, points: r.points });
function safeJson(s, d) { try { return JSON.parse(s); } catch { return d; } }
const isInt = (n) => Number.isInteger(n) && Math.abs(n) < 1e9;

export function createApp({ db, jwtSecret, allowedOrigins = [], bcryptRounds = 10, geminiKey = process.env.GEMINI_API_KEY, registerLimitPerHour = 5, fetchImpl = globalThis.fetch, authEnv = process.env, learnTiming }) {
  if (!jwtSecret || jwtSecret.length < 16) throw new Error('JWT secret is missing or too short');
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use('/api/events/weekly/submit', express.json({ limit: '3mb' }));
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains'); res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'"); next(); });
  app.use(cors({
    origin(origin, cb) { cb(null, !origin || allowedOrigins.includes(origin)); },
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  }));

  // ---- simple in-memory throttles (single instance) ----
  const loginFails = new Map();
  let loginLimit = 8;
  // three counters: this IP against this account, any IP against this account, and this IP against any account
  const over = (k, max) => { const e = loginFails.get(k); return Boolean(e && e.count >= max && Date.now() - e.first < 15 * 60_000); };
  const tooMany = (ip, name) => over(`${ip}|${name}`, loginLimit) || over(`acct|${name}`, loginLimit * 4) || over(`ip|${ip}`, loginLimit * 6);
  const bump = (k) => { const e = loginFails.get(k); if (!e || Date.now() - e.first > 15 * 60_000) loginFails.set(k, { count: 1, first: Date.now() }); else e.count++; };
  const noteFail = (ip, name) => { bump(`${ip}|${name}`); bump(`acct|${name}`); bump(`ip|${ip}`); };
  setInterval(() => { const t = Date.now(); for (const [k, e] of loginFails) if (t - e.first > 15 * 60_000) loginFails.delete(k); }, 5 * 60_000).unref();

  // The token carries a fingerprint of the password hash, so changing/resetting the password revokes old sessions.
  const pv = (hash) => createHash('sha256').update(String(hash || '')).digest('hex').slice(0, 12);
  // Staff tokens last 12 hours; members keep 7 days. A stolen admin token is useful for less time.
  const sign = (u, sid) => jwt.sign({ sub: u.id, pv: pv(u.password_hash), ...(sid ? { sid } : {}) }, jwtSecret, { algorithm: 'HS256', expiresIn: ['admin', 'supervisor', 'moderator'].includes(u.role) ? '12h' : '7d' });
  // every sign-in is a listed session the owner can end; tokens issued before sessions existed carry no sid and keep working until they expire
  const issue = async (u, req) => {
    const sid = randomBytes(16).toString('hex'), now = new Date().toISOString();
    await db.query('INSERT INTO user_sessions (id, user_id, device, ip, created_at, last_seen) VALUES ($1,$2,$3,$4,$5,$6)', [sid, u.id, deviceOf(req.headers['user-agent']), String(req.ip || '').slice(0, 64), now, now]);
    await db.query('DELETE FROM user_sessions WHERE user_id = $1 AND id NOT IN (SELECT id FROM user_sessions WHERE user_id = $1 ORDER BY last_seen DESC LIMIT 20)', [u.id]);
    return sign(u, sid);
  };
  const sessionOk = async (payload) => {
    if (!payload.sid) return true;
    const s = (await db.query('SELECT user_id, last_seen FROM user_sessions WHERE id = $1', [payload.sid])).rows[0];
    if (!s || s.user_id !== payload.sub) return false;
    if (Date.now() - new Date(s.last_seen).getTime() > 300_000) await db.query('UPDATE user_sessions SET last_seen = $1 WHERE id = $2', [new Date().toISOString(), payload.sid]);
    return true;
  };
  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch((e) => { console.error(e); res.status(500).json({ error: 'server_error' }); });

  const auth = wrap(async (req, res, next) => {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : '';
    let payload;
    try { payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }); } catch { return res.status(401).json({ error: 'unauthorized' }); }
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [payload.sub]);
    if (!rows[0] || payload.pv !== pv(rows[0].password_hash) || !(await sessionOk(payload))) return res.status(401).json({ error: 'unauthorized' });
    req.sid = payload.sid || null;
    if (rows[0].banned) return res.status(403).json({ error: 'banned' });
    req.user = rows[0];
    if (['supervisor', 'moderator', 'trainer'].includes(rows[0].role)) {
      const staffProfile = (await db.query('SELECT status FROM staff_profiles WHERE user_id = $1', [rows[0].id])).rows[0];
      req.user = { ...rows[0], staffStatus: staffProfile?.status || 'active' };
    }
    if (rows[0].role === 'admin' && process.env.ADMIN_REQUIRE_2FA === '1') {
      const f = (await db.query('SELECT enabled FROM user_2fa WHERE user_id = $1', [rows[0].id])).rows[0];
      req.user = { ...rows[0], twoFactorOn: Boolean(f && f.enabled) };
    }
    next();
  });
  // who is calling, without answering or failing: used by the maintenance guard
  const identify = async (req) => {
    const h = req.headers.authorization || '';
    if (!h.startsWith('Bearer ')) return null;
    try {
      const payload = jwt.verify(h.slice(7), jwtSecret, { algorithms: ['HS256'] });
      const u = (await db.query('SELECT * FROM users WHERE id = $1', [payload.sub])).rows[0];
      return u && payload.pv === pv(u.password_hash) && !u.banned && (await sessionOk(payload)) ? u : null;
    } catch { return null; }
  };
  mountAudit(app, { db, auth, adminOnly, wrap });
  mountStaff(app, { db, auth, wrap });
  // registered before every route so that none of them can be reached around it
  const pconfig = makeConfig(db);
  const notify = makeNotifier(db);
  // one catalogue of plan entitlements; every plan check below reads from it
  const ent = makeEntitlements({ db, pconfig, getPlanOf: () => app.locals.economy.planOf });
  const aiMeter = makeAiMeter({ db, pconfig });
  app.locals.entitlements = ent;
  mountEntitlements(app, { auth, adminOnly, wrap, ent });
  mountFeatures(app, { pconfig, identify, wrap });
  mountMaintenance(app, { db, auth, adminOnly, wrap, identify, notify: { broadcast: (...a) => notify.broadcast(...a) } });

  // Plan limits for members; staff receive the agreed 500 AI questions per Dubai day.
  const staffAiDailyGate = wrap(async (req, res, next) => {
    const day = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10);
    const key = 'ai_staff_questions:' + day;
    const now = new Date().toISOString();
    const reserved = await db.query(
      "INSERT INTO user_kv (user_id, key, value, updated_at) VALUES ($1,$2,'1',$3) ON CONFLICT (user_id, key) DO UPDATE SET value = CAST(CAST(user_kv.value AS INTEGER) + 1 AS TEXT), updated_at = $3 WHERE CAST(user_kv.value AS INTEGER) < 500 RETURNING value",
      [req.user.id, key, now]
    );
    if (!reserved.rows.length) return res.status(403).json({ error: 'limit_reached', feature: 'learning_room.ai_questions', limit: 500, used: 500, period: 'day' });
    res.on('finish', () => {
      if (res.statusCode >= 400) db.query('UPDATE user_kv SET value = CAST(GREATEST(0, CAST(value AS INTEGER) - 1) AS TEXT) WHERE user_id = $1 AND key = $2', [req.user.id, key]).catch(() => {});
    });
    return next();
  });
  const aiQuestionGate = wrap(async (req, res, next) => {
    if (['admin', 'supervisor', 'moderator', 'trainer'].includes(req.user.role)) return staffAiDailyGate(req, res, next);
    return ent.gate('learning_room.ai_questions')(req, res, next);
  });
  app.post('/api/ai/ask', auth, aiQuestionGate);
  mountAi(app, { db, auth, wrap, fetchImpl, env: authEnv, geminiKey, notify, meter: aiMeter, entitlements: ent, staffAiDailyGate });

  app.get('/healthz', (_req, res) => res.json({ ok: true }));

  // ---- auth ----
  const mailer = makeMailer(authEnv, fetchImpl);
  const sha = (x) => createHash('sha256').update(x).digest('hex');
  const regByIp = new Map();

  // six-digit code by email; fresh code replaces the old one, at most one per minute.
  // pendingEmail: a new address being verified for an email change. The account keeps its
  // current address until the code is confirmed at /api/auth/verify-email.
  async function sendCode(user, pendingEmail = null) {
    const row = (await db.query('SELECT sent_at FROM email_codes WHERE user_id = $1', [user.id])).rows[0];
    if (row && Date.now() - new Date(row.sent_at).getTime() < 60_000) return 'wait';
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await db.query('DELETE FROM email_codes WHERE user_id = $1', [user.id]);
    await db.query('INSERT INTO email_codes (user_id, code_hash, expires_at, sent_at, pending_email) VALUES ($1,$2,$3,$4,$5)', [user.id, sha(`${user.id}:${code}`), new Date(Date.now() + 15 * 60_000).toISOString(), new Date().toISOString(), pendingEmail]);
    const ok = await mailer.send({
      to: pendingEmail || user.email, subject: `رمز التحقق ${code} - SaTool`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>مرحباً ${String(user.display_name || user.username).replace(/[<>&]/g, '')}،</p><p>رمز تأكيد بريدك الإلكتروني في SaTool:</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p><p>الرمز صالح لمدة 15 دقيقة. إذا لم تنشئ حساباً فتجاهل هذه الرسالة.</p></div>`,
    });
    return ok ? 'sent' : 'failed';
  }

  app.post('/api/auth/register', wrap(async (req, res) => {
    if ((await pconfig.site()).registrationEnabled === false) return res.status(403).json({ error: 'registration_closed' });
    const maxUsers = Number((await pconfig.site()).maxUsers) || 0;
    if (maxUsers > 0 && Number((await db.query('SELECT COUNT(*) AS n FROM users WHERE username_lower <> $1', ['satool_ai'])).rows[0].n) >= maxUsers) return res.status(403).json({ error: 'registration_full' });
    const nowMs = Date.now();
    const hits = (regByIp.get(req.ip) || []).filter((t) => nowMs - t < 3_600_000);
    if (hits.length >= registerLimitPerHour) return res.status(429).json({ error: 'rate_limited' });
    const { username, password, displayName, email, specializations } = req.body || {};
    if (typeof username !== 'string' || !USERNAME_RE.test(username)) return res.status(400).json({ error: 'invalid_username' });
    if (RESERVED.includes(username.toLowerCase())) return res.status(400).json({ error: 'reserved_username' });
    const site = await pconfig.site();
    const minPw = Math.min(64, Math.max(8, Number(site.minPasswordLength) || 8));
    if (typeof password !== 'string' || password.length < minPw || password.length > 128) return res.status(400).json({ error: 'weak_password', min: minPw });
    const mail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!mail) return res.status(400).json({ error: 'email_required' });
    if (mail.length > 120 || !EMAIL_RE.test(mail)) return res.status(400).json({ error: 'invalid_email' });
    if (DISPOSABLE.has(mail.split('@')[1])) return res.status(400).json({ error: 'disposable_email' });
    if ((await db.query('SELECT id FROM users WHERE LOWER(email) = $1', [mail])).rows[0]) return res.status(409).json({ error: 'email_taken' });
    const name = (typeof displayName === 'string' && displayName.trim() ? displayName.trim() : username).slice(0, 60);
    const specs = Array.isArray(specializations) ? specializations.filter((s) => typeof s === 'string').slice(0, 20) : [];
    const hash = await bcrypt.hash(password, bcryptRounds);
    const startPoints = Number.isInteger(Number(site.defaultPoints)) && Number(site.defaultPoints) >= 0 && Number(site.defaultPoints) <= 100000 ? Number(site.defaultPoints) : 100;
    try {
      const { rows } = await db.query(
        `INSERT INTO users (username, username_lower, email, email_verified, display_name, password_hash, points, specializations)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [username, username.toLowerCase(), mail, mailer.on ? 0 : 1, name, hash, startPoints, JSON.stringify(specs)]);
      hits.push(nowMs); regByIp.set(req.ip, hits);
      if (mailer.on) {
        const r = await sendCode(rows[0]);
        if (r === 'sent') return res.status(201).json({ verify: true, email: mail });
        // Fail closed: never activate an account when the configured verification mail could not be delivered.
        // The unverified account can request another code after the mail provider recovers.
        console.error('verification email could not be sent; account remains unverified');
        await db.query('DELETE FROM email_codes WHERE user_id = $1', [rows[0].id]);
        return res.status(503).json({ error: 'email_verification_unavailable' });
      }
      return res.status(201).json({ token: await issue(rows[0], req), user: publicUser(rows[0]) });
    } catch (e) {
      if (/unique|duplicate/i.test(String(e.message))) return res.status(409).json({ error: /email/i.test(String(e.message)) ? 'email_taken' : 'already_exists' });
      throw e;
    }
  }));

  const verifyHits = new Map();
  app.post('/api/auth/verify-email', wrap(async (req, res) => {
    const t0 = Date.now();
    const vh = (verifyHits.get(req.ip) || []).filter((t) => t0 - t < 3_600_000);
    if (vh.length >= 30) return res.status(429).json({ error: 'rate_limited' });
    vh.push(t0); verifyHits.set(req.ip, vh);
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    // a pending email change is confirmed by its new address; registration by the account's address
    const pendingRow = email ? (await db.query('SELECT u.*, c.code_hash, c.expires_at, c.attempts, c.pending_email FROM email_codes c JOIN users u ON u.id = c.user_id WHERE c.pending_email = $1', [email])).rows[0] : null;
    const u = pendingRow || (email ? (await db.query('SELECT * FROM users WHERE LOWER(email) = $1 AND email_verified = 0', [email])).rows[0] : null);
    const c = pendingRow ? pendingRow : (u ? (await db.query('SELECT * FROM email_codes WHERE user_id = $1', [u.id])).rows[0] : null);
    if (!u || !c || c.pending_email && c.pending_email !== email || new Date(c.expires_at).getTime() < Date.now()) return res.status(400).json({ error: 'invalid_code' });
    if (c.attempts >= 5) return res.status(429).json({ error: 'too_many_attempts' });
    if (!/^\d{6}$/.test(code) || sha(`${u.id}:${code}`) !== c.code_hash) {
      await db.query('UPDATE email_codes SET attempts = attempts + 1 WHERE user_id = $1', [u.id]);
      return res.status(400).json({ error: 'invalid_code' });
    }
    if (u.banned) return res.status(403).json({ error: 'banned' });
    if (c.pending_email) {
      // the address may have been taken since the code was sent
      const taken = (await db.query('SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2', [c.pending_email, u.id])).rows[0];
      if (taken) { await db.query('DELETE FROM email_codes WHERE user_id = $1', [u.id]); return res.status(409).json({ error: 'email_taken' }); }
      await db.query('UPDATE users SET email = $1, email_verified = 1 WHERE id = $2', [c.pending_email, u.id]);
      await db.query('DELETE FROM user_sessions WHERE user_id = $1', [u.id]);
      await db.query('DELETE FROM email_codes WHERE user_id = $1', [u.id]);
      const fresh = (await db.query('SELECT * FROM users WHERE id = $1', [u.id])).rows[0];
      return res.json({ token: await issue(fresh, req), user: publicUser({ ...fresh, email_verified: 1 }) });
    }
    await db.query('UPDATE users SET email_verified = 1 WHERE id = $1', [u.id]);
    await db.query('DELETE FROM email_codes WHERE user_id = $1', [u.id]);
    res.json({ token: await issue(u, req), user: publicUser({ ...u, email_verified: 1 }) });
  }));

  app.post('/api/auth/resend-code', wrap(async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const u = email ? (await db.query('SELECT * FROM users WHERE LOWER(email) = $1 AND email_verified = 0', [email])).rows[0] : null;
    let state = 'sent';
    if (u && mailer.on) state = await sendCode(u);
    // the same answer for unknown or already-verified addresses
    res.json({ ok: true, wait: state === 'wait' });
  }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'invalid_request' });
    const key = username.trim().toLowerCase().slice(0, 120);
    const attempts = Number((await pconfig.site()).maxLoginAttempts);
    loginLimit = attempts >= 3 && attempts <= 20 ? attempts : 8;
    if (tooMany(req.ip, key)) return res.status(429).json({ error: 'too_many_attempts' });
    // an address (has @) finds the account by email, anything else by username
    const { rows } = key.includes('@')
      ? await db.query('SELECT * FROM users WHERE LOWER(email) = $1', [key])
      : await db.query('SELECT * FROM users WHERE username_lower = $1', [key]);
    // compare against a dummy hash when the user is missing to keep timing similar
    const hash = rows[0]?.password_hash || '$2a$10$CwTycUXWue0Thq9StjUM0uJ8.4wZ1JkG0yR8v6v3r0KQwF3xX6bAe';
    const ok = await bcrypt.compare(password.slice(0, 128), hash);
    if (!rows[0] || !ok) { noteFail(req.ip, key); return res.status(401).json({ error: 'invalid_credentials' }); }
    if (rows[0].banned) return res.status(403).json({ error: 'banned' });
    if (mailer.on && Number(rows[0].email_verified) === 0) {
      await sendCode(rows[0]);
      return res.status(403).json({ error: 'email_not_verified', email: rows[0].email });
    }
    // second factor, when the account has turned it on
    const f = (await db.query('SELECT secret, enabled, last_step FROM user_2fa WHERE user_id = $1', [rows[0].id])).rows[0];
    if (f && f.enabled) {
      if (typeof req.body.code !== 'string' || !req.body.code) return res.status(401).json({ error: 'code_required' });
      const step = verifyTotp(f.secret, req.body.code.trim(), f.last_step);
      if (!step) { noteFail(req.ip, key); return res.status(401).json({ error: 'invalid_code' }); }
      // Claim the time-step atomically so the same TOTP cannot authenticate two concurrent requests.
      const claimed = await db.query(
        'UPDATE user_2fa SET last_step = $1 WHERE user_id = $2 AND last_step < $1 RETURNING user_id',
        [step, rows[0].id]);
      if (!claimed.rows[0]) { noteFail(req.ip, key); return res.status(401).json({ error: 'invalid_code' }); }
    }
    loginFails.delete(`${req.ip}|${key}`);
    res.json({ token: await issue(rows[0], req), user: publicUser(rows[0]) });
  }));

  mountNotifications(app, { db, auth, wrap });
  mountChat(app, { db, auth, adminOnly, wrap, notify, pconfig });
  mountAdmin(app, { db, auth, adminOnly, wrap, pconfig, notify });
  mountStats(app, { db, wrap, auth, adminOnly });
  mountAuthExtras(app, { db, wrap, issue, publicUser, jwtSecret, fetchImpl, bcryptRounds, env: authEnv });

  // ---- profile picture: the browser shrinks it to a small square first; the server checks what it really is ----
  const AV_MAX = 200 * 1024;
  const avKind = (b) => (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg'
    : b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? 'image/png'
    : b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' ? 'image/webp' : null);
  const avHits = new Map();
  app.put('/api/auth/avatar', auth, wrap(async (req, res) => {
    const t = Date.now();
    const h = (avHits.get(req.user.id) || []).filter((x) => t - x < 3_600_000);
    if (h.length >= 10) return res.status(429).json({ error: 'rate_limited' });
    const b64 = req.body?.data;
    if (typeof b64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64) || b64.length > 300_000) return res.status(400).json({ error: 'invalid_image' });
    const buf = Buffer.from(b64, 'base64');
    if (buf.length > AV_MAX) return res.status(413).json({ error: 'attachment_too_large' });
    const mime = avKind(buf);
    if (!mime) return res.status(400).json({ error: 'invalid_image' });
    h.push(t); avHits.set(req.user.id, h);
    await db.query('DELETE FROM user_avatars WHERE user_id = $1', [req.user.id]);
    await db.query('INSERT INTO user_avatars (user_id, mime, data) VALUES ($1,$2,$3)', [req.user.id, mime, b64]);
    await db.query('UPDATE users SET avatar_v = $1 WHERE id = $2', [t, req.user.id]);
    res.json({ avatarV: t });
  }));
  app.delete('/api/auth/avatar', auth, wrap(async (req, res) => {
    await db.query('DELETE FROM user_avatars WHERE user_id = $1', [req.user.id]);
    await db.query('UPDATE users SET avatar_v = 0 WHERE id = $1', [req.user.id]);
    res.json({ avatarV: 0 });
  }));
  // public on purpose: an <img> tag cannot send the sign-in token
  app.get('/api/avatar/:id', wrap(async (req, res) => {
    const id = Number(req.params.id);
    const owner = Number.isInteger(id) ? (await db.query('SELECT privacy FROM users WHERE id = $1', [id])).rows[0] : null;
    if (!owner) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).json({ error: 'not_found' }); }
    const viewer = await identify(req);
    const mine = viewer?.id === id, admin = viewer?.role === 'admin';
    if (!mine && !admin && (owner.privacy === 'private' || (owner.privacy !== 'public' && !viewer))) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(404).json({ error: 'not_found' });
    }
    const r = (await db.query('SELECT mime, data FROM user_avatars WHERE user_id = $1', [id])).rows[0];
    if (!r) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).json({ error: 'not_found' }); }
    res.setHeader('Content-Type', r.mime);
    res.setHeader('Cache-Control', owner.privacy === 'public' ? 'public, max-age=300' : 'private, no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.send(Buffer.from(r.data, 'base64'));
  }));

  app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

  app.post('/api/auth/change-password', auth, wrap(async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) return res.status(400).json({ error: 'weak_password' });
    if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword.slice(0, 128), req.user.password_hash))) return res.status(401).json({ error: 'invalid_credentials' });
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(newPassword, bcryptRounds), req.user.id]);
    res.json({ ok: true });
  }));

  app.patch('/api/auth/profile', auth, wrap(async (req, res) => {
    const { displayName, email, currentPassword } = req.body || {};
    const out = {};
    if (displayName !== undefined) {
      if (typeof displayName !== 'string' || !displayName.trim()) return res.status(400).json({ error: 'invalid_name' });
      out.displayName = displayName.trim().slice(0, 60);
    }
    let emailChanged = false;
    if (email !== undefined) {
      if (typeof email !== 'string') return res.status(400).json({ error: 'invalid_email' });
      const e = email.trim().toLowerCase();
      if (!e) return res.status(400).json({ error: 'email_required' });
      if (e.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return res.status(400).json({ error: 'invalid_email' });
      if (DISPOSABLE.has(e.split('@')[1])) return res.status(400).json({ error: 'disposable_email' });
      const taken = (await db.query('SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2', [e, req.user.id])).rows[0];
      if (taken) return res.status(409).json({ error: 'email_taken' });
      emailChanged = e !== String(req.user.email || '').toLowerCase();
      if (emailChanged) {
        if (typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword.slice(0, 128), req.user.password_hash))) return res.status(401).json({ error: 'invalid_credentials' });
        if (!mailer.on) return res.status(503).json({ error: 'email_verification_unavailable' });
      }
      out.email = e;
    }
    if (!Object.keys(out).length) return res.status(400).json({ error: 'invalid_request' });
    if (out.displayName !== undefined) await db.query('UPDATE users SET display_name = $1 WHERE id = $2', [out.displayName, req.user.id]);
    if (emailChanged) {
      // The new address is NOT adopted here: it is stored as pending and becomes the account
      // address only after its code is confirmed at /api/auth/verify-email.
      const status = await sendCode(req.user, out.email);
      if (status === 'wait') return res.status(429).json({ error: 'wait_before_resend' });
      if (status !== 'sent') {
        await db.query('DELETE FROM email_codes WHERE user_id = $1', [req.user.id]);
        return res.status(503).json({ error: 'email_verification_unavailable' });
      }
      // Sessions are revoked now so an old session cannot act while the change is pending.
      await db.query('DELETE FROM user_sessions WHERE user_id = $1', [req.user.id]);
      return res.json({ ok: true, email: out.email, emailVerificationRequired: true });
    }
    res.json({ ok: true, ...out });
  }));

  // my recent points movements (what I earned / spent, and why)
  app.get('/api/points/log', auth, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT delta, reason, created_at FROM points_log WHERE user_id = $1 ORDER BY id DESC LIMIT 60', [req.user.id]);
    res.json({ items: rows.map((r) => ({ delta: r.delta, reason: r.reason || '', at: new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(String(r.created_at)) ? r.created_at : String(r.created_at).replace(' ', 'T') + 'Z').toISOString() })) });
  }));

  // ---- public directory (no emails) ----
  app.get('/api/users', auth, wrap(async (_req, res) => {
    const { rows } = await db.query("SELECT id, username, display_name, role, points FROM users WHERE username_lower <> 'satool_ai' ORDER BY id LIMIT 5000");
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
    if (!KEY_RE.test(req.params.key) || PROTECTED_KEY.test(req.params.key)) return res.status(400).json({ error: 'invalid_key' });
    await db.query('DELETE FROM user_kv WHERE user_id = $1 AND key = $2', [req.user.id, req.params.key]);
    res.json({ ok: true });
  }));

  // ---- points: the server owns the balance ----
  app.post('/api/points/delta', auth, wrap(async (req, res) => {
    const { delta, reason } = req.body || {};
    if (!isInt(delta) || delta === 0) return res.status(400).json({ error: 'invalid_delta' });
    // Points are awarded only by the server (lessons, exams, bounty, missions, recharge codes).
    // A client can never add points to its own balance; it may only spend them.
    if (delta > 0) return res.status(403).json({ error: 'client_award_disabled' });
    const { rows } = await db.query('UPDATE users SET points = points + $1 WHERE id = $2 AND points + $1 >= 0 RETURNING points', [delta, req.user.id]);
    if (!rows[0]) return res.status(400).json({ error: 'insufficient_points' });
    await db.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [req.user.id, delta, `client:${String(reason || '').slice(0, 100)}`, req.user.id]);
    res.json({ points: rows[0].points });
  }));

  // ---- admin ----
  app.get('/api/admin/users', auth, staffModerate, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT * FROM users WHERE username_lower <> $1 ORDER BY id LIMIT 5000', ['satool_ai']);
    // Moderators see basic member details only; supervisors can review balances but not private email addresses.
    res.json({ users: rows.map((r) => {
      const u = publicUser(r);
      if (req.user.role === 'admin') return u;
      if (req.user.role === 'supervisor') return { ...u, email: undefined };
      return { ...u, email: undefined, points: undefined };
    }) });
  }));

  app.patch('/api/admin/users/:id', auth, staffModerate, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid_id' });
    const target = (await db.query('SELECT * FROM users WHERE id = $1', [id])).rows[0];
    if (!target) return res.status(404).json({ error: 'not_found' });
    const { role, displayName, points, banned } = req.body || {};
    // moderators manage members; role changes and anything touching an admin account are admin-only
    if (req.user.role !== 'admin' && (target.role === 'admin' || role !== undefined || (req.user.role === 'moderator' && (target.role !== 'user' || points !== undefined)) || (points !== undefined && id === req.user.id))) return res.status(403).json({ error: 'admin_only' });
    if (banned !== undefined) {
      if (typeof banned !== 'boolean' || id === req.user.id || target.role === 'admin') return res.status(400).json({ error: 'invalid_request' });
      await db.query('UPDATE users SET banned = $1 WHERE id = $2', [banned ? 1 : 0, id]);
    }
    if (role !== undefined) {
      if (!['user', 'moderator', 'supervisor', 'trainer', 'admin'].includes(role)) return res.status(400).json({ error: 'invalid_role' });
      if (target.role === 'admin' && role !== 'admin') {
        const n = Number((await db.query(`SELECT COUNT(*) AS n FROM users WHERE role = 'admin'`)).rows[0].n);
        if (n <= 1) return res.status(400).json({ error: 'last_admin' });
      }
      await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
      if (role !== target.role) {
        if (['supervisor', 'moderator', 'trainer'].includes(role)) {
          await db.query("INSERT INTO staff_profiles (user_id, status, started_at) VALUES ($1, 'active', CURRENT_TIMESTAMP) ON CONFLICT (user_id) DO UPDATE SET status = 'active', started_at = CURRENT_TIMESTAMP", [id]);
        } else if (['supervisor', 'moderator', 'trainer'].includes(target.role)) {
          await db.query("UPDATE staff_profiles SET status = 'dismissed' WHERE user_id = $1", [id]);
        }
        await db.query('DELETE FROM user_sessions WHERE user_id = $1', [id]);
        const label = { admin: 'الإدارة العليا', supervisor: 'مشرف', moderator: 'مودريتر', trainer: 'مدرب', user: 'عضو' }[role];
        await notify.toUser(id, { kind: 'info', title: 'تم تغيير رتبتك', body: `رتبتك الآن: ${label}`, link: '/profile', actorId: req.user.id });
      }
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

  app.post('/api/admin/users/:id/points', auth, staffLead, wrap(async (req, res) => {
    const id = Number(req.params.id);
    const { delta, reason } = req.body || {};
    if (!Number.isInteger(id) || !isInt(delta) || delta === 0) return res.status(400).json({ error: 'invalid_request' });
    const tgt = (await db.query('SELECT role FROM users WHERE id = $1', [id])).rows[0];
    if (tgt && tgt.role === 'admin' && req.user.role !== 'admin') return res.status(403).json({ error: 'admin_only' });
    // staff cannot grant or deduct points on their own account (no self-funding)
    if (req.user.role !== 'admin' && id === req.user.id) return res.status(403).json({ error: 'admin_only' });
    const { rows } = await db.query('UPDATE users SET points = points + $1 WHERE id = $2 AND points + $1 >= 0 RETURNING points', [delta, id]);
    if (!rows[0]) return res.status(400).json({ error: 'invalid_request' });
    await db.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [id, delta, String(reason || 'admin').slice(0, 120), req.user.id]);
    await notify.toUser(id, { kind: delta > 0 ? 'success' : 'warning', title: delta > 0 ? `حصلت على ${delta} نقطة` : `تم خصم ${-delta} نقطة`, body: String(reason || '').slice(0, 120), link: '/points', actorId: req.user.id });
    res.json({ points: rows[0].points });
  }));

  app.delete('/api/admin/users/:id', auth, adminOnly, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id === req.user.id) return res.status(400).json({ error: 'invalid_id' });
    const victim = (await db.query('SELECT role FROM users WHERE id = $1', [id])).rows[0];
    if (victim && victim.role === 'admin' && req.user.role !== 'admin') return res.status(403).json({ error: 'admin_only' });
    await db.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ ok: true });
  }));


  // ---- helpers for server-owned point flows ----
  const dubaiDay = (offsetDays = 0) => new Date(Date.now() + 4 * 3600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);
  const credit = async (userId, delta, reason, actorId = null, database = db) => {
    const { rows } = await database.query('UPDATE users SET points = points + $1 WHERE id = $2 AND points + $1 >= 0 RETURNING points', [delta, userId]);
    if (rows[0]) await database.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [userId, delta, String(reason).slice(0, 120), actorId ?? userId]);
    return rows[0]?.points;
  };
  // One claim per kind per Dubai calendar day. Returns { ok, prevStreak }.
  const takeDaily = async (userId, kind) => {
    const today = dubaiDay();
    const row = (await db.query('SELECT day, streak FROM claims WHERE user_id = $1 AND kind = $2', [userId, kind])).rows[0];
    if (row && row.day === today) return { ok: false };
    const prevStreak = row && row.day === dubaiDay(-1) ? row.streak : 0;
    if (row) {
      const u = await db.query('UPDATE claims SET day = $1, streak = $2 WHERE user_id = $3 AND kind = $4 AND day = $5 RETURNING streak', [today, prevStreak + 1, userId, kind, row.day]);
      return u.rows[0] ? { ok: true, prevStreak } : { ok: false };
    }
    try { await db.query('INSERT INTO claims (user_id, kind, day, streak) VALUES ($1,$2,$3,1)', [userId, kind, today]); return { ok: true, prevStreak: 0 }; }
    catch { return { ok: false }; }
  };

  app.locals.runReminders = mountEvents(app, { db, auth, adminOnly, wrap, credit, notify, safeJson, fetchImpl, env: authEnv }).runReminders;

  app.post('/api/tools/purchase', auth, ent.gate('marketplace.purchases'));
  app.post('/api/tools/purchase/scan', auth, ent.gate('ai_tools.scans'));
  app.post('/api/security/scans', auth, ent.gate('ai_tools.scans'));
  app.post('/api/builtin/purchase/scan', auth, ent.gate('ai_tools.scans'));
  app.post('/api/security/scans/:id/explain', auth, ent.gate('ai_tools.explanations'));
  app.locals.economy = mountEconomy(app, { db, auth, adminOnly, wrap, credit, safeJson, entitlements: ent });
  mountMissions(app, { db, auth, wrap, credit, dubaiDay });
  mountTeams(app, { db, auth, wrap, credit, transaction: db.transaction?.bind(db) });
  mountToolFiles(app, { db, auth, wrap, safeJson, entitlements: ent });
  mountCourses(app, { auth, adminOnly, wrap, ent, pconfig });
  mountSecurityLab(app, { db, auth, adminOnly, wrap, env: process.env, meter: aiMeter });
  mountFiles(app, { db, auth, wrap, planOf: app.locals.economy.planOf, entitlements: ent });
  mountProfile(app, { db, auth, wrap, safeJson, identify });
  app.post('/api/learn/lessons/:id/lab/submit', auth, ent.gate('labs.runs'));
  app.post('/api/practice-exams/:id/submit', auth, ent.gate('assessments.attempts'));
  app.post('/api/learn/exams/:scope', auth, (req, res, next) => (String(req.params.scope).startsWith('final:') ? ent.gate('roadmap.final_exams') : ent.gate('assessments.attempts'))(req, res, next));
  app.post('/api/bounty-lab/v2/cases/:id/tasks/:tid/submit', auth, ent.gate('bounty.attempts'));
  app.locals.learn = mountLearn(app, { db, auth, adminOnly, wrap, credit, safeJson, identify, timing: learnTiming, planOf: app.locals.economy.planOf, entitlements: ent });
  mountBountyV2(app, { db, auth, adminOnly, wrap, identify, credit, safeJson, planOf: app.locals.economy.planOf, entitlements: ent, meter: aiMeter });
  mountCasesLab(app, { db, auth, wrap, identify, planOf: app.locals.economy.planOf, entitlements: ent });


  // Expand each mission with a consistent learner workflow and report-quality checklist.
  // This is instructional metadata only; it does not grant access to locked scenario content.
  const enrichBountyScenario = (item) => ({
    ...item,
    missions: (Array.isArray(item.missions) ? item.missions : []).map((mission) => ({
      ...mission,
      learningGuide: [
        "حدد الملاحظة الأساسية واربطها بجزء محدد من وصف الحالة.",
        "اكتب الدليل المتاح، وميّز بين ما ثبت وما يحتاج إلى تحقق.",
        "اشرح الأثر المحتمل على المستخدم أو البيانات أو الخدمة.",
        "اقترح معالجة محددة ثم اذكر كيف ستتحقق من نجاحها."
      ],
      selfCheck: [
        "إجابتي مرتبطة بمعلومات السيناريو وليست افتراضاً.",
        "شرحت السبب والأثر بلغة واضحة.",
        "قدمت معالجة قابلة للتنفيذ والتحقق."
      ],
      deliverable: "ملاحظة مختصرة تشمل المشكلة والدليل والأثر والمعالجة وخطوة التحقق."
    }))
  });

  // Bounty Lab progress is account-synced, size-limited, and scoped to the authenticated user.
  app.get('/api/bounty-lab/progress', auth, wrap(async (req, res) => {
    const row = (await db.query('SELECT value FROM user_kv WHERE user_id = $1 AND key = $2', [req.user.id, 'bounty_lab_progress'])).rows[0];
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ progress: safeJson(row?.value, {}) });
  }));
  app.put('/api/bounty-lab/progress', auth, wrap(async (req, res) => {
    const source = req.body?.progress;
    const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);
    if (!isObject(source)) return res.status(400).json({ error: 'invalid_progress' });
    const pickStrings = (value, maxItems, maxLength) => isObject(value)
      ? Object.fromEntries(Object.entries(value).slice(0, maxItems).filter(([k, v]) => k.length <= 120 && typeof v === 'string').map(([k, v]) => [k, v.slice(0, maxLength)]))
      : {};
    const completed = isObject(source.completed)
      ? Object.fromEntries(Object.entries(source.completed).slice(0, 300).filter(([k, v]) => k.length <= 120 && typeof v === 'boolean'))
      : {};
    const missionAnswers = pickStrings(source.missionAnswers, 500, 3000);
    const reportDrafts = {};
    if (isObject(source.reportDrafts)) {
      for (const [id, draft] of Object.entries(source.reportDrafts).slice(0, 100)) {
        if (!id || id.length > 120 || !isObject(draft)) continue;
        reportDrafts[id] = Object.fromEntries(['reportTitle', 'summary', 'impact', 'evidence', 'fix'].filter((k) => typeof draft[k] === 'string').map((k) => [k, draft[k].slice(0, 5000)]));
        if (['منخفض', 'متوسط', 'مرتفع', 'حرج'].includes(draft.severity)) reportDrafts[id].severity = draft.severity;
      }
    }
    const reviewChecks = {};
    if (isObject(source.reviewChecks)) {
      for (const [id, checks] of Object.entries(source.reviewChecks).slice(0, 100)) {
        if (id.length <= 120 && Array.isArray(checks)) reviewChecks[id] = checks.slice(0, 100).map((v) => v === true);
      }
    }
    const progress = { completed, missionAnswers, reportDrafts, reviewChecks };
    const serialized = JSON.stringify(progress);
    if (serialized.length > 50_000) return res.status(413).json({ error: 'progress_too_large' });
    await db.query(
      'INSERT INTO user_kv (user_id, key, value) VALUES ($1,$2,$3) ON CONFLICT (user_id, key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP',
      [req.user.id, 'bounty_lab_progress', serialized]
    );
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ ok: true });
  }));

  // Bounty Lab: paid scenario details are returned only after server-side entitlement verification.
  app.get('/api/bounty-lab/scenarios', wrap(async (req, res) => {
    const viewer = await identify(req);
    const premium = viewer ? (await ent.state(viewer.id, 'bounty.paid_cases')).allowed : false;
    res.setHeader('Cache-Control', 'private, no-store');
    const scenarios = BOUNTY_TARGETS.map((item, index) => index < 3 || premium ? enrichBountyScenario(item) : ({
      id: item.id, name: item.name, ar: item.ar, category: item.category, industry: item.industry,
      level: item.level, duration: item.duration, tags: item.tags,
      description: 'هذا السيناريو يتطلب اشتراكاً فعالاً. اشترك لعرض الشرح والمهام كاملة.',
      scope: [], learning: [], missions: [], locked: true,
    }));
    res.json({ scenarios, premium });
  }));
  app.get('/api/bounty-lab/scenarios/:id', wrap(async (req, res) => {
    const index = BOUNTY_TARGETS.findIndex((item) => item.id === req.params.id);
    if (index < 0) return res.status(404).json({ error: 'not_found' });
    const viewer = await identify(req);
    if (index >= 3) {
      if (!viewer) return res.status(401).json({ error: 'unauthorized' });
      const premium = (await ent.state(viewer.id, 'bounty.paid_cases')).allowed;
      if (!premium) return res.status(402).json({ error: 'subscription_required' });
    }
    res.setHeader('Cache-Control', 'private, no-store');
    res.json(enrichBountyScenario(BOUNTY_TARGETS[index]));
  }));

  // ---- daily-limited rewards (the server decides the amount) ----
  app.get('/api/claims', auth, wrap(async (req, res) => {
    const today = dubaiDay();
    const { rows } = await db.query('SELECT kind, day, streak FROM claims WHERE user_id = $1', [req.user.id]);
    const out = {};
    for (const r of rows) out[r.kind] = { claimedToday: r.day === today, streak: r.day === today || r.day === dubaiDay(-1) ? r.streak : 0 };
    res.json({ claims: out });
  }));

  app.post('/api/claims/daily', auth, wrap(async (req, res) => {
    const t = await takeDaily(req.user.id, 'daily');
    if (!t.ok) return res.status(409).json({ error: 'already_claimed' });
    const reward = Math.min(15 + t.prevStreak * 5, 100);
    const points = await credit(req.user.id, reward, 'daily reward');
    res.json({ reward, streak: t.prevStreak + 1, points });
  }));

  app.post('/api/claims/quiz', auth, wrap(async (_req, res) => {
    // Never trust a client-supplied score for a points award. This legacy endpoint
    // has no server-issued quiz attempt or answer record to verify against.
    return res.status(403).json({ error: 'quiz_verification_required' });
  }));

  // ---- shared lists (chat, tickets, ticket replies): every item has an owner, the server enforces who sees/changes what ----
  const SHARED = {
    chat_messages:         { ownerField: 'userId', read: 'all',      add: 'self',   change: 'owner', max: 500 },
    satool_tickets:        { ownerField: 'userId', read: 'owner',    add: 'self',   change: 'admin', max: 3000 },
    satool_ticket_replies: { ownerField: 'userId', read: 'audience', add: 'ticket', change: 'owner', max: 10000 },
    satool_user_tools:     { ownerField: 'userId', read: 'all',      add: 'self',   change: 'owner', max: 2000 },
    event_submissions:     { ownerField: 'userId', read: 'owner',    add: 'self',   change: 'admin', max: 3000 },
    help_requests:         { ownerField: 'userId', read: 'owner',    add: 'self',   change: 'owner', max: 2000 },
  };
  const sharedAdds = new Map();
  const toolScanWindows = new Map();
  const visibleItems = async (key, user) => {
    const cfg = SHARED[key];
    let sql = 'SELECT data FROM shared_items WHERE key = $1';
    const params = [key];
    if (!['admin', 'supervisor'].includes(user.role) && cfg.read === 'owner') { sql += ' AND owner_id = $2'; params.push(user.id); }
    if (!['admin', 'supervisor'].includes(user.role) && cfg.read === 'audience') { sql += ' AND (audience_id = $2 OR owner_id = $2)'; params.push(user.id); }
    sql += ` ORDER BY seq DESC LIMIT ${cfg.max}`;
    const { rows } = await db.query(sql, params);
    let items = rows.map((r) => safeJson(r.data, null)).filter(Boolean).reverse();
    if (key === 'satool_user_tools' && !['admin', 'supervisor'].includes(user.role)) {
      items = items.filter((t) => t.isPublic !== false || t.userId === user.id); // private tools are visible to their owner only
      // paid tools keep their code private until bought
      const bought = new Set((await db.query('SELECT tool_id FROM tool_purchases WHERE user_id = $1', [user.id])).rows.map((r) => r.tool_id));
      items = items.map((t) => ((t.userId !== user.id && !bought.has(String(t.id))) ? { ...t, code: undefined, locked: true } : t));
    }
    return items;
  };
  async function notifyShared(op, key, item, old, me, owner, audience) {
    const who = me.display_name || me.username;
    if (op === 'add') {
      if (key === 'satool_user_tools') await notify.broadcast({ kind: 'success', title: 'أداة جديدة من المجتمع', body: `${String(item.name || item.title || '').slice(0, 80)} — ${who}`, link: '/tools', actorId: me.id });
      else if (key === 'satool_tickets') await notify.toAdmins({ kind: 'info', title: 'تذكرة دعم جديدة', body: String(item.subject || '').slice(0, 100), link: `/support/${item.id}`, actorId: me.id });
      else if (key === 'satool_ticket_replies') {
        if (me.id === audience) await notify.toAdmins({ kind: 'info', title: 'رد جديد على تذكرة', body: `${who}: ${String(item.message || item.content || '').slice(0, 100)}`, link: `/support/${item.ticketId}`, actorId: me.id });
        else await notify.toUser(audience, { kind: 'info', title: 'رد جديد على تذكرتك', body: String(item.message || item.content || '').slice(0, 100), link: `/support/${item.ticketId}`, actorId: me.id });
      }
      else if (key === 'event_submissions') await notify.toAdmins({ kind: 'info', title: 'مشاركة جديدة في مسابقة', body: who, link: '/admin', actorId: me.id });
      else if (key === 'help_requests') await notify.toAdmins({ kind: 'info', title: 'طلب مساعدة جديد', body: String(item.title || item.message || who).slice(0, 100), link: '/admin', actorId: me.id });
    } else if (old) {
      if (key === 'satool_tickets' && old.status !== item.status && owner !== me.id) {
        const label = { open: 'مفتوحة', in_progress: 'قيد المعالجة', closed: 'مغلقة' }[item.status] || String(item.status || '');
        await notify.toUser(owner, { kind: item.status === 'closed' ? 'success' : 'info', title: 'تحديث على تذكرتك', body: `الحالة الآن: ${label}`, link: `/support/${item.id}`, actorId: me.id });
      } else if (key === 'event_submissions' && owner !== me.id && (old.status !== item.status || old.rating !== item.rating || old.points !== item.points)) {
        await notify.toUser(owner, { kind: 'success', title: 'تم تقييم مشاركتك', body: item.status ? `الحالة: ${String(item.status).slice(0, 40)}` : 'راجع نتيجة مشاركتك', link: '/', actorId: me.id });
      }
    }
  }
  const sharedKey = (req, res, next) => (SHARED[req.params.key] ? next() : res.status(404).json({ error: 'unknown_key' }));

  app.get('/api/shared/:key', auth, sharedKey, wrap(async (req, res) => {
    res.json({ items: await visibleItems(req.params.key, req.user) });
  }));

  // Permanent ticket deletion is reserved for the configured primary administrator.
  app.delete('/api/admin/tickets/:id', auth, staffModerate, wrap(async (req, res) => {
    const primaryAdmin = String(authEnv.ADMIN_USERNAME || '').trim().toLowerCase();
    // moderators may delete; an admin deletes only from the primary admin account (unchanged)
    if (req.user.role === 'admin' && (!primaryAdmin || String(req.user.username || '').toLowerCase() !== primaryAdmin)) {
      return res.status(403).json({ error: 'primary_admin_only' });
    }
    const ticketId = String(req.params.id || '');
    if (!/^\d{1,20}$/.test(ticketId)) return res.status(400).json({ error: 'invalid_ticket' });
    const row = (await db.query('SELECT owner_id FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_tickets', ticketId])).rows[0];
    if (!row) return res.status(404).json({ error: 'ticket_not_found' });
    await db.query('DELETE FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_ticket_replies', ticketId]);
    await db.query("DELETE FROM shared_items WHERE key = 'satool_ticket_replies' AND data->>'ticketId' = $1", [ticketId]);
    await db.query('DELETE FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_tickets', ticketId]);
    return res.json({ ok: true, id: ticketId });
  }));

  app.post('/api/shared/:key/ops', auth, sharedKey, wrap(async (req, res) => {
    const key = req.params.key;
    const cfg = SHARED[key];
    const me = req.user;
    const isAdmin = me.role === 'admin';
    const isLeadership = ['admin', 'supervisor'].includes(me.role);
    const isStaff = ['admin', 'supervisor', 'moderator'].includes(me.role);
    const { add = [], update = [], remove = [] } = req.body || {};
    if (![add, update, remove].every(Array.isArray) || add.length + update.length + remove.length > 200) return res.status(400).json({ error: 'invalid_request' });
    const w = sharedAdds.get(me.id);
    const now = Date.now();
    if (!w || now - w.start > 60_000) sharedAdds.set(me.id, { start: now, n: add.length });
    else if ((w.n += add.length) > 60) return res.status(429).json({ error: 'rate_limited' });
    const valid = (it) => it && typeof it === 'object' && !Array.isArray(it) && ['string', 'number'].includes(typeof it.id) && String(it.id).length <= 80 && JSON.stringify(it).length <= 20_000;

    // Server-side publish gate. The client's securityVerdict/scanJobId are never trusted: they are rewritten from the scan check.
    const applyScanGate = async (item, fileOwner) => {
      delete item.securityVerdict; delete item.scanJobId; delete item.scanFileSha256;
      if (item.fileId != null) {
        if (String(item.code || '').trim()) return { error: 'multiple_content_sources' };
        const gate = await scanClear(db, item.fileId, fileOwner);
        if (!gate.ok) return { error: gate.error, verdict: gate.verdict || null, scanJobId: gate.scanJobId || null };
        item.securityVerdict = gate.verdict; item.scanJobId = gate.scanJobId; item.scanFileSha256 = gate.fileSha256;
        return null;
      }
      // Pasted-code tools must receive the same server-side scan as uploaded files.
      // The browser cannot supply a verdict or a scan ID to bypass this check.
      const content = await toolContent(db, item, fileOwner);
      if (content.error) return { error: content.error };
      // Automatic scans run on both tool creation and edits; cap the write-heavy path per owner.
      const now = Date.now();
      const recent = (toolScanWindows.get(fileOwner) || []).filter((at) => now - at < 60 * 60_000);
      if (recent.length >= 15 && !isAdmin) return { error: 'scan_rate_limited' };
      recent.push(now);
      toolScanWindows.set(fileOwner, recent);
      const scan = await runScan(db, { ownerId: fileOwner, name: content.name, buf: content.buf, fileId: null, toolId: item.id, source: 'upload' });
      if (!['passed', 'warning'].includes(scan.verdict)) return { error: 'scan_blocked', verdict: scan.verdict, scanJobId: scan.id };
      item.securityVerdict = scan.verdict; item.scanJobId = scan.id; item.scanFileSha256 = scan.fileSha256;
      return null;
    };
    for (const item of add) {
      if (!valid(item)) continue;
      let owner = Number(item[cfg.ownerField]);
      const mayActForOtherOwner = cfg.add === 'ticket' ? isStaff : isLeadership;
      if (!Number.isInteger(owner) || (!mayActForOtherOwner && owner !== me.id)) continue;
      let audience = owner;
      if (cfg.add === 'ticket') {
        const t = (await db.query('SELECT owner_id FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_tickets', String(item.ticketId)])).rows[0];
        if (!t || (!isStaff && t.owner_id !== me.id)) continue;
        audience = t.owner_id;
      }
      if (key === 'satool_user_tools' && !isAdmin) {
        delete item.featured; // only admins can feature a tool
        if (!isLeadership && !(await app.locals.economy.publishAllowed(owner))) return res.status(429).json({ error: 'publish_limit', days: 3 });
      }
      if (key === 'event_submissions' && !isLeadership) {
        // Submission authors may provide their entry, never its review or reward fields.
        for (const field of ['status', 'rating', 'score', 'points', 'approved', 'reviewed', 'reviewedBy', 'pointsAwarded']) delete item[field];
      }
      if (key === 'satool_user_tools') {
        const g = await applyScanGate(item, owner);
        if (g) return res.status(409).json(g);
      }
      const ins = await db.query(
        `INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (key, item_id) DO NOTHING RETURNING item_id`,
        [key, String(item.id), owner, audience, JSON.stringify(item)]);
      if (ins.rows && ins.rows.length === 0) continue; // already existed
      if (key === 'satool_user_tools') await app.locals.economy.recordPublish(owner);
      await notifyShared('add', key, item, null, me, owner, audience);
      // Support AI is triggered server-side, independent of the browser UI.
      if (key === 'satool_tickets' && app.locals.triggerSupportAi) {
        Promise.resolve().then(() => app.locals.triggerSupportAi(item.id)).catch((e) => console.error('ticket AI trigger failed', e.message));
      } else if (key === 'satool_ticket_replies' && !isAdmin && owner === me.id && app.locals.triggerSupportAi) {
        Promise.resolve().then(() => app.locals.triggerSupportAi(item.ticketId)).catch((e) => console.error('ticket AI reply trigger failed', e.message));
      }
    }
    const canChange = (row) => {
      if (key === 'satool_user_tools') return isLeadership || row.owner_id === me.id;
      if (key === 'satool_tickets') return isLeadership;
      if (key === 'satool_ticket_replies' || key === 'chat_messages') return isStaff || row.owner_id === me.id;
      if (cfg.change === 'admin') return isLeadership;
      return row.owner_id === me.id;
    };
    for (const item of update) {
      if (!valid(item)) continue;
      const row = (await db.query('SELECT owner_id, data FROM shared_items WHERE key = $1 AND item_id = $2', [key, String(item.id)])).rows[0];
      if (!row || !canChange(row)) continue;
      item[cfg.ownerField] = row.owner_id; // ownership can't be transferred
      if (key === 'event_submissions' && !isLeadership) {
        // Preserve all server-owned review and reward fields on edits, just as on creation.
        const previous = safeJson(row.data, {});
        for (const field of ['status', 'rating', 'score', 'points', 'approved', 'reviewed', 'reviewedBy', 'pointsAwarded']) {
          if (Object.prototype.hasOwnProperty.call(previous, field)) item[field] = previous[field];
          else delete item[field];
        }
      }
      if (key === 'satool_user_tools' && !isAdmin) { const was = safeJson(row.data, {}); if (was.featured) item.featured = true; else delete item.featured; }
      if (key === 'satool_user_tools') {
        const g = await applyScanGate(item, row.owner_id);
        if (g) return res.status(409).json(g);
      }
      await notifyShared('update', key, item, safeJson(row.data, null), me, row.owner_id, row.owner_id);
      await db.query('UPDATE shared_items SET data = $1, updated_at = CURRENT_TIMESTAMP WHERE key = $2 AND item_id = $3', [JSON.stringify(item), key, String(item.id)]);
    }
    for (const id of remove) {
      if (!['string', 'number'].includes(typeof id)) continue;
      const row = (await db.query('SELECT owner_id FROM shared_items WHERE key = $1 AND item_id = $2', [key, String(id)])).rows[0];
      if (!row || !canChange(row)) continue;
      await db.query('DELETE FROM shared_items WHERE key = $1 AND item_id = $2', [key, String(id)]);
    }
    if (key === 'chat_messages' && add.length) {
      await db.query('DELETE FROM shared_items WHERE key = $1 AND seq <= (SELECT seq FROM shared_items WHERE key = $1 ORDER BY seq DESC LIMIT 1 OFFSET $2)', [key, cfg.max]);
    }
    res.json({ items: await visibleItems(key, me) });
  }));

  // ---- site-wide config (maintenance mode, site settings): everyone reads, only admins write ----
  const CONFIG_KEYS = ['site_settings', 'satool_uploaded_tools', 'satool_plans', 'satool_categories', 'season_tasks', 'weekly_event'];
  app.get('/api/config', wrap(async (_req, res) => {
    const { rows } = await db.query('SELECT item_id, data FROM shared_items WHERE key = $1', ['config']);
    const out = {};
    for (const r of rows) {
      // This legacy key is intentionally excluded from exports; never expose it through the public config API.
      if (r.item_id === 'weekly_event_secret') continue;
      out[r.item_id] = safeJson(r.data, null);
    }
    // priced admin tools: the code is served only through /api/builtin/code/upload:<id> to owners
    if (Array.isArray(out.satool_uploaded_tools)) {
      out.satool_uploaded_tools = out.satool_uploaded_tools.map((t) => (Number(t?.price) > 0 ? { ...t, code: undefined } : t));
    }
    res.json({ config: out });
  }));
  // the weekly event is run by staff; every other config key stays admin-only
  app.put('/api/admin/config/:name', auth, (req, res, next) => (req.params.name === 'weekly_event' ? staffLead : adminOnly)(req, res, next), wrap(async (req, res) => {
    pconfig.invalidate();
    const name = req.params.name;
    let value = req.body && req.body.value;
    if (!CONFIG_KEYS.includes(name)) return res.status(404).json({ error: 'unknown_key' });
    if (!value || typeof value !== 'object') return res.status(400).json({ error: 'invalid_request' });
    if (name === 'weekly_event') { const problems = weeklyEventProblems(value); if (problems.length) return res.status(422).json({ error: 'invalid_event', problems }); }
    const ex = (await db.query('SELECT seq, data FROM shared_items WHERE key = $1 AND item_id = $2', ['config', name])).rows[0];
    const before = ex ? safeJson(ex.data, null) : null;
    // a browser that pulled the stripped config sends priced tools without code: keep the stored code for them
    if (name === 'satool_uploaded_tools' && Array.isArray(value) && Array.isArray(before)) {
      const kept = new Map(before.map((t) => [String(t?.id), t?.code]));
      value = value.map((t) => (Number(t?.price) > 0 && !t?.code && kept.get(String(t?.id)) ? { ...t, code: kept.get(String(t.id)) } : t));
    }
    const data = JSON.stringify(value);
    if (data.length > 400_000) return res.status(413).json({ error: 'too_large' });
    // moderators run the weekly event, but its points are an economy setting: only admins may change them
    if (name === 'weekly_event' && req.user.role !== 'admin') {
      const pts = (v) => ['rewardPoints', 'participationPoints', 'submissionPoints'].map((k) => Number(v?.[k] ?? 0)).join(',');
      if (pts(value) !== pts(before)) return res.status(403).json({ error: 'admin_only' });
    }
    if (ex) await db.query('UPDATE shared_items SET data = $1, updated_at = CURRENT_TIMESTAMP WHERE key = $2 AND item_id = $3', [data, 'config', name]);
    else await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$3,$4)', ['config', name, req.user.id, data]);
    pconfig.invalidate();
    await announceConfigChange(name, before, value, req.user.id);
    res.json({ ok: true });
  }));

  // New tools, contests/tasks and maintenance changes made by the admin are announced to everyone.
  const itemTitle = (it) => String(it?.name || it?.title || it?.nameAr || it?.titleAr || '').slice(0, 80);
  const newItems = (before, after) => {
    if (!Array.isArray(after)) return [];
    const seen = new Set((Array.isArray(before) ? before : []).map((i) => String(i?.id ?? itemTitle(i))));
    return after.filter((i) => i && !seen.has(String(i.id ?? itemTitle(i))));
  };
  async function announceConfigChange(name, before, after, actorId) {
    if (name === 'weekly_event') {
      if (after && after.id && after.published !== false && (!before || before.id !== after.id || before.published === false)) {
        await notify.broadcast({ kind: 'info', title: 'حدث الأسبوع الجديد', body: String(after.title || '').slice(0, 100), link: '/contests', actorId });
      }
      return;
    }
    if (before === null) return; // first save is the admin's initial import, not news
    if (name === 'satool_uploaded_tools') {
      for (const t of newItems(before, after).slice(0, 5)) await notify.broadcast({ kind: 'success', title: 'أداة جديدة', body: itemTitle(t) || 'تمت إضافة أداة جديدة', link: '/tools', actorId });
    } else if (name === 'season_tasks') {
      for (const t of newItems(before, after).slice(0, 5)) await notify.broadcast({ kind: 'info', title: 'مسابقة / مهمة جديدة', body: itemTitle(t) || 'تمت إضافة مهمة جديدة', link: '/challenges', actorId });
    } else if (name === 'satool_plans') {
      for (const t of newItems(before, after).slice(0, 3)) await notify.broadcast({ kind: 'info', title: 'خطة اشتراك جديدة', body: itemTitle(t), link: '/pricing', actorId });
    }
  }

  // ---- one-time rewards (courses, certificates, achievements): each ref pays once per user ----
  app.post('/api/rewards/once', auth, wrap(async (req, res) => {
    const { ref } = req.body || {};
    // course completion is timed in the browser, so it cannot prove anything: course points are off
    if (typeof ref === 'string' && ref.startsWith('course:')) return res.status(403).json({ error: 'course_rewards_disabled' });
    // no other one-time reward kinds exist yet
    return res.status(400).json({ error: 'invalid_request' });
  }));

  // ---- games: draws happen on the server ----
  const rouletteCfg = async () => { const c = await pconfig.get('roulette', {}); return { enabled: c.enabled !== false, prizes: Array.isArray(c.prizes) && c.prizes.length >= 4 ? c.prizes : DEFAULT_PRIZES }; };
  app.post('/api/games/roulette', auth, wrap(async (req, res) => {
    const { enabled, prizes: PRIZES } = await rouletteCfg();
    if (!enabled) return res.status(503).json({ error: 'roulette_disabled' });
    const t = await takeDaily(req.user.id, 'roulette');
    if (!t.ok) return res.status(409).json({ error: 'already_played' });
    const index = randomInt(PRIZES.length);
    const prize = PRIZES[index];
    const points = prize > 0 ? await credit(req.user.id, prize, 'roulette') : req.user.points;
    res.json({ prize, index, points });
  }));
  app.get('/api/games/roulette', auth, wrap(async (_req, res) => { const c = await rouletteCfg(); res.json({ prizes: c.prizes, enabled: c.enabled }); }));

  // ---- transfers / gifts (20% fee goes to the treasury) ----
  const GIFT_FEE_PERCENT = 20;
  app.post('/api/points/transfer', auth, wrap(async (req, res) => {
    const to = Number(req.body?.toUserId);
    const amount = Number(req.body?.amount);
    if (!Number.isInteger(to) || !Number.isInteger(amount) || amount < 1 || amount > 1_000_000) return res.status(400).json({ error: 'invalid_request' });
    if (to === req.user.id) return res.status(400).json({ error: 'self_transfer' });
    const target = (await db.query('SELECT id FROM users WHERE id = $1', [to])).rows[0];
    if (!target) return res.status(404).json({ error: 'not_found' });
    const received = Math.floor((amount * (100 - GIFT_FEE_PERCENT)) / 100);
    const fee = amount - received;
    const mine = await credit(req.user.id, -amount, `gift to #${to}`);
    if (mine === undefined) return res.status(400).json({ error: 'insufficient_points' });
    await credit(to, received, `gift from #${req.user.id}`, req.user.id);
    await db.query('UPDATE treasury SET balance = balance + $1 WHERE id = 1', [fee]);
    res.json({ points: mine, received, fee });
  }));

  // plan gifts: sender pays, recipient's client applies the plan from its inbox
  app.post('/api/gifts', auth, wrap(async (req, res) => {
    const { toUsername, kind, value, cost } = req.body || {};
    if (kind !== 'plan' || typeof value !== 'string' || !value || value.length > 60 || typeof toUsername !== 'string' || !isInt(cost) || cost < 0) return res.status(400).json({ error: 'invalid_request' });
    const target = (await db.query('SELECT id FROM users WHERE username_lower = $1', [toUsername.toLowerCase()])).rows[0];
    if (!target) return res.status(404).json({ error: 'not_found' });
    if (target.id === req.user.id) return res.status(400).json({ error: 'self_transfer' });
    let points = req.user.points;
    if (cost > 0) {
      points = await credit(req.user.id, -cost, `gift ${kind} to #${target.id}`);
      if (points === undefined) return res.status(400).json({ error: 'insufficient_points' });
    }
    await db.query('INSERT INTO gifts (from_id, to_id, kind, value) VALUES ($1,$2,$3,$4)', [req.user.id, target.id, kind, value]);
    res.json({ points });
  }));
  app.get('/api/gifts/inbox', auth, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT id, kind, value FROM gifts WHERE to_id = $1 AND delivered = 0 ORDER BY id', [req.user.id]);
    res.json({ gifts: rows });
  }));
  app.post('/api/gifts/:id/ack', auth, wrap(async (req, res) => {
    if (!Number.isInteger(Number(req.params.id))) return res.status(400).json({ error: 'invalid_id' });
    await db.query('UPDATE gifts SET delivered = 1 WHERE id = $1 AND to_id = $2', [Number(req.params.id), req.user.id]);
    res.json({ ok: true });
  }));

  // ---- recharge codes: created by admins, redeemed once ----
  app.post('/api/recharge/redeem', auth, wrap(async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return res.status(400).json({ error: 'invalid_code' });
    const now = new Date().toISOString();
    // a code naming an unknown or free plan is refused before it is consumed
    const pre = (await db.query('SELECT plan FROM recharge_codes WHERE code = $1 AND used_by IS NULL AND expires_at > $2', [code, now])).rows[0];
    if (!pre) return res.status(400).json({ error: 'invalid_code' });
    if (pre.plan && (!PLANS[pre.plan] || pre.plan === 'free')) return res.status(400).json({ error: 'invalid_code' });
    const { rows } = await db.query(
      'UPDATE recharge_codes SET used_by = $1, used_at = $2 WHERE code = $3 AND used_by IS NULL AND expires_at > $4 RETURNING points, plan',
      [req.user.id, now, code, now]);
    if (!rows[0]) return res.status(400).json({ error: 'invalid_code' });
    const points = rows[0].points > 0 ? await credit(req.user.id, rows[0].points, `code ${code}`) : req.user.points;
    let expiresAt = null;
    if (rows[0].plan) expiresAt = await app.locals.economy.grantPlan(req.user.id, rows[0].plan);
    res.json({ points, added: rows[0].points, plan: rows[0].plan || null, expiresAt });
  }));
  app.get('/api/admin/codes', auth, adminOnly, wrap(async (_req, res) => {
    const { rows } = await db.query('SELECT * FROM recharge_codes ORDER BY created_at DESC LIMIT 1000');
    res.json({ codes: rows.map((r) => ({ code: r.code, points: r.points, planName: r.plan || undefined, expiresAt: r.expires_at, used: r.used_by != null, usedBy: r.used_by, usedAt: r.used_at, createdAt: r.created_at })) });
  }));
  app.post('/api/admin/codes', auth, adminOnly, wrap(async (req, res) => {
    const { code, points, plan, expiresInHours } = req.body || {};
    const c = (typeof code === 'string' && code.trim() ? code.trim() : randomBytes(5).toString('hex')).toUpperCase();
    if (!/^[A-Z0-9_-]{3,40}$/.test(c) || !isInt(points) || points < 0 || points > 1_000_000 || !isInt(expiresInHours) || expiresInHours < 1 || expiresInHours > 24 * 365) return res.status(400).json({ error: 'invalid_request' });
    try {
      await db.query('INSERT INTO recharge_codes (code, points, plan, expires_at, created_at) VALUES ($1,$2,$3,$4,$5)',
        [c, points, typeof plan === 'string' && plan ? plan.slice(0, 60) : null, new Date(Date.now() + expiresInHours * 3600_000).toISOString(), new Date().toISOString()]);
    } catch (e) {
      if (/unique|duplicate/i.test(String(e.message))) return res.status(409).json({ error: 'already_exists' });
      throw e;
    }
    res.status(201).json({ code: c });
  }));
  app.delete('/api/admin/codes/:code', auth, adminOnly, wrap(async (req, res) => {
    await db.query('DELETE FROM recharge_codes WHERE code = $1', [String(req.params.code).toUpperCase()]);
    res.json({ ok: true });
  }));

  // ---- treasury (admin moves points between own balance and the treasury) ----
  app.get('/api/admin/treasury', auth, adminOnly, wrap(async (_req, res) => {
    res.json({ balance: (await db.query('SELECT balance FROM treasury WHERE id = 1')).rows[0].balance });
  }));
  app.post('/api/admin/treasury', auth, adminOnly, wrap(async (req, res) => {
    const delta = Number(req.body?.delta);
    if (!isInt(delta) || delta === 0) return res.status(400).json({ error: 'invalid_request' });
    // delta > 0: admin -> treasury; delta < 0: treasury -> admin
    if (delta > 0) {
      const mine = await credit(req.user.id, -delta, 'to treasury');
      if (mine === undefined) return res.status(400).json({ error: 'insufficient_points' });
      await db.query('UPDATE treasury SET balance = balance + $1 WHERE id = 1', [delta]);
      return res.json({ points: mine, balance: (await db.query('SELECT balance FROM treasury WHERE id = 1')).rows[0].balance });
    }
    const t = await db.query('UPDATE treasury SET balance = balance + $1 WHERE id = 1 AND balance + $1 >= 0 RETURNING balance', [delta]);
    if (!t.rows[0]) return res.status(400).json({ error: 'insufficient_treasury' });
    const mine = await credit(req.user.id, -delta, 'from treasury');
    res.json({ points: mine, balance: t.rows[0].balance });
  }));

  app.use((_req, res) => res.status(404).json({ error: 'not_found' }));
  // last resort: never leak a stack trace or framework error page (bad JSON, oversized body, ...)
  app.use((err, _req, res, _next) => {
    if (res.headersSent) return;
    const status = Number(err?.status || err?.statusCode) || 500;
    if (status >= 500) console.error(err);
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: status === 413 ? 'too_large' : status < 500 ? 'invalid_request' : 'server_error' });
  });
  return app;
}

// Create the first admin from env when no admin exists yet.
export async function ensureAdmin(db, { username, password, reset = false }, rounds = 10) {
  if (!username || !password) return 'skipped';
  const has = await db.query(`SELECT id, username FROM users WHERE role = 'admin' ORDER BY id LIMIT 1`);
  if (has.rows[0] && reset) {
    // one-time recovery: set a new password for the first admin (turn ADMIN_RESET off afterwards)
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(password, rounds), has.rows[0].id]);
    return `reset:${has.rows[0].username}`;
  }
  if (has.rows[0]) return 'exists';
  const taken = await db.query('SELECT id FROM users WHERE username_lower = $1', [username.toLowerCase()]);
  if (taken.rows[0]) { await db.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [taken.rows[0].id]); return 'promoted'; }
  await db.query(
    `INSERT INTO users (username, username_lower, display_name, password_hash, role, points) VALUES ($1,$2,$3,$4,'admin',0)`,
    [username, username.toLowerCase(), username, await bcrypt.hash(password, rounds)]);
  return 'created';
}
