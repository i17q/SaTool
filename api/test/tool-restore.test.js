// Restore requests: a paid tool can be restored only by an admin decision, never by a browser claim.
// Pending requests block a second charge. Migration planning skips duplicates and entries without evidence.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { planVerifiedPurchases } from '../tool-restore-migration.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

const PASS = 'Passw0rd!long';
let call, db, srv;
const tok = {};
const ids = {};
after(() => srv?.close());

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  call = async (method, path, body, token) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  tok.admin = (await call('POST', '/api/auth/login', { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' })).body.token;
  for (const name of ['buyer', 'other', 'mod1']) {
    assert.equal((await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: PASS })).status, 201);
    if (name === 'mod1') await db.query("UPDATE users SET role = 'moderator' WHERE username_lower = 'mod1'");
    tok[name] = (await call('POST', '/api/auth/login', { username: name, password: PASS })).body.token;
    ids[name] = (await db.query('SELECT id FROM users WHERE username_lower = $1', [name])).rows[0].id;
  }
  // site config with one paid upload and one free upload
  const tools = [{ id: 'r1', name: 'Paid tool', price: 30, code: 'print("paid")' }, { id: 'f1', name: 'Free tool', price: 0, code: 'print("free")' }];
  await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$4,$5)', ['config', 'satool_uploaded_tools', ids.buyer, 0, JSON.stringify(tools)]);
});

test('a documented buyer requests a restore; a second request stays pending and does not duplicate', async () => {
  const r1 = await call('POST', '/api/tools/restore-request', { key: 'upload:r1', note: 'bought in Nov' }, tok.buyer);
  assert.equal(r1.status, 201, JSON.stringify(r1.body));
  const r2 = await call('POST', '/api/tools/restore-request', { key: 'upload:r1' }, tok.buyer);
  assert.equal(r2.status, 200);
  assert.equal(r2.body.status, 'pending');
});

test('a pending restore blocks a second charge', async () => {
  const r = await call('POST', '/api/builtin/purchase/scan', { key: 'upload:r1' }, tok.buyer);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'restore_pending');
  const p = await call('POST', '/api/builtin/purchase', { key: 'upload:r1', scanJobId: 1 }, tok.buyer);
  assert.equal(p.status, 409);
  assert.equal(p.body.error, 'restore_pending');
});

test('the paid code stays hidden while the restore is pending', async () => {
  const r = await call('GET', '/api/builtin/code/upload%3Ar1', null, tok.buyer);
  assert.equal(r.status, 403);
});

test('non-admins cannot list or decide restores', async () => {
  assert.equal((await call('GET', '/api/admin/tool-restores', null, tok.buyer)).status, 403);
  assert.equal((await call('GET', '/api/admin/tool-restores', null, tok.mod1)).status, 403);
  assert.equal((await call('POST', '/api/admin/tool-restores/decide', { userId: ids.buyer, key: 'upload:r1', decision: 'grant' }, tok.mod1)).status, 403);
  assert.equal((await call('POST', '/api/admin/tool-restores/decide', { userId: ids.buyer, key: 'upload:r1', decision: 'grant' }, tok.buyer)).status, 403);
});

test('the request is visible to the admin and to the buyer only through their own status', async () => {
  const list = await call('GET', '/api/admin/tool-restores', null, tok.admin);
  assert.equal(list.status, 200);
  const req = list.body.requests.find((x) => x.userId === ids.buyer && x.key === 'upload:r1');
  assert.equal(req.status, 'pending');
  assert.equal(req.note, 'bought in Nov');
  const mine = await call('GET', '/api/tools/purchases', null, tok.buyer);
  assert.deepEqual(mine.body.restores, [{ key: 'upload:r1', status: 'pending' }]);
  const other = await call('GET', '/api/tools/purchases', null, tok.other);
  assert.deepEqual(other.body.restores, []);
  assert.equal((await call('GET', '/api/shared/tool_restore', null, tok.buyer)).status, 404);
});

test('a grant writes one restore purchase; a repeated grant does not add another', async () => {
  const g1 = await call('POST', '/api/admin/tool-restores/decide', { userId: ids.buyer, key: 'upload:r1', decision: 'grant', reason: 'checked Nov receipt' }, tok.admin);
  assert.equal(g1.status, 200, JSON.stringify(g1.body));
  assert.equal(g1.body.status, 'granted');
  const g2 = await call('POST', '/api/admin/tool-restores/decide', { userId: ids.buyer, key: 'upload:r1', decision: 'grant' }, tok.admin);
  assert.equal(g2.status, 200);
  const rows = (await db.query("SELECT source, price FROM tool_purchases WHERE user_id = $1 AND tool_id = 'upload:r1'", [ids.buyer])).rows;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].source, 'restore');
  assert.equal(rows[0].price, 0);
  const code = await call('GET', '/api/builtin/code/upload%3Ar1', null, tok.buyer);
  assert.equal(code.status, 200);
  assert.equal(code.body.code, 'print("paid")');
});

test('an owned tool cannot be requested again and a free tool is not restorable', async () => {
  assert.equal((await call('POST', '/api/tools/restore-request', { key: 'upload:r1' }, tok.buyer)).status, 409);
  assert.equal((await call('POST', '/api/tools/restore-request', { key: 'upload:f1' }, tok.buyer)).status, 400);
  assert.equal((await call('POST', '/api/tools/restore-request', { key: 'upload:none' }, tok.buyer)).status, 404);
});

test('a denied request does not grant ownership and can be requested again', async () => {
  assert.equal((await call('POST', '/api/tools/restore-request', { key: 'upload:r1' }, tok.other)).status, 201);
  const d = await call('POST', '/api/admin/tool-restores/decide', { userId: ids.other, key: 'upload:r1', decision: 'deny', reason: 'no record' }, tok.admin);
  assert.equal(d.status, 200);
  assert.equal(d.body.status, 'denied');
  assert.equal((await db.query("SELECT 1 AS x FROM tool_purchases WHERE user_id = $1", [ids.other])).rows.length, 0);
  assert.equal((await call('POST', '/api/tools/restore-request', { key: 'upload:r1' }, tok.other)).body.status, 'pending');
});

test('verified migration plans skip duplicates, existing rows and entries without evidence', () => {
  const entries = [
    { userId: 5, toolId: 'upload:a', price: 30, evidence: 'points_log#101' },
    { userId: 5, toolId: 'upload:a', price: 30, evidence: 'points_log#101' },
    { userId: 6, toolId: 'upload:a', price: 30, evidence: '' },
    { userId: 7, toolId: 'upload:a', price: 30, evidence: 'points_log#102' },
    { userId: 'x', toolId: 'upload:a', price: 30, evidence: 'y' },
  ];
  const plan = planVerifiedPurchases(entries, [{ user_id: 7, tool_id: 'upload:a' }]);
  assert.equal(plan.toInsert.length, 1);
  assert.equal(plan.toInsert[0].userId, 5);
  assert.equal(plan.skipped.length, 4);
  assert.deepEqual(planVerifiedPurchases([], []), { toInsert: [], skipped: [] });
});
