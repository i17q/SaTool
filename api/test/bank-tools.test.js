// Bank-transfer purchases of priced built-in tools: scan gate, single grant, refusal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT').replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) { const rows = st.all(...params); return { rows, rowCount: rows.length }; } const info = st.run(...params); return { rows: [], rowCount: Number(info.changes) }; } };
}

async function world() {
  const db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  srv.unref();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  const raw = async (path, token) => {
    const r = await fetch(base + path, { headers: { Authorization: `Bearer ${token}` } });
    return { status: r.status, type: r.headers.get('content-type'), nosniff: r.headers.get('x-content-type-options'), bytes: Buffer.from(await r.arrayBuffer()) };
  };
  const close = () => { srv.closeAllConnections?.(); srv.close(); };
  const user = async (name) => (await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: 'longpassword1' })).body;
  const adminToken = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;
  return { db, call, raw, close, user, adminToken };
}

const PNG = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(64)]).toString('base64');
const BANK = { bankName: 'Test Bank', accountName: 'SaTool LLC', iban: 'AE000000000000000000000', swift: 'TESTAEAD', note: 'Put the reference in the description' };
const PNG_RECEIPT = { mime: 'image/png', data: PNG };

test('priced tool: requires a fresh scan, then a bank request that grants the tool once on approval', async () => {
  const w = await world();
  try {
    const cat = (await w.call('GET', '/api/tools/catalog')).body.tools;
    const [first, second] = cat;
    assert.equal((await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken)).status, 200);
    assert.equal((await w.call('PUT', `/api/admin/tool-overrides/${encodeURIComponent(first.key)}`, { priceCents: 300 }, w.adminToken)).status, 200);
    const buyer = await w.user('tool_buyer');

    // no scan yet: refused, and nothing is recorded
    assert.equal((await w.call('POST', '/api/payments/requests', { tool: first.key }, buyer.token)).body.error, 'scan_required');
    // a scan of another tool does not count
    const wrongScan = await w.call('POST', '/api/builtin/purchase/scan', { key: second.key }, buyer.token);
    assert.equal((await w.call('POST', '/api/payments/requests', { tool: first.key, scanJobId: wrongScan.body.scanJobId }, buyer.token)).body.error, 'scan_required');

    const scan = await w.call('POST', '/api/builtin/purchase/scan', { key: first.key }, buyer.token);
    assert.equal(scan.status, 201);
    const created = await w.call('POST', '/api/payments/requests', { tool: first.key, scanJobId: scan.body.scanJobId }, buyer.token);
    assert.equal(created.status, 201);
    assert.equal(created.body.request.kind, 'tool');
    assert.equal(created.body.request.toolKey, first.key);
    assert.equal(created.body.request.amountUsd, 3);
    assert.equal(created.body.request.points, null);
    const id = created.body.request.id;

    // approval needs a receipt; the tool is not granted before approval
    assert.equal((await w.call('POST', `/api/admin/payments/${id}/approve`, {}, w.adminToken)).body.error, 'no_receipt');
    assert.equal((await w.call('GET', '/api/tools/purchases', undefined, buyer.token)).body.purchases.length, 0);
    assert.equal((await w.call('POST', `/api/payments/requests/${id}/receipt`, PNG_RECEIPT, buyer.token)).status, 200);

    const ok = await w.call('POST', `/api/admin/payments/${id}/approve`, {}, w.adminToken);
    assert.equal(ok.body.kind, 'tool');
    const owned = (await w.call('GET', '/api/tools/purchases', undefined, buyer.token)).body.purchases;
    assert.equal(owned.length, 1);
    assert.equal(owned[0].tool_id, first.key);
    assert.equal(owned[0].source, 'bank');
    assert.equal(owned[0].price, 0);

    // a second approval is refused; ownership is not duplicated
    assert.equal((await w.call('POST', `/api/admin/payments/${id}/approve`, {}, w.adminToken)).body.error, 'not_pending');
    assert.equal((await w.call('GET', '/api/tools/purchases', undefined, buyer.token)).body.purchases.length, 1);
    // buying an owned tool again is refused
    assert.equal((await w.call('POST', '/api/payments/requests', { tool: first.key }, buyer.token)).body.error, 'already_owned');
  } finally { w.close(); }
});

test('priced tool: rejected requests grant nothing; free tools cannot be bought by bank', async () => {
  const w = await world();
  try {
    const cat = (await w.call('GET', '/api/tools/catalog')).body.tools;
    const [first, second] = cat;
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    await w.call('PUT', `/api/admin/tool-overrides/${encodeURIComponent(first.key)}`, { priceCents: 300 }, w.adminToken);
    const buyer = await w.user('tool_rejected');
    // a tool without a price is not sold through the bank
    assert.equal((await w.call('POST', '/api/payments/requests', { tool: second.key }, buyer.token)).body.error, 'not_priced');
    assert.equal((await w.call('POST', '/api/payments/requests', { tool: 'builtin:nope' }, buyer.token)).status, 404);
    // a request with two items is refused
    assert.equal((await w.call('POST', '/api/payments/requests', { tool: first.key, pack: 'p1000' }, buyer.token)).body.error, 'invalid_request');

    const scan = await w.call('POST', '/api/builtin/purchase/scan', { key: first.key }, buyer.token);
    const created = await w.call('POST', '/api/payments/requests', { tool: first.key, scanJobId: scan.body.scanJobId }, buyer.token);
    const id = created.body.request.id;
    await w.call('POST', `/api/payments/requests/${id}/receipt`, PNG_RECEIPT, buyer.token);
    const rej = await w.call('POST', `/api/admin/payments/${id}/reject`, { reason: 'transfer not found' }, w.adminToken);
    assert.equal(rej.status, 200);
    assert.equal((await w.call('GET', '/api/tools/purchases', undefined, buyer.token)).body.purchases.length, 0);
  } finally { w.close(); }
});

test('uploaded tool: listed with admin details, priced in USD, bank purchase needs its scan and grants once', async () => {
  const w = await world();
  try {
    await w.db.query("INSERT INTO shared_items (key, item_id, owner_id, audience_id, data, updated_at) VALUES ('config', 'satool_uploaded_tools', 1, 0, $1, CURRENT_TIMESTAMP)",
      [JSON.stringify([{ id: 'u1', name: 'Uploaded Scanner', description: 'Uploaded by admin', code: 'print("hello")\n', price: 0 }])]);
    const pub = (await w.call('GET', '/api/tools/catalog')).body.tools.find((t) => t.key === 'upload:u1');
    assert.ok(pub, 'uploaded tool is in the public catalog');
    assert.equal(pub.name, 'Uploaded Scanner');
    assert.ok(!('code' in pub));

    assert.equal((await w.call('PUT', '/api/admin/tool-overrides/upload%3Au1', { priceCents: 250, section: 'ai' }, w.adminToken)).status, 200);
    assert.equal((await w.call('PUT', '/api/admin/tool-overrides/upload%3Anope', { priceCents: 1 }, w.adminToken)).status, 404);
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);

    const buyer = await w.user('upload_buyer');
    assert.equal((await w.call('POST', '/api/payments/requests', { tool: 'upload:u1' }, buyer.token)).body.error, 'scan_required');
    const scan = await w.call('POST', '/api/builtin/purchase/scan', { key: 'upload:u1' }, buyer.token);
    assert.equal(scan.status, 201);
    assert.equal(scan.body.allowed, true, 'the uploaded tool is expected to pass or warn');
    const created = await w.call('POST', '/api/payments/requests', { tool: 'upload:u1', scanJobId: scan.body.scanJobId }, buyer.token);
    assert.equal(created.status, 201);
    assert.equal(created.body.request.amountUsd, 2.5);
    const id = created.body.request.id;
    await w.call('POST', `/api/payments/requests/${id}/receipt`, PNG_RECEIPT, buyer.token);
    assert.equal((await w.call('POST', `/api/admin/payments/${id}/approve`, {}, w.adminToken)).body.kind, 'tool');
    const owned = (await w.call('GET', '/api/tools/purchases', undefined, buyer.token)).body.purchases;
    assert.equal(owned.filter((p) => p.tool_id === 'upload:u1').length, 1);
    assert.equal((await w.call('POST', `/api/admin/payments/${id}/approve`, {}, w.adminToken)).status, 409);
  } finally { w.close(); }
});
