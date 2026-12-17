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
import { SPECS } from '../content/specializations.js';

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

test('catalog: python core + 29 optional, only content-backed ones are available', async () => {
  assert.equal(SPECS.length, 30);
  const t = await reg('spec_a');
  const r = (await call('GET', '/api/learn/specs', null, t)).body;
  assert.equal(r.specs.length, 30);
  assert.equal(r.max, 2);
  assert.deepEqual(r.specs.filter((s) => s.available).map((s) => s.id), ['cyber-fundamentals']);
  assert.deepEqual(r.specs.filter((s) => !s.maintenance).map((s) => s.id).sort(), SPECS.map((s) => s.id).sort());
  assert.equal(r.specs.find((s) => s.id === 'cyber-fundamentals').lessons, 6);
});

test('plan: only available specs, python cannot be added or removed, limit of two', async () => {
  const t = await reg('spec_b');
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'web-dev' }, t)).body.error, 'spec_not_available');
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'nope' }, t)).status, 400);
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'python' }, t)).status, 400);
  assert.equal((await call('DELETE', '/api/learn/plan/python', null, t)).body.error, 'core_required');
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'cyber-fundamentals' }, t)).status, 201);
  // a second extra needs the admin to publish it with a real track
  assert.equal((await call('PUT', '/api/admin/learn/specs/network-security', { published: true, trackIds: ['cyber-basics'], maintenance: false }, boss)).status, 200);
  assert.equal((await call('PUT', '/api/admin/learn/specs/web-security', { published: true, trackIds: ['cyber-basics'], maintenance: false }, boss)).status, 200);
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'network-security' }, t)).status, 201);
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'web-security' }, t)).body.error, 'plan_full');
  assert.equal((await call('DELETE', '/api/learn/plan/network-security', null, t)).body.plan.length, 1);
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'web-security' }, t)).status, 201);
});

test('published without a real track stays unavailable; admin-only endpoints', async () => {
  const t = await reg('spec_c');
  await call('PUT', '/api/admin/learn/specs/devops', { published: true, trackIds: ['missing-track'], maintenance: false }, boss);
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'devops' }, t)).body.error, 'spec_not_available');
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'virtualization' }, t)).body.error, 'spec_not_available'); // catalog is open, but this test intentionally does not seed its track
  assert.equal((await call('PUT', '/api/admin/learn/specs/devops', { published: true }, t)).status, 403);
  assert.equal((await call('GET', '/api/admin/learn/specs', null, t)).status, 403);
  const d = (await call('GET', '/api/learn/specs/cyber-fundamentals', null, t)).body;
  assert.equal(d.curriculum[0].units.length, 3);
  assert.equal(d.spec.prereqs.length, 0);
  assert.equal((await call('GET', '/api/learn/specs/nope', null, t)).status, 404);
});

test('python lab: saves code, completion sticks', async () => {
  const t = await reg('py_a');
  assert.equal((await call('PUT', '/api/learn/pylab/hello', { code: 'print(1)', done: true }, t)).body.done, true);
  assert.equal((await call('PUT', '/api/learn/pylab/hello', { code: 'print(2)' }, t)).body.done, true);
  const r = (await call('GET', '/api/learn/pylab', null, t)).body.tasks;
  assert.equal(r.hello.code, 'print(2)');
  assert.equal((await call('PUT', '/api/learn/pylab/BAD ID', { code: 'x' }, t)).status, 400);
  assert.equal((await call('GET', '/api/learn/pylab')).status, 401);
});

test('a track used only by maintenance specializations is closed to learners but open to admins', async () => {
  const t = await reg('spec_m');
  for (const id of ['network-security', 'web-security']) await call('PUT', `/api/admin/learn/specs/${id}`, { published: true, trackIds: ['cyber-basics'], maintenance: true }, boss);
  // cyber-basics belongs to cyber-fundamentals, which is open
  assert.equal((await call('GET', '/api/learn/tracks/cyber-basics', null, t)).status, 200);
  await call('PUT', '/api/admin/learn/specs/cyber-fundamentals', { published: true, trackIds: ['cyber-basics'], maintenance: true }, boss);
  assert.equal((await call('GET', '/api/learn/tracks/cyber-basics', null, t)).body.error, 'spec_maintenance');
  assert.equal((await call('GET', '/api/learn/lessons/cb-what-is', null, t)).body.error, 'spec_maintenance');
  assert.equal((await call('GET', '/api/learn/tracks/cyber-basics', null, boss)).status, 200);
  await call('PUT', '/api/admin/learn/specs/cyber-fundamentals', { published: true, trackIds: ['cyber-basics'], maintenance: false }, boss);
  assert.equal((await call('GET', '/api/learn/tracks/cyber-basics', null, t)).status, 200);
});

test('custom specialization creation is safe when duplicate admin requests race', async () => {
  const body = { spec: { ar: 'تخصص اختباري', en: 'Test specialization', desc: 'وصف اختباري طويل بما يكفي', goals: ['هدف أول', 'هدف ثان'], skills: ['مهارة'] } };
  const results = await Promise.all([
    call('PUT', '/api/admin/learn/spec-catalog/race-spec', body, boss),
    call('PUT', '/api/admin/learn/spec-catalog/race-spec', body, boss),
  ]);
  assert.deepEqual(results.map((r) => r.status), [200, 200]);
  const row = await db.query('SELECT spec_id FROM spec_settings WHERE spec_id = $1', ['race-spec']);
  assert.equal(row.rows.length, 1);
});

test('direct request beyond the plan limit is refused by the server: free 2, pro 3', async () => {
  // Free: already covered in the plan test (third extra -> 409 plan_full).
  // Pro: three extras allowed, the fourth is refused even when sent directly.
  const t = await reg('spec_pro');
  const uid = (await call('GET', '/api/auth/me', null, t)).body.user.id;
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [uid, 'pro', new Date(Date.now() + 30 * 86400000).toISOString()]);
  for (const id of ['network-security', 'web-security', 'devops']) {
    assert.equal((await call('PUT', `/api/admin/learn/specs/${id}`, { published: true, trackIds: ['cyber-basics'], maintenance: false }, boss)).status, 200);
  }
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'cyber-fundamentals' }, t)).status, 201);
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'network-security' }, t)).status, 201);
  assert.equal((await call('POST', '/api/learn/plan', { specId: 'web-security' }, t)).status, 201);
  const r = await call('POST', '/api/learn/plan', { specId: 'devops' }, t);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'plan_full');
  const list = (await call('GET', '/api/learn/specs', null, t)).body;
  assert.equal(list.plan.length, 3); // three extras; the core is not counted
  assert.equal(list.max, 3);
});
