import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { codeAt } from '../totp.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT').replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}


const mk = async () => {
  const db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
  const boss = (await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).body.token;
  const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' })).body;
  return { call, boss, reg, db, close: () => { srv.closeAllConnections?.(); srv.close(); } };
};

test('two-factor sign-in: setup, enable, required at login, replay refused, disable', async (t) => {
  // Freeze the clock mid time-step so codes for step+1/+2/+3 stay inside the server's accepted window (verify accepts step-1..step+1).
  let fixedNow = Math.floor(Date.now() / 30000) * 30000 + 15000;
  t.mock.method(Date, 'now', () => fixedNow);
  const { call, boss, close } = await mk();
  const setup = (await call('POST', '/api/auth/2fa/setup', {}, boss)).body;
  assert.match(setup.uri, /^otpauth:\/\/totp\/SaTool:boss\?secret=/);
  const step = Math.floor(fixedNow / 30000);
  assert.equal((await call('POST', '/api/auth/2fa/enable', { code: '000000' }, boss)).status, 400);
  assert.equal((await call('POST', '/api/auth/2fa/enable', { code: codeAt(setup.secret, step) }, boss)).body.enabled, true);
  const pw = { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' };
  assert.equal((await call('POST', '/api/auth/login', pw)).body.error, 'code_required');
  assert.equal((await call('POST', '/api/auth/login', { ...pw, code: '123456' })).body.error, 'invalid_code');
  assert.equal((await call('POST', '/api/auth/login', { ...pw, code: codeAt(setup.secret, step) })).status, 401); // same step already used when enabling
  const next = await call('POST', '/api/auth/login', { ...pw, code: codeAt(setup.secret, step + 1) });
  assert.equal(next.status, 200); assert.ok(next.body.token);
  assert.equal((await call('POST', '/api/auth/login', { ...pw, code: codeAt(setup.secret, step + 1) })).status, 401); // replay
  fixedNow += 30000; // move to the next step so step+2 is inside the accepted window
  const concurrent = await Promise.all([
    call('POST', '/api/auth/login', { ...pw, code: codeAt(setup.secret, step + 2) }),
    call('POST', '/api/auth/login', { ...pw, code: codeAt(setup.secret, step + 2) }),
  ]);
  assert.deepEqual(concurrent.map((r) => r.status).sort(), [200, 401]); // only one concurrent request can claim a time-step
  fixedNow += 30000; // step+3 needs the clock at step+2 or later
  const disabled = await call('POST', '/api/auth/2fa/disable', { code: codeAt(setup.secret, step + 3) }, boss);
  assert.equal(disabled.status, 200);
  assert.equal((await call('POST', '/api/auth/login', pw)).status, 200);
  close();
});

test('ban blocks access, registration can be closed, admin-only endpoints refuse members', async () => {
  const { call, boss, reg, close } = await mk();
  const u = await reg('member1');
  assert.equal((await call('GET', '/api/auth/me', null, u.token)).status, 200);
  assert.equal((await call('PATCH', `/api/admin/users/${u.user.id}`, { banned: true }, u.token)).status, 403);
  assert.equal((await call('PATCH', `/api/admin/users/${u.user.id}`, { banned: true }, boss)).status, 200);
  assert.equal((await call('GET', '/api/auth/me', null, u.token)).body.error, 'banned');
  assert.equal((await call('POST', '/api/auth/login', { username: 'member1', email: `${'member1'}@t.example`, password: 'Passw0rd!long' })).body.error, 'banned');
  await call('PATCH', `/api/admin/users/${u.user.id}`, { banned: false }, boss);
  assert.equal((await call('GET', '/api/auth/me', null, u.token)).status, 200);
  assert.equal((await call('PATCH', `/api/admin/users/1`, { banned: true }, boss)).status, 400); // cannot ban an admin
  await call('PUT', '/api/admin/config/site_settings', { value: { registrationEnabled: false } }, boss);
  assert.equal((await call('POST', '/api/auth/register', { username: 'late1', email: `${'late1'}@t.example`, password: 'Passw0rd!long' })).body.error, 'registration_closed');
  close();
});

test('chat filter: banned words warn, repeated ones mute, admins can mute and unmute', async () => {
  const { call, boss, reg, close } = await mk();
  const u = await reg('chatter');
  await call('PUT', '/api/admin/chat/filter', { words: ['badword'], warnLimit: 2, muteMinutes: 10 }, boss);
  assert.equal((await call('POST', '/api/chat/general', { content: 'hello' }, u.token)).status, 201);
  const w1 = await call('POST', '/api/chat/general', { content: 'a BADWORD here' }, u.token);
  assert.equal(w1.status, 400); assert.equal(w1.body.error, 'banned_word'); assert.equal(w1.body.warnings, 1);
  const w2 = await call('POST', '/api/chat/general', { content: 'badword again' }, u.token);
  assert.equal(w2.status, 403); assert.equal(w2.body.error, 'muted');
  assert.equal((await call('POST', '/api/chat/general', { content: 'clean' }, u.token)).body.error, 'muted');
  const mod = (await call('GET', '/api/admin/chat/moderation', null, boss)).body;
  assert.equal(mod.mutes.length, 1); assert.deepEqual(mod.filter.words, ['badword']);
  await call('DELETE', `/api/admin/chat/mute/${u.user.id}`, null, boss);
  assert.equal((await call('POST', '/api/chat/general', { content: 'clean again' }, u.token)).status, 201);
  assert.equal((await call('POST', '/api/admin/chat/mute', { userId: u.user.id, minutes: 5, reason: 'x' }, boss)).status, 200);
  assert.equal((await call('GET', '/api/admin/chat/moderation', null, u.token)).status, 403);
  const msgs = (await call('GET', '/api/admin/chat/messages?channel=general', null, boss)).body.messages;
  assert.ok(msgs.some((m) => m.content === 'hello'));
  close();
});

test('roulette settings are enforced; plan prices can be overridden; database export is admin-only and has no secrets', async () => {
  const { call, boss, reg, close } = await mk();
  const u = await reg('spinner');
  assert.equal((await call('PUT', '/api/admin/roulette', { enabled: true, prizes: [1, 2, 3] }, boss)).status, 400);
  assert.equal((await call('PUT', '/api/admin/roulette', { enabled: true, prizes: [0, 7, 9, 11] }, boss)).status, 200);
  const spin = await call('POST', '/api/games/roulette', {}, u.token);
  assert.ok([0, 7, 9, 11].includes(spin.body.prize));
  await call('PUT', '/api/admin/roulette', { enabled: false, prizes: [0, 7, 9, 11] }, boss);
  assert.equal((await call('POST', '/api/games/roulette', {}, (await reg('spinner2')).token)).body.error, 'roulette_disabled');
  const rs = (await call('GET', '/api/admin/roulette', null, boss)).body;
  assert.equal(rs.enabled, false); assert.equal(rs.players, 1);

  const eco = (await call('GET', '/api/admin/economy', null, boss)).body;
  assert.equal(eco.plans.pro.points, 15000);
  assert.equal((await call('PUT', '/api/admin/economy', { plans: { ...eco.plans, pro: { days: 30, points: -1, usd: 5 } } }, boss)).status, 400);
  const plans = { basic: { days: 30, points: 100, usd: 1.5 }, pro: { days: 45, points: 200, usd: 2.5 }, elite: { days: 60, points: 300, usd: 3.5 } };
  assert.equal((await call('PUT', '/api/admin/economy', { plans, whatsapp: '971500000000' }, boss)).status, 200);
  const cfg = (await call('GET', '/api/economy/config')).body;
  assert.equal(cfg.plans.find((p) => p.id === 'pro').points, 200); assert.equal(cfg.whatsapp, '971500000000');
  assert.equal((await call('PUT', '/api/admin/economy', { plans: { ...plans, basic: { days: 30, points: 5000, usd: 4.99 }, pro: { days: 30, points: 15000, usd: 9.99 }, elite: { days: 60, points: 25000, usd: 19.99 } }, whatsapp: '584262704288' }, boss)).status, 200);

  assert.equal((await call('GET', '/api/admin/database', null, u.token)).status, 403);
  const exp = (await call('GET', '/api/admin/database/export/users', null, boss)).body;
  assert.ok(exp.rows.length >= 2); assert.equal(exp.rows[0].password_hash, undefined);
  assert.equal((await call('GET', '/api/admin/database/export/user_2fa', null, boss)).status, 404);
  const st = (await call('GET', '/api/admin/stats', null, boss)).body;
  assert.ok(st.users >= 3 && st.treasury === 0 && st.chatMessages === 0);
  close();
});

test('admin can grant and revoke a plan manually', async () => {
  const { call, boss, reg, close } = await mk();
  const u = await reg('buyer1');
  assert.equal((await call('POST', `/api/admin/users/${u.user.id}/plan`, { plan: 'pro' }, u.token)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${u.user.id}/plan`, { plan: 'nope' }, boss)).status, 400);
  const g = await call('POST', `/api/admin/users/${u.user.id}/plan`, { plan: 'pro', days: 10 }, boss);
  assert.equal(g.body.plan, 'pro');
  assert.equal((await call('GET', '/api/plans/me', null, u.token)).body.plan, 'pro');
  assert.equal((await call('GET', '/api/admin/plans', null, boss)).body.plans.length, 1);
  assert.equal((await call('POST', `/api/admin/users/${u.user.id}/plan`, { plan: 'free' }, boss)).body.plan, 'free');
  assert.equal((await call('GET', '/api/admin/plans', null, boss)).body.plans.length, 0);
  close();
});
