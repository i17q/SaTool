// Email password reset (Brevo) and Google/GitHub sign-in. Every feature is switched on only
// when its environment variables exist, so a missing key never breaks normal login.
import { randomBytes, createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sha = (s) => createHash('sha256').update(s).digest('hex');

export function mountAuthExtras(app, { db, wrap, issue, publicUser, jwtSecret, fetchImpl, bcryptRounds, env = process.env }) {
  const appUrl = (env.APP_URL || 'https://satool.onrender.com').replace(/\/$/, '');
  const apiUrl = (env.API_URL || 'https://satool-api.onrender.com').replace(/\/$/, '');
  const mailOn = Boolean(env.BREVO_API_KEY && env.MAIL_FROM);
  const providers = {
    google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
  };

  app.get('/api/auth/providers', (_req, res) => res.json({ ...providers, email: mailOn }));

  // ---- password reset by email ----
  const forgotHits = new Map();
  // Per-account cooldown complements the per-IP throttle, preventing distributed email bombing
  // and repeated invalidation of a victim's newest reset link.
  const forgotAccountHits = new Map();
  app.post('/api/auth/forgot', wrap(async (req, res) => {
    if (!mailOn) return res.status(503).json({ error: 'mail_unavailable' });
    const now = Date.now();
    const hits = (forgotHits.get(req.ip) || []).filter((t) => now - t < 3_600_000);
    if (hits.length >= 5) return res.status(429).json({ error: 'rate_limited' });
    hits.push(now); forgotHits.set(req.ip, hits);
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'invalid_email' });
    const { rows } = await db.query('SELECT id, username FROM users WHERE LOWER(email) = $1', [email]);
    if (rows[0]) {
      const previous = (await db.query('SELECT expires_at FROM password_resets WHERE user_id = $1 ORDER BY expires_at DESC LIMIT 1', [rows[0].id])).rows[0];
      const previousIssuedAt = previous ? new Date(previous.expires_at).getTime() - 3_600_000 : 0;
      const accountLast = forgotAccountHits.get(rows[0].id) || 0;
      const dbCooldown = Number.isFinite(previousIssuedAt) && previousIssuedAt > 0 && now - previousIssuedAt < 5 * 60_000;
      if (dbCooldown || now - accountLast < 5 * 60_000) return res.json({ ok: true });
      forgotAccountHits.set(rows[0].id, now);
      if (forgotAccountHits.size > 5000) {
        for (const [id, at] of forgotAccountHits) if (now - at > 60 * 60_000) forgotAccountHits.delete(id);
      }
      const token = randomBytes(32).toString('hex');
      await db.query('DELETE FROM password_resets WHERE user_id = $1', [rows[0].id]);
      await db.query('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1,$2,$3)',
        [sha(token), rows[0].id, new Date(now + 3_600_000).toISOString()]);
      const link = `${appUrl}/reset-password?token=${token}`;
      try {
        const r = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            sender: { email: env.MAIL_FROM, name: 'SaTool' },
            to: [{ email }],
            subject: 'استعادة كلمة المرور - SaTool',
            htmlContent: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>مرحباً ${rows[0].username}،</p><p>اضغط الرابط التالي لتعيين كلمة مرور جديدة (صالح لمدة ساعة):</p><p><a href="${link}">${link}</a></p><p>إذا لم تطلب ذلك فتجاهل هذه الرسالة.</p></div>`,
          }),
        });
        if (!r.ok) console.error('brevo send failed', r.status);
      } catch (e) { console.error('brevo send error', e.message); }
    }
    // same answer whether or not the email exists
    res.json({ ok: true });
  }));

  const resetHits = new Map();
  app.post('/api/auth/reset', wrap(async (req, res) => {
    const t0 = Date.now();
    const rh = (resetHits.get(req.ip) || []).filter((t) => t0 - t < 3_600_000);
    if (rh.length >= 20) return res.status(429).json({ error: 'rate_limited' });
    rh.push(t0); resetHits.set(req.ip, rh);
    const { token, password } = req.body || {};
    if (typeof token !== 'string' || token.length < 20) return res.status(400).json({ error: 'invalid_token' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) return res.status(400).json({ error: 'weak_password' });
    // Claim the token atomically: two concurrent requests with the same token cannot both succeed.
    const claimed = (await db.query('DELETE FROM password_resets WHERE token_hash = $1 RETURNING user_id, expires_at', [sha(token)])).rows[0];
    if (!claimed || new Date(claimed.expires_at).getTime() < Date.now()) return res.status(400).json({ error: 'invalid_token' });
    const hash = await bcrypt.hash(password, bcryptRounds);
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, claimed.user_id]);
    // every other reset link for this account and every open session is closed
    await db.query('DELETE FROM password_resets WHERE user_id = $1', [claimed.user_id]);
    await db.query('DELETE FROM user_sessions WHERE user_id = $1', [claimed.user_id]);
    res.json({ ok: true });
  }));

  // ---- Google / GitHub ----
  const fail = (res, code) => res.redirect(`${appUrl}/login?oauth_error=${encodeURIComponent(code)}`);
  const form = (o) => new URLSearchParams(o).toString();
  const json = async (r) => r.json().catch(() => ({}));
  const stateCookie = 'satool_oauth_state';
  const cookieValue = (header, name) => String(header || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(name + '='))?.slice(name.length + 1) || '';

  app.get('/api/auth/oauth/:provider/start', (req, res) => {
    const p = req.params.provider;
    if (!providers[p]) return fail(res, 'provider_disabled');
    const state = jwt.sign({ p, n: randomBytes(16).toString('hex') }, jwtSecret, { expiresIn: '10m' });
    const callbackPath = `/api/auth/oauth/${p}/callback`;
    // SameSite=Lax sends this HttpOnly cookie on the provider's top-level GET callback.
    res.cookie(stateCookie, state, { httpOnly: true, secure: true, sameSite: 'lax', path: callbackPath, maxAge: 10 * 60 * 1000 });
    const redirect_uri = `${apiUrl}${callbackPath}`;
    const url = p === 'google'
      ? `https://accounts.google.com/o/oauth2/v2/auth?${form({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' })}`
      : `https://github.com/login/oauth/authorize?${form({ client_id: env.GITHUB_CLIENT_ID, redirect_uri, scope: 'read:user user:email', state })}`;
    res.redirect(url);
  });

  async function fetchProfile(p, code) {
    const redirect_uri = `${apiUrl}/api/auth/oauth/${p}/callback`;
    if (p === 'google') {
      const t = await json(await fetchImpl('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri, grant_type: 'authorization_code' }),
      }));
      if (!t.access_token) return null;
      const u = await json(await fetchImpl('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${t.access_token}` } }));
      if (!u.email || u.email_verified !== true) return null;
      return { email: u.email.toLowerCase(), name: u.name || u.email.split('@')[0], handle: u.email.split('@')[0] };
    }
    const t = await json(await fetchImpl('https://github.com/login/oauth/access_token', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ code, client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, redirect_uri }),
    }));
    if (!t.access_token) return null;
    const h = { Authorization: `Bearer ${t.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'satool' };
    const u = await json(await fetchImpl('https://api.github.com/user', { headers: h }));
    const emails = await json(await fetchImpl('https://api.github.com/user/emails', { headers: h }));
    const best = Array.isArray(emails) ? (emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified)) : null;
    if (!best) return null;
    return { email: best.email.toLowerCase(), name: u.name || u.login || best.email.split('@')[0], handle: u.login || best.email.split('@')[0] };
  }

  app.get('/api/auth/oauth/:provider/callback', wrap(async (req, res) => {
    const p = req.params.provider;
    if (!providers[p]) return fail(res, 'provider_disabled');
    const { code, state } = req.query;
    const callbackPath = `/api/auth/oauth/${p}/callback`;
    const cookieState = cookieValue(req.headers.cookie, stateCookie);
    res.clearCookie(stateCookie, { httpOnly: true, secure: true, sameSite: 'lax', path: callbackPath });
    try {
      if (!cookieState || cookieState !== String(state || '')) throw new Error('state_mismatch');
      const s = jwt.verify(String(state || ''), jwtSecret, { algorithms: ['HS256'] });
      if (s.p !== p || typeof s.n !== 'string' || s.n.length < 16) throw new Error('state');
    } catch { return fail(res, 'bad_state'); }
    if (typeof code !== 'string' || !code) return fail(res, 'cancelled');
    let prof;
    try { prof = await fetchProfile(p, code); } catch (e) { console.error('oauth error', e.message); return fail(res, 'oauth_failed'); }
    if (!prof) return fail(res, 'email_not_verified');

    let { rows } = await db.query('SELECT * FROM users WHERE LOWER(email) = $1', [prof.email]);
    let user = rows[0];
    if (user && user.banned) return fail(res, 'banned');
    // an unverified local account must not receive a provider login for the same address (account takeover)
    if (user && Number(user.email_verified) === 0) return fail(res, 'email_not_verified');
    if (user && ['admin', 'super_admin'].includes(user.role)) return fail(res, 'admin_use_password');
    if (user) { const f2 = (await db.query('SELECT enabled FROM user_2fa WHERE user_id = $1', [user.id])).rows[0]; if (f2 && f2.enabled) return fail(res, 'use_password_2fa'); }
    if (!user) {
      const base = (prof.handle.replace(/[^\p{L}\p{N}_.-]/gu, '').slice(0, 24) || 'user').padEnd(3, '0');
      let name = base;
      for (let i = 0; i < 6; i++) {
        const taken = await db.query('SELECT 1 FROM users WHERE username_lower = $1', [name.toLowerCase()]);
        if (!taken.rows[0]) break;
        name = `${base}${randomBytes(2).toString('hex')}`;
      }
      const hash = await bcrypt.hash(randomBytes(24).toString('hex'), bcryptRounds);
      try {
        const ins = await db.query(
          `INSERT INTO users (username, username_lower, email, display_name, password_hash, points, specializations)
           VALUES ($1,$2,$3,$4,$5,100,'[]') RETURNING *`,
          [name, name.toLowerCase(), prof.email, String(prof.name).slice(0, 60), hash]);
        user = ins.rows[0];
      } catch { return fail(res, 'already_exists'); }
    }
    res.redirect(`${appUrl}/auth-callback#token=${await issue(user, req)}`);
  }));
}
