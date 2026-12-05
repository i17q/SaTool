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

const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch { /* empty */ }
  return { status: r.status, body: j };
};
const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' })).body.token;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let base, server, db;
// Real anti-farming rules with test-sized clocks: 1s minimum read time, 2s failure cooldown, 2 exam attempts per day.
const TIMING = { lessonReadFloor: 1, lessonReadFactor: 0, lessonReadCap: 1, examSecondsPerQuestion: 0.1, lessonFailCooldown: 2, examFailCooldown: 2, examDailyAttempts: 3 };
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000, learnTiming: TIMING });
  await app.locals.learn.seed([cyber]);
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

// the cyber content gives the answer key to the test only, never to a learner
const key = (qid) => { const [lid, n] = qid.split(':'); const q = cyber.lessons.find((l) => l.id === lid).quiz[Number(n)]; return q; };
const solve = (qs, wrong = false) => Object.fromEntries(qs.map((q) => {
  const src = key(q.id);
  if (wrong) return [q.id, q.type === 'order' ? q.options.map((o) => o.i).reverse() : 99];
  return [q.id, q.type === 'order' ? src.options.map((_, i) => i) : src.answer];
}));
const lesson = async (id, t) => (await call('GET', `/api/learn/lessons/${id}`, undefined, t)).body;
const submitLesson = (id, sessionId, answers, t) => call('POST', `/api/learn/lessons/${id}/submit`, { sessionId, answers }, t);

test('lesson quiz: a session is required, single-use, bound to its owner and not instantly submittable', async () => {
  const a = await reg('sec_a'); const b = await reg('sec_b');
  const l = await lesson('cb-what-is', a);
  assert.ok(l.sessionId && l.questions.length >= 6);
  assert.equal((await call('POST', '/api/learn/lessons/cb-what-is/submit', { answers: solve(l.questions) }, a)).body.error, 'invalid_session');
  assert.equal((await submitLesson('cb-what-is', l.sessionId, solve(l.questions), b)).body.error, 'invalid_session', 'another user cannot use my session');
  const early = await submitLesson('cb-what-is', l.sessionId, solve(l.questions), a);
  assert.equal(early.status, 429); assert.equal(early.body.error, 'too_fast');
  await sleep(1100);
  const ok = await submitLesson('cb-what-is', l.sessionId, solve(l.questions), a);
  assert.equal(ok.body.passed, true);
  assert.equal((await submitLesson('cb-what-is', l.sessionId, solve(l.questions), a)).status, 409, 'replay is rejected');
});

test('lesson quiz: a failed attempt hides the key and forces a wait before retrying', async () => {
  const a = await reg('sec_c');
  const l = await lesson('cb-what-is', a); await sleep(1100);
  const bad = (await submitLesson('cb-what-is', l.sessionId, solve(l.questions, true), a)).body;
  assert.equal(bad.passed, false);
  assert.ok(bad.detail.every((d) => !('correct' in d)), 'no answer key after a failure');
  const l2 = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, a)).body;
  assert.ok(l2.retryAfter > 0, 'the page tells the learner to wait');
  const blocked = await submitLesson('cb-what-is', l2.sessionId, solve(l2.questions), a);
  assert.equal(blocked.status, 429); assert.equal(blocked.body.error, 'cooldown');
  await sleep(2100);
  assert.equal((await submitLesson('cb-what-is', l2.sessionId, solve(l2.questions), a)).body.passed, true);
});

// walk a learner through every lesson and unit exam honestly, with the waits the rules require
async function reachFinal(t) {
  for (const [unit, ids] of [['u-concepts', ['cb-what-is', 'cb-threats']], ['u-accounts', ['cb-passwords', 'cb-phishing']], ['u-devices', ['cb-malware', 'cb-network']]]) {
    for (const id of ids) { const l = await lesson(id, t); await sleep(1100); assert.equal((await submitLesson(id, l.sessionId, solve(l.questions), t)).body.passed, true, id); }
    const e = (await call('GET', `/api/learn/exams/unit:cyber-basics:${unit}`, undefined, t)).body; await sleep(1100);
    assert.equal((await call('POST', `/api/learn/exams/unit:cyber-basics:${unit}`, { sessionId: e.sessionId, answers: solve(e.questions) }, t)).body.passed, true, unit);
  }
}

test('final exam: the farming attack (fail, read the key, resubmit) no longer yields a certificate', async () => {
  const t = await reg('sec_farm');
  await reachFinal(t);
  const scope = '/api/learn/exams/final:cyber-basics';
  const ex = (await call('GET', scope, undefined, t)).body; await sleep(2100);
  // 1) answer garbage, hoping the response reveals the key
  const r1 = (await call('POST', scope, { sessionId: ex.sessionId, answers: solve(ex.questions, true) }, t)).body;
  assert.equal(r1.passed, false); assert.ok(r1.detail.every((d) => !('correct' in d)));
  // 2) immediately draw again: blocked by the cooldown
  const again = await call('GET', scope, undefined, t);
  assert.equal(again.status, 429); assert.equal(again.body.error, 'cooldown');
  // 3) replaying the used session, even with perfect answers, is rejected
  assert.equal((await call('POST', scope, { sessionId: ex.sessionId, answers: solve(ex.questions) }, t)).status, 429, 'blocked by the cooldown first');
  await sleep(2100);
  const replay = await call('POST', scope, { sessionId: ex.sessionId, answers: solve(ex.questions) }, t);
  assert.equal(replay.status, 409);
  // 4) an unanswered paper counts as wrong, and answering only a few questions cannot pass
  const ex2 = (await call('GET', scope, undefined, t)).body; await sleep(2100);
  const half = solve(ex2.questions.slice(0, 3));
  const r2 = (await call('POST', scope, { sessionId: ex2.sessionId, answers: half }, t)).body;
  assert.equal(r2.passed, false); assert.equal(r2.detail.length, ex2.questions.length);
  // 5) the daily attempt cap (3 in this test) stops further tries
  await sleep(2100);
  const ex3 = (await call('GET', scope, undefined, t)).body; await sleep(2100);
  await call('POST', scope, { sessionId: ex3.sessionId, answers: solve(ex3.questions, true) }, t);
  await sleep(2100);
  const capped = await call('GET', scope, undefined, t);
  assert.equal(capped.status, 429); assert.equal(capped.body.error, 'daily_limit');
});

test('exam: a learner who knows the material passes and receives the certificate once', async () => {
  const t = await reg('sec_honest');
  await reachFinal(t);
  const scope = '/api/learn/exams/final:cyber-basics';
  const ex = (await call('GET', scope, undefined, t)).body; await sleep(2100);
  const r = (await call('POST', scope, { sessionId: ex.sessionId, answers: solve(ex.questions) }, t)).body;
  assert.equal(r.passed, true); assert.match(r.certNo, /^SAT-\d{4}-[0-9A-F]{8}$/);
  assert.ok(r.detail.every((d) => 'correct' in d), 'the key is shown after passing');
});

test('an expired session is refused', async () => {
  const t = await reg('sec_exp');
  const l = await lesson('cb-what-is', t); await sleep(1100);
  await db.query("UPDATE exam_sessions SET expires_at = '2000-01-01T00:00:00.000Z' WHERE id = $1", [l.sessionId]);
  const r = await submitLesson('cb-what-is', l.sessionId, solve(l.questions), t);
  assert.equal(r.status, 410); assert.equal(r.body.error, 'session_expired');
});
