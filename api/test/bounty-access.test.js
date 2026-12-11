// Bounty Lab: free scenarios are open, the rest need an active paid plan. Scenario data comes from the
// BOUNTY_SCENARIOS_JSON env var, so the test sets it before the app module loads.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

const scenario = (n) => ({
  id: `s${n}`, name: `Scenario ${n}`, ar: 'اختبار', category: 'c', industry: 'i', level: 'مبتدئ', duration: '10 د', tags: ['t'],
  description: `d${n}`, scope: ['نطاق'], learning: ['هدف'], intro: ['مقدمة'], glossary: [{ term: 'a', def: 'b' }],
  refs: [{ name: 'r', url: 'https://example.com' }],
  missions: [1, 2, 3].map((m) => ({ id: `m${m}`, title: `M${m}`, brief: 'b', background: ['x'], steps: ['1', '2', '3', '4'],
    hints: ['h1', 'h2', 'h3'], example: { title: 'e', body: 'eb' }, criteria: ['c'], summary: ['s'], skills: ['k'] })),
});
process.env.BOUNTY_SCENARIOS_JSON = JSON.stringify([1, 2, 3, 4].map(scenario));

const { createApp, ensureAdmin } = await import('../app.js');
const { SCHEMA } = await import('../schema.js');

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { raw: s, async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q);
    if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

let base, server, db, freeTok, paidTok, expiredTok;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: ['https://ok.example'], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'longenough1' })).body.token;
  freeTok = await reg('bfree');
  paidTok = await reg('bpaid');
  expiredTok = await reg('bexpired');
  const idOf = async (u) => (await db.query('SELECT id FROM users WHERE username_lower = $1', [u])).rows[0].id;
  const future = new Date(Date.now() + 86400000 * 30).toISOString();
  const past = new Date(Date.now() - 86400000).toISOString();
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [await idOf('bpaid'), 'basic', future]);
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [await idOf('bexpired'), 'basic', past]);
});
test.after(() => server.close());

const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

test('list: first three open to everyone, the rest locked without content', async () => {
  const r = await call('GET', '/api/bounty-lab/scenarios');
  assert.equal(r.status, 200);
  assert.equal(r.body.premium, false);
  assert.equal(r.body.scenarios.length, 4);
  assert.ok(r.body.scenarios.slice(0, 3).every((s) => !s.locked && s.missions.length === 3));
  const locked = r.body.scenarios[3];
  assert.equal(locked.locked, true);
  assert.deepEqual(locked.missions, []);
  assert.deepEqual(locked.scope, []);
  assert.equal(JSON.stringify(r.body).includes('مقدمة'), true, 'open scenarios still carry their intro');
});

test('detail: free scenarios open anonymously, paid ones need auth then a plan', async () => {
  assert.equal((await call('GET', '/api/bounty-lab/scenarios/s1')).status, 200);
  assert.equal((await call('GET', '/api/bounty-lab/scenarios/s4')).status, 401);
  assert.equal((await call('GET', '/api/bounty-lab/scenarios/s4', null, freeTok)).status, 402);
  assert.equal((await call('GET', '/api/bounty-lab/scenarios/s4', null, expiredTok)).status, 402);
  const paid = await call('GET', '/api/bounty-lab/scenarios/s4', null, paidTok);
  assert.equal(paid.status, 200);
  assert.equal(paid.body.id, 's4');
  assert.equal(paid.body.missions.length, 3);
});

test('detail: unknown scenario is 404 and a paid list shows everything', async () => {
  assert.equal((await call('GET', '/api/bounty-lab/scenarios/nope')).status, 404);
  const r = await call('GET', '/api/bounty-lab/scenarios', null, paidTok);
  assert.equal(r.body.premium, true);
  assert.ok(r.body.scenarios.every((s) => !s.locked));
});

test('no response carries secrets or unrelated config', async () => {
  const r = await call('GET', '/api/bounty-lab/scenarios', null, paidTok);
  const text = JSON.stringify(r.body);
  assert.equal(/JWT|DATABASE_URL|FREEMODEL|API_KEY/.test(text), false);
});
