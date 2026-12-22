// Regression tests for the 2026-12-22 hardening pass: email change, password reset, registration mail.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT').replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

// One database, one server. mailOk=false makes the mail provider refuse every message.
// Every message sent is recorded so a test can read the code or the reset link from it.
async function world({ mailOk = true } = {}) {
  const db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const sent = [];
  const app = createApp({
    db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000,
    authEnv: { BREVO_API_KEY: 'test-key', MAIL_FROM: 'noreply@t.example' },
    fetchImpl: async (_url, options) => {
      if (!mailOk) return { ok: false, status: 503, json: async () => ({}) };
      const body = JSON.parse(options.body);
      sent.push({ to: body.to[0].email, html: body.htmlContent });
      return { ok: true, json: async () => ({}) };
    },
  });
  const srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  srv.unref(); // a failing assertion must not keep the test run alive
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  const codeFor = (to) => sent.filter((m) => m.to === to).at(-1)?.html.match(/letter-spacing:6px">(\d{6})<\/p>/)?.[1];
  const close = () => { srv.closeAllConnections?.(); srv.close(); };
  return { db, sent, call, codeFor, close, base };
}

const PW = 'longpassword1';

test('email change: the new address is not adopted until its code is confirmed', async () => {
  const w = await world();
  try {
    assert.equal((await w.call('POST', '/api/auth/register', { username: 'pending_user', email: 'old@t.example', password: PW })).status, 201);
    assert.equal((await w.call('POST', '/api/auth/verify-email', { email: 'old@t.example', code: w.codeFor('old@t.example') })).status, 200);
    const token = (await w.call('POST', '/api/auth/login', { username: 'pending_user', password: PW })).body.token;

    const changed = await w.call('PATCH', '/api/auth/profile', { email: 'new@t.example', currentPassword: PW }, token);
    assert.equal(changed.status, 200);
    assert.equal(changed.body.emailVerificationRequired, true);

    // while pending: the account still has the old address; the new one cannot sign in
    const row = (await w.db.query('SELECT email FROM users WHERE username_lower = $1', ['pending_user'])).rows[0];
    assert.equal(row.email, 'old@t.example');
    assert.equal((await w.call('POST', '/api/auth/login', { username: 'new@t.example', password: PW })).status, 401);

    // the code was sent to the new address: confirming it through the old address must fail
    const code = w.codeFor('new@t.example');
    assert.ok(code, 'code is sent to the new address');
    assert.equal((await w.call('POST', '/api/auth/verify-email', { email: 'old@t.example', code })).status, 400);
    const wrong = code === '111111' ? '222222' : '111111';
    assert.equal((await w.call('POST', '/api/auth/verify-email', { email: 'new@t.example', code: wrong })).status, 400);

    // the right code on the new address completes the change and issues a session
    const ok = await w.call('POST', '/api/auth/verify-email', { email: 'new@t.example', code });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.email, 'new@t.example');
    assert.equal((await w.call('POST', '/api/auth/login', { username: 'old@t.example', password: PW })).status, 401);
    assert.equal((await w.call('POST', '/api/auth/login', { username: 'new@t.example', password: PW })).status, 200);
    // single use
    assert.equal((await w.call('POST', '/api/auth/verify-email', { email: 'new@t.example', code })).status, 400);
  } finally { w.close(); }
});

test('email change: when the mail cannot be sent the account keeps its current address', async () => {
  const w = await world();
  try {
    assert.equal((await w.call('POST', '/api/auth/register', { username: 'mailfail_user', email: 'keep@t.example', password: PW })).status, 201);
    assert.equal((await w.call('POST', '/api/auth/verify-email', { email: 'keep@t.example', code: w.codeFor('keep@t.example') })).status, 200);
    const token = (await w.call('POST', '/api/auth/login', { username: 'mailfail_user', password: PW })).body.token;

    // the provider now refuses every message
    // same database, failing provider: build the app again on top of the existing rows
    const app = createApp({
      db: w.db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000,
      authEnv: { BREVO_API_KEY: 'test-key', MAIL_FROM: 'noreply@t.example' },
      fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    });
    const srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
    srv.unref();
    try {
      const r = await fetch(`http://127.0.0.1:${srv.address().port}/api/auth/profile`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ email: 'bad@t.example', currentPassword: PW }) });
      assert.equal(r.status, 503);
    } finally { srv.close(); }

    const row = (await w.db.query('SELECT email FROM users WHERE username_lower = $1', ['mailfail_user'])).rows[0];
    assert.equal(row.email, 'keep@t.example');
    assert.equal((await w.call('POST', '/api/auth/login', { username: 'keep@t.example', password: PW })).status, 200);
  } finally { w.close(); }
});

test('password reset: a link is consumed once, even when five requests race', async () => {
  const w = await world();
  try {
    await w.call('POST', '/api/auth/register', { username: 'reset_user', email: 'reset@t.example', password: PW });
    await w.call('POST', '/api/auth/verify-email', { email: 'reset@t.example', code: w.codeFor('reset@t.example') });
    const oldToken = (await w.call('POST', '/api/auth/login', { username: 'reset_user', password: PW })).body.token;

    assert.equal((await w.call('POST', '/api/auth/forgot', { email: 'reset@t.example' })).status, 200);
    const link = w.sent.at(-1).html.match(/reset-password\?token=([a-f0-9]+)/)?.[1];
    assert.ok(link, 'reset link is mailed');

    const results = await Promise.all(Array.from({ length: 5 }, () => w.call('POST', '/api/auth/reset', { token: link, password: 'brandnewpass1' })));
    assert.equal(results.filter((r) => r.status === 200).length, 1, 'exactly one request may consume the token');
    assert.equal((await w.call('POST', '/api/auth/reset', { token: link, password: 'anotherpass2' })).status, 400);

    // the old session is closed and the new password works
    assert.equal((await w.call('GET', '/api/auth/me', null, oldToken)).status, 401);
    assert.equal((await w.call('POST', '/api/auth/login', { username: 'reset_user', password: 'brandnewpass1' })).status, 200);
  } finally { w.close(); }
});

test('password reset: an expired link is rejected and leaves the password unchanged', async () => {
  const w = await world();
  try {
    await w.call('POST', '/api/auth/register', { username: 'expired_user', email: 'expired@t.example', password: PW });
    await w.call('POST', '/api/auth/verify-email', { email: 'expired@t.example', code: w.codeFor('expired@t.example') });
    await w.call('POST', '/api/auth/forgot', { email: 'expired@t.example' });
    const link = w.sent.at(-1).html.match(/reset-password\?token=([a-f0-9]+)/)[1];
    await w.db.query("UPDATE password_resets SET expires_at = '2000-01-01T00:00:00.000Z'");
    assert.equal((await w.call('POST', '/api/auth/reset', { token: link, password: 'brandnewpass1' })).status, 400);
    assert.equal((await w.call('POST', '/api/auth/login', { username: 'expired_user', password: PW })).status, 200);
  } finally { w.close(); }
});

test('registration: when the verification mail cannot be sent, no account is activated', async () => {
  const w = await world({ mailOk: false });
  try {
    const r = await w.call('POST', '/api/auth/register', { username: 'nomail_user', email: 'nomail@t.example', password: PW });
    assert.equal(r.status, 503);
    assert.equal(r.body.error, 'email_verification_unavailable');
    assert.equal(r.body.token, undefined);
    const row = (await w.db.query('SELECT email_verified FROM users WHERE username_lower = $1', ['nomail_user'])).rows[0];
    assert.equal(row.email_verified, 0);
    // an unverified account cannot sign in
    assert.equal((await w.call('POST', '/api/auth/login', { username: 'nomail_user', password: PW })).status, 403);
  } finally { w.close(); }
});
