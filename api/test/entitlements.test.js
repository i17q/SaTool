import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { FEATURES, PLAN_IDS } from '../entitlements.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1')
    .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return {
    async query(sql, params = []) {
      const q = tr(sql); const st = s.prepare(q);
      if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) };
      st.run(...params); return { rows: [] };
    },
  };
}

let server, base, db, boss, free, basic, pro, elite;
const ISO_FUTURE = () => new Date(Date.now() + 30 * 86400000).toISOString();
const ISO_PAST = () => new Date(Date.now() - 86400000).toISOString();

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  boss = (await call('POST', '/api/auth/login', { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' })).body;
  free = (await call('POST', '/api/auth/register', { username: 'fayez', email: 'fayez@t.example', password: 'longenough1' })).body;
  basic = (await call('POST', '/api/auth/register', { username: 'bassam', email: 'bassam@t.example', password: 'longenough2' })).body;
  pro = (await call('POST', '/api/auth/register', { username: 'prof', email: 'prof@t.example', password: 'longenough3' })).body;
  elite = (await call('POST', '/api/auth/register', { username: 'elham', email: 'elham@t.example', password: 'longenough4' })).body;
  await setPlan(basic, 'basic', ISO_FUTURE());
  await setPlan(pro, 'pro', ISO_FUTURE());
  await setPlan(elite, 'elite', ISO_FUTURE());
});
test.after(() => server.close());

async function setPlan(u, plan, expiresAt) {
  await db.query('DELETE FROM user_plans WHERE user_id = $1', [u.user.id]);
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [u.user.id, plan, expiresAt]);
}
async function call(method, path, body, token) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
const ask = (u) => call('POST', '/api/ai/ask', { question: 'hello there' }, u.token);
const feat = async (u, id) => (await call('GET', '/api/plans/entitlements', undefined, u.token)).body.features.find((f) => f.id === id);

test('catalogue: every feature has a value for all four plans and every section is listed', async () => {
  const m = (await call('GET', '/api/plans/matrix')).body.features;
  assert.equal(m.length, FEATURES.length);
  const sections = new Set(m.map((f) => f.section));
  for (const s of ['roadmap', 'labs', 'learning_room', 'assessments', 'bounty', 'marketplace', 'ai_tools', 'uploads']) assert.ok(sections.has(s), s);
  for (const f of m) for (const p of PLAN_IDS) assert.ok(f.values[p] !== undefined, `${f.id}.${p}`);
});

test('free plan: learning room limit is enforced on the server, and refused calls do not use up the quota', async () => {
  for (let i = 0; i < 15; i++) assert.equal((await ask(free)).status, 200);
  const blocked = await ask(free);
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.error, 'limit_reached');
  assert.equal(blocked.body.limit, 15);
  const f = await feat(free, 'learning_room.ai_questions');
  assert.equal(f.value, 15);
  assert.equal(f.used, 15);
  assert.equal(f.remaining, 0);
});

test('basic plan gets its own, higher limit, not the pro or elite one', async () => {
  for (let i = 0; i < 6; i++) assert.equal((await ask(basic)).status, 200);
  const f = await feat(basic, 'learning_room.ai_questions');
  assert.equal(f.value, 50);
  assert.equal(f.used, 6);
});

test('elite gets the largest limit', async () => {
  assert.equal((await feat(elite, 'learning_room.ai_questions')).value, 500);
  assert.equal((await feat(pro, 'learning_room.ai_questions')).value, 150);
});

test('failed requests refund their reserved use (invalid tool id is a 400, never a 403 from the quota)', async () => {
  for (let i = 0; i < 4; i++) {
    const r = await call('POST', '/api/tools/purchase', { toolId: 'no-such-tool' }, free.token);
    assert.notEqual(r.status, 403, 'quota must not be used by a failed purchase');
  }
  assert.equal((await feat(free, 'marketplace.purchases')).used, 0);
});

test('bool features follow the plan: paid cases open for basic and up, not for free', async () => {
  assert.equal((await feat(free, 'bounty.paid_cases')).allowed, false);
  assert.equal((await feat(basic, 'bounty.paid_cases')).allowed, true);
  assert.equal((await feat(elite, 'bounty.paid_cases')).allowed, true);
  assert.equal((await feat(free, 'roadmap.premium_lessons')).allowed, false);
  assert.equal((await feat(basic, 'roadmap.premium_lessons')).allowed, true);
  assert.equal((await feat(free, 'labs.premium')).allowed, false);
  assert.equal((await feat(basic, 'labs.premium')).allowed, false, 'advanced labs are Elite-only');
  assert.equal((await feat(pro, 'labs.premium')).allowed, false, 'advanced labs are Elite-only');
  assert.equal((await feat(elite, 'labs.premium')).allowed, true);
});

test('expired subscription returns the user to free limits and keeps purchased points', async () => {
  const u = (await call('POST', '/api/auth/register', { username: 'expiry', email: 'expiry@t.example', password: 'longenough5' })).body;
  await setPlan(u, 'elite', ISO_PAST());
  await db.query('UPDATE users SET points = 777 WHERE id = $1', [u.user.id]);
  const e = (await call('GET', '/api/plans/entitlements', undefined, u.token)).body;
  assert.equal(e.plan, 'free');
  assert.equal((await feat(u, 'learning_room.ai_questions')).value, 15);
  assert.equal((await call('GET', '/api/auth/me', undefined, u.token)).body.user.points, 777);
});

test('renewal (buying again) extends the same plan without resetting usage', async () => {
  const u = pro;
  await setPlan(u, 'pro', ISO_FUTURE());
  for (let i = 0; i < 3; i++) assert.equal((await ask(u)).status, 200);
  await setPlan(u, 'pro', ISO_FUTURE());
  assert.equal((await feat(u, 'learning_room.ai_questions')).used, 3);
});

test('admin can change one plan value; others stay as they were; non-admins cannot change it', async () => {
  assert.equal((await call('PUT', '/api/admin/entitlements', { values: { 'learning_room.ai_questions': { free: 1 } } }, free.token)).status, 403);
  const save = await call('PUT', '/api/admin/entitlements', { values: { 'learning_room.ai_questions': { free: 1 } } }, boss.token);
  assert.equal(save.status, 200);
  const changed = save.body.features.find((f) => f.id === 'learning_room.ai_questions');
  assert.equal(changed.values.free, 1);
  assert.equal(changed.values.basic, 50);
  // the free user spent 15 earlier today, so the new limit of 1 is already reached
  assert.equal((await ask(free)).status, 403);
  // restore the default
  await call('PUT', '/api/admin/entitlements', { values: { 'learning_room.ai_questions': { free: 5 } } }, boss.token);
});

test('admin save rejects unknown features, wrong types and negative limits', async () => {
  assert.equal((await call('PUT', '/api/admin/entitlements', { values: { 'nope.x': { free: 1 } } }, boss.token)).status, 400);
  assert.equal((await call('PUT', '/api/admin/entitlements', { values: { 'bounty.paid_cases': { basic: 5 } } }, boss.token)).status, 400);
  assert.equal((await call('PUT', '/api/admin/entitlements', { values: { 'labs.runs': { pro: -1 } } }, boss.token)).status, 400);
  assert.equal((await call('PUT', '/api/admin/entitlements', { values: { 'labs.runs': { pro: 1.5 } } }, boss.token)).status, 400);
});

test('bool override works per plan: enabling paid cases for free only affects free', async () => {
  await call('PUT', '/api/admin/entitlements', { values: { 'bounty.paid_cases': { free: true } } }, boss.token);
  assert.equal((await feat(free, 'bounty.paid_cases')).allowed, true);
  assert.equal((await feat(basic, 'bounty.paid_cases')).allowed, true);
  await call('PUT', '/api/admin/entitlements', { values: { 'bounty.paid_cases': { free: false } } }, boss.token);
  assert.equal((await feat(free, 'bounty.paid_cases')).allowed, false);
});

test('uploads limit now comes from the catalogue: free 15, basic 50', async () => {
  assert.equal((await call('GET', '/api/files', undefined, free.token)).body.limit, 15);
  assert.equal((await call('GET', '/api/files', undefined, basic.token)).body.limit, 50);
});

test('optional specializations: 2 for free and basic, 3 for pro, 5 for elite', async () => {
  const want = { free: 2, basic: 2, pro: 3, elite: 5 };
  for (const [u, n] of [[free, 'free'], [basic, 'basic'], [pro, 'pro'], [elite, 'elite']]) {
    assert.equal((await feat(u, 'roadmap.optional_specs')).value, want[n]);
  }
});

test('publishing without the cadence: pro and elite only (basic keeps the cadence)', async () => {
  assert.equal((await feat(basic, 'marketplace.unlimited_publish')).allowed, false);
  assert.equal((await feat(pro, 'marketplace.unlimited_publish')).allowed, true);
  assert.equal((await feat(elite, 'marketplace.unlimited_publish')).allowed, true);
});

test('final exams stay open to free users (no change to existing access) and the catalogue says so', async () => {
  assert.equal((await feat(free, 'roadmap.final_exams')).allowed, true);
  const r = await call('POST', '/api/learn/exams/final:python', {}, free.token);
  assert.notEqual(r.body.error, 'plan_required');
});

test('tool-file storage comes from the catalogue: 100, 250, 500, 1000 MB', async () => {
  assert.equal((await feat(free, 'uploads.tool_storage_mb')).value, 100);
  assert.equal((await feat(basic, 'uploads.tool_storage_mb')).value, 250);
  assert.equal((await feat(pro, 'uploads.tool_storage_mb')).value, 500);
  assert.equal((await feat(elite, 'uploads.tool_storage_mb')).value, 1000);
});

test('lab concurrency: open sessions count against the plan limit; expired or ended ones do not; ending frees a slot', async () => {
  const u = free;
  const open = (key, expires) => db.query("INSERT INTO lab_sessions (user_id, lab_key, started_at, expires_at, status) VALUES ($1,$2,$3,$4,'active')", [u.user.id, key, new Date().toISOString(), expires]);
  const future = new Date(Date.now() + 600000).toISOString();
  const past = new Date(Date.now() - 600000).toISOString();
  // free: limit 1
  await open('lab:a', future);
  assert.equal((await feat(u, 'labs.concurrent')).allowed, false);
  assert.equal((await feat(u, 'labs.concurrent')).used, 1);
  // an expired session does not count
  await db.query("UPDATE lab_sessions SET expires_at = $2 WHERE user_id = $1", [u.user.id, past]);
  assert.equal((await feat(u, 'labs.concurrent')).used, 0);
  assert.equal((await feat(u, 'labs.concurrent')).allowed, true);
  // ending a session through the API frees the slot and keeps the row
  await db.query("UPDATE lab_sessions SET expires_at = $2 WHERE user_id = $1", [u.user.id, future]);
  const list = (await call('GET', '/api/labs/sessions', undefined, u.token)).body;
  assert.equal(list.active, 1);
  assert.equal(list.limit, 1);
  assert.equal((await call('DELETE', '/api/labs/sessions/a', undefined, u.token)).status, 200);
  assert.equal((await call('GET', '/api/labs/sessions', undefined, u.token)).body.active, 0);
  const rows = (await db.query("SELECT status FROM lab_sessions WHERE user_id = $1", [u.user.id])).rows;
  assert.equal(rows.length, 1, 'session rows are kept for audit');
  // basic: limit 2
  const b = basic;
  await db.query("INSERT INTO lab_sessions (user_id, lab_key, started_at, expires_at, status) VALUES ($1,'lab:x',$2,$3,'active'), ($1,'lab:y',$2,$3,'active')", [b.user.id, new Date().toISOString(), future]);
  assert.equal((await feat(b, 'labs.concurrent')).value, 2);
  assert.equal((await feat(b, 'labs.concurrent')).allowed, false);
});

test('courses: free courses open to every signed-in user; paid and advanced need the plan; links never leave the server otherwise', async () => {
  assert.equal((await call('GET', '/api/courses/1/video')).status, 401);
  assert.equal((await call('GET', '/api/courses/999/video', undefined, free.token)).status, 404);
  const f1 = await call('GET', '/api/courses/1/video', undefined, free.token);
  assert.equal(f1.status, 200); assert.match(f1.body.url, /youtube\.com\/embed\//);
  const locked = await call('GET', '/api/courses/4/video', undefined, free.token);
  assert.equal(locked.status, 403); assert.equal(locked.body.error, 'plan_required'); assert.equal(locked.body.url, undefined);
  assert.equal((await call('GET', '/api/courses/4/video', undefined, basic.token)).status, 200);
  assert.equal((await call('GET', '/api/courses/20/video', undefined, free.token)).status, 403, 'advanced is locked for free');
  assert.equal((await call('GET', '/api/courses/20/video', undefined, basic.token)).status, 403, 'advanced is Elite-only');
  assert.equal((await call('GET', '/api/courses/20/video', undefined, pro.token)).status, 403, 'advanced is Elite-only');
  assert.equal((await call('GET', '/api/courses/20/video', undefined, elite.token)).status, 200);
});

test('courses: admin can move a course tier (free/paid/advanced), with validation; non-admins cannot', async () => {
  assert.equal((await call('PUT', '/api/admin/course-tiers', { tiers: { 4: 'free' } }, free.token)).status, 403);
  assert.equal((await call('PUT', '/api/admin/course-tiers', { tiers: { 4: 'gold' } }, boss.token)).status, 400);
  assert.equal((await call('PUT', '/api/admin/course-tiers', { tiers: { 999: 'free' } }, boss.token)).status, 400);
  assert.equal((await call('PUT', '/api/admin/course-tiers', { tiers: { 4: 'free' } }, boss.token)).status, 200);
  assert.equal((await call('GET', '/api/courses/4/video', undefined, free.token)).status, 200);
  assert.equal((await call('PUT', '/api/admin/course-tiers', { tiers: { 4: 'paid' } }, boss.token)).status, 200);
  assert.equal((await call('GET', '/api/courses/4/video', undefined, free.token)).status, 403);
});

test('courses: no video link is shipped in the course page source', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../src/pages/courses.tsx', import.meta.url), 'utf8');
  assert.equal(/youtube\.com\/embed/.test(src), false);
});

test('legacy bounty scenarios use the catalogue: the premium flag follows bounty.paid_cases', async () => {
  assert.equal((await call('GET', '/api/bounty-lab/scenarios', undefined, free.token)).body.premium, false);
  assert.equal((await call('GET', '/api/bounty-lab/scenarios', undefined, basic.token)).body.premium, true);
  assert.equal((await call('GET', '/api/bounty-lab/scenarios', undefined, elite.token)).body.premium, true);
});


// Fixture lessons (not curriculum ids): one with an Elite-only advanced lab, one with a normal lab.
test('labPremium: the advanced lab is refused for free, basic and pro, and allowed for elite (server side)', async () => {
  const track = { id: 'fx-track', title: 'مسار اختبار', sort: 0, units: [{ id: 'fx-u1', title: 'وحدة', lessons: ['fx-adv-lab'] }, { id: 'fx-u2', title: 'وحدة', lessons: ['fx-std-lab'] }] };
  const lab = { title: 'مختبر تجريبي', steps: [{ prompt: 'اختر', options: ['أ', 'ب'], answer: 0 }] };
  const lesson = (id, labPremium) => ({ id, title: id, minutes: 5, level: 'intermediate', intro: 'تمهيد', sections: [], goals: [], terms: [], summary: 'ملخص', quiz: [], exercises: [], lab, labPremium, contentPremium: false });
  await db.query('INSERT INTO learn_tracks (id, sort, published, data) VALUES ($1,$2,1,$3)', [track.id, 0, JSON.stringify(track)]);
  await db.query('INSERT INTO learn_lessons (id, track_id, published, data) VALUES ($1,$2,1,$3)', ['fx-adv-lab', track.id, JSON.stringify(lesson('fx-adv-lab', true))]);
  await db.query('INSERT INTO learn_lessons (id, track_id, published, data) VALUES ($1,$2,1,$3)', ['fx-std-lab', track.id, JSON.stringify(lesson('fx-std-lab', false))]);
  for (const [u, name] of [[free, 'free'], [basic, 'basic'], [pro, 'pro']]) {
    const r = await call('GET', '/api/learn/lessons/fx-adv-lab', undefined, u.token);
    assert.equal(r.status, 200, `${name}: lesson opens`);
    assert.equal(r.body.lesson.labLocked, true, `${name}: advanced lab must be reported as locked`);
    assert.equal(r.body.labSessionId ?? null, null, `${name}: no lab session may be opened`);
    const submit = await call('POST', '/api/learn/lessons/fx-adv-lab/lab/submit', { sessionId: 'x', answers: {} }, u.token);
    assert.equal(submit.status, 403, `${name}: submit must be refused`);
    assert.equal(submit.body.error, 'plan_required', `${name}: refusal must name the plan requirement`);
  }
  const e = await call('GET', '/api/learn/lessons/fx-adv-lab', undefined, elite.token);
  assert.equal(e.body.lesson.labLocked, false, 'elite: advanced lab is open');
  assert.ok(e.body.labSessionId, 'elite: a lab session is opened');
  // the normal-lab lesson sits behind the advanced one for normal users; admin bypasses the sequence gate
  const std = await call('GET', '/api/learn/lessons/fx-std-lab', undefined, boss.token);
  assert.equal(std.body.lesson.labLocked, false, 'a normal lab is never reported as locked');
});

test('each account gets exactly its plan column from the catalogue (every feature, four accounts)', async () => {
  const accounts = [[free, 'free'], [basic, 'basic'], [pro, 'pro'], [elite, 'elite']];
  for (const [u, plan] of accounts) {
    const got = (await call('GET', '/api/plans/entitlements', undefined, u.token)).body.features;
    assert.equal(got.length, FEATURES.length, plan);
    for (const f of FEATURES) {
      const row = got.find((g) => g.id === f.id);
      assert.ok(row, `${plan}:${f.id} missing`);
      const want = f.values[plan];
      if (typeof want === 'boolean') assert.equal(row.allowed, want, `${plan}:${f.id}`);
      else assert.equal(row.value, want, `${plan}:${f.id}`);
    }
  }
});

test('plans differ where the matrix says they differ: Pro-only and Elite-only features are not shared', async () => {
  const bools = (p) => FEATURES.filter((f) => typeof f.values[p] === 'boolean' && f.values[p]).map((f) => f.id);
  const eliteOnly = FEATURES.filter((f) => typeof f.values.elite === 'boolean' && f.values.elite && !f.values.pro).map((f) => f.id);
  assert.deepEqual(eliteOnly.sort(), ['courses.advanced', 'labs.premium'].sort());
  assert.ok(bools('pro').includes('marketplace.unlimited_publish') && !bools('basic').includes('marketplace.unlimited_publish'));
  assert.ok(!bools('free').includes('bounty.paid_cases') && bools('basic').includes('bounty.paid_cases'));
});
