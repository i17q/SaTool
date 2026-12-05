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
import { cleanLesson, lessonProblems } from '../learn.js';

let base, server, db, app;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' }, 4);
  app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await app.locals.learn.seed([cyber]);
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
// answers the quiz correctly using the bundled content (ids come back shuffled from the API)
const bank = new Map(cyber.lessons.flatMap((l) => l.quiz.map((q, n) => [`${l.id}:${n}`, q])));
const solve = (questions, wrong = false) => Object.fromEntries(questions.map((q) => {
  const src = bank.get(q.id);
  const right = src.type === 'order' ? src.options.map((_, i) => i) : src.answer;
  return [q.id, wrong ? (src.type === 'order' ? [...right].reverse() : (right + 1) % src.options.length) : right];
}));

import { periodOf, MISSIONS } from '../missions.js';

test('period windows follow Dubai time', () => {
  const p = periodOf('daily', Date.parse('2026-12-01T21:00:00Z')); // 01:00 on Dec 2 in Dubai
  assert.equal(p.key, '2026-12-02'); assert.equal(p.from, '2026-12-01T20:00:00.000Z');
  const w = periodOf('weekly', Date.parse('2026-12-02T12:00:00Z')); // Wednesday
  assert.equal(w.key, 'w2026-11-30'); // the Monday
  assert.equal(periodOf('monthly', Date.parse('2026-12-31T21:00:00Z')).key, 'm2027-01');
  assert.equal(MISSIONS.filter((m) => m.period === 'daily').length, 2);
  assert.equal(MISSIONS.filter((m) => m.period === 'weekly').length, 2);
  assert.equal(MISSIONS.filter((m) => m.period === 'monthly').length, 3);
});

test('missions: progress comes from server records and each pays once per period', async () => {
  const u = (await call('POST', '/api/auth/register', { username: 'grinder', email: `${'grinder'}@t.example`, password: 'longenough1' })).body; const t = u.token;
  const list = async () => (await call('GET', '/api/missions', undefined, t)).body.missions;
  const get = async (id) => (await list()).find((m) => m.id === id);
  assert.equal((await call('POST', '/api/missions/d-claim/claim', undefined, t)).status, 400); // nothing done yet
  assert.equal((await call('POST', '/api/missions/nope/claim', undefined, t)).status, 404);
  assert.equal((await call('GET', '/api/missions')).status, 401);
  await call('POST', '/api/claims/daily', undefined, t);
  assert.equal((await get('d-claim')).done, true);
  const before = (await call('GET', '/api/auth/me', undefined, t)).body.user.points;
  const c = (await call('POST', '/api/missions/d-claim/claim', undefined, t)).body; assert.equal(c.reward, 10);
  assert.equal((await call('POST', '/api/missions/d-claim/claim', undefined, t)).status, 409);
  assert.equal((await get('d-claim')).claimed, true);
  assert.ok((await call('GET', '/api/auth/me', undefined, t)).body.user.points >= before + 10);
  // "sharp" needs two different quizzes passed at 90%+ today; retaking the same one does not count twice
  for (const id of ['cb-what-is', 'cb-what-is']) { const l = (await call('GET', `/api/learn/lessons/${id}`, undefined, t)).body; await call('POST', `/api/learn/lessons/${id}/submit`, { sessionId: l.sessionId, answers: solve(l.questions) }, t); }
  assert.equal((await get('d-sharp')).progress, 1);
  assert.equal((await call('POST', '/api/missions/d-sharp/claim', undefined, t)).status, 400);
  const l2 = (await call('GET', '/api/learn/lessons/cb-threats', undefined, t)).body; await call('POST', '/api/learn/lessons/cb-threats/submit', { sessionId: l2.sessionId, answers: solve(l2.questions) }, t);
  assert.equal((await get('d-sharp')).done, true);
  assert.equal((await call('POST', '/api/missions/d-sharp/claim', undefined, t)).body.reward, 60);
  assert.equal((await get('w-lessons')).progress, 2); // two lessons completed this week
  assert.equal((await get('m-cert')).done, false);
  assert.equal((await get('w-streak')).done, false);
});
