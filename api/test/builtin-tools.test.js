import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import cyber from '../content/cyber-basics.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return {
    async query(sql, params = []) {
      const q = tr(sql); const st = s.prepare(q);
      if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) };
      st.run(...params); return { rows: [] };
    },
  };
}

const DATA = JSON.parse(readFileSync(new URL('../content/builtin-tools.json', import.meta.url), 'utf8'));
const FREE = DATA.tools.find((t) => t.pointsCost === 0);
const PAID = DATA.tools.find((t) => t.pointsCost > 0);

let base, server, db, boss;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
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
const mk = async (name, points = 0) => {
  const r = (await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: 'longenough1' })).body;
  await db.query('UPDATE users SET points = $1 WHERE id = $2', [points, r.user.id]);
  return { id: r.user.id, token: r.token };
};
const pts = async (id) => (await db.query('SELECT points FROM users WHERE id = $1', [id])).rows[0].points;
const treasury = async () => (await db.query('SELECT balance FROM treasury WHERE id = 1')).rows[0].balance;

test('generated built-in tools match their frontend sources', () => {
  for (const [file, hash] of Object.entries(DATA.sources)) {
    const now = createHash('sha256').update(readFileSync(new URL('../../' + file, import.meta.url))).digest('hex');
    assert.equal(now, hash, `${file} changed: run node scripts/export-builtin-tools.mjs`);
  }
  assert.ok(FREE && PAID, 'both free and paid built-in tools exist');
});

test('built-in tool: purchase refused without a scan, free tool needs its scan before it is recorded', async () => {
  const u = await mk('bi_free', 0);
  assert.equal((await call('POST', '/api/builtin/purchase', { key: FREE.key }, u.token)).body.error, 'scan_required');
  const s = await call('POST', '/api/builtin/purchase/scan', { key: FREE.key }, u.token);
  assert.equal(s.status, 201);
  assert.equal(s.body.price, 0);
  assert.equal((await call('GET', '/api/tools/purchases', undefined, u.token)).body.purchases.length, 0);
  assert.equal(s.body.allowed, true, 'the free tool is expected to pass or warn');
  const p = await call('POST', '/api/builtin/purchase', { key: FREE.key, scanJobId: s.body.scanJobId }, u.token);
  assert.equal(p.status, 200);
  assert.equal((await call('GET', '/api/tools/purchases', undefined, u.token)).body.purchases[0].tool_id, FREE.key);
  assert.equal((await call('POST', '/api/builtin/purchase/scan', { key: FREE.key }, u.token)).body.already, true);
});

test('built-in tool: paid purchase debits the server price once, pays the treasury, and repeat requests do not charge again', async () => {
  const u = await mk('bi_paid', 1000);
  const t0 = await treasury();
  const s = await call('POST', '/api/builtin/purchase/scan', { key: PAID.key }, u.token);
  assert.equal(s.body.price, PAID.pointsCost);
  assert.equal(await pts(u.id), 1000, 'no points taken by the scan');
  assert.equal(s.body.allowed, true, 'the paid tool is expected to pass or warn');
  const [a, b] = await Promise.all([
    call('POST', '/api/builtin/purchase', { key: PAID.key, scanJobId: s.body.scanJobId }, u.token),
    call('POST', '/api/builtin/purchase', { key: PAID.key, scanJobId: s.body.scanJobId }, u.token),
  ]);
  assert.equal(a.status, 200); assert.equal(b.status, 200);
  assert.equal(await pts(u.id), 1000 - PAID.pointsCost);
  assert.equal(await treasury(), t0 + PAID.pointsCost);
});

test('built-in tool: insufficient points is refused, and the purchase is not recorded', async () => {
  const u = await mk('bi_poor', 0);
  const s = await call('POST', '/api/builtin/purchase/scan', { key: PAID.key }, u.token);
  assert.equal(s.body.allowed, true);
  const p = await call('POST', '/api/builtin/purchase', { key: PAID.key, scanJobId: s.body.scanJobId }, u.token);
  assert.equal(p.status, 400); assert.equal(p.body.error, 'insufficient_points');
  assert.equal((await call('GET', '/api/tools/purchases', undefined, u.token)).body.purchases.length, 0);
});

test('built-in tool: unknown keys are refused; scans of another tool do not count', async () => {
  const u = await mk('bi_other', 1000);
  assert.equal((await call('POST', '/api/builtin/purchase/scan', { key: 'builtin:nope' }, u.token)).status, 404);
  const s = await call('POST', '/api/builtin/purchase/scan', { key: FREE.key }, u.token);
  const wrong = await call('POST', '/api/builtin/purchase', { key: PAID.key, scanJobId: s.body.scanJobId }, u.token);
  assert.equal(wrong.body.error, 'scan_required');
});


test('built-in tool scans enforce the daily scan entitlement', async () => {
  const u = await mk('bi_quota', 0);
  const first = await call('POST', '/api/builtin/purchase/scan', { key: FREE.key }, u.token);
  const second = await call('POST', '/api/builtin/purchase/scan', { key: FREE.key }, u.token);
  const third = await call('POST', '/api/builtin/purchase/scan', { key: FREE.key }, u.token);
  const fourth = await call('POST', '/api/builtin/purchase/scan', { key: FREE.key }, u.token);
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.equal(third.status, 201);
  assert.equal(fourth.status, 403);
  assert.equal(fourth.body.error, 'limit_reached');
});
