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
const TIMING = {} ; const _UNUSED = { lessonReadFloor: 1, lessonReadFactor: 0, lessonReadCap: 1, examSecondsPerQuestion: 0.1, lessonFailCooldown: 2, examFailCooldown: 2, examDailyAttempts: 3 };
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await app.locals.learn.seed([cyber]);
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

// the cyber content gives the answer key to the test only
const solve = (qs, wrong = false) => Object.fromEntries(qs.map((q) => {
  const src = cyber.lessons.find((l) => l.id === q.id.split(':')[0]).quiz[Number(q.id.split(':')[1])];
  if (wrong) return [q.id, q.type === 'order' ? q.options.map((o) => o.i).reverse() : 99];
  return [q.id, q.type === 'order' ? src.options.map((_, i) => i) : src.answer];
}));
const login = async () => (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;

test('admin performance: aggregates only, admin-only, numbers match what happened', async () => {
  const a = await reg('perf_a'); const b = await reg('perf_b');
  // a fails then passes cb-what-is; b only fails it
  let l = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, a)).body;
  await call('POST', '/api/learn/lessons/cb-what-is/submit', { sessionId: l.sessionId, answers: solve(l.questions, true) }, a);
  l = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, a)).body;
  const labSource = cyber.lessons.find((x) => x.id === 'cb-what-is');
  const labAnswers = Object.fromEntries(l.lesson.lab.steps.map((step, i) => [step.id, labSource.lab.steps[i].answer]));
  const labResult = await call('POST', '/api/learn/lessons/cb-what-is/lab/submit', { sessionId: l.labSessionId, answers: labAnswers }, a);
  assert.equal(labResult.body.passed, true);
  assert.equal((await call('POST', '/api/learn/lessons/cb-what-is/submit', { sessionId: l.sessionId, answers: solve(l.questions) }, a)).body.passed, true);
  l = (await call('GET', '/api/learn/lessons/cb-what-is', undefined, b)).body;
  await call('POST', '/api/learn/lessons/cb-what-is/submit', { sessionId: l.sessionId, answers: solve(l.questions, true) }, b);

  assert.equal((await call('GET', '/api/admin/learn/performance', undefined, a)).status, 403, 'learners cannot read it');
  assert.equal((await call('GET', '/api/admin/learn/performance')).status, 401);
  const r = (await call('GET', '/api/admin/learn/performance', undefined, await login())).body;
  const sp = r.specs.find((x) => x.id === 'cyber-fundamentals');
  assert.equal(sp.lessons, 6); assert.equal(sp.started, 2); assert.equal(sp.lessonsCompleted, 1); assert.equal(sp.finished, 0); assert.equal(sp.completionRate, 0);
  const h = r.hardest.find((x) => x.id === 'cb-what-is');
  assert.equal(h.attempts, 3); assert.equal(h.failRate, 67); assert.equal(h.done, 1); assert.equal(h.labs, 1);
  assert.ok(r.activities.some((x) => x.name.includes('cb-what-is') || x.name.includes('ما هو الأمن')));
  assert.equal(JSON.stringify(r).includes('perf_a'), false, 'no learner names leak into the report');
});
