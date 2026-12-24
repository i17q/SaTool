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

import cyber from '../content/cyber-basics.js';
import { SPECS } from '../content/specializations.js';

let base, server, db, app, boss;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await app.locals.learn.seed([cyber]);
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  boss = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;
});
test.after(() => server.close());
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const regFull = async (u) => { const r = await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' }); return { token: r.body.token, id: r.body.user.id }; };
const reg = async (u) => (await regFull(u)).token;


const up = (name, bytes, token) => fetch(base + `/api/tools/files?name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${token}` }, body: bytes }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
const get = (id, token) => fetch(base + `/api/tools/files/${id}`, { headers: { Authorization: `Bearer ${token}` } });
const ZIP = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('rest')]);


const tok = (x) => x.token;
test('a tool cannot expose someone else\'s file by pointing fileId at it', async () => {
  const victim = await regFull('sec_v'), spy = await regFull('sec_s'), reader = await regFull('sec_r');
  const f = await up('secret.py', Buffer.from('print("secret")'), victim.token); assert.equal(f.status, 201);
  const tool = { id: 'spy-tool', userId: spy.id, name: 'x', price: 0, isPublic: true, fileId: f.body.id, code: 'print(1)' };
  // the spy cannot scan the victim's file, so the publish gate refuses it
  assert.equal((await call('POST', '/api/shared/satool_user_tools/ops', { add: [tool] }, spy.token)).status, 409);
  assert.equal((await get(f.body.id, reader.token)).status, 404);
  assert.equal((await get(f.body.id, victim.token)).status, 200);
});

test('private tool code and purchase are hidden from other users', async () => {
  const a = await regFull('sec_pa'), b = await regFull('sec_pb');
  const tool = { id: 'priv-1', userId: a.id, name: 'خاص', price: 0, isPublic: false, code: 'print("mine")' };
  await call('POST', '/api/shared/satool_user_tools/ops', { add: [tool] }, a.token);
  assert.equal((await call('GET', '/api/tools/code/priv-1', null, b.token)).status, 404);
  assert.equal((await call('POST', '/api/tools/purchase', { toolId: 'priv-1' }, b.token)).status, 404);
  assert.equal((await call('GET', '/api/tools/code/priv-1', null, a.token)).body.code, 'print("mine")');
});

test('login: attempts against one account are limited across IP-independent counters', async () => {
  await regFull('sec_lock');
  let last = 0;
  for (let i = 0; i < 12; i++) last = (await call('POST', '/api/auth/login', { username: 'sec_lock', password: 'wrong-pass-' + i })).status;
  assert.equal(last, 429);
  assert.equal((await call('POST', '/api/auth/login', { username: 'sec_lock', password: 'Passw0rd!long' })).status, 429);
});

test('client point awards are refused whatever the reason, and rewards/once cannot mint points', async () => {
  const u = await regFull('sec_pts');
  for (let i = 0; i < 4; i++) assert.equal((await call('POST', '/api/points/delta', { delta: 500, reason: 'r' + i }, u.token)).status, 403);
  assert.equal((await call('POST', '/api/points/delta', { delta: 1, reason: 'other' }, u.token)).status, 403);
  assert.equal((await call('POST', '/api/rewards/once', { ref: 'anything', amount: 500 }, u.token)).status, 400);
});

test('moderators cannot fund themselves or change weekly-event points', async () => {
  const m = await regFull('sec_mod');
  const boss2 = boss;
  assert.equal((await call('PATCH', `/api/admin/users/${m.id}`, { role: 'moderator' }, boss2)).status, 200);
  const mod = (await call('POST', '/api/auth/login', { username: 'sec_mod', password: 'Passw0rd!long' })).body.token;
  assert.equal((await call('POST', `/api/admin/users/${m.id}/points`, { delta: 500, reason: 'self' }, mod)).status, 403);
  const other = await regFull('sec_mod_target');
  assert.equal((await call('POST', `/api/admin/users/${other.id}/points`, { delta: 50, reason: 'moderator should not change balances' }, mod)).status, 403);
  assert.equal((await call('DELETE', `/api/admin/users/${other.id}`, undefined, mod)).status, 403);
  const staffTarget = await regFull('sec_staff_target');
  await call('PATCH', `/api/admin/users/${staffTarget.id}`, { role: 'trainer' }, boss);
  assert.equal((await db.query('SELECT status FROM staff_profiles WHERE user_id = $1', [staffTarget.id])).rows[0].status, 'active');
  assert.equal((await call('PATCH', `/api/admin/users/${staffTarget.id}`, { banned: true }, mod)).status, 403);
  await call('PATCH', `/api/admin/users/${staffTarget.id}`, { role: 'user' }, boss);
  assert.equal((await db.query('SELECT status FROM staff_profiles WHERE user_id = $1', [staffTarget.id])).rows[0].status, 'dismissed');
  assert.equal((await call('PATCH', `/api/admin/users/${m.id}`, { points: 999999 }, mod)).status, 403);
  const event = { id: 'sec-ev', title: 'x', startsAt: '2030-01-01T00:00:00Z', endsAt: '2030-01-08T00:00:00Z', participationPoints: 5000, submissionPoints: 5000, rewardPoints: 100000 };
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: event }, mod)).status, 403);
});

