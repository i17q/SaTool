// Bounty Lab: per-case simulated lab. Access, unlock-only content, time-limited sessions.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q);
    if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

const LEAKS = ['STATEMENT-SECRET', 'ALIBI-SECRET', 'BIO-SECRET', 'CONTENT-E1', 'CONTENT-E2', 'PAID-CONTENT', 'BG-FREE', 'SECRETANSWER-7731'];
const FREE_CASE = {
  case: { kind: 'mixed', level: 'مبتدئ', difficulty: 1, tier: 'free', status: 'published', title: 'قضية مجانية', summary: 'ملخص', background: 'BG-FREE', goals: [], scope: [], sort: 1 },
  characters: [{ id: 'c1', name: 'سارة', role: 'witness', bio: 'BIO-SECRET', statement: 'STATEMENT-SECRET', alibi: 'ALIBI-SECRET', sort: 1 }],
  evidence: [
    { id: 'e1', kind: 'log', title: 'سجل دخول', content: 'CONTENT-E1', occurredAt: '2026-01-01T10:00:00Z', characterId: 'c1', requires: [], sort: 1 },
    { id: 'e2', kind: 'message', title: 'رسالة', content: 'CONTENT-E2', occurredAt: '2026-01-01T11:00:00Z', characterId: 'c1', requires: ['e1'], sort: 2 },
  ],
  tasks: [{ id: 't1', kind: 'analysis', title: 'سؤال', brief: 'ب', points: 10, sort: 1, hints: ['ت'], answer_key: { correct: 'SECRETANSWER-7731' }, explanation: 'ش' }],
};
const PAID_CASE = {
  case: { kind: 'real', level: 'متقدم', difficulty: 4, tier: 'paid', status: 'published', title: 'قضية مدفوعة', summary: 'ملخص', background: 'BG-PAID', goals: [], scope: [], sort: 2 },
  characters: [],
  evidence: [{ id: 'p1', kind: 'record', title: 'سجل', content: 'PAID-CONTENT', requires: [], sort: 1 }],
  tasks: [{ id: 'pt1', kind: 'analysis', title: 'سؤال', brief: 'ب', points: 20, sort: 1, hints: ['ت'], answer_key: { correct: 'X' }, explanation: 'ش' }],
};

let base, server, db, admin, free, paid, expired;
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const L = (id) => `/api/bounty-lab/v2/cases/${id}/lab`;

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: ['https://ok.example'], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  admin = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;
  const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'longenough1' })).body.token;
  free = await reg('labfree');
  paid = await reg('labpaid');
  expired = await reg('labexpired');
  const idOf = async (u) => (await db.query('SELECT id FROM users WHERE username_lower = $1', [u])).rows[0].id;
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [await idOf('labpaid'), 'basic', new Date(Date.now() + 864e5 * 30).toISOString()]);
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [await idOf('labexpired'), 'basic', new Date(Date.now() - 864e5).toISOString()]);
  assert.equal((await call('PUT', '/api/bounty-lab/v2/admin/cases/lab-free', FREE_CASE, admin)).status, 200);
  assert.equal((await call('PUT', '/api/bounty-lab/v2/admin/cases/lab-paid', PAID_CASE, admin)).status, 200);
});
test.after(() => server.close());

test('lab access: anonymous and expired users are refused, paid case needs a plan', async () => {
  assert.equal((await call('POST', `${L('lab-free')}/start`)).status, 401);
  assert.equal((await call('GET', `${L('lab-free')}`)).status, 401);
  assert.equal((await call('POST', `${L('lab-paid')}/start`, null, expired)).status, 402);
  assert.equal((await call('POST', `${L('lab-paid')}/start`)).status, 401);
  assert.equal((await call('POST', `${L('nope')}/start`, null, free)).status, 404);
});

test('lab start needs the case to be started first', async () => {
  const r = await call('POST', `${L('lab-free')}/start`, null, free);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'not_started');
});

test('lab start opens a two hour session with a per-case link', async () => {
  assert.equal((await call('POST', '/api/bounty-lab/v2/cases/lab-free/start', null, free)).status, 200);
  const r = await call('POST', `${L('lab-free')}/start`, null, free);
  assert.equal(r.status, 200);
  assert.equal(r.body.active, true);
  assert.equal(r.body.url, '/lab/lab-free');
  assert.ok(r.body.remainingSeconds > 7100 && r.body.remainingSeconds <= 7200, `remaining ${r.body.remainingSeconds}`);
  const status = await call('GET', L('lab-free'), null, free);
  assert.equal(status.body.active, true);
});

test('lab site shows staff names and roles only, and no locked evidence', async () => {
  const r = await call('GET', `${L('lab-free')}/site`, null, free);
  assert.equal(r.status, 200);
  assert.equal(r.body.staff[0].name, 'سارة');
  assert.equal(r.body.records.length, 0, 'nothing opened yet');
  const text = JSON.stringify(r.body);
  for (const leak of LEAKS) assert.equal(text.includes(leak), false, `leaked ${leak}`);
});

test('opening evidence adds only that record to the lab site', async () => {
  assert.equal((await call('POST', '/api/bounty-lab/v2/cases/lab-free/evidence/e1/open', null, free)).status, 200);
  const r = await call('GET', `${L('lab-free')}/site`, null, free);
  assert.deepEqual(r.body.records.map((x) => x.id), ['e1']);
  assert.equal(r.body.records[0].content, 'CONTENT-E1');
  assert.equal(JSON.stringify(r.body).includes('CONTENT-E2'), false, 'e2 still locked');
});

test('anonymous and paid-locked visitors get no site content', async () => {
  const anon = await call('GET', `/api/bounty-lab/v2/cases/lab-paid/lab/site`);
  assert.equal(anon.status, 401);
  assert.equal(JSON.stringify(anon.body).includes('PAID-CONTENT'), false);
  const noPlan = await call('GET', `/api/bounty-lab/v2/cases/lab-paid/lab/site`, null, expired);
  assert.equal(noPlan.status, 402);
});

test('expired session is refused everywhere', async () => {
  await db.query("UPDATE bounty_lab_sessions SET expires_at = $1 WHERE user_id = (SELECT id FROM users WHERE username_lower = 'labfree') AND stopped_at IS NULL", [new Date(Date.now() - 1000).toISOString()]);
  assert.equal((await call('GET', L('lab-free'), null, free)).body.active, false);
  const site = await call('GET', `${L('lab-free')}/site`, null, free);
  assert.equal(site.status, 410);
  assert.equal(site.body.error, 'lab_inactive');
});

test('stop ends the session; restarting replaces any live session', async () => {
  const restarted = await call('POST', `${L('lab-free')}/start`, null, free);
  assert.equal(restarted.body.active, true);
  await call('POST', `${L('lab-free')}/start`, null, free);
  const live = (await db.query("SELECT COUNT(*) AS n FROM bounty_lab_sessions WHERE stopped_at IS NULL")).rows[0].n;
  assert.equal(Number(live), 1, 'only one live session per user and case');
  const stopped = await call('POST', `${L('lab-free')}/stop`, null, free);
  assert.equal(stopped.body.active, false);
  assert.equal((await call('GET', `${L('lab-free')}/site`, null, free)).status, 410);
});
