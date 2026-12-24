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
  for (const [role, name] of [['moderator', 'mod1'], ['supervisor', 'super1'], ['trainer', 'trainer1'], ['trainer', 'trainer2'], ['user', 'member1'], ['user', 'member2']]) {
    const reg = await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: PASS });
    assert.equal(reg.status, 201, JSON.stringify(reg.body));
    await db.query('UPDATE users SET role = $1 WHERE username_lower = $2', [role, name]);
    tokens[name] = (await call('POST', '/api/auth/login', { username: name, password: PASS })).body.token;
    ids[name] = reg.body.user?.id ?? (await db.query('SELECT id FROM users WHERE username_lower = $1', [name])).rows[0].id;
  }
  tokens.mod = tokens.mod1; tokens.supervisor = tokens.super1; tokens.trainer = tokens.trainer1; tokens.user = tokens.member1;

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
  assert.deepEqual([...ROLES], ['admin', 'supervisor', 'moderator', 'trainer', 'user']);
  assert.equal(hasRole({ role: 'moderator' }, ['admin', 'moderator']), true);
  assert.equal(hasRole(null, ['admin']), false);
});

// route -> ranks allowed (anything not listed must get 403)
const MATRIX = [
  // Moderators can inspect and moderate ordinary members; only leadership changes balances.
  ['GET', '/api/admin/users', ['admin', 'supervisor', 'moderator']],
  ['PATCH', '/api/admin/users/999999', ['admin', 'supervisor', 'moderator']],
  ['POST', '/api/admin/users/999999/points', ['admin', 'supervisor']],
  ['DELETE', '/api/admin/users/999999', ['admin']],
  // Financial controls are leadership-only; critical system and raw-data controls are admin-only.
  ['GET', '/api/admin/codes', ['admin']],
  ['GET', '/api/admin/treasury', ['admin']],
  ['GET', '/api/admin/plans', ['admin', 'supervisor']],
  ['POST', '/api/admin/users/999999/plan', ['admin', 'supervisor']],
  ['PUT', '/api/admin/config/weekly_event', ['admin', 'supervisor']],
  ['GET', '/api/admin/maintenance', ['admin']],
  ['PUT', '/api/admin/config/maintenance', ['admin']],
  ['GET', '/api/admin/audit', ['admin']],
  ['GET', '/api/admin/database', ['admin']],
  ['GET', '/api/admin/economy', ['admin', 'supervisor']],
  ['PUT', '/api/admin/economy', ['admin', 'supervisor']],
  ['GET', '/api/admin/roulette', ['admin', 'supervisor']],
  ['PUT', '/api/admin/roulette', ['admin', 'supervisor']],
  ['GET', '/api/admin/daily-reports', ['admin', 'supervisor']],
  ['POST', '/api/admin/daily-reports/run-now', ['admin', 'supervisor']],
  ['GET', '/api/admin/database/export/points_log', ['admin', 'supervisor']],
  // Community operations are available to moderators and leadership.
  ['GET', '/api/admin/stats', ['admin', 'supervisor', 'moderator']],
  ['GET', '/api/admin/chat/moderation', ['admin', 'supervisor', 'moderator']],
  ['GET', '/api/admin/chat/messages', ['admin', 'supervisor', 'moderator']],
  ['GET', '/api/admin/chat/reports', ['admin', 'supervisor', 'moderator']],
  ['PUT', '/api/admin/chat/filter', ['admin', 'supervisor', 'moderator']],
  ['POST', '/api/admin/chat/warnings/reset', ['admin', 'supervisor', 'moderator']],
  ['GET', '/api/admin/events/entries', ['admin', 'supervisor', 'moderator']],
  ['POST', '/api/admin/support/ai-process-pending', ['admin', 'supervisor', 'moderator']],
  // Learning: trainers edit their own tracks; leadership manages platform-wide content and analytics.
  ['GET', '/api/admin/learn', ['admin', 'supervisor', 'trainer']],
  ['GET', '/api/admin/learn/my-performance', ['admin', 'supervisor', 'trainer']],
  ['POST', '/api/admin/learn/lesson-check', ['admin', 'supervisor', 'trainer']],
  ['GET', '/api/admin/learn/performance', ['admin', 'supervisor']],
  ['GET', '/api/admin/learn/stats', ['admin', 'supervisor']],
  ['GET', '/api/admin/learn/certificates', ['admin', 'supervisor']],
  ['DELETE', '/api/admin/learn/tracks/x-none', ['admin', 'supervisor']],
  ['POST', '/api/admin/learn/import', ['admin', 'supervisor', 'trainer']],
  ['GET', '/api/admin/learn/specs', ['admin', 'supervisor']],
  ['PUT', '/api/admin/learn/specs/x-none', ['admin', 'supervisor']],
  ['PUT', '/api/admin/learn/spec-catalog/x-none', ['admin', 'supervisor']],
];

test('route matrix: each rank reaches only its own routes, everything else is 403', async () => {
  for (const [method, path, allowed] of MATRIX) {
    for (const who of ['admin', 'supervisor', 'mod', 'trainer', 'user']) {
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
  tokens.member2 = (await call('POST', '/api/auth/login', { username: 'member2', password: PASS })).body.token;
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

test('moderators cannot manage community tools owned by other members; supervisors can', async () => {
  const tool = { id: 'member-tool-guard', userId: ids.member1, name: 'عضو', price: 0, isPublic: true };
  assert.equal((await call('POST','/api/shared/satool_user_tools/ops',{add:[tool]},tokens.user)).status,200);
  await call('POST','/api/shared/satool_user_tools/ops',{update:[{...tool,name:'تعديل المودريتر'}]},tokens.mod);
  let row = (await db.query("SELECT data FROM shared_items WHERE key = 'satool_user_tools' AND item_id = $1",[tool.id])).rows[0];
  assert.equal(JSON.parse(row.data).name,'عضو');
  await call('POST','/api/shared/satool_user_tools/ops',{remove:[tool.id]},tokens.mod);
  row = (await db.query("SELECT data FROM shared_items WHERE key = 'satool_user_tools' AND item_id = $1",[tool.id])).rows[0];
  assert.ok(row,'moderator must not delete another member tool');
  await call('POST','/api/shared/satool_user_tools/ops',{update:[{...tool,name:'مراجعة المشرف'}]},tokens.supervisor);
  row = (await db.query("SELECT data FROM shared_items WHERE key = 'satool_user_tools' AND item_id = $1",[tool.id])).rows[0];
  assert.equal(JSON.parse(row.data).name,'مراجعة المشرف');
});

test('trainer can edit only owned roadmap tracks; supervisor can assign and review all tracks', async () => {
  const mkTrack = (id, body, token) => call('PUT', `/api/admin/learn/tracks/${id}`, { track: { title: id, sort: 1, published: false, ...body } }, token);
  assert.equal((await mkTrack('tr-a', { ownerId: ids.trainer1 }, tokens.admin)).status, 200);
  assert.equal((await mkTrack('tr-b', { ownerId: null }, tokens.admin)).status, 200);
  assert.equal((await mkTrack('tr-bad', { ownerId: ids.member1 }, tokens.admin)).status, 400);
  assert.equal((await mkTrack('tr-own', { title: 'trainer created', visual: { layout: 'timeline', theme: 'blueprint', accent: 'violet' }, units: [{ id: 'unit-own', title: 'وحدتي', lessons: [] }] }, tokens.trainer)).status, 200);
  const ownDesign = (await db.query("SELECT data FROM learn_tracks WHERE id = 'tr-own'")).rows[0];
  assert.deepEqual(JSON.parse(ownDesign.data).visual, { layout: 'timeline', theme: 'blueprint', accent: 'violet' }, 'trainer can save roadmap layout and visual theme');
  const own = (await db.query("SELECT owner_id FROM learn_tracks WHERE id = 'tr-own'")).rows[0];
  assert.equal(own.owner_id, ids.trainer1, 'new trainer tracks are automatically assigned to their creator');
  assert.equal((await mkTrack('tr-a', { title: 'mine' }, tokens.trainer)).status, 200);
  assert.equal((await mkTrack('tr-b', { title: 'not mine' }, tokens.trainer)).status, 403);
  assert.equal((await mkTrack('tr-b', { title: 'by supervisor', ownerId: ids.trainer2 }, tokens.supervisor)).status, 200);
  const assigned = (await db.query("SELECT owner_id FROM learn_tracks WHERE id = 'tr-b'")).rows[0];
  assert.equal(assigned.owner_id, ids.trainer2);
  assert.equal((await mkTrack('tr-a', { title: 'by mod' }, tokens.mod)).status, 403);
  const trainerLesson = {
    id: 'trainer-lesson', trackId: 'tr-own', title: 'درس من إعداد المدرب',
    intro: 'هذا تمهيد تعليمي مكتمل يتجاوز الحد الأدنى المطلوب للنشر ويشرح موضوع الدرس للمتعلمين.',
    goals: ['فهم الفكرة الأساسية', 'تطبيق المفهوم عملياً'],
    sections: [
      { title: 'مقدمة', body: ['هذا محتوى تعليمي مفصل للدرس. '.repeat(18)] },
      { title: 'تطبيق', body: ['هذا محتوى إضافي يشرح خطوات التطبيق والأمثلة. '.repeat(18)] },
    ],
    summary: ['مراجعة المفاهيم', 'تطبيق عملي'],
    quiz: [
      { q: 'سؤال واحد؟', options: ['أ', 'ب'], answer: 0 },
      { q: 'سؤال اثنان؟', options: ['أ', 'ب'], answer: 1 },
      { q: 'سؤال ثلاثة؟', options: ['أ', 'ب'], answer: 0 },
      { q: 'سؤال أربعة؟', options: ['أ', 'ب'], answer: 1 },
    ],
    published: true,
  };
  const publishedByTrainer = await call('PUT', '/api/admin/learn/lessons/trainer-lesson', { lesson: trainerLesson }, tokens.trainer);
  assert.equal(publishedByTrainer.status, 200, JSON.stringify(publishedByTrainer.body));
  assert.equal((await db.query("SELECT published FROM learn_lessons WHERE id = 'trainer-lesson'")).rows[0].published, 1, 'trainer can publish a complete lesson in their own track');
  assert.equal((await call('PUT', '/api/admin/learn/lessons/l-own', { lesson: { id: 'l-own', trackId: 'tr-a', title: 'x', published: false } }, tokens.trainer)).status, 200);
  assert.equal((await call('GET', '/api/admin/learn/lessons/l-own', undefined, tokens.trainer2)).status, 403);
  const list = (await call('GET', '/api/admin/learn', undefined, tokens.trainer)).body;
  assert.deepEqual(list.tracks.map((t) => t.id).sort(), ['tr-a', 'tr-own']);
  assert.equal((await call('GET', '/api/admin/learn/export/tr-b', undefined, tokens.trainer)).status, 403);
  assert.equal((await call('GET', '/api/admin/learn/export/tr-a', undefined, tokens.trainer)).status, 200);
  const perf = (await call('GET', '/api/admin/learn/my-performance', undefined, tokens.trainer)).body;
  assert.deepEqual(perf.tracks.map((t) => t.id).sort(), ['tr-a', 'tr-own']);
});

test('moderator runs the event, plans and tickets; config keys other than weekly_event stay admin-only', async () => {
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: { id: 'matrix-probe', title: 't', startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2026-12-08T00:00:00.000Z', published: true, steps: [] } }, tokens.mod)).status, 403);
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: { id: 'matrix-probe', title: 't', startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2026-12-08T00:00:00.000Z', published: true, steps: [] } }, tokens.supervisor)).status, 200);
  assert.equal((await call('PUT', '/api/admin/config/maintenance', { value: { enabled: false } }, tokens.mod)).status, 403);
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: { id: 'matrix-probe', title: 't', startsAt: '2026-12-01T00:00:00.000Z', endsAt: '2026-12-08T00:00:00.000Z', published: true, steps: [] } }, tokens.trainer)).status, 403);
  assert.equal((await call('DELETE', '/api/admin/tickets/999999', undefined, tokens.mod)).status, 404);
  await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$3,$4)', ['satool_tickets', '4242', ids.member1, JSON.stringify({ id: '4242', subject: 'probe' })]);
  assert.equal((await call('DELETE', '/api/admin/tickets/4242', undefined, tokens.mod)).status, 200);
  assert.equal((await call('DELETE', '/api/admin/tickets/x-none', undefined, tokens.trainer)).status, 403);
});

test('only leadership can grant plans to members', async () => {
  const adminId = (await db.query("SELECT id FROM users WHERE username_lower = 'boss'")).rows[0].id;
  assert.equal((await call('POST', `/api/admin/users/${ids.member2}/plan`, { plan: 'basic', days: 1 }, tokens.mod)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${ids.member2}/plan`, { plan: 'basic', days: 1 }, tokens.supervisor)).status, 200);
  assert.equal((await call('POST', `/api/admin/users/${adminId}/plan`, { plan: 'basic', days: 1 }, tokens.mod)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${ids.member2}/plan`, { plan: 'basic', days: 1 }, tokens.trainer)).status, 403);
});

test('moderator cannot touch admin accounts or roles', async () => {
  const adminId = (await db.query("SELECT id FROM users WHERE username_lower = 'boss'")).rows[0].id;
  assert.equal((await call('PATCH', `/api/admin/users/${adminId}`, { displayName: 'x' }, tokens.mod)).status, 403);
  assert.equal((await call('DELETE', `/api/admin/users/${adminId}`, undefined, tokens.mod)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${adminId}/points`, { delta: 1, reason: 't' }, tokens.mod)).status, 403);
  assert.equal((await call('PATCH', `/api/admin/users/${ids.member2}`, { role: 'trainer' }, tokens.mod)).status, 403);
  assert.equal((await call('POST', `/api/admin/users/${ids.member2}/points`, { delta: 1, reason: 'ok' }, tokens.mod)).status, 403);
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
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: {} }, tokens.supervisor)).status, 422);
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: { ...good, title: '' } }, tokens.admin)).status, 422);
  assert.equal((await call('PUT', '/api/admin/config/weekly_event', { value: good }, tokens.admin)).status, 200);
});

test('lesson save rejects malformed bodies with 400, never 500', async () => {
  for (const body of [undefined, {}, { lesson: null }, { lesson: 'x' }, { lesson: {} }, { lesson: { trackId: 5 } }]) {
    const r = await call('PUT', '/api/admin/learn/lessons/l-shape', body, tokens.admin);
    assert.equal(r.status, 400, JSON.stringify(body) + ' -> ' + r.status);
  }
  assert.equal((await call('PUT', '/api/admin/learn/lessons/l-shape', { lesson: { trackId: 'tr-b' } }, tokens.trainer)).status, 403);
});
