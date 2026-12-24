// What each rank receives from the endpoints behind the admin, moderator and trainer homes.
// The route gates are tested in roles.test.js; this file checks the response bodies.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

const PASS = 'Passw0rd!long';
const FINANCIAL = ['totalPoints', 'avgPoints', 'pointsEarned', 'treasury'];
let call, db, srv, tokens = {}, ids = {};
after(() => srv?.close());

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  call = async (method, path, body, token) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  tokens.admin = (await call('POST', '/api/auth/login', { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' })).body.token;
  for (const [role, name] of [['supervisor', 'sup1'], ['moderator', 'mod1'], ['trainer', 'trainer1'], ['trainer', 'trainer2'], ['user', 'member1']]) {
    const reg = await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: PASS });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    await db.query('UPDATE users SET role = $1 WHERE username_lower = $2', [role, name]);
    tokens[name] = (await call('POST', '/api/auth/login', { username: name, password: PASS })).body.token;
    ids[name] = (await db.query('SELECT id FROM users WHERE username_lower = $1', [name])).rows[0].id;
  }
  tokens.mod = tokens.mod1; tokens.supervisor = tokens.sup1; tokens.trainer = tokens.trainer1;
  // one course per trainer, each with one lesson, so the trainer test can prove a trainer sees only their own
  for (const t of ['trainer1', 'trainer2']) {
    await db.query('INSERT INTO learn_tracks (id, sort, published, data, owner_id) VALUES ($1, 0, 1, $2, $3)',
      [`track-${t}`, JSON.stringify({ title: `course of ${t}` }), ids[t]]);
    await db.query('INSERT INTO learn_lessons (id, track_id, published, data) VALUES ($1, $2, 1, $3)',
      [`lesson-${t}`, `track-${t}`, JSON.stringify({ title: `lesson of ${t}` })]);
  }
});

test('financial totals: the admin receives them, the moderator never does', async () => {
  const admin = await call('GET', '/api/admin/stats', null, tokens.admin);
  assert.equal(admin.status, 200);
  for (const k of FINANCIAL) assert.equal(typeof admin.body[k], 'number', `admin must receive ${k}`);

  const mod = await call('GET', '/api/admin/stats', null, tokens.mod);
  assert.equal(mod.status, 200);
  for (const k of FINANCIAL) assert.equal(Object.prototype.hasOwnProperty.call(mod.body, k), false, `moderator must not receive ${k}`);
  // the counters the moderator home uses are still there
  for (const k of ['users', 'newLast7', 'bannedUsers', 'openTickets', 'chatMessages']) assert.equal(typeof mod.body[k], 'number', `moderator keeps ${k}`);
});

test('supervisor receives business oversight without treasury or private emails', async () => {
  const stats = await call('GET', '/api/admin/stats', null, tokens.supervisor);
  assert.equal(stats.status, 200);
  for (const k of FINANCIAL) assert.equal(Object.prototype.hasOwnProperty.call(stats.body, k), false);
  const members = await call('GET', '/api/admin/users', null, tokens.supervisor);
  assert.equal(members.status, 200);
  const member = members.body.users.find(u => u.username === 'member1');
  assert.equal(typeof member.points, 'number');
  assert.equal(member.email, undefined);
  assert.equal((await call('GET', '/api/admin/treasury', null, tokens.supervisor)).status, 403);
});

test('member list: the moderator gets no email and no points', async () => {
  const mod = await call('GET', '/api/admin/users', null, tokens.mod);
  assert.equal(mod.status, 200);
  for (const u of mod.body.users) {
    assert.equal(u.email, undefined);
    assert.equal(u.points, undefined);
  }
  const admin = await call('GET', '/api/admin/users', null, tokens.admin);
  assert.ok(admin.body.users.every((u) => typeof u.points === 'number' && 'email' in u));
});

test('trainer sees only their own courses and no learner identities', async () => {
  const learn = await call('GET', '/api/admin/learn', null, tokens.trainer);
  assert.equal(learn.status, 200);
  assert.ok(learn.body.tracks.length >= 1);
  assert.ok(learn.body.tracks.every((t) => t.ownerId === ids.trainer1), 'trainer1 must not see trainer2 courses');
  assert.ok(learn.body.lessons.every((l) => l.trackId === 'track-trainer1'));
  assert.ok(learn.body.lessons.some((l) => l.title === 'lesson of trainer1'), 'lesson titles are available for the visual board');

  const perf = await call('GET', '/api/admin/learn/my-performance', null, tokens.trainer);
  assert.equal(perf.status, 200);
  const text = JSON.stringify(perf.body);
  assert.doesNotMatch(text, /trainer2|lesson of trainer2/, 'other trainer content must not appear');
  for (const key of ['username', 'email', 'userId', 'user_id', 'displayName']) assert.doesNotMatch(text, new RegExp(`"${key}"`), `no ${key} in trainer performance`);
});

test('trainer gets no statistics or member data from the admin home endpoints', async () => {
  assert.equal((await call('GET', '/api/admin/stats', null, tokens.trainer)).status, 403);
  assert.equal((await call('GET', '/api/admin/users', null, tokens.trainer)).status, 403);
  assert.equal((await call('GET', '/api/admin/treasury', null, tokens.trainer)).status, 403);
});
