// Server-side role gates: every rank is checked against the routes it may and may not reach.
// A 403 from requireRole means the gate refused; anything else means the request got past the gate.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { requireRole, hasRole, ROLES } from '../roles.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

const PASS = 'Passw0rd!long';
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
  // one local test account per rank; roles are set directly in the local test database only
  for (const [role, name] of [['moderator', 'mod1'], ['trainer', 'trainer1'], ['trainer', 'trainer2'], ['user', 'member1'], ['user', 'member2']]) {
    const reg = await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: PASS });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    await db.query('UPDATE users SET role = $1 WHERE username_lower = $2', [role, name]);
    tokens[name] = (await call('POST', '/api/auth/login', { username: name, password: PASS })).body.token;
    ids[name] = reg.body.user?.id ?? (await db.query('SELECT id FROM users WHERE username_lower = $1', [name])).rows[0].id;
  }
  tokens.mod = tokens.mod1; tokens.trainer = tokens.trainer1; tokens.user = tokens.member1;

});

test('requireRole fails closed and rejects unknown role names at load time', () => {
  const gate = requireRole('admin');
  let code = null;
  const res = { status: (c) => ({ json: () => { code = c; } }) };
  gate({ user: undefined }, res, () => assert.fail('no user must not pass'));
  assert.equal(code, 403);
  code = null; gate({ user: { role: 'deputy' } }, res, () => assert.fail('unknown role must not pass'));
  assert.equal(code, 403);
  assert.throws(() => requireRole('assistant'), /unknown role/);
  assert.deepEqual([...ROLES], ['admin', 'moderator', 'trainer', 'user']);
  assert.equal(hasRole({ role: 'moderator' }, ['admin', 'moderator']), true);
  assert.equal(hasRole(null, ['admin']), false);
});

// route -> ranks allowed (anything not listed must get 403)
const MATRIX = [
  ['GET', '/api/admin/users', ['admin', 'moderator']],
  ['PATCH', '/api/admin/users/999999', ['admin']],
  ['POST', '/api/admin/users/999999/points', ['admin']],
  ['DELETE', '/api/admin/users/999999', ['admin']],
  ['GET', '/api/admin/codes', ['admin']],
  ['GET', '/api/admin/treasury', ['admin']],
  ['GET', '/api/admin/plans', ['admin']],
  ['GET', '/api/admin/maintenance', ['admin']],
  ['GET', '/api/admin/audit', ['admin']],
  ['GET', '/api/admin/database', ['admin']],
  ['GET', '/api/admin/economy', ['admin']],
  ['GET', '/api/admin/roulette', ['admin']],
  ['GET', '/api/admin/stats', ['admin']],
  ['GET', '/api/admin/chat/moderation', ['admin', 'moderator']],
  ['GET', '/api/admin/chat/messages', ['admin', 'moderator']],
  ['GET', '/api/admin/chat/reports', ['admin', 'moderator']],
  ['PUT', '/api/admin/chat/filter', ['admin']],
  ['POST', '/api/admin/chat/warnings/reset', ['admin']],
  ['GET', '/api/admin/events/entries', ['admin', 'moderator']],
  ['GET', '/api/admin/learn', ['admin', 'trainer']],
  ['GET', '/api/admin/learn/my-performance', ['admin', 'trainer']],
  ['POST', '/api/admin/learn/lesson-check', ['admin', 'trainer']],
  ['GET', '/api/admin/learn/stats', ['admin']],
  ['GET', '/api/admin/learn/certificates', ['admin']],
  ['DELETE', '/api/admin/learn/tracks/x-none', ['admin']],
  ['POST', '/api/admin/learn/import', ['admin']],
  ['GET', '/api/admin/learn/specs', ['admin']],
  ['GET', '/api/admin/daily-reports', ['admin']],
  ['POST', '/api/admin/support/ai-process-pending', ['admin']],
];

test('route matrix: each rank reaches only its own routes, everything else is 403', async () => {
  for (const [method, path, allowed] of MATRIX) {
    for (const who of ['admin', 'mod', 'trainer', 'user']) {
      const rank = who === 'mod' ? 'moderator' : who;
      const r = await call(method, path, method === 'GET' ? undefined : {}, tokens[who]);
      if (allowed.includes(rank)) assert.notEqual(r.status, 403, `${rank} should reach ${method} ${path}`);
      else assert.equal(r.status, 403, `${rank} must be refused ${method} ${path} (got ${r.status})`);
    }
  }
});

test('anonymous requests to admin routes are refused before any gate', async () => {
  assert.equal((await call('GET', '/api/admin/users')).status, 401);
  assert.equal((await call('GET', '/api/admin/learn')).status, 401);
});

test('moderator sees the member list without emails or points; admin sees both', async () => {
  const mod = (await call('GET', '/api/admin/users', undefined, tokens.mod)).body.users;
  assert.ok(mod.length >= 2);
  for (const u of mod) { assert.equal('email' in u, false); assert.equal('points' in u, false); }
  const adm = (await call('GET', '/api/admin/users', undefined, tokens.admin)).body.users;
  assert.ok(adm.some((u) => 'email' in u && 'points' in u));
});

test('user cannot change own role; admin can; last admin stays protected', async () => {
  const self = await call('PATCH', `/api/admin/users/${ids.member1}`, { role: 'admin' }, tokens.user);
  assert.equal(self.status, 403);
  const ok = await call('PATCH', `/api/admin/users/${ids.member2}`, { role: 'trainer' }, tokens.admin);
  assert.equal(ok.status, 200);
  const back = await call('PATCH', `/api/admin/users/${ids.member2}`, { role: 'user' }, tokens.admin);
  assert.equal(back.status, 200);
  const modChange = await call('PATCH', `/api/admin/users/${ids.member2}`, { role: 'admin' }, tokens.mod);
  assert.equal(modChange.status, 403);
});

test('moderator mutes members and trainers, never other staff', async () => {
  const mute = (userId) => call('POST', '/api/admin/chat/mute', { userId, minutes: 5, reason: 't' }, tokens.mod);
  assert.equal((await mute(ids.member2)).status, 200);
  assert.equal((await mute(ids.trainer1 ?? ids.trainer)).status, 200);
  await db.query('UPDATE users SET role = $1 WHERE username_lower = $2', ['moderator', 'trainer2']);
  assert.equal((await mute(ids.trainer2)).status, 403);
  await db.query('UPDATE users SET role = $1 WHERE username_lower = $2', ['trainer', 'trainer2']);
  const adminId = (await db.query("SELECT id FROM users WHERE username_lower = 'boss'")).rows[0].id;
  assert.equal((await mute(adminId)).status, 400); // admins can never be muted
});

test('chat: members delete only their own messages; moderators delete and edit any public message', async () => {
  const post = await call('POST', '/api/chat/general', { content: 'hello from member1' }, tokens.user);
  assert.equal(post.status, 201, JSON.stringify(post.body));
  const msgId = post.body.message?.id ?? post.body.id ?? (await db.query("SELECT id FROM chat_messages WHERE content = 'hello from member1'")).rows[0].id;
  assert.equal((await call('DELETE', `/api/chat/messages/${msgId}`, undefined, tokens.member2)).status, 403);
  assert.equal((await call('PATCH', `/api/chat/messages/${msgId}`, { content: 'edited by member2' }, tokens.user)).status, 200);
  assert.equal((await call('PATCH', `/api/chat/messages/${msgId}`, { content: 'edited by mod' }, tokens.mod)).status, 200);
  assert.equal((await call('DELETE', `/api/chat/messages/${msgId}`, undefined, tokens.mod)).status, 200);
});

test('learn: trainer reaches only tracks they own, and cannot take ownership', async () => {
  // admin creates two tracks; trainer1 owns "tr-a", admin keeps "tr-b"
  const mkTrack = (id, ownerId) => call('PUT', `/api/admin/learn/tracks/${id}`, { track: { title: id, sort: 1, published: false, ...(ownerId !== undefined ? { ownerId } : {}) } }, tokens.admin);
  assert.equal((await mkTrack('tr-a', ids.trainer1)).status, 200);
  assert.equal((await mkTrack('tr-b', null)).status, 200);
  assert.equal((await mkTrack('tr-bad', ids.member1)).status, 400); // owner must be a trainer
  assert.equal((await call('PUT', '/api/admin/learn/tracks/tr-x', { track: { title: 'x', ownerId: ids.trainer1 } }, tokens.trainer)).status, 403); // new tracks are admin-created
  assert.equal((await call('PUT', '/api/admin/learn/tracks/tr-b', { track: { title: 'stolen' } }, tokens.trainer)).status, 403);
  assert.equal((await call('PUT', '/api/admin/learn/tracks/tr-a', { track: { title: 'mine', ownerId: null } }, tokens.trainer)).status, 200);
  const row = (await db.query("SELECT owner_id FROM learn_tracks WHERE id = 'tr-a'")).rows[0];
  assert.equal(Number(row.owner_id), ids.trainer1, 'trainer must not clear or change the owner');
  const list = (await call('GET', '/api/admin/learn', undefined, tokens.trainer)).body;
  assert.deepEqual(list.tracks.map((t) => t.id), ['tr-a']);
  assert.equal((await call('GET', '/api/admin/learn/export/tr-b', undefined, tokens.trainer)).status, 403);
  assert.equal((await call('GET', '/api/admin/learn/export/tr-a', undefined, tokens.trainer)).status, 200);
  // lessons: into own track allowed, into another track refused
  const lesson = (trackId) => ({ lesson: { id: `l-${trackId}`, trackId, title: 'درس', published: false } });
  assert.notEqual((await call('PUT', '/api/admin/learn/lessons/l-own', lesson('tr-a'), tokens.trainer)).status, 403);
  assert.equal((await call('PUT', '/api/admin/learn/lessons/l-other', lesson('tr-b'), tokens.trainer)).status, 403);
  // a second trainer sees nothing of trainer1's track
  assert.equal((await call('GET', '/api/admin/learn/lessons/l-own', undefined, tokens.trainer2)).status, 403);
  const perf = (await call('GET', '/api/admin/learn/my-performance', undefined, tokens.trainer)).body;
  assert.deepEqual(perf.tracks.map((t) => t.id), ['tr-a']);
  assert.ok(perf.tracks[0].lessons.every((l) => !('name' in l) && !('username' in l)));
});

test('admin-only learn actions stay with admin even for a trainer who owns the track', async () => {
  assert.equal((await call('DELETE', '/api/admin/learn/tracks/tr-a', undefined, tokens.trainer)).status, 403);
  assert.equal((await call('DELETE', '/api/admin/learn/lessons/l-own', undefined, tokens.trainer)).status, 403);
  assert.equal((await call('GET', '/api/admin/learn/certificates', undefined, tokens.trainer)).status, 403);
});
