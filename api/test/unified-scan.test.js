import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import cyber from '../content/cyber-basics.js';

// One engine for both paths: upload (/publish) and purchase (/tools). Covers verdicts, points, repeats, content changes.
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
const mk = async (name, points = 0) => {
  const r = (await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: 'longenough1' })).body;
  await db.query('UPDATE users SET points = $1 WHERE id = $2', [points, r.user.id]);
  return { id: r.user.id, token: r.token };
};
const pts = async (id) => (await db.query('SELECT points FROM users WHERE id = $1', [id])).rows[0].points;
const scanPurchase = (toolId, token) => call('POST', '/api/tools/purchase/scan', { toolId }, token);
const purchase = (toolId, scanJobId, token) => call('POST', '/api/tools/purchase', { toolId, scanJobId }, token);
const addTool = (tool, token) => call('POST', '/api/shared/satool_user_tools/ops', { add: [tool] }, token);
const updateTool = (tool, token) => call('POST', '/api/shared/satool_user_tools/ops', { update: [tool] }, token);

test('purchase: refused without a scan, and no points are taken', async () => {
  const seller = await mk('seller_1'); const buyer = await mk('buyer_1', 500);
  await addTool({ id: 'u-clean', userId: seller.id, name: 'Clean', price: 100, language: 'python', code: 'print("ok")' }, seller.token);
  const r = await purchase('u-clean', undefined, buyer.token);
  assert.equal(r.status, 409); assert.equal(r.body.error, 'scan_required');
  assert.equal(await pts(buyer.id), 500);
});

test('purchase: passed scan charges and grants; repeating the purchase does not charge again', async () => {
  const seller = await mk('seller_2'); const buyer = await mk('buyer_2', 500);
  await addTool({ id: 'u-pass', userId: seller.id, name: 'Pass', price: 100, language: 'python', code: 'print("ok")' }, seller.token);
  const s = await scanPurchase('u-pass', buyer.token);
  assert.equal(s.status, 201); assert.equal(s.body.verdict, 'passed'); assert.equal(s.body.allowed, true);
  const p = await purchase('u-pass', s.body.scanJobId, buyer.token);
  assert.equal(p.status, 200); assert.equal(p.body.scanJobId, s.body.scanJobId);
  assert.equal(await pts(buyer.id), 400);
  assert.equal((await scanPurchase('u-pass', buyer.token)).body.already, true);
  assert.equal(await pts(buyer.id), 400);
});

test('purchase: two simultaneous requests charge once', async () => {
  const seller = await mk('seller_3'); const buyer = await mk('buyer_3', 500);
  await addTool({ id: 'u-race', userId: seller.id, name: 'Race', price: 100, language: 'python', code: 'print("ok")' }, seller.token);
  const s = await scanPurchase('u-race', buyer.token);
  const [a, b] = await Promise.all([purchase('u-race', s.body.scanJobId, buyer.token), purchase('u-race', s.body.scanJobId, buyer.token)]);
  assert.equal(a.status, 200); assert.equal(b.status, 200);
  assert.equal(await pts(buyer.id), 400);
  assert.equal((await call('GET', '/api/tools/purchases', undefined, buyer.token)).body.purchases.length, 1);
});

test('purchase: warning is allowed and the findings are returned to the buyer', async () => {
  const seller = await mk('seller_4'); const buyer = await mk('buyer_4', 500);
  await addTool({ id: 'u-warn', userId: seller.id, name: 'Warn', price: 50, language: 'python', code: 'import hashlib\nhashlib.md5(b"x")\n' }, seller.token);
  const s = await scanPurchase('u-warn', buyer.token);
  assert.equal(s.body.verdict, 'warning'); assert.equal(s.body.allowed, true);
  assert.ok(s.body.findings.some((f) => f.severity === 'medium'));
  assert.equal((await purchase('u-warn', s.body.scanJobId, buyer.token)).status, 200);
  assert.equal(await pts(buyer.id), 450);
});

test('purchase: blocked tool is refused and nothing is charged', async () => {
  const seller = await mk('seller_5'); const buyer = await mk('buyer_5', 500);
  await addTool({ id: 'u-block', userId: seller.id, name: 'Block', price: 50, language: 'python', code: 'KEY = "AKIAIOSFODNN7EXAMPLE"\n' }, seller.token);
  const s = await scanPurchase('u-block', buyer.token);
  assert.equal(s.body.verdict, 'blocked'); assert.equal(s.body.allowed, false);
  const p = await purchase('u-block', s.body.scanJobId, buyer.token);
  assert.equal(p.status, 409); assert.equal(p.body.error, 'scan_blocked');
  assert.equal(await pts(buyer.id), 500);
  assert.equal((await call('GET', '/api/tools/purchases', undefined, buyer.token)).body.purchases.length, 0);
});

test('purchase: a changed tool needs a new scan; an old scan cannot be reused', async () => {
  const seller = await mk('seller_6'); const buyer = await mk('buyer_6', 500);
  await addTool({ id: 'u-chg', userId: seller.id, name: 'Chg', price: 50, language: 'python', code: 'print("v1")' }, seller.token);
  const s = await scanPurchase('u-chg', buyer.token);
  await updateTool({ id: 'u-chg', userId: seller.id, name: 'Chg', price: 50, language: 'python', code: 'KEY = "AKIAIOSFODNN7EXAMPLE"' }, seller.token);
  const p = await purchase('u-chg', s.body.scanJobId, buyer.token);
  assert.equal(p.status, 409); assert.equal(p.body.error, 'scan_outdated');
  assert.equal(await pts(buyer.id), 500);
});

test('purchase: an old scan expires; another user\'s scan or an upload scan does not count', async () => {
  const seller = await mk('seller_7'); const buyer = await mk('buyer_7', 500); const other = await mk('other_7', 500);
  await addTool({ id: 'u-exp', userId: seller.id, name: 'Exp', price: 50, language: 'python', code: 'print("x")' }, seller.token);
  const s = await scanPurchase('u-exp', buyer.token);
  await db.query('UPDATE scan_jobs SET finished_at = $1 WHERE id = $2', ['2020-01-01T00:00:00.000Z', s.body.scanJobId]);
  assert.equal((await purchase('u-exp', s.body.scanJobId, buyer.token)).body.error, 'scan_expired');
  const fresh = await scanPurchase('u-exp', buyer.token);
  assert.equal((await purchase('u-exp', fresh.body.scanJobId, other.token)).body.error, 'scan_required');
  // an upload scan of the same content is not a purchase scan
  const f = await fetch(base + '/api/tools/files?name=u.py', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${buyer.token}` }, body: 'print("x")' }).then((r) => r.json());
  const up = await call('POST', '/api/security/scans', { fileId: f.id }, buyer.token);
  assert.equal((await purchase('u-exp', up.body.id, buyer.token)).body.error, 'scan_required');
  assert.equal(await pts(buyer.id), 500);
});

test('purchase: owners and admins are exempt; sellers cannot buy their own tool', async () => {
  const seller = await mk('seller_8', 500);
  await addTool({ id: 'u-own', userId: seller.id, name: 'Own', price: 50, language: 'python', code: 'print("x")' }, seller.token);
  assert.equal((await scanPurchase('u-own', seller.token)).body.exempt, true);
  assert.equal((await purchase('u-own', 1, seller.token)).body.error, 'own_tool');
  assert.equal((await scanPurchase('u-own', boss)).body.exempt, true);
  assert.equal(await pts(seller.id), 500);
});

test('admin: scan list shows source, user, tool and version; summary totals; non-admins refused', async () => {
  const seller = await mk('seller_9'); const buyer = await mk('buyer_9', 500);
  await addTool({ id: 'u-adm', userId: seller.id, name: 'Adm', price: 50, language: 'python', code: 'import hashlib\nhashlib.md5(b"x")\n' }, seller.token);
  const s = await scanPurchase('u-adm', buyer.token);
  await purchase('u-adm', s.body.scanJobId, buyer.token);
  const list = await call('GET', '/api/admin/security/scans?source=purchase', undefined, boss);
  assert.equal(list.status, 200);
  const hit = list.body.items.find((i) => i.id === s.body.scanJobId);
  assert.ok(hit); assert.equal(hit.source, 'purchase'); assert.equal(hit.username, 'buyer_9'); assert.equal(hit.toolId, 'u-adm'); assert.equal(hit.toolName, 'Adm'); assert.equal(hit.verdict, 'warning');
  assert.ok(hit.versionSha256 && hit.versionSha256.length === 64);
  assert.equal((await call('GET', '/api/admin/security/scans?source=upload', undefined, boss)).body.items.some((i) => i.id === s.body.scanJobId), false);
  const sum = await call('GET', '/api/admin/security/summary', undefined, boss);
  assert.equal(sum.status, 200);
  assert.ok(sum.body.bySourceVerdict.some((r) => r.source === 'purchase' && r.verdict === 'warning' && r.count >= 1));
  assert.equal((await call('GET', '/api/admin/security/summary', undefined, buyer.token)).status, 403);
  assert.equal((await call('GET', '/api/admin/security/scans', undefined, buyer.token)).status, 403);
});

test('upload scan by admin is recorded under the file owner, so the publish gate can read it', async () => {
  const owner = await mk('owner_10');
  const f = await fetch(base + '/api/tools/files?name=ok.py', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${owner.token}` }, body: 'print(1)' }).then((r) => r.json());
  const s = await call('POST', '/api/security/scans', { fileId: f.id }, boss);
  assert.equal(s.status, 201);
  const job = (await db.query('SELECT owner_id FROM scan_jobs WHERE id = $1', [s.body.id])).rows[0];
  assert.equal(Number(job.owner_id), owner.id);
});
