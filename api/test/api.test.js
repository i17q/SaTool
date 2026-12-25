import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

// Minimal Postgres->SQLite shim so the routes can be exercised without a Postgres server.
function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql
    .replace(/\$(\d+)/g, '?$1')
    .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return {
    async query(sql, params = []) {
      const q = tr(sql);
      const st = s.prepare(q);
      if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) };
      st.run(...params); return { rows: [] };
    },
  };
}

let base, server, db;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: ['https://ok.example'], bcryptRounds: 4, registerLimitPerHour: 1000,
    geminiKey: 'fake-key',
    fetchImpl: async (_u, o) => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'echo:' + JSON.parse(o.body).contents[0].parts[0].text.slice(-4) }] } }] }) }) });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

let alice, bob, boss;

test('register validates and creates user with server-set role/points', async () => {
  assert.equal((await call('POST', '/api/auth/register', { username: 'ab', email: `${'ab'}@t.example`, password: 'longenough1' })).status, 400);
  assert.equal((await call('POST', '/api/auth/register', { username: 'alice', email: `${'alice'}@t.example`, password: 'short' })).status, 400);
  assert.equal((await call('POST', '/api/auth/register', { username: 'Admin', email: `${'Admin'}@t.example`, password: 'longenough1' })).status, 400);
  const r = await call('POST', '/api/auth/register', { username: 'alice', password: 'longenough1', role: 'admin', points: 99999, email: 'a@x.io' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, 'user');
  assert.equal(r.body.user.points, 100);
  assert.equal(r.body.user.password_hash, undefined);
  alice = r.body;
  bob = (await call('POST', '/api/auth/register', { username: 'bob', email: `${'bob'}@t.example`, password: 'longenough2' })).body;
  assert.equal((await call('POST', '/api/auth/register', { username: 'ALICE', email: `${'ALICE'}@t.example`, password: 'longenough1' })).status, 409);
  assert.equal((await call('POST', '/api/auth/register', { username: 'carol', password: 'longenough1', email: 'a@x.io' })).status, 409);
});

test('login works, rejects bad passwords, throttles', async () => {
  const ok = await call('POST', '/api/auth/login', { username: 'Alice', email: `${'Alice'}@t.example`, password: 'longenough1' });
  assert.equal(ok.status, 200);
  boss = (await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).body;
  assert.equal(boss.user.role, 'admin');
  for (let i = 0; i < 8; i++) assert.equal((await call('POST', '/api/auth/login', { username: 'bob', email: `${'bob'}@t.example`, password: 'nope' })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { username: 'bob', email: `${'bob'}@t.example`, password: 'longenough2' })).status, 429);
});

test('me requires a valid token', async () => {
  assert.equal((await call('GET', '/api/auth/me')).status, 401);
  assert.equal((await call('GET', '/api/auth/me', null, alice.token + 'x')).status, 401);
  assert.equal((await call('GET', '/api/auth/me', null, alice.token)).body.user.username, 'alice');
});

test('per-user data store isolates users and blocks protected keys', async () => {
  assert.equal((await call('PUT', '/api/data/notes', { value: 'hello' }, alice.token)).status, 200);
  assert.equal((await call('PUT', '/api/data/user_points_1', { value: '999999' }, alice.token)).status, 400);
  assert.equal((await call('PUT', '/api/data/app_user', { value: '{}' }, alice.token)).status, 400);
  assert.equal((await call('PUT', '/api/data/bad key', { value: 'x' }, alice.token)).status, 400);
  assert.equal((await call('PUT', '/api/data/n', { value: 5 }, alice.token)).status, 400);
  assert.deepEqual((await call('GET', '/api/data', null, alice.token)).body.data, { notes: 'hello' });
  assert.deepEqual((await call('GET', '/api/data', null, bob.token)).body.data, {});
  await call('DELETE', '/api/data/notes', null, alice.token);
  assert.deepEqual((await call('GET', '/api/data', null, alice.token)).body.data, {});
});

test('points: clients cannot award themselves points, and spending respects the floor', async () => {
  assert.equal((await call('POST', '/api/points/delta', { delta: 1.5 }, alice.token)).status, 400);
  assert.equal((await call('POST', '/api/points/delta', { delta: 50, reason: 'quiz' }, alice.token)).status, 403);
  assert.equal((await call('POST', '/api/points/delta', { delta: 500 }, bob.token)).status, 403);
  assert.equal((await call('POST', '/api/points/delta', { delta: -1000 }, alice.token)).status, 400);
  assert.equal((await call('POST', '/api/points/delta', { delta: -50 }, alice.token)).body.points, 50);
  const me = await call('GET', '/api/auth/me', undefined, alice.token);
  assert.equal(me.body.user.points, 50);
});

test('admin endpoints are admin-only', async () => {
  assert.equal((await call('GET', '/api/admin/users', null, alice.token)).status, 403);
  assert.equal((await call('PATCH', `/api/admin/users/${alice.user.id}`, { role: 'admin' }, alice.token)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${alice.user.id}/points`, { delta: 1000 }, alice.token)).status, 403);
  const list = await call('GET', '/api/admin/users', null, boss.token);
  assert.equal(list.status, 200);
  assert.ok(list.body.users.length >= 3);
});

test('admin can manage users; last admin is protected; role change applies immediately', async () => {
  const p = await call('PATCH', `/api/admin/users/${alice.user.id}`, { role: 'admin' }, boss.token);
  assert.equal(p.body.user.role, 'admin');
  assert.equal((await call('GET', '/api/admin/users', null, alice.token)).status, 401);
  alice.token = (await call('POST', '/api/auth/login', { username: 'alice', password: 'longenough1' })).body.token;
  assert.equal((await call('GET', '/api/admin/users', null, alice.token)).status, 200);
  assert.equal((await call('PATCH', `/api/admin/users/${alice.user.id}`, { role: 'user' }, boss.token)).status, 200);
  assert.equal((await call('GET', '/api/admin/users', null, alice.token)).status, 401);
  alice.token = (await call('POST', '/api/auth/login', { username: 'alice', password: 'longenough1' })).body.token;
  assert.equal((await call('GET', '/api/admin/users', null, alice.token)).status, 403);
  assert.equal((await call('PATCH', `/api/admin/users/${boss.user.id}`, { role: 'user' }, boss.token)).status, 400);
  assert.equal((await call('POST', `/api/admin/users/${alice.user.id}/points`, { delta: 25, reason: 'gift' }, boss.token)).body.points, 75);
  assert.equal((await call('DELETE', `/api/admin/users/${boss.user.id}`, null, boss.token)).status, 400);
  assert.equal((await call('DELETE', `/api/admin/users/${bob.user.id}`, null, boss.token)).status, 200);
  assert.equal((await call('GET', '/api/auth/me', null, bob.token)).status, 401);
});

test('public directory hides emails; password change works', async () => {
  const d = await call('GET', '/api/users', null, alice.token);
  assert.ok(d.body.users.every((u) => u.email === undefined && u.password_hash === undefined));
  assert.equal((await call('PATCH', '/api/auth/profile', { displayName: '  ' }, alice.token)).status, 400);
  assert.equal((await call('PATCH', '/api/auth/profile', { displayName: 'Alice Q' }, alice.token)).body.displayName, 'Alice Q');
  assert.equal((await call('GET', '/api/auth/me', null, alice.token)).body.user.displayName, 'Alice Q');
  assert.equal((await call('POST', '/api/auth/change-password', { currentPassword: 'wrong', newPassword: 'newlongpass1' }, alice.token)).status, 401);
  assert.equal((await call('POST', '/api/auth/change-password', { currentPassword: 'longenough1', newPassword: 'newlongpass1' }, alice.token)).status, 200);
  assert.equal((await call('GET', '/api/auth/me', undefined, alice.token)).status, 401); // old session revoked after password change
  assert.equal((await call('POST', '/api/auth/login', { username: 'alice', email: `${'alice'}@t.example`, password: 'newlongpass1' })).status, 200);
});

test('email change sends a verification code and revokes the previous session', async () => {
  const created = await call('POST', '/api/auth/register', { username: 'emailchange', email: 'old-email@t.example', password: 'longpassword1' });
  assert.equal(created.status, 201);
  let emailHtml = '';
  const app = createApp({
    db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4,
    authEnv: { BREVO_API_KEY: 'test-key', MAIL_FROM: 'noreply@t.example' },
    fetchImpl: async (_url, options) => {
      emailHtml = JSON.parse(options.body).htmlContent;
      return { ok: true, json: async () => ({}) };
    },
  });
  const srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const request = async (method, path, body, token) => {
    const r = await fetch(b + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  try {
    const changed = await request('PATCH', '/api/auth/profile', { email: 'new-email@t.example', currentPassword: 'longpassword1' }, created.body.token);
    assert.equal(changed.status, 200);
    assert.equal(changed.body.emailVerificationRequired, true);
    assert.equal((await request('GET', '/api/auth/me', null, created.body.token)).status, 401);
    const code = emailHtml.match(/letter-spacing:6px">(\d{6})<\/p>/)?.[1];
    assert.ok(code, 'verification code should be sent');
    const verified = await request('POST', '/api/auth/verify-email', { email: 'new-email@t.example', code });
    assert.equal(verified.status, 200);
    assert.equal(verified.body.user.email, 'new-email@t.example');
    assert.equal(verified.body.user.emailVerified, true);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('avatar delivery respects private and members profile visibility', async () => {
  const owner = await call('POST', '/api/auth/register', { username: 'avatarowner', email: 'avatarowner@t.example', password: 'longpassword1' });
  const viewer = await call('POST', '/api/auth/register', { username: 'avatarviewer', email: 'avatarviewer@t.example', password: 'longpassword1' });
  const id = owner.body.user.id;
  await db.query('INSERT INTO user_avatars (user_id, mime, data) VALUES ($1,$2,$3) ON CONFLICT (user_id) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data', [id, 'image/png', Buffer.from('test-image').toString('base64')]);
  const image = async (token) => {
    const r = await fetch(base + `/api/avatar/${id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    await r.arrayBuffer();
    return r.status;
  };
  await call('PATCH', '/api/profile/settings', { privacy: 'private' }, owner.body.token);
  assert.equal(await image(null), 404);
  assert.equal(await image(viewer.body.token), 404);
  assert.equal(await image(owner.body.token), 200);
  assert.equal(await image(boss.token), 200);
  await call('PATCH', '/api/profile/settings', { privacy: 'members' }, owner.body.token);
  assert.equal(await image(null), 404);
  assert.equal(await image(viewer.body.token), 200);
  await call('PATCH', '/api/profile/settings', { privacy: 'public' }, owner.body.token);
  assert.equal(await image(null), 200);
});

test('public config never exposes the legacy weekly event secret', async () => {
  await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING', ['config', 'weekly_event_secret', 0, 0, JSON.stringify('test-secret')]);
  const r = await call('GET', '/api/config');
  assert.equal(r.status, 200);
  assert.equal(r.body.config.weekly_event_secret, undefined);
});

test('CORS only allows listed origins; ensureAdmin does not overwrite', async () => {
  const ok = await fetch(base + '/healthz', { headers: { Origin: 'https://ok.example' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://ok.example');
  const bad = await fetch(base + '/healthz', { headers: { Origin: 'https://evil.example' } });
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
  assert.equal(await ensureAdmin(db, { username: 'x', email: `${'x'}@t.example`, password: 'y' }, 4), 'exists');
});

test('ai proxy requires login and validates input', async () => {
  const u = (await call('POST', '/api/auth/register', { username: 'aiuser', email: `${'aiuser'}@t.example`, password: 'longenough1' })).body;
  assert.equal((await call('POST', '/api/ai/ask', { question: 'hi' })).status, 401);
  assert.equal((await call('POST', '/api/ai/ask', { question: '' }, u.token)).status, 400);
  const ok = await call('POST', '/api/ai/ask', { question: 'ping' }, u.token);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.answer, 'echo:ping');
});

test('register is throttled per IP', async () => {
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 2 });
  const srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const post = (n) => fetch(`http://127.0.0.1:${srv.address().port}/api/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: n, email: `${n}@t.example`, password: 'longenough1' }) }).then((r) => r.status);
  assert.equal(await post('thr_a'), 201);
  assert.equal(await post('thr_b'), 201);
  assert.equal(await post('thr_c'), 429);
  srv.close();
});

test('site config: public read, admin-only write', async () => {
  const admin = (await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).body;
  const u = (await call('POST', '/api/auth/register', { username: 'cfguser', email: `${'cfguser'}@t.example`, password: 'longenough1' })).body;
  const v = { isActive: true, mode: 'full', sections: [], message: 'x', endTime: null };
  assert.equal((await call('PUT', '/api/admin/config/site_settings', { value: v })).status, 401);
  assert.equal((await call('PUT', '/api/admin/config/site_settings', { value: v }, u.token)).status, 403);
  assert.equal((await call('PUT', '/api/admin/config/bogus', { value: v }, admin.token)).status, 404);
  assert.equal((await call('PUT', '/api/admin/config/site_settings', { value: v }, admin.token)).status, 200);
  assert.equal((await call('PUT', '/api/admin/config/site_settings', { value: { ...v, isActive: false } }, admin.token)).status, 200);
  const pub = await call('GET', '/api/config');
  assert.equal(pub.status, 200);
  assert.equal(pub.body.config.site_settings.isActive, false);
});

test('ensureAdmin reset replaces the admin password only when asked', async () => {
  assert.match(await ensureAdmin(db, { username: 'x', email: `${'x'}@t.example`, password: 'BrandNewPass123', reset: true }, 4), /^reset:boss$/);
  assert.equal((await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'BrandNewPass123' })).status, 200);
  assert.equal((await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).status, 401);
});

test('password reset by email and provider discovery', async () => {
  const { createHash } = await import('node:crypto');
  const sent = [];
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000,
    authEnv: { BREVO_API_KEY: 'k', MAIL_FROM: 'no@x.io', GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's' },
    fetchImpl: async (u, o) => { sent.push([u, o]); return { ok: true, json: async () => ({}) }; } });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const post = (p, body) => fetch(b + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  try {
    assert.deepEqual(await (await fetch(b + '/api/auth/providers')).json(), { google: true, github: false, email: true });
    // with mail on, sign-up sends a code and gives no token until it is confirmed
    const reg = await post('/api/auth/register', { username: 'resetme', password: 'oldpassword1', email: 'Reset@Example.com' });
    const regBody = await reg.json();
    assert.equal(reg.status, 201); assert.equal(regBody.verify, true); assert.equal(regBody.token, undefined);
    assert.equal((await post('/api/auth/login', { username: 'reset@example.com', password: 'oldpassword1' })).status, 403); // not verified yet
    const code = /letter-spacing:6px">(\d{6})</.exec(JSON.parse(sent[0][1].body).htmlContent)[1];
    assert.equal((await post('/api/auth/verify-email', { email: 'reset@example.com', code: code === '000000' ? '111111' : '000000' })).status, 400);
    const ok = await post('/api/auth/verify-email', { email: 'RESET@example.com', code });
    assert.equal(ok.status, 200); assert.ok((await ok.json()).token);
    assert.equal((await post('/api/auth/verify-email', { email: 'reset@example.com', code })).status, 400); // single use
    assert.equal((await post('/api/auth/login', { username: 'Reset@Example.com', password: 'oldpassword1' })).status, 200); // sign in with the email
    assert.equal((await post('/api/auth/login', { username: 'resetme', password: 'oldpassword1' })).status, 200); // or the username
    sent.length = 0;
    assert.equal((await post('/api/auth/forgot', { email: 'nobody@example.com' })).status, 200);
    assert.equal(sent.length, 0);
    assert.equal((await post('/api/auth/forgot', { email: 'reset@example.com' })).status, 200);
    assert.equal(sent.length, 1);
    const token = /token=([a-f0-9]+)/.exec(JSON.parse(sent[0][1].body).htmlContent)[1];
    assert.equal((await post('/api/auth/reset', { token: 'x'.repeat(64), password: 'newpassword1' })).status, 400);
    assert.equal((await post('/api/auth/reset', { token, password: 'short' })).status, 400);
    assert.equal((await post('/api/auth/reset', { token, password: 'newpassword1' })).status, 200);
    assert.equal((await post('/api/auth/reset', { token, password: 'another-pass1' })).status, 400); // single use
    assert.equal((await post('/api/auth/login', { username: 'resetme', email: `${'resetme'}@t.example`, password: 'oldpassword1' })).status, 401);
    assert.equal((await post('/api/auth/login', { username: 'resetme', email: `${'resetme'}@t.example`, password: 'newpassword1' })).status, 200);
    const start = await fetch(b + '/api/auth/oauth/google/start', { redirect: 'manual' });
    assert.equal(start.status, 302);
    assert.match(start.headers.get('location'), /accounts\.google\.com/);
    const gh = await fetch(b + '/api/auth/oauth/github/start', { redirect: 'manual' });
    assert.match(gh.headers.get('location'), /oauth_error=provider_disabled/);
    void createHash;
  } finally { srv.close(); }
});

test('chat: shared messages, edit/delete permissions, reactions, presence', async () => {
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(b + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  try {
    const a = (await call('POST', '/api/auth/register', { username: 'chatter1', email: `${'chatter1'}@t.example`, password: 'password123' })).data.token;
    const c = (await call('POST', '/api/auth/register', { username: 'chatter2', email: `${'chatter2'}@t.example`, password: 'password123' })).data.token;
    assert.equal((await call('GET', '/api/chat/general')).status, 401);
    assert.equal((await call('GET', '/api/chat/nope', null, a)).status, 404);
    assert.equal((await call('POST', '/api/chat/general', { content: '   ' }, a)).status, 400);
    const sent = await call('POST', '/api/chat/general', { content: 'hello all' }, a);
    assert.equal(sent.status, 201);
    const id = sent.data.message.id;
    const seen = await call('GET', '/api/chat/general', null, c);
    assert.equal(seen.data.messages.at(-1).content, 'hello all');
    assert.equal((await call('GET', '/api/chat/support', null, c)).data.messages.length, 0);
    assert.equal((await call('PATCH', `/api/chat/messages/${id}`, { content: 'hacked' }, c)).status, 403);
    assert.equal((await call('DELETE', `/api/chat/messages/${id}`, null, c)).status, 403);
    assert.equal((await call('PATCH', `/api/chat/messages/${id}`, { content: 'edited' }, a)).status, 200);
    const r1 = await call('POST', `/api/chat/messages/${id}/react`, { emoji: '👍' }, c);
    assert.equal(r1.data.reactions['👍'].length, 1);
    assert.equal((await call('POST', `/api/chat/messages/${id}/react`, { emoji: '👍' }, c)).data.reactions['👍'], undefined);
    assert.equal((await call('POST', `/api/chat/messages/${id}/react`, { emoji: '💀' }, c)).status, 400);
    const after = (await call('GET', '/api/chat/general', null, a)).data.messages.at(-1);
    assert.equal(after.content, 'edited'); assert.equal(after.edited, true);
    const online = await call('GET', '/api/chat/online', null, a);
    assert.ok(online.data.count >= 2);
    assert.equal((await call('DELETE', `/api/chat/messages/${id}`, null, a)).status, 200);
    assert.equal((await call('GET', '/api/chat/general', null, a)).data.messages.length, 0);
  } finally { srv.close(); }
});

test('stats counters and new shared keys', async () => {
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const post = (p, body, token) => fetch(b + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  try {
    assert.equal((await post('/api/stats/ping', { deviceId: 'x' })).status, 400);
    assert.equal((await post('/api/stats/ping', { deviceId: 'device-abc-123' })).status, 200);
    assert.equal((await post('/api/stats/ping', { deviceId: 'device-abc-123' })).status, 200);
    assert.equal((await post('/api/stats/ping', { deviceId: 'device-def-456' })).status, 200);
    const st = await (await fetch(b + '/api/stats')).json();
    assert.ok(st.visitors >= 2 && st.online >= 2 && st.members >= 1);
    const t1 = (await (await post('/api/auth/register', { username: 'shareA', email: `${'shareA'}@t.example`, password: 'password123' })).json()).token;
    const me = await (await fetch(b + '/api/auth/me', { headers: { Authorization: `Bearer ${t1}` } })).json();
    const uid = me.user.id;
    const ops = await post('/api/shared/satool_user_tools/ops', { add: [{ id: 'tool-1', userId: uid, name: 'x' }] }, t1);
    assert.equal((await ops.json()).items.length, 1);
    const t2 = (await (await post('/api/auth/register', { username: 'shareB', email: `${'shareB'}@t.example`, password: 'password123' })).json()).token;
    const other = await (await fetch(b + '/api/shared/satool_user_tools', { headers: { Authorization: `Bearer ${t2}` } })).json();
    assert.equal(other.items.length, 1); // community tools are visible to everyone
    const sub = await post('/api/shared/event_submissions/ops', { add: [{ id: 's1', userId: uid, title: 'Entry', status: 'approved', points: 9999, rating: 5 }] }, t1);
    assert.equal((await sub.json()).items.length, 1);
    const initial = await (await fetch(b + '/api/shared/event_submissions', { headers: { Authorization: `Bearer ${t1}` } })).json();
    assert.equal(initial.items[0].status, undefined);
    assert.equal(initial.items[0].points, undefined);
    assert.equal(initial.items[0].rating, undefined);
    const tamper = await post('/api/shared/event_submissions/ops', {
      add: [], update: [{ id: 's1', userId: uid, status: 'approved', points: 9999, rating: 5 }], remove: []
    }, t1);
    assert.equal(tamper.status, 200);
    const afterTamper = await (await fetch(b + '/api/shared/event_submissions', { headers: { Authorization: `Bearer ${t1}` } })).json();
    assert.equal(afterTamper.items[0].status, undefined);
    assert.equal(afterTamper.items[0].points, undefined);
    const hidden = await (await fetch(b + '/api/shared/event_submissions', { headers: { Authorization: `Bearer ${t2}` } })).json();
    assert.equal(hidden.items.length, 0); // submissions are private to owner + admin
  } finally { srv.close(); }
});

test('notifications: server events reach the right people and read state is per user', async () => {
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(b + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  try {
    assert.equal((await call('GET', '/api/notifications')).status, 401);
    const u1 = await call('POST', '/api/auth/register', { username: 'notif1', email: `${'notif1'}@t.example`, password: 'password123' });
    const u2 = await call('POST', '/api/auth/register', { username: 'notif2', email: `${'notif2'}@t.example`, password: 'password123' });
    await call('POST', '/api/auth/register', { username: 'notifboss', email: `${'notifboss'}@t.example`, password: 'password123' });
    await db.query(`UPDATE users SET role = 'admin' WHERE username_lower = 'notifboss'`);
    const admin = (await call('POST', '/api/auth/login', { username: 'notifboss', email: `${'notifboss'}@t.example`, password: 'password123' })).data.token;
    assert.ok(admin);
    // community tool by u1 -> broadcast to others, not to u1
    await call('POST', '/api/shared/satool_user_tools/ops', { add: [{ id: 'nt1', userId: u1.data.user.id, name: 'My tool' }], update: [], remove: [] }, u1.data.token);
    const n2 = (await call('GET', '/api/notifications', null, u2.data.token)).data;
    assert.ok(n2.items.some((i) => /My tool/.test(i.body)));
    const n1 = (await call('GET', '/api/notifications', null, u1.data.token)).data;
    assert.ok(!n1.items.some((i) => /My tool/.test(i.body)));
    // admin points -> only the target
    await call('POST', `/api/admin/users/${u2.data.user.id}/points`, { delta: 25, reason: 'test' }, admin);
    const n2b = (await call('GET', '/api/notifications', null, u2.data.token)).data;
    assert.ok(n2b.items.some((i) => /25/.test(i.title)));
    assert.ok(n2b.unread >= 2);
    // reading is per user
    await call('POST', '/api/notifications/read', { all: true }, u2.data.token);
    assert.equal((await call('GET', '/api/notifications', null, u2.data.token)).data.unread, 0);
    assert.ok((await call('GET', '/api/notifications', null, u1.data.token)).data.items.length >= 0);
    // admin-uploaded tool via config -> broadcast
    await call('PUT', '/api/admin/config/satool_uploaded_tools', { value: [{ id: 1, name: 'A' }] }, admin);
    await call('PUT', '/api/admin/config/satool_uploaded_tools', { value: [{ id: 1, name: 'A' }, { id: 2, name: 'Scanner X' }] }, admin);
    const n2c = (await call('GET', '/api/notifications', null, u2.data.token)).data;
    assert.ok(n2c.items.some((i) => i.title === 'أداة جديدة' && i.body === 'Scanner X' && !i.read));
  } finally { srv.close(); }
});

test('weekly event: admin publishes, users submit once, server pays, admin reviews', async () => {
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(b + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  try {
    assert.equal((await call('GET', '/api/events/weekly')).data.event, null);
    const u = await call('POST', '/api/auth/register', { username: 'evuser', email: `${'evuser'}@t.example`, password: 'password123' });
    await call('POST', '/api/auth/register', { username: 'evboss', email: `${'evboss'}@t.example`, password: 'password123' });
    await db.query(`UPDATE users SET role = 'admin' WHERE username_lower = 'evboss'`);
    const admin = (await call('POST', '/api/auth/login', { username: 'evboss', email: `${'evboss'}@t.example`, password: 'password123' })).data.token;
    const day = 86_400_000;
    const ev = (id, s, e) => ({ id, title: 'T', startsAt: new Date(Date.now() + s).toISOString(), endsAt: new Date(Date.now() + e).toISOString(), rewardPoints: 500, participationPoints: 150, submissionPoints: 100, steps: [] });
    assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: ev('w-up', day, 2 * day) }, u.data.token)).status, 403);
    await call('PUT', '/api/admin/config/weekly_event', { value: ev('w-up', day, 2 * day) }, admin);
    const up = await call('GET', '/api/events/weekly');
    assert.equal(up.data.status, 'upcoming');
    assert.equal((await call('POST', '/api/events/weekly/submit', { code: 'x' }, u.data.token)).data.error, 'event_not_started');
    await call('PUT', '/api/admin/config/weekly_event', { value: ev('w-1', -day, day) }, admin);
    assert.equal((await call('GET', '/api/events/weekly')).data.status, 'active');
    assert.equal((await call('POST', '/api/events/weekly/submit', {}, u.data.token)).status, 400);
    const s1 = await call('POST', '/api/events/weekly/submit', { code: 'print(1)' }, u.data.token);
    assert.equal(s1.status, 201);
    assert.equal(s1.data.awarded, 250);
    assert.equal(s1.data.points, 100 + 250);
    assert.equal((await call('POST', '/api/events/weekly/submit', { code: 'again' }, u.data.token)).status, 409);
    assert.equal((await call('GET', '/api/events/weekly')).data.participants, 1);
    assert.equal((await call('GET', '/api/events/weekly/mine', null, u.data.token)).data.entry.status, 'pending');
    assert.equal((await call('GET', '/api/admin/events/entries', null, u.data.token)).status, 403);
    const list = (await call('GET', '/api/admin/events/entries', null, admin)).data.entries;
    assert.equal(list.length, 1);
    const reviews = await Promise.all([1, 2].map(() =>
      call('POST', `/api/admin/events/entries/${list[0].id}/review`, { status: 'approved', score: 90, bonus: 500 }, admin)
    ));
    assert.equal(reviews.filter((r) => r.status === 200).length, 1);
    assert.equal(reviews.filter((r) => r.status === 409 && r.data.error === 'review_conflict').length, 1);
    const rv = reviews.find((r) => r.status === 200);
    assert.equal(rv.data.entry.status, 'approved');
    assert.equal((await call('GET', '/api/auth/me', null, u.data.token)).data.user.points, 850);
    assert.equal((await call('POST', `/api/admin/events/entries/${list[0].id}/review`, { status: 'approved', score: 90, bonus: 100 }, admin)).status, 400);
    const top = (await call('GET', '/api/events/weekly')).data.leaderboard;
    assert.equal(top[0].score, 90);
    await call('PUT', '/api/admin/config/weekly_event', { value: ev('w-1', -3 * day, -day) }, admin);
    assert.equal((await call('POST', '/api/events/weekly/submit', { code: 'late' }, (await call('POST', '/api/auth/register', { username: 'evlate', email: `${'evlate'}@t.example`, password: 'password123' })).data.token)).data.error, 'event_ended');
    const n = (await call('GET', '/api/notifications', null, u.data.token)).data.items;
    assert.ok(n.some((i) => /قبول مشاركتك/.test(i.title)));
  } finally { srv.close(); }
});

test('weekly event: file upload, admin download, reminders reach non-participants once', async () => {
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(b + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  try {
    const up = await call('POST', '/api/auth/register', { username: 'fileuser', email: `${'fileuser'}@t.example`, password: 'password123' });
    const idle = await call('POST', '/api/auth/register', { username: 'idleuser', email: `${'idleuser'}@t.example`, password: 'password123' });
    await call('POST', '/api/auth/register', { username: 'fileboss', email: `${'fileboss'}@t.example`, password: 'password123' });
    await db.query(`UPDATE users SET role = 'admin' WHERE username_lower = 'fileboss'`);
    const admin = (await call('POST', '/api/auth/login', { username: 'fileboss', email: `${'fileboss'}@t.example`, password: 'password123' })).data.token;
    const day = 86_400_000;
    await call('PUT', '/api/admin/config/weekly_event', { value: { id: 'w-file', title: 'DB', startsAt: new Date(Date.now() - day).toISOString(), endsAt: new Date(Date.now() + 3 * day).toISOString(), participationPoints: 0, submissionPoints: 0 } }, admin);
    assert.equal((await call('POST', '/api/events/weekly/submit', { fileName: 'a.sql', fileData: '!!notbase64!!' }, up.data.token)).data.error, 'invalid_file');
    const content = 'CREATE TABLE t(id int);';
    const s = await call('POST', '/api/events/weekly/submit', { fileName: 'db.sql', fileData: Buffer.from(content).toString('base64') }, up.data.token);
    assert.equal(s.status, 201);
    assert.equal(s.data.entry.hasFile, true);
    const id = (await call('GET', '/api/admin/events/entries', null, admin)).data.entries.find((e) => e.username === 'fileuser').id;
    const dl = await fetch(`${b}/api/admin/events/entries/${id}/file`, { headers: { Authorization: `Bearer ${admin}` } });
    assert.equal(await dl.text(), content);
    assert.equal((await fetch(`${b}/api/admin/events/entries/${id}/file`, { headers: { Authorization: `Bearer ${up.data.token}` } })).status, 403);
    await app.locals.runReminders();
    await app.locals.runReminders();
    const mine = (await call('GET', '/api/notifications', null, idle.data.token)).data.items.filter((i) => /بدأ، شارك/.test(i.title));
    assert.equal(mine.length, 1);
    const none = (await call('GET', '/api/notifications', null, up.data.token)).data.items.filter((i) => /بدأ، شارك/.test(i.title));
    assert.equal(none.length, 0);
  } finally { srv.close(); }
});

test('stats: public counters carry tool opens, admin overview is server-computed and admin-only', async () => {
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(b + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  try {
    const u = await call('POST', '/api/auth/register', { username: 'statuser', email: `${'statuser'}@t.example`, password: 'password123' });
    await call('POST', '/api/auth/register', { username: 'statboss', email: `${'statboss'}@t.example`, password: 'password123' });
    await db.query(`UPDATE users SET role = 'admin' WHERE username_lower = 'statboss'`);
    const admin = (await call('POST', '/api/auth/login', { username: 'statboss', email: `${'statboss'}@t.example`, password: 'password123' })).data.token;
    await call('PUT', '/api/data/satool_purchased_tools_' + u.data.user.id, { value: JSON.stringify([7, 9]) }, u.data.token);
    assert.equal((await call('GET', '/api/admin/stats', null, u.data.token)).status, 403);
    const st = (await call('GET', '/api/admin/stats', null, admin)).data;
    assert.ok(st.users >= 2);
    assert.ok(st.toolOpens >= 2);
    assert.equal(Object.keys(st.registrationsByDay).length, 14);
    assert.ok(st.newLast7 >= 2);
    const pub = (await call('GET', '/api/stats')).data;
    assert.ok(pub.toolPurchases['7'] >= 1);
  } finally { srv.close(); }
});

test('registration fails closed when configured verification mail is unavailable', async () => {
  const app = createApp({
    db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000,
    authEnv: { BREVO_API_KEY: 'test-key', MAIL_FROM: 'noreply@t.example' },
    fetchImpl: async () => ({ ok: false, status: 503 }),
  });
  const srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  try {
    const response = await fetch(`http://127.0.0.1:${srv.address().port}/api/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'mailfailuser', email: 'mailfailuser@t.example', password: 'password123' }),
    });
    assert.equal(response.status, 503);
    const user = (await db.query('SELECT email_verified FROM users WHERE username_lower = $1', ['mailfailuser'])).rows[0];
    assert.equal(user.email_verified, 0);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('profile: email changes require reauthentication and verification mail', async () => {
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(b + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => ({})) };
  };
  try {
    const a = await call('POST', '/api/auth/register', { username: 'profa', email: `${'profa'}@t.example`, password: 'password123' });
    const c = await call('POST', '/api/auth/register', { username: 'profc', email: `${'profc'}@t.example`, password: 'password123' });
    assert.equal((await call('PATCH', '/api/auth/profile', {}, a.data.token)).status, 400);
    assert.equal((await call('PATCH', '/api/auth/profile', { email: 'bad' }, a.data.token)).data.error, 'invalid_email');
    assert.equal((await call('PATCH', '/api/auth/profile', { email: 'Prof@Example.com' }, a.data.token)).status, 401);
    assert.equal((await call('PATCH', '/api/auth/profile', { email: 'Prof@Example.com', currentPassword: 'wrong-password' }, a.data.token)).status, 401);
    assert.equal((await call('PATCH', '/api/auth/profile', { email: 'Prof@Example.com', currentPassword: 'password123' }, a.data.token)).status, 503); // fail closed when verification mail is unavailable
    assert.equal((await call('GET', '/api/auth/me', null, a.data.token)).data.user.email, 'profa@t.example');
    const dup = await call('PATCH', '/api/auth/profile', { email: 'profa@t.example', currentPassword: 'password123' }, c.data.token);
    assert.equal(dup.status, 409);
    assert.equal(dup.data.error, 'email_taken');
    assert.equal((await call('PATCH', '/api/auth/profile', { email: '' }, a.data.token)).data.error, 'email_required'); // an account cannot drop its email
    await call('POST', '/api/points/delta', { delta: 5, reason: 'x' }, a.data.token);
    const log = await call('GET', '/api/points/log', null, a.data.token);
    assert.equal(log.status, 200);
    assert.ok(Array.isArray(log.data.items));
    assert.equal((await call('GET', '/api/points/log')).status, 401);
  } finally { srv.close(); }
});

test('sign-up needs a real, unused email', async () => {
  const r = (b) => call('POST', '/api/auth/register', b);
  assert.equal((await r({ username: 'noemail1', password: 'longenough1' })).body.error, 'email_required');
  assert.equal((await r({ username: 'noemail1', password: 'longenough1', email: '   ' })).body.error, 'email_required');
  assert.equal((await r({ username: 'noemail1', password: 'longenough1', email: 'not-an-email' })).body.error, 'invalid_email');
  assert.equal((await r({ username: 'noemail1', password: 'longenough1', email: 'x@mailinator.com' })).body.error, 'disposable_email');
  const a = await r({ username: 'mailer1', password: 'longenough1', email: 'Mailer@Example.com' });
  assert.equal(a.status, 201); assert.equal(a.body.user.email, 'mailer@example.com');
  assert.equal((await r({ username: 'mailer2', password: 'longenough1', email: 'MAILER@example.com' })).body.error, 'email_taken');
  assert.equal((await call('POST', '/api/auth/login', { username: 'MAILER@example.com', password: 'longenough1' })).status, 200);
  assert.equal((await call('POST', '/api/auth/login', { username: 'mailer@example.com', password: 'wrong-password' })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { username: 'nobody@example.com', password: 'longenough1' })).status, 401);
});


test('Bounty Lab progress sync is authenticated, private, and bounded', async () => {
  assert.equal((await call('GET', '/api/bounty-lab/progress')).status, 401);
  await call('POST', '/api/auth/register', { username: 'bounty_a', email: 'bounty_a@t.example', password: 'longenough1' });
  await call('POST', '/api/auth/register', { username: 'bounty_b', email: 'bounty_b@t.example', password: 'longenough2' });
  const a = await call('POST', '/api/auth/login', { username: 'bounty_a', password: 'longenough1' });
  const b = await call('POST', '/api/auth/login', { username: 'bounty_b', password: 'longenough2' });
  const progress = {
    completed: { 'scenario-a:0': true },
    missionAnswers: { 'scenario-a:0': 'Reviewed the training evidence.' },
    reportDrafts: { 'scenario-a': { reportTitle: 'Training note', severity: 'مرتفع', summary: 'A simulated configuration issue.', impact: 'Training data only.', fix: 'Apply the recommended secure configuration.' } },
    reviewChecks: { 'scenario-a': [true, false, true] },
  };
  assert.equal((await call('PUT', '/api/bounty-lab/progress', { progress }, a.body.token)).status, 200);
  const mine = await call('GET', '/api/bounty-lab/progress', null, a.body.token);
  assert.equal(mine.status, 200);
  assert.deepEqual(mine.body.progress, progress);
  const other = await call('GET', '/api/bounty-lab/progress', null, b.body.token);
  assert.equal(other.status, 200);
  assert.deepEqual(other.body.progress, {});
  assert.equal((await call('PUT', '/api/bounty-lab/progress', { progress: [] }, a.body.token)).status, 400);
});
