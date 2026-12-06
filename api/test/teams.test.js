import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { TEAM_TASKS } from '../teams.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT').replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}
let base, server, db;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, password: 'Passw0rd!long', email: `${u}@x.com`, displayName: u })).body.token;
const taskById = (id) => TEAM_TASKS.find((t) => t.id === id);

test('join once, solo tasks unlock in order, pass pays once, cooldown after a try', async () => {
  const a = await reg('alice');
  assert.equal((await call('GET', '/api/teams/overview', null, a)).body.team, null);
  assert.equal((await call('POST', '/api/teams/join', { team: 'blue' }, a)).status, 201);
  assert.equal((await call('POST', '/api/teams/join', { team: 'red' }, a)).status, 409);
  const ov = (await call('GET', '/api/teams/overview', null, a)).body;
  assert.equal(ov.tasks.find((t) => t.id === 'b2').locked, true);
  assert.equal((await call('GET', '/api/teams/tasks/b2', null, a)).status, 403);
  assert.equal((await call('GET', '/api/teams/tasks/r1', null, a)).status, 404); // other team's task
  const q = (await call('GET', '/api/teams/tasks/b1', null, a)).body;
  assert.ok(q.questions.every((x) => x.answer === undefined));
  const t = taskById('b1');
  const initialPoints = (await call('GET', '/api/auth/me', null, a)).body.user.points;
  const bad = await call('POST', '/api/teams/tasks/b1/submit', { answers: t.questions.map((x) => (x.answer + 1) % 4) }, a);
  assert.equal(bad.body.passed, false);
  assert.equal((await call('POST', '/api/teams/tasks/b1/submit', { answers: t.questions.map((x) => x.answer) }, a)).status, 429);
  await db.query('DELETE FROM team_attempts');
  const ok = await call('POST', '/api/teams/tasks/b1/submit', { answers: t.questions.map((x) => x.answer) }, a);
  assert.equal(ok.body.passed, true); assert.equal(ok.body.reward, 10);
  assert.equal((await call('POST', '/api/teams/tasks/b1/submit', { answers: t.questions.map((x) => x.answer) }, a)).status, 409);
  assert.equal((await call('GET', '/api/teams/tasks/b2', null, a)).status, 200);
  assert.equal((await call('GET', '/api/auth/me', null, a)).body.user.points, initialPoints + 10, 'solo task reward must be credited exactly once');
  const o2 = (await call('GET', '/api/teams/overview', null, a)).body;
  assert.equal(o2.scores.blue.score, 10); assert.equal(o2.leaderboard[0].name, 'alice');
});

test('group task needs three different members, one part each, pays all on completion', async () => {
  const toks = [await reg('gone1'), await reg('gone2'), await reg('gone3')];
  const initialPoints = await Promise.all(toks.map(async (token) => (await call('GET', '/api/auth/me', null, token)).body.user.points));
  for (const t of toks) await call('POST', '/api/teams/join', { team: 'red' }, t);
  const g = taskById('rg1');
  assert.equal((await call('POST', '/api/teams/tasks/rg1/submit', { part: 0, answers: [g.parts[0].answer] }, toks[0])).body.passed, true);
  const partial = (await call('GET', '/api/teams/overview', null, toks[0])).body;
  assert.equal(partial.scores.red.score, 0, 'unfinished group tasks must not award team points');
  assert.ok(!partial.leaderboard.some((x) => ['gone1', 'gone2', 'gone3'].includes(x.name)), 'unfinished contributors must not receive leaderboard credit');
  assert.equal((await call('POST', '/api/teams/tasks/rg1/submit', { part: 1, answers: [g.parts[1].answer] }, toks[0])).status, 409); // same member again
  assert.equal((await call('POST', '/api/teams/tasks/rg1/submit', { part: 0, answers: [g.parts[0].answer] }, toks[1])).status, 409); // taken
  assert.equal((await call('POST', '/api/teams/tasks/rg1/submit', { part: 1, answers: [g.parts[1].answer] }, toks[1])).body.completed, false);
  const last = await call('POST', '/api/teams/tasks/rg1/submit', { part: 2, answers: [g.parts[2].answer] }, toks[2]);
  assert.equal(last.body.completed, true); assert.equal(last.body.reward, 30);
  for (let i = 0; i < toks.length; i++) assert.equal((await call('GET', '/api/auth/me', null, toks[i])).body.user.points, initialPoints[i] + 30, 'every group contributor receives one reward');
  assert.equal((await call('POST', '/api/teams/tasks/rg1/submit', { part: 0, answers: [g.parts[0].answer] }, toks[0])).status, 409, 'a contributor cannot claim the group reward again');
  const overview = (await call('GET', '/api/teams/overview', null, toks[0])).body;
  assert.equal(overview.scores.red.score, 90);
  const contributors = overview.leaderboard.filter((x) => ['gone1', 'gone2', 'gone3'].includes(x.name));
  assert.deepEqual(contributors.map((x) => x.name).sort(), ['gone1', 'gone2', 'gone3']);
  assert.ok(contributors.every((x) => x.points === 30 && x.tasks === 1), 'group contributors must receive leaderboard credit'); 
});

test('team chat is private to the team', async () => {
  const b = await reg('bluey'); const r = await reg('reddy');
  await call('POST', '/api/teams/join', { team: 'blue' }, b); await call('POST', '/api/teams/join', { team: 'red' }, r);
  assert.equal((await call('POST', '/api/chat/team-blue', { content: 'hi team' }, b)).status, 201);
  assert.equal((await call('GET', '/api/chat/team-blue', null, r)).status, 404);
  assert.equal((await call('POST', '/api/chat/team-blue', { content: 'spy' }, r)).status, 404);
  assert.equal((await call('GET', '/api/chat/team-blue', null, b)).body.messages.length, 1);
  assert.equal((await call('POST', '/api/chat/challenges', { content: 'hello all' }, r)).status, 201);
});
