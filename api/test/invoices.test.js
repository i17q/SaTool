// Tool purchase invoices: issued only after a recorded purchase, one per purchase, owner-only, price snapshot kept.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { issueInvoice } from '../invoices.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  const db = {
    async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; },
    // same contract as the production pool: work runs in one transaction, rolled back on any throw
    async transaction(work) {
      await db.query('BEGIN');
      try { const r = await work(db); await db.query('COMMIT'); return r; } catch (e) { await db.query('ROLLBACK'); throw e; }
    },
  };
  return db;
}

const PASS = 'Passw0rd!long';
let call, db, srv;
const tok = {};
const ids = {};
after(() => srv?.close());
const invoiceCount = async () => (await db.query('SELECT COUNT(*) AS n FROM tool_invoices')).rows[0].n;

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
  for (const name of ['buyer', 'other']) {
    assert.equal((await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: PASS })).status, 201);
    tok[name] = (await call('POST', '/api/auth/login', { username: name, password: PASS })).body.token;
    ids[name] = (await db.query('SELECT id FROM users WHERE username_lower = $1', [name])).rows[0].id;
  }
  const tools = [{ id: 'u1', name: 'Paid tool', price: 30, code: 'print("paid")' }];
  await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$4,$5)', ['config', 'satool_uploaded_tools', ids.buyer, 0, JSON.stringify(tools)]);
  await db.query('UPDATE users SET points = 100 WHERE id = $1', [ids.buyer]);
});

async function buy(who = 'buyer', key = 'upload:u1') {
  const scan = await call('POST', '/api/builtin/purchase/scan', { key }, tok[who]);
  assert.equal(scan.status, 201, JSON.stringify(scan.body));
  return call('POST', '/api/builtin/purchase', { key, scanJobId: scan.body.scanJobId }, tok[who]);
}

test('a successful paid purchase issues one invoice with the server price and a sequential number', async () => {
  const r = await buy();
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const list = await call('GET', '/api/invoices', null, tok.buyer);
  assert.equal(list.status, 200);
  assert.equal(list.body.invoices.length, 1);
  const inv = list.body.invoices[0];
  assert.match(inv.invoiceNumber, /^SAT-\d{4}-000001$/);
  assert.equal(inv.amount, 30);
  assert.equal(inv.currency, 'POINTS');
  assert.equal(inv.paymentStatus, 'paid');
  assert.equal(inv.toolType, 'uploaded');
  assert.equal(inv.toolName, 'Paid tool');
  assert.equal(inv.toolId, 'upload:u1');
  assert.equal(inv.buyer.username, 'buyer');
  assert.ok(inv.purchaseRef.startsWith(`${ids.buyer}|upload:u1|`));
});

test('a failed purchase (no scan, or replay) issues no invoice', async () => {
  const before = await invoiceCount();
  const noScan = await call('POST', '/api/builtin/purchase', { key: 'upload:u1', scanJobId: 999999 }, tok.other);
  assert.equal(noScan.status, 409);
  const replay = await call('POST', '/api/builtin/purchase', { key: 'upload:u1', scanJobId: 1 }, tok.buyer);
  assert.notEqual(replay.status, 500);
  assert.equal(await invoiceCount(), before);
});

test('repeating a purchase does not issue a second invoice', async () => {
  const again = await call('POST', '/api/builtin/purchase', { key: 'upload:u1', scanJobId: 1 }, tok.buyer);
  assert.equal(again.status, 200);
  assert.equal(again.body.already, true);
  assert.equal((await call('GET', '/api/invoices', null, tok.buyer)).body.invoices.length, 1);
});

test('a buyer cannot open another member invoice; an admin can', async () => {
  const mine = (await call('GET', '/api/invoices', null, tok.buyer)).body.invoices[0];
  assert.equal((await call('GET', `/api/invoices/${mine.invoiceNumber}`, null, tok.other)).status, 404);
  assert.equal((await call('GET', `/api/invoices/${mine.invoiceNumber}`, null, tok.buyer)).status, 200);
  const adminView = await call('GET', `/api/invoices/${mine.invoiceNumber}`, null, tok.admin);
  assert.equal(adminView.status, 200);
  assert.equal(adminView.body.invoice.userId, ids.buyer);
  assert.equal((await call('GET', '/api/invoices', null, tok.other)).body.invoices.length, 0);
});

test('the invoice keeps the price from purchase time after the tool price changes', async () => {
  await db.query('UPDATE shared_items SET data = $1 WHERE key = $2 AND item_id = $3',
    [JSON.stringify([{ id: 'u1', name: 'Renamed', price: 99, code: 'print("paid")' }]), 'config', 'satool_uploaded_tools']);
  const inv = (await call('GET', '/api/invoices', null, tok.buyer)).body.invoices[0];
  assert.equal(inv.amount, 30);
  assert.equal(inv.toolName, 'Paid tool');
});

test('an admin restore grant issues no invoice', async () => {
  const before = await invoiceCount();
  await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,0,$4)',
    ['tool_restore', `${ids.other}:upload:u1`, ids.other, JSON.stringify({ userId: ids.other, key: 'upload:u1', status: 'pending', requestedAt: new Date().toISOString() })]);
  const g = await call('POST', '/api/admin/tool-restores/decide', { userId: ids.other, key: 'upload:u1', decision: 'grant' }, tok.admin);
  assert.equal(g.status, 200);
  assert.equal(await invoiceCount(), before);
  assert.equal((await call('GET', '/api/invoices', null, tok.other)).body.invoices.length, 0);
});

test('a recorded paid purchase without an invoice is invoiced on the next read, once', async () => {
  const createdAt = new Date().toISOString();
  await db.query("INSERT INTO tool_purchases (user_id, tool_id, tool_name, price, source, created_at) VALUES ($1,'builtin:port-scanner','Port scanner',40,'builtin',$2)", [ids.other, createdAt]);
  const first = await call('GET', '/api/invoices', null, tok.other);
  assert.equal(first.body.invoices.length, 1);
  assert.equal(first.body.invoices[0].amount, 40);
  assert.equal((await call('GET', '/api/invoices', null, tok.other)).body.invoices.length, 1);
});

test('admin search filters by invoice number and buyer, and non-admins cannot list all', async () => {
  const all = await call('GET', '/api/admin/invoices', null, tok.admin);
  assert.equal(all.status, 200);
  assert.equal(all.body.invoices.length, 2);
  assert.equal((await call('GET', '/api/admin/invoices?q=buyer', null, tok.admin)).body.invoices.length, 1);
  assert.equal((await call('GET', '/api/admin/invoices?status=refunded', null, tok.admin)).body.invoices.length, 0);
  assert.equal((await call('GET', '/api/admin/invoices', null, tok.buyer)).status, 403);
});

test('concurrent issuance gives unique numbers', async () => {
  const at = new Date('2026-12-22T10:00:00Z').toISOString();
  const nums = await Promise.all([1, 2, 3, 4, 5].map((i) => issueInvoice(db, { userId: ids.buyer, toolId: `builtin:concurrent-${i}`, toolName: 'C', toolType: 'builtin', price: 5, createdAt: at })));
  assert.equal(new Set(nums).size, 5);
  assert.ok(nums.every((n) => /^SAT-2026-\d{6}$/.test(n)));
});

test('if the invoice write fails after the charge, nothing is charged and a retry charges exactly once', async () => {
  await db.query("UPDATE shared_items SET data = $1 WHERE key = 'config' AND item_id = 'satool_uploaded_tools'",
    [JSON.stringify([{ id: 'u1', name: 'Renamed', price: 99, code: 'print("paid")' }, { id: 'u2', name: 'FailMe', price: 20, code: 'print(2)' }])]);
  await db.query('UPDATE users SET points = 100 WHERE id = $1', [ids.other]);
  await db.query("CREATE TRIGGER fail_inv BEFORE INSERT ON tool_invoices WHEN NEW.tool_name_snapshot = 'FailMe' BEGIN SELECT RAISE(ABORT, 'simulated failure'); END");
  const scan = await call('POST', '/api/builtin/purchase/scan', { key: 'upload:u2' }, tok.other);
  assert.equal(scan.status, 201, JSON.stringify(scan.body));
  const failed = await call('POST', '/api/builtin/purchase', { key: 'upload:u2', scanJobId: scan.body.scanJobId }, tok.other);
  assert.equal(failed.status, 500);
  assert.equal((await db.query('SELECT points FROM users WHERE id = $1', [ids.other])).rows[0].points, 100);
  assert.equal((await db.query("SELECT COUNT(*) AS n FROM tool_purchases WHERE user_id = $1 AND tool_id = 'upload:u2'", [ids.other])).rows[0].n, 0);
  assert.equal((await db.query("SELECT COUNT(*) AS n FROM points_log WHERE user_id = $1 AND reason = 'builtin upload:u2'", [ids.other])).rows[0].n, 0);
  await db.query('DROP TRIGGER fail_inv');
  const retry = await call('POST', '/api/builtin/purchase', { key: 'upload:u2', scanJobId: scan.body.scanJobId }, tok.other);
  assert.equal(retry.status, 200, JSON.stringify(retry.body));
  assert.equal((await db.query('SELECT points FROM users WHERE id = $1', [ids.other])).rows[0].points, 80);
  assert.equal((await db.query("SELECT COUNT(*) AS n FROM points_log WHERE user_id = $1 AND reason = 'builtin upload:u2'", [ids.other])).rows[0].n, 1);
  assert.equal((await call('GET', '/api/invoices', null, tok.other)).body.invoices.filter((i) => i.toolId === 'upload:u2').length, 1);
});
