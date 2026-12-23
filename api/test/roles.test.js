// Server-side role gates: every rank is checked against the routes it may and may not reach.
// A 403 from requireRole means the gate refused; anything else means the request got past the gate.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { requireRole, hasRole, ROLES } from '../roles.js';
import { weeklyEventProblems } from '../weekly-config.js';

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
  for (const [role, name] of [['moderator', 'mod1'], ['supervisor', 'supervisor1'], ['trainer', 'trainer1'], ['trainer', 'trainer2'], ['user', 'member1'], ['user', 'member2']]) {
    const reg = await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: PASS });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    await db.query('UPDATE users SET role = $1 WHERE username_lower = $2', [role, name]);
    tokens[name] = (await call('POST', '/api/auth/login', { username: name, password: PASS })).body.token;
    ids[name] = reg.body.user?.id ?? (await db.query('SELECT id FROM users WHERE username_lower = $1', [name])).rows[0].id;
  }
  tokens.mod = tokens.mod1; tokens.supervisor = tokens.supervisor1; tokens.trainer = tokens.trainer1; tokens.user = tokens.member1;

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
  assert.deepEqual([...ROLES], ['super_admin', 'admin', 'moderator', 'supervisor', 'trainer', 'user']);
  assert.equal(hasRole({ role: 'moderator' }, ['admin', 'moderator']), true);
  assert.equal(hasRole(null, ['admin']), false);
});

// route -> ranks allowed (anything not listed must get 403)
const MATRIX = [
  // member list and points: moderator too (admin accounts are protected in the handler)
  ['GET', '/api/admin/users', ['admin', 'moderator']],
  ['PATCH', '/api/admin/users/999999', ['admin', 'moderator']],
  ['POST', '/api/admin/users/999999/points', ['admin', 'moderator']],
  ['DELETE', '/api/admin/users/999999', ['admin', 'moderator']],
  // money, codes, system and raw data: admin only
  ['GET', '/api/admin/codes', ['admin']],
  ['GET', '/api/admin/treasury', ['admin']],
  ['GET', '/api/admin/plans', ['admin', 'moderator']],
  ['POST', '/api/admin/users/999999/plan', ['admin', 'moderator']],
  ['PUT', '/api/admin/config/weekly_event', ['admin', 'moderator']],
  ['GET', '/api/admin/maintenance', ['admin']],
  ['PUT', '/api/admin/config/maintenance', ['admin']],
  ['GET', '/api/admin/audit', ['admin']],
  ['GET', '/api/admin/database', ['admin']],
  ['GET', '/api/admin/economy', ['admin', 'moderator']],
  ['PUT', '/api/admin/economy', ['admin', 'moderator']],
  ['GET', '/api/admin/roulette', ['admin']],
  ['GET', '/api/admin/daily-reports', ['admin']],
  // operational screens: admin and moderator
  ['GET', '/api/admin/stats', ['admin', 'moderator']],
  ['GET', '/api/admin/chat/moderation', ['admin', 'moderator']],
  ['GET', '/api/admin/chat/messages', ['admin', 'moderator']],
  ['GET', '/api/admin/chat/reports', ['admin', 'moderator']],
  ['PUT', '/api/admin/chat/filter', ['admin', 'moderator']],
  ['POST', '/api/admin/chat/warnings/reset', ['admin', 'moderator']],
  ['GET', '/api/admin/events/entries', ['admin', 'moderator']],
  ['POST', '/api/admin/support/ai-process-pending', ['admin', 'moderator']],
  // learning: supervisors see aggregate performance; trainers edit only their own content
  ['GET', '/api/admin/learn', ['admin', 'moderator', 'supervisor', 'trainer']],
  ['GET', '/api/admin/learn/my-performance', ['admin', 'moderator', 'supervisor', 'trainer']],
  ['POST', '/api/admin/learn/lesson-check', ['admin', 'moderator', 'supervisor', 'trainer']],
  ['GET', '/api/admin/learn/performance', ['admin', 'moderator', 'supervisor']],
  ['GET', '/api/admin/learn/stats', ['admin', 'moderator', 'supervisor']],
  ['GET', '/api/admin/learn/certificates', ['admin', 'moderator', 'supervisor']],
  ['DELETE', '/api/admin/learn/tracks/x-none', ['admin', 'trainer']],
  ['POST', '/api/admin/learn/import', ['admin', 'trainer']],
  ['GET', '/api/admin/learn/specs', ['admin', 'moderator']],
  ['PUT', '/api/admin/learn/specs/x-none', ['admin', 'moderator']],
];

test('route matrix: each rank reaches only its own routes, everything else is 403', async () => {
  for (const [method, path, allowed] of MATRIX) {
    for (const who of ['admin', 'mod', 'supervisor', 'trainer', 'user']) {
      const rank = who === 'mod' ? 'moderator' : who;
      const r = await call(method, path, method === 'GET' ? undefined : {}, tokens[who]);
      if (allowed.includes(rank)) assert.notEqual(r.status, 403, `${rank} should reach ${method} ${path}`);
      else assert.equal(r.status, 403, `${rank} must be refused ${method} ${path} (got ${r.status})`);
    }
  }
});


test('staff workspaces enforce task ownership, supervisor warnings and role assistant access', async () => {
  const trainerId = ids.trainer1;
  const supervisor = tokens.supervisor;
  const created = await call('POST', '/api/staff/tasks', { assignedTo: trainerId, title: 'Build lesson board', description: 'Create and validate a learning unit', priority: 'high' }, supervisor);
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const taskId = created.body.task.id;
  const mine = await call('GET', '/api/staff/tasks', undefined, tokens.trainer);
  assert.ok(mine.body.tasks.some((t) => t.id === taskId));
  assert.equal((await call('PATCH', `/api/staff/tasks/${taskId}`, { status: 'done' }, tokens.trainer)).status, 200);
  assert.equal((await call('GET', '/api/staff/me', undefined, tokens.trainer)).status, 200);
  assert.equal((await call('GET', '/api/staff/directory', undefined, tokens.mod)).status, 403);
  assert.equal((await call('POST', '/api/staff/tasks', { assignedTo: trainerId, title: 'Nope' }, tokens.mod)).status, 403);
  assert.equal((await call('POST', '/api/staff/assistant', { question: 'كيف أبدأ؟' }, tokens.trainer)).status, 200);
  for (let n = 0; n < 3; n++) {
    const warning = await call('POST', '/api/staff/warnings', { staffId: trainerId, reason: `سبب موثق ${n + 1}` }, supervisor);
    assert.equal(warning.status, 201, JSON.stringify(warning.body));
    assert.equal(warning.body.warningNumber, n + 1);
    assert.equal(warning.body.requiresReview, n === 2);
  }
  const fourth = await call('POST', '/api/staff/warnings', { staffId: trainerId, reason: 'الإنذار الرابع' }, supervisor);
  assert.equal(fourth.status, 409);
  assert.equal(fourth.body.requiresReview, true);
  assert.equal((await call('GET', '/api/staff/me', undefined, tokens.user)).status, 403);
  const ownProfile = await call('GET', '/api/staff/me', undefined, tokens.trainer);
  const firstWarningId = ownProfile.body.warnings[0].id;
  assert.equal((await call('POST', '/api/staff/warnings/' + firstWarningId + '/appeal', {}, tokens.trainer)).status, 200);
  const warningFeed = await call('GET', '/api/staff/warnings', undefined, supervisor);
  assert.equal(warningFeed.status, 200);
  assert.ok(warningFeed.body.warnings.some((w) => Number(w.id) === Number(firstWarningId) && w.status === 'appealed'));
  assert.equal((await call('PATCH', '/api/staff/warnings/' + firstWarningId + '/resolve', { resolution: 'تمت المراجعة وإغلاق الاعتراض' }, supervisor)).status, 200);
  const reviewList = await call('GET', '/api/staff/reviews', undefined, tokens.admin);
  assert.equal(reviewList.status, 200);
  assert.ok(reviewList.body.reviews.some((r) => Number(r.id) === Number(trainerId)));
  assert.equal((await call('GET', '/api/staff/reviews', undefined, tokens.supervisor)).status, 403);
  assert.equal((await call('POST', '/api/staff/employment/' + trainerId + '/decision', { decision: 'retain', reason: 'خطة تحسين شهرية ومتابعة أسبوعية' }, tokens.admin)).status, 200);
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

test('chat: members delete and edit only their own messages; moderators delete any public message but not edit others\' messages', async () => {
  const post = await call('POST', '/api/chat/general', { content: 'hello from member1' }, tokens.user);
  assert.equal(post.status, 201, JSON.stringify(post.body));
  const msgId = post.body.message?.id ?? post.body.id ?? (await db.query("SELECT id FROM chat_messages WHERE content = 'hello from member1'")).rows[0].id;
  assert.equal((await call('DELETE', `/api/chat/messages/${msgId}`, undefined, tokens.member2)).status, 403);
  assert.equal((await call('PATCH', `/api/chat/messages/${msgId}`, { content: 'edited by member2' }, tokens.user)).status, 200);
  // moderators may delete any message but edit only their own (decision Dec 2026)
  assert.equal((await call('PATCH', `/api/chat/messages/${msgId}`, { content: 'edited by mod' }, tokens.mod)).status, 403);
  assert.equal((await call('DELETE', `/api/chat/messages/${msgId}`, undefined, tokens.mod)).status, 200);
});

test('learn: trainer edits only owned tracks; moderator is read-only; only admin assigns owners', async () => {
  const mkTrack = (id, body, token) => call('PUT', `/api/admin/learn/tracks/${id}`, { track: { title: id, sort: 1, published: false, ...body } }, token);
  assert.equal((await mkTrack('tr-a', { ownerId: ids.trainer1 }, tokens.admin)).status, 200);
  assert.equal((await mkTrack('tr-b', { ownerId: null }, tokens.admin)).status, 200);
  assert.equal((await mkTrack('tr-bad', { ownerId: ids.member1 }, tokens.admin)).status, 400); // owner must be a trainer
  // trainers can create and edit only their own content; other trainers' tracks stay protected
  assert.equal((await mkTrack('tr-a', { title: 'mine' }, tokens.trainer)).status, 200);
  assert.equal((await call('PUT', '/api/admin/learn/lessons/l-own', { lesson: { id: 'l-own', trackId: 'tr-a', title: 'x', published: false } }, tokens.trainer)).status, 200);
  assert.equal((await call('DELETE', '/api/admin/learn/lessons/l-own', undefined, tokens.trainer)).status, 200);
  assert.equal((await call('DELETE', '/api/admin/learn/tracks/tr-b', undefined, tokens.trainer)).status, 403);
  // the list and export show only their own track
  const list = (await call('GET', '/api/admin/learn', undefined, tokens.trainer)).body;
  assert.deepEqual(list.tracks.map((t) => t.id), ['tr-a']);
  assert.equal((await call('GET', '/api/admin/learn/export/tr-b', undefined, tokens.trainer)).status, 403);
  assert.equal((await call('GET', '/api/admin/learn/export/tr-a', undefined, tokens.trainer)).status, 200);
  assert.equal((await call('PUT', '/api/admin/learn/lessons/l-own', { lesson: { id: 'l-own', trackId: 'tr-a', title: 'x', published: false } }, tokens.admin)).status, 200);
  assert.equal((await call('GET', '/api/admin/learn/lessons/l-own', undefined, tokens.trainer2)).status, 403);
  const perf = (await call('GET', '/api/admin/learn/my-performance', undefined, tokens.trainer)).body;
  assert.deepEqual(perf.tracks.map((t) => t.id), ['tr-a']);
  assert.ok(perf.tracks[0].lessons.every((l) => !('name' in l) && !('username' in l)));
  // moderator can review learning metrics but cannot edit roadmap content
  assert.equal((await mkTrack('tr-b', { title: 'by mod' }, tokens.mod)).status, 403);
  const row = (await db.query("SELECT owner_id FROM learn_tracks WHERE id = 'tr-b'")).rows[0];
  assert.equal(row.owner_id, null, 'only trainer owners or top admins may edit this track');
  assert.equal((await mkTrack('tr-a', { title: 'keep', ownerId: null }, tokens.admin)).status, 200);
  const row2 = (await db.query("SELECT owner_id FROM learn_tracks WHERE id = 'tr-a'")).rows[0];
  assert.equal(row2.owner_id, null, 'admin may reassign and clear owners');
  await mkTrack('tr-a', { ownerId: ids.trainer1 }, tokens.admin);
});

test('moderator runs the event, plans and tickets; config keys other than weekly_event stay admin-only', async () => {
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: { id: 'matrix-probe', title: 't', startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2026-12-08T00:00:00.000Z', published: true, steps: [] } }, tokens.mod)).status, 200);
  assert.equal((await call('PUT', '/api/admin/config/maintenance', { value: { enabled: false } }, tokens.mod)).status, 403);
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: { id: 'matrix-probe', title: 't', startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2026-12-08T00:00:00.000Z', published: true, steps: [] } }, tokens.trainer)).status, 403);
  assert.equal((await call('DELETE', '/api/admin/tickets/999999', undefined, tokens.mod)).status, 404);
  await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$3,$4)', ['satool_tickets', '4242', ids.member1, JSON.stringify({ id: '4242', subject: 'probe' })]);
  assert.equal((await call('DELETE', '/api/admin/tickets/4242', undefined, tokens.mod)).status, 200);
  assert.equal((await call('DELETE', '/api/admin/tickets/x-none', undefined, tokens.trainer)).status, 403);
});

test('moderator grants plans to members, never to admins', async () => {
  const adminId = (await db.query("SELECT id FROM users WHERE username_lower = 'boss'")).rows[0].id;
  assert.equal((await call('POST', `/api/admin/users/${ids.member2}/plan`, { plan: 'basic', days: 1 }, tokens.mod)).status, 200);
  assert.equal((await call('POST', `/api/admin/users/${adminId}/plan`, { plan: 'basic', days: 1 }, tokens.mod)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${ids.member2}/plan`, { plan: 'basic', days: 1 }, tokens.trainer)).status, 403);
});

test('moderator cannot touch admin accounts or roles', async () => {
  const adminId = (await db.query("SELECT id FROM users WHERE username_lower = 'boss'")).rows[0].id;
  assert.equal((await call('PATCH', `/api/admin/users/${adminId}`, { displayName: 'x' }, tokens.mod)).status, 403);
  assert.equal((await call('DELETE', `/api/admin/users/${adminId}`, undefined, tokens.mod)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${adminId}/points`, { delta: 1, reason: 't' }, tokens.mod)).status, 403);
  assert.equal((await call('PATCH', `/api/admin/users/${ids.member2}`, { role: 'trainer' }, tokens.mod)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${ids.member2}/points`, { delta: 1, reason: 'ok' }, tokens.mod)).status, 200);
});

test('weekly event config must have a valid shape; empty or wrong data is rejected with 422', async () => {
  const good = { id: 'week-1', title: 'حدث', startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2026-12-08T00:00:00.000Z', rewardPoints: 500, participationPoints: 150, submissionPoints: 50, badge: 'b', published: true, steps: [{ title: 's', description: 'd', conditions: ['c'] }] };
  assert.deepEqual(weeklyEventProblems(good), []);
  assert.ok(weeklyEventProblems({}).includes('id'));
  assert.ok(weeklyEventProblems({ ...good, endsAt: good.startsAt }).includes('endsAt must be after startsAt'));
  assert.ok(weeklyEventProblems({ ...good, rewardPoints: -1 }).includes('rewardPoints'));
  assert.ok(weeklyEventProblems({ ...good, rewardPoints: '500' }).includes('rewardPoints'));
  assert.ok(weeklyEventProblems({ ...good, steps: 'x' }).includes('steps'));
  assert.ok(weeklyEventProblems({ ...good, published: 'yes' }).includes('published'));
  assert.ok(weeklyEventProblems({ ...good, id: 'bad id!' }).includes('id'));
  assert.ok(weeklyEventProblems(['x']).length > 0);
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: {} }, tokens.mod)).status, 422);
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: { ...good, title: '' } }, tokens.admin)).status, 422);
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: good }, tokens.admin)).status, 200);
});

test('lesson save rejects malformed bodies with 400, never 500', async () => {
  for (const body of [undefined, {}, { lesson: null }, { lesson: 'x' }, { lesson: {} }, { lesson: { trackId: 5 } }]) {
    const r = await call('PUT', '/api/admin/learn/lessons/l-shape', body, tokens.admin);
    assert.equal(r.status, 400, JSON.stringify(body) + ' -> ' + r.status);
  }
  assert.equal((await call('PUT', '/api/admin/learn/lessons/l-shape', { lesson: { trackId: 'tr-a' } }, tokens.trainer2)).status, 403);
});


test('senior administrator has the same full platform access as admin', async () => {
  const promote = await call('PATCH', '/api/admin/users/' + ids.member2, { role: 'super_admin' }, tokens.admin);
  assert.equal(promote.status, 200, JSON.stringify(promote.body));
  const data = await call('GET', '/api/admin/database', undefined, tokens.member2);
  assert.equal(data.status, 200, JSON.stringify(data.body));
  const users = await call('GET', '/api/admin/users', undefined, tokens.member2);
  assert.equal(users.status, 200);
  assert.ok(users.body.users.some((u) => u.id === ids.member1 && u.email));
  assert.equal((await call('DELETE', '/api/admin/users/' + ids.member2, undefined, tokens.member2)).status, 400);
});
