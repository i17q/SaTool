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
const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' })).body.token;


const good = (title) => ({
  title, minutes: 10, intro: 'مقدمة طويلة بما يكفي لتجاوز حد الأربعين حرفاً في فحص النشر.', goals: ['هدف أول', 'هدف ثاني'],
  sections: [{ title: 'القسم الأول', body: ['x'.repeat(2100)] }, { title: 'القسم الثاني', body: ['y'.repeat(2100)] }],
  summary: ['ملخص 1', 'ملخص 2'],
  quiz: Array.from({ length: 8 }, (_, i) => ({ type: 'mcq', q: 'سؤال ' + i + '؟', options: ['أ', 'ب', 'ج', 'د'], answer: 0, why: 'لأن' })),
  exercises: Array.from({ length: 3 }, (_, i) => ({ kind: 'py', title: 'تدريب ' + (i + 1), task: 'اكتب برنامجاً بسيطاً يطبع النتيجة المطلوبة.', starter: '', expected: 'SaTool', solution: 'print("SaTool")' })),
});
const unitsOf = async (id) => (await call('GET', `/api/admin/learn/export/${id}`, null, boss)).body.track.units;

test('custom specialization: create, validate, appears in catalog under maintenance, delete', async () => {
  const bad = await call('PUT', '/api/admin/learn/spec-catalog/Bad_ID', { spec: { ar: 'س' } }, boss);
  assert.equal(bad.status, 400);
  assert.equal((await call('PUT', '/api/admin/learn/spec-catalog/python', { spec: { ar: 'س', desc: 'وصف طويل كفاية' } }, boss)).status, 409);
  assert.equal((await call('PUT', '/api/admin/learn/spec-catalog/data-sci', { spec: { ar: '', desc: 'وصف طويل كفاية' } }, boss)).status, 400);
  const ok = await call('PUT', '/api/admin/learn/spec-catalog/data-sci', { spec: { ar: 'علم البيانات', desc: 'تحليل البيانات من الصفر', goals: 'هدف 1\nهدف 2', skills: ['pandas'] } }, boss);
  assert.equal(ok.body.created, true);
  const u = await reg('cs_user');
  const s = (await call('GET', '/api/learn/specs', null, u)).body.specs.find((x) => x.id === 'data-sci');
  assert.ok(s && s.maintenance && !s.available);
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'data-sci' }, u)).status, 503);
  const adm = (await call('GET', '/api/admin/learn/specs', null, boss)).body.specs.find((x) => x.id === 'data-sci');
  assert.equal(adm.custom, true); assert.deepEqual(adm.goals, ['هدف 1', 'هدف 2']);
  assert.equal((await call('DELETE', '/api/admin/learn/spec-catalog/python', null, boss)).status, 409);
  assert.equal((await call('DELETE', '/api/admin/learn/spec-catalog/data-sci', null, boss)).status, 200);
  assert.equal((await call('GET', '/api/learn/specs', null, u)).body.specs.some((x) => x.id === 'data-sci'), false);
});

test('new lesson is attached to a unit automatically and removed from it on delete', async () => {
  await call('PUT', '/api/admin/learn/tracks/mytrack', { track: { title: 'مسار تجريبي', units: [] } }, boss);
  const r = await call('PUT', '/api/admin/learn/lessons/my-l1', { lesson: { ...good('درس 1'), trackId: 'mytrack', published: true } }, boss);
  assert.equal(r.status, 200); assert.ok(r.body.attachedTo);
  assert.deepEqual((await unitsOf('mytrack')).flatMap((x) => x.lessons), ['my-l1']);
  await call('PUT', '/api/admin/learn/lessons/my-l1', { lesson: { ...good('درس 1 معدّل'), trackId: 'mytrack', published: true } }, boss);
  assert.deepEqual((await unitsOf('mytrack')).flatMap((x) => x.lessons), ['my-l1']);
  await call('DELETE', '/api/admin/learn/lessons/my-l1', null, boss);
  assert.deepEqual((await unitsOf('mytrack')).flatMap((x) => x.lessons), []);
});

test('lesson on a missing track is refused with a clear message; incomplete lesson cannot publish', async () => {
  const a = await call('PUT', '/api/admin/learn/lessons/orphan', { lesson: { ...good('x'), trackId: 'nope-track' } }, boss);
  assert.equal(a.status, 404); assert.ok(a.body.message);
  const b = await call('PUT', '/api/admin/learn/lessons/thin', { lesson: { title: 'قصير', trackId: 'mytrack', published: true } }, boss);
  assert.equal(b.status, 422); assert.ok(b.body.problems.length > 3);
});

test('lesson-check reports problems and stats without saving', async () => {
  const r = await call('POST', '/api/admin/learn/lesson-check', { lesson: good('فحص') }, boss);
  assert.deepEqual(r.body.problems, []); assert.equal(r.body.stats.quiz, 8); assert.equal(r.body.stats.exercises, 3);
  const t = await call('POST', '/api/admin/learn/lesson-check', { lesson: { title: 'فقط' } }, boss);
  assert.ok(t.body.problems.includes('quiz(8+)')); assert.ok(t.body.problems.includes('exercises(3+)'));
  assert.equal((await call('GET', '/api/admin/learn/lessons/check', null, boss)).status, 404);
});

test('admin learning list reports per-lesson content quality metrics', async () => {
  await call('PUT', '/api/admin/learn/tracks/quality-track', { track: { title: 'مسار الجودة', units: [] } }, boss);
  await call('PUT', '/api/admin/learn/lessons/quality-lesson', { lesson: { ...good('درس الجودة'), trackId: 'quality-track', published: true } }, boss);
  const r = await call('GET', '/api/admin/learn', null, boss);
  const lesson = r.body.lessons.find((x) => x.id === 'quality-lesson');
  assert.equal(lesson.quality.chars, 4200);
  assert.equal(lesson.quality.quiz, 8);
  assert.equal(lesson.quality.exercises, 3);
  assert.deepEqual(lesson.problems, []);
});

test('import: dry run changes nothing, real run creates and attaches, existing skipped unless overwrite', async () => {
  const payload = { track: { id: 'imp-track', title: 'مسار مستورد', units: [] }, lessons: [{ id: 'imp-1', ...good('أ') }, { id: 'imp-2', title: 'ناقص' }], publish: true };
  const dry = await call('POST', '/api/admin/learn/import', payload, boss);
  assert.equal(dry.body.dryRun, true);
  assert.equal((await call('GET', '/api/admin/learn/export/imp-track', null, boss)).status, 404);
  const real = await call('POST', '/api/admin/learn/import', { ...payload, dryRun: false }, boss);
  const ex = (await call('GET', '/api/admin/learn/export/imp-track', null, boss)).body;
  assert.equal(ex.lessons.find((l) => l.id === 'imp-1').published, true);
  assert.equal(ex.lessons.find((l) => l.id === 'imp-2').published, false);
  assert.deepEqual(ex.track.units.flatMap((x) => x.lessons).sort(), ['imp-1', 'imp-2']);
  const again = await call('POST', '/api/admin/learn/import', { ...payload, dryRun: false }, boss);
  assert.ok(again.body.results.filter((r) => r.kind === 'lesson').every((r) => r.action === 'skip_exists'));
  const other = await call('POST', '/api/admin/learn/import', { trackId: 'mytrack', lessons: [{ id: 'imp-1', ...good('س') }], dryRun: false, overwrite: true }, boss);
  assert.equal(other.body.results[0].action, 'skip_other_track');
});

test('seed sync adds new bundled lessons to an existing track without overwriting admin edits', async () => {
  const t = { track: { id: 'syn', title: 'مزامنة', units: [{ id: 'u1', title: 'وحدة', lessons: ['s1'] }] }, lessons: [{ id: 's1', ...good('الأول') }] };
  await app.locals.learn.seed([t]);
  await call('PUT', '/api/admin/learn/lessons/s1', { lesson: { ...good('عنوان عدّله المدير'), trackId: 'syn', published: true } }, boss);
  const t2 = { track: { id: 'syn', title: 'مزامنة', units: [{ id: 'u1', title: 'وحدة', lessons: ['s1', 's2'] }] }, lessons: [{ id: 's1', ...good('الأول') }, { id: 's2', ...good('الثاني') }] };
  await app.locals.learn.seed([t2]);
  const ex = (await call('GET', '/api/admin/learn/export/syn', null, boss)).body;
  assert.equal(ex.lessons.find((l) => l.id === 's1').title, 'عنوان عدّله المدير');
  assert.equal(ex.lessons.find((l) => l.id === 's2').published, true);
  assert.deepEqual(ex.track.units.flatMap((x) => x.lessons), ['s1', 's2']);
  await call('DELETE', '/api/admin/learn/lessons/s2', null, boss);
  await app.locals.learn.seed([t2]);
  assert.equal((await call('GET', '/api/admin/learn/export/syn', null, boss)).body.lessons.some((l) => l.id === 's2'), false);
});

test('seed sync keeps admin-added lessons in place and appends bundled ones', async () => {
  const t = { track: { id: 'syn2', title: 'م2', units: [{ id: 'u1', title: 'وحدة', lessons: ['a1'] }] }, lessons: [{ id: 'a1', ...good('أ') }] };
  await app.locals.learn.seed([t]);
  await call('PUT', '/api/admin/learn/lessons/mine-1', { lesson: { ...good('درسي'), trackId: 'syn2', published: true } }, boss);
  await app.locals.learn.seed([{ track: { ...t.track, units: [{ id: 'u1', title: 'وحدة', lessons: ['a1', 'a2'] }] }, lessons: [...t.lessons, { id: 'a2', ...good('ب') }] }]);
  assert.deepEqual((await unitsOf('syn2')).flatMap((x) => x.lessons).sort(), ['a1', 'a2', 'mine-1']);
});

test('seed sync repairs a bundled lesson stored unpublished as incomplete, once', async () => {
  const full = { id: 'r1', ...good('كامل') };
  const t = { track: { id: 'rep', title: 'إصلاح', units: [{ id: 'u1', title: 'وحدة', lessons: ['r1'] }] }, lessons: [{ id: 'r1', title: 'ناقص' }] };
  await app.locals.learn.seed([t]);
  assert.equal((await call('GET', '/api/admin/learn/lessons/r1', null, boss)).body.lesson.published, false);
  await db.query("DELETE FROM content_sync_log WHERE ref = 'r1'");
  await app.locals.learn.seed([{ ...t, lessons: [full] }]);
  const l = (await call('GET', '/api/admin/learn/lessons/r1', null, boss)).body.lesson;
  assert.equal(l.published, true); assert.equal(l.title, 'كامل');
  await call('PUT', '/api/admin/learn/lessons/r1', { lesson: { ...good('بعد تعديل المدير'), trackId: 'rep', published: false } }, boss);
  await app.locals.learn.seed([{ ...t, lessons: [full] }]);
  assert.equal((await call('GET', '/api/admin/learn/lessons/r1', null, boss)).body.lesson.title, 'بعد تعديل المدير');
});

test('opening a specialization needs a published lesson; readiness is reported', async () => {
  await call('PUT', '/api/admin/learn/spec-catalog/rdy-spec', { spec: { ar: 'تخصص اختبار', desc: 'وصف طويل بما يكفي للتخصص' } }, boss);
  const open = await call('PUT', '/api/admin/learn/specs/rdy-spec', { published: true, maintenance: false, trackIds: [] }, boss);
  assert.equal(open.status, 422); assert.equal(open.body.error, 'not_ready');
  await call('PUT', '/api/admin/learn/tracks/rdy-track', { track: { title: 'مسار', units: [] } }, boss);
  assert.equal((await call('PUT', '/api/admin/learn/specs/rdy-spec', { published: true, maintenance: false, trackIds: ['rdy-track'] }, boss)).status, 422);
  await call('PUT', '/api/admin/learn/lessons/rdy-l1', { lesson: { ...good('درس'), trackId: 'rdy-track', published: true } }, boss);
  assert.equal((await call('PUT', '/api/admin/learn/specs/rdy-spec', { published: true, maintenance: false, trackIds: ['rdy-track'] }, boss)).status, 200);
  const row = (await call('GET', '/api/admin/learn/specs', null, boss)).body.specs.find((x) => x.id === 'rdy-spec');
  assert.equal(row.ready.ok, true); assert.equal(row.ready.published, 1); assert.equal(row.available, true);
});
