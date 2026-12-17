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
import pyCore from '../content/python-core.js';
import { cleanLesson, lessonProblems } from '../learn.js';
import { CERT_QUESTION_BANKS } from '../certification-exams.js';
import { SPECIALTY_TRACKS } from '../content/specialty-tracks.js';

let base, server, db, app;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' }, 4);
  app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await app.locals.learn.seed([cyber, ...SPECIALTY_TRACKS]);
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
// answers the quiz correctly using the bundled content (ids come back shuffled from the API)
const allLessons = [...cyber.lessons, ...SPECIALTY_TRACKS.flatMap((t) => t.lessons)];
const allBank = new Map(allLessons.flatMap((l) => l.quiz.map((q, n) => [`${l.id}:${n}`, q])));
const solve = (questions, wrong = false) => Object.fromEntries(questions.map((q) => {
  const src = allBank.get(q.id);
  const right = src.type === 'order' ? src.options.map((_, i) => i) : src.answer;
  return [q.id, wrong ? (src.type === 'order' ? [...right].reverse() : (right + 1) % src.options.length) : right];
}));

test('every bundled lesson passes the publishing quality gate', () => {
  for (const l of cyber.lessons) assert.deepEqual(lessonProblems(cleanLesson(l, 'cyber-basics')), [], l.id);
});

test('learning flow: locking, server grading, one-time rewards, unit exams, final exam and certificate', async () => {
  const u = (await call('POST', '/api/auth/register', { username: 'learner', email: `${'learner'}@t.example`, password: 'longenough1' })).body;
  const t = u.token;
  assert.equal((await call('GET', '/api/learn/tracks')).status, 401);
  const list = (await call('GET', '/api/learn/tracks', undefined, t)).body.tracks;
  assert.equal(list[0].id, 'cyber-basics'); assert.equal(list[0].lessons, 6); assert.equal(list[0].done, 0);

  // second lesson is locked until the first is passed; lesson payload never leaks answers
  assert.equal((await call('GET', '/api/learn/lessons/cb-threats', undefined, t)).status, 403);
  const l1 = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, t)).body;
  assert.equal(l1.lesson.quiz, undefined);
  assert.ok(l1.questions.every((q) => q.options.every((o) => o.i !== undefined) && q.answer === undefined));

  // wrong answers fail and pay nothing; right answers pay once
  const bad = (await call('POST', '/api/learn/lessons/cb-what-is/submit', { sessionId: l1.sessionId, answers: solve(l1.questions, true) }, t)).body;
  assert.equal(bad.passed, false); assert.equal(bad.reward, 0);
  assert.equal((await call('GET', '/api/learn/lessons/cb-threats', undefined, t)).status, 403);
  const l1c = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, t)).body;
  assert.equal(bad.detail.some((d) => 'correct' in d), false, 'a failed attempt does not reveal the answer key');
  assert.equal((await call('POST', '/api/learn/lessons/cb-what-is/submit', { sessionId: l1.sessionId, answers: solve(l1.questions) }, t)).status, 409, 'a session is single-use');
  const ok = (await call('POST', '/api/learn/lessons/cb-what-is/submit', { sessionId: l1c.sessionId, answers: solve(l1c.questions), seconds: 120 }, t)).body;
  assert.equal(ok.passed, true); assert.equal(ok.score, 100); assert.equal(ok.reward, 20);
  const l1b = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, t)).body;
  assert.equal(ok.detail.every((d) => 'correct' in d), true, 'a passed attempt shows the answers');
  const again = (await call('POST', '/api/learn/lessons/cb-what-is/submit', { sessionId: l1b.sessionId, answers: solve(l1b.questions) }, t)).body;
  assert.equal(again.reward, 0);
  assert.equal((await call('GET', '/api/auth/me', undefined, t)).body.user.points, 120);

  // unit exam stays closed until both lessons are done
  assert.equal((await call('GET', '/api/learn/exams/unit:cyber-basics:u-concepts', undefined, t)).status, 403);
  const l2 = (await call('GET', '/api/learn/lessons/cb-threats', undefined, t)).body;
  await call('POST', '/api/learn/lessons/cb-threats/submit', { sessionId: l2.sessionId, answers: solve(l2.questions) }, t);
  // the next unit is still locked until the unit exam is passed
  assert.equal((await call('GET', '/api/learn/lessons/cb-passwords', undefined, t)).status, 403);
  const ex = (await call('GET', '/api/learn/exams/unit:cyber-basics:u-concepts', undefined, t)).body;
  assert.equal(ex.questions.length, 10);
  assert.equal((await call('POST', '/api/learn/exams/unit:cyber-basics:u-concepts', { answers: { 'x:1': 0 } }, t)).status, 400);
  const exr = (await call('POST', '/api/learn/exams/unit:cyber-basics:u-concepts', { sessionId: ex.sessionId, answers: solve(ex.questions) }, t)).body;
  assert.equal(exr.passed, true); assert.equal(exr.reward, 60);
  assert.equal((await call('GET', '/api/learn/lessons/cb-passwords', undefined, t)).status, 200);

  // finish the remaining units
  for (const [unit, ids] of [['u-accounts', ['cb-passwords', 'cb-phishing']], ['u-devices', ['cb-malware', 'cb-network']]]) {
    for (const id of ids) {
      const l = (await call('GET', `/api/learn/lessons/${id}`, undefined, t)).body;
      { const rr = await call('POST', `/api/learn/lessons/${id}/submit`, { sessionId: l.sessionId, answers: solve(l.questions) }, t); assert.equal(rr.body.passed, true, JSON.stringify(rr.body)); }
    }
    assert.equal((await call('GET', '/api/learn/exams/final:cyber-basics', undefined, t)).status, 403);
    const e = (await call('GET', `/api/learn/exams/unit:cyber-basics:${unit}`, undefined, t)).body;
    assert.equal((await call('POST', `/api/learn/exams/unit:cyber-basics:${unit}`, { sessionId: e.sessionId, answers: solve(e.questions) }, t)).body.passed, true);
  }
  const fin = (await call('GET', '/api/learn/exams/final:cyber-basics', undefined, t)).body;
  assert.equal(fin.questions.length, 20);
  const fr = (await call('POST', '/api/learn/exams/final:cyber-basics', { sessionId: fin.sessionId, answers: solve(fin.questions) }, t)).body;
  assert.equal(fr.passed, true); assert.equal(fr.reward, 200); assert.match(fr.certNo, /^SAT-\d{4}-[0-9A-F]{8}$/);
  // owner vault + public verification by number
  const mine = (await call('GET', '/api/learn/certificates', undefined, t)).body.certificates;
  assert.equal(mine.length, 1); assert.equal(mine[0].no, fr.certNo); assert.equal(mine[0].lessons, 6);
  const pub = await call('GET', `/api/certificates/${fr.certNo}`);
  assert.equal(pub.status, 200); assert.equal(pub.body.certificate.name, 'learner'); assert.equal(pub.body.certificate.title, 'أساسيات الأمن السيبراني');
  // the name follows the holder's current account name; the stored record is not rewritten
  const originalName = (await db.query("SELECT display_name FROM users WHERE username = 'learner'")).rows[0].display_name;
  await db.query("UPDATE users SET display_name = 'Learner Current' WHERE username = 'learner'");
  assert.equal((await call('GET', `/api/certificates/${fr.certNo}`)).body.certificate.name, 'Learner Current');
  assert.equal((await call('GET', '/api/learn/certificates', undefined, t)).body.certificates[0].name, 'Learner Current');
  await db.query('UPDATE users SET display_name = $1 WHERE username = $2', [originalName, 'learner']);
  assert.equal((await call('GET', `/api/certificates/${fr.certNo}`)).body.certificate.name, originalName || 'learner');
  assert.equal((await call('GET', '/api/certificates/SAT-2026-00000000')).status, 404);
  assert.equal((await call('GET', '/api/learn/certificates')).status, 401);
  const prog = (await call('GET', '/api/learn/progress', undefined, t)).body;
  assert.equal(Object.values(prog.lessons).filter((l) => l.done).length, 6);
  assert.equal((await call('GET', '/api/learn/tracks', undefined, t)).body.tracks[0].certified, true);
  // admin: stats, certificate list, revoke (non-admins are refused)
  const boss = (await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).body.token;
  assert.equal((await call('GET', '/api/admin/learn/stats', undefined, t)).status, 403);
  const st = (await call('GET', '/api/admin/learn/stats', undefined, boss)).body;
  assert.equal(st.certificates, 1); assert.ok(st.learners >= 1 && st.lessonsCompleted >= 6);
  const certList = (await call('GET', '/api/admin/learn/certificates', undefined, boss)).body.certificates;
  assert.equal(certList[0].no, fr.certNo); assert.equal(certList[0].user, 'learner'); assert.equal(certList[0].title, 'أساسيات الأمن السيبراني');
  assert.equal((await call('DELETE', `/api/admin/learn/certificates/${fr.certNo}`, undefined, t)).status, 403);
  assert.equal((await call('DELETE', `/api/admin/learn/certificates/${fr.certNo}`, undefined, boss)).status, 200);
  assert.equal((await call('GET', `/api/certificates/${fr.certNo}`)).status, 404);
});

test('admin content management: only admins write, incomplete lessons cannot be published, drafts stay hidden', async () => {
  const user = (await call('POST', '/api/auth/register', { username: 'plain', email: `${'plain'}@t.example`, password: 'longenough1' })).body.token;
  const boss = (await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).body.token;
  assert.equal((await call('GET', '/api/admin/learn', undefined, user)).status, 403);
  assert.equal((await call('PUT', '/api/admin/learn/lessons/x1', { lesson: { trackId: 'cyber-basics' } }, user)).status, 403);
  const thin = { trackId: 'cyber-basics', title: 'درس فارغ', intro: 'قصير', published: true, quiz: [{ q: 'س', options: ['أ', 'ب'], answer: 0 }] };
  const r = await call('PUT', '/api/admin/learn/lessons/thin-lesson', { lesson: thin }, boss);
  assert.equal(r.status, 422); assert.ok(r.body.problems.length >= 4);
  assert.equal((await call('PUT', '/api/admin/learn/lessons/thin-lesson', { lesson: { ...thin, published: false } }, boss)).status, 200);
  assert.equal((await call('GET', '/api/learn/lessons/thin-lesson', undefined, user)).status, 404);
  assert.equal((await call('GET', '/api/admin/learn/lessons/thin-lesson', undefined, boss)).status, 200);
});

test('practice exams are server graded and issue one verifiable certificate per user and exam', async () => {
  const u = (await call('POST', '/api/auth/register', { username: 'practicer', email: 'practicer@t.example', password: 'longenough1' })).body;
  const t = u.token;
  const exam = await call('GET', '/api/practice-exams/aplus', undefined, t);
  assert.equal(exam.status, 200);
  assert.equal(exam.body.questions.length, 15);
  const answers = Object.fromEntries(exam.body.questions.map((q) => [q.id, CERT_QUESTION_BANKS.aplus.find((x) => x.id === q.id).correctAnswer]));
  const result = await call('POST', '/api/practice-exams/aplus/submit', { sessionId: exam.body.sessionId, answers }, t);
  assert.equal(result.status, 200);
  assert.equal(result.body.passed, true);
  assert.equal(result.body.score, 100);
  assert.match(result.body.certificate.no, /^SAT-\d{4}-[0-9A-F]{8}$/);
  assert.equal(result.body.certificate.name, 'practicer');
  assert.equal(result.body.certificate.kind, 'practice');
  const mine = (await call('GET', '/api/learn/certificates', undefined, t)).body.certificates;
  assert.equal(mine.length, 1);
  assert.equal(mine[0].no, result.body.certificate.no);
  const publicCheck = await call('GET', '/api/certificates/' + result.body.certificate.no);
  assert.equal(publicCheck.status, 200);
  assert.equal(publicCheck.body.certificate.title, 'CompTIA A+');
  const replay = await call('POST', '/api/practice-exams/aplus/submit', { sessionId: exam.body.sessionId, answers }, t);
  assert.equal(replay.status, 409);
  assert.equal((await call('GET', '/api/practice-exams/not-a-real-exam', undefined, t)).status, 404);
});

test('practice exam: a failed submit never reveals the answer key', async () => {
  const u = (await call('POST', '/api/auth/register', { username: 'keyprobe', email: 'keyprobe@t.example', password: 'longenough1' })).body;
  const t = u.token;
  const exam = await call('GET', '/api/practice-exams/aplus', undefined, t);
  const blank = await call('POST', '/api/practice-exams/aplus/submit', { sessionId: exam.body.sessionId, answers: {} }, t);
  assert.equal(blank.status, 200);
  assert.equal(blank.body.passed, false);
  for (const d of blank.body.detail) {
    assert.equal(d.correctAnswer, undefined);
    assert.equal(d.explanation, undefined);
  }
});



test('specialty curricula pass publishing quality checks and premium labs enforce plan access', async () => {
  for (const pack of SPECIALTY_TRACKS) {
    assert.ok(pack.lessons.length >= 3, pack.track.id);
    for (const lesson of pack.lessons) assert.deepEqual(lessonProblems(cleanLesson(lesson, pack.track.id)), [], `${pack.track.id}/${lesson.id}`);
  }
  const u = (await call('POST', '/api/auth/register', { username: 'specialist', email: 'specialist@t.example', password: 'longenough1' })).body;
  const start = (await call('GET', '/api/learn/lessons/eh-scope', undefined, u.token)).body;
  assert.equal(start.lesson.labLocked, false);
  const answers = solve(start.questions);
  const passed = await call('POST', '/api/learn/lessons/eh-scope/submit', { sessionId: start.sessionId, answers }, u.token);
  assert.equal(passed.body.passed, true);
  const freeLesson = (await call('GET', '/api/learn/lessons/eh-risk', undefined, u.token)).body;
  assert.equal(freeLesson.lesson.lab, undefined);
  assert.equal(freeLesson.lesson.contentLocked, true);
  assert.equal(freeLesson.lesson.sections.length, 0, 'premium explanation is not sent to free accounts');
  assert.equal(freeLesson.lesson.summary.length, 1, 'premium summary is redacted');
  assert.equal(freeLesson.lesson.labLocked, true);
  assert.equal(freeLesson.lesson.requiredPlan, 'basic');
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [u.user.id, 'basic', new Date(Date.now() + 30 * 86400000).toISOString()]);
  const paidLesson = (await call('GET', '/api/learn/lessons/eh-risk', undefined, u.token)).body;
  assert.equal(paidLesson.lesson.lab, undefined, 'advanced labs are Elite-only: basic does not get the lab');
  assert.equal(paidLesson.lesson.labLocked, true);
  assert.equal(paidLesson.labSessionId ?? null, null, 'basic gets no lab session for an advanced lab');
  assert.equal(paidLesson.lesson.contentLocked, false);
  assert.ok(paidLesson.lesson.sections.length >= 2, 'paid plan receives the full explanation');
  await db.query('DELETE FROM user_plans WHERE user_id = $1', [u.user.id]);
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [u.user.id, 'elite', new Date(Date.now() + 30 * 86400000).toISOString()]);
  const eliteLesson = (await call('GET', '/api/learn/lessons/eh-risk', undefined, u.token)).body;
  assert.ok(eliteLesson.lesson.lab, 'elite plan unlocks the advanced practical lab');
  assert.equal(eliteLesson.lesson.labLocked, false);
});


test('practical labs hide answer keys and are graded by the server', async () => {
  const user = (await call('POST', '/api/auth/register', { username: 'labcheck', email: 'labcheck@t.example', password: 'longenough1' })).body;
  const source = cyber.lessons.find((x) => x.id === 'cb-what-is');
  assert.ok(source?.lab?.steps?.length >= 2);
  const opened = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, user.token)).body;
  assert.ok(opened.labSessionId);
  assert.ok(opened.lesson.lab.steps.every((s) => !('answer' in s) && s.options.every((o) => Number.isInteger(o.i))));
  const answers = Object.fromEntries(opened.lesson.lab.steps.map((s, i) => [s.id, source.lab.steps[i].answer]));
  const graded = await call('POST', '/api/learn/lessons/cb-what-is/lab/submit', { sessionId: opened.labSessionId, answers }, user.token);
  assert.equal(graded.status, 200);
  assert.equal(graded.body.score, 100);
  assert.equal(graded.body.passed, true);
  const replay = await call('POST', '/api/learn/lessons/cb-what-is/lab/submit', { sessionId: opened.labSessionId, answers }, user.token);
  assert.equal(replay.status, 409, 'a practical lab session can only be used once');
  const progress = (await call('GET', '/api/learn/progress', undefined, user.token)).body;
  assert.equal(progress.lessons['cb-what-is'].lab, true);
});

test('client cannot forge practical completion with the lesson quiz payload', async () => {
  const user = (await call('POST', '/api/auth/register', { username: 'labforger', email: 'labforger@t.example', password: 'longenough1' })).body;
  const opened = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, user.token)).body;
  const graded = await call('POST', '/api/learn/lessons/cb-what-is/submit', { sessionId: opened.sessionId, answers: solve(opened.questions), labDone: true }, user.token);
  assert.equal(graded.body.passed, true);
  const progress = (await call('GET', '/api/learn/progress', undefined, user.token)).body;
  assert.equal(progress.lessons['cb-what-is'].lab, false);
});

test('python exercises: expected output and solution stay on the server; the server checks and reveals after two attempts', async () => {
  const boss = (await call('POST', '/api/auth/login', { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' })).body.token;
  await app.locals.learn.seed([pyCore]);
  const lesson = pyCore.lessons.find((l) => Array.isArray(l.exercises) && l.exercises.some((x) => x.kind !== 'web' && x.solution));
  const n = lesson.exercises.findIndex((x) => x.kind !== 'web' && x.solution);
  const ex = lesson.exercises[n];
  const got = await call('GET', `/api/learn/lessons/${lesson.id}`, undefined, boss);
  assert.equal(got.status, 200);
  const shown = got.body.lesson.exercises[n];
  assert.equal(shown.expected, undefined);
  assert.equal(shown.solution, undefined);
  assert.equal(shown.hasSolution, true);
  const base2 = `/api/learn/lessons/${lesson.id}/exercises/${n}`;
  const wrong = await call('POST', `${base2}/check`, { out: 'definitely wrong output' }, boss);
  assert.equal(wrong.status, 200);
  assert.equal(wrong.body.ok, false);
  assert.equal(wrong.body.tries, 1);
  assert.equal((await call('POST', `${base2}/solution`, undefined, boss)).status, 403);
  const right = await call('POST', `${base2}/check`, { out: ex.expected }, boss);
  assert.equal(right.body.ok, true);
  assert.equal(right.body.done, true);
  const sol = await call('POST', `${base2}/solution`, undefined, boss);
  assert.equal(sol.status, 200);
  assert.equal(sol.body.solution, ex.solution);
});
