// Bank-transfer plan payments: requests, receipts, admin review, single grant.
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

test('bank transfer: nothing is offered until bank details are saved by an admin', async () => {
  const w = await world();
  try {
    const u = await w.user('payer1');
    assert.equal((await w.call('GET', '/api/payments/bank', null, u.token)).body.bank, null);
    assert.equal((await w.call('POST', '/api/payments/requests', { plan: 'pro' }, u.token)).status, 503);
    // a regular user cannot save bank details
    assert.equal((await w.call('PUT', '/api/admin/payment-settings', BANK, u.token)).status, 403);
    // incomplete details are refused
    assert.equal((await w.call('PUT', '/api/admin/payment-settings', { bankName: 'x' }, w.adminToken)).status, 400);
    assert.equal((await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken)).status, 200);
    assert.equal((await w.call('GET', '/api/payments/bank', null, u.token)).body.bank.accountName, 'SaTool LLC');
    // anonymous visitors do not see bank details at all
    assert.equal((await w.call('GET', '/api/payments/bank')).status, 401);
  } finally { w.close(); }
});

test('bank transfer: the price is the server price, one open request per user', async () => {
  const w = await world();
  try {
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    const u = await w.user('payer2');
    assert.equal((await w.call('POST', '/api/payments/requests', { plan: 'free' }, u.token)).status, 400);
    assert.equal((await w.call('POST', '/api/payments/requests', { plan: 'gold' }, u.token)).status, 400);
    const created = await w.call('POST', '/api/payments/requests', { plan: 'pro', amountUsd: 0.01 }, u.token);
    assert.equal(created.status, 201);
    assert.equal(created.body.request.amountUsd, 9.99, 'amount comes from the server, not the browser');
    assert.match(created.body.request.reference, /^SAT-[0-9A-F]{8}$/);
    const second = await w.call('POST', '/api/payments/requests', { plan: 'basic' }, u.token);
    assert.equal(second.status, 409);
    assert.equal(second.body.request.id, created.body.request.id);
  } finally { w.close(); }
});

test('receipts: only real images or PDFs of allowed size, only by the request owner, only while pending', async () => {
  const w = await world();
  try {
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    const u = await w.user('payer3');
    const other = await w.user('payer4');
    const req = (await w.call('POST', '/api/payments/requests', { plan: 'basic' }, u.token)).body.request;
    const url = `/api/payments/requests/${req.id}/receipt`;
    assert.equal((await w.call('POST', url, { mime: 'text/html', data: PNG }, u.token)).status, 415);
    assert.equal((await w.call('POST', url, { mime: 'image/png', data: Buffer.from('<html>').toString('base64') }, u.token)).status, 415, 'wrong content is refused');
    assert.equal((await w.call('POST', url, { mime: 'image/png', data: 'not base64!!' }, u.token)).status, 400);
    const big = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(1_000_001)]).toString('base64');
    assert.equal((await w.call('POST', url, { mime: 'image/png', data: big }, u.token)).status, 413);
    assert.equal((await w.call('POST', `/api/payments/requests/${req.id}/receipt`, { mime: 'image/png', data: PNG }, other.token)).status, 404, 'another user cannot attach a receipt');
    const ok = await w.call('POST', url, { mime: 'image/png', data: PNG }, u.token);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.request.hasReceipt, true);
    const mine = await w.call('GET', '/api/payments/requests', null, u.token);
    assert.equal(mine.body.requests[0].hasReceipt, true);
    assert.equal(JSON.stringify(mine.body).includes('receipt_data'), false);
    assert.equal(JSON.stringify(mine.body).includes(PNG.slice(0, 40)), false, 'receipt bytes never appear in list responses');
  } finally { w.close(); }
});

test('approval: admin only, grants the plan once, a second approval changes nothing', async () => {
  const w = await world();
  try {
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    const u = await w.user('payer5');
    const req = (await w.call('POST', '/api/payments/requests', { plan: 'pro' }, u.token)).body.request;
    await w.call('POST', `/api/payments/requests/${req.id}/receipt`, { mime: 'image/png', data: PNG }, u.token);

    // list and receipt are admin-only; the receipt is served safely
    assert.equal((await w.call('GET', '/api/admin/payments?status=pending', null, u.token)).status, 403);
    const list = await w.call('GET', '/api/admin/payments?status=pending', null, w.adminToken);
    assert.equal(list.status, 200);
    assert.equal(list.body.requests[0].username, 'payer5');
    assert.equal(list.body.requests[0].hasReceipt, true);
    assert.equal(JSON.stringify(list.body).includes('receipt_data'), false);
    const file = await w.raw(`/api/admin/payments/${req.id}/receipt`, w.adminToken);
    assert.equal(file.status, 200);
    assert.equal(file.type, 'image/png');
    assert.equal(file.nosniff, 'nosniff');
    assert.ok(file.bytes.equals(Buffer.from(PNG, 'base64')));
    assert.equal((await w.raw(`/api/admin/payments/${req.id}/receipt`, u.token)).status, 403);

    // a user cannot approve their own request
    assert.equal((await w.call('POST', `/api/payments/requests/${req.id}/approve`, {}, u.token)).status, 404);
    assert.equal((await w.call('POST', `/api/admin/payments/${req.id}/approve`, {}, u.token)).status, 403);

    const first = await w.call('POST', `/api/admin/payments/${req.id}/approve`, {}, w.adminToken);
    assert.equal(first.status, 200);
    assert.equal(first.body.plan, 'pro');
    const plan = (await w.call('GET', '/api/plans/me', null, u.token)).body;
    assert.equal(plan.plan, 'pro');
    assert.equal(new Date(plan.expiresAt).toISOString(), new Date(first.body.expiresAt).toISOString());

    const again = await w.call('POST', `/api/admin/payments/${req.id}/approve`, {}, w.adminToken);
    assert.equal(again.status, 409);
    assert.equal((await w.call('GET', '/api/plans/me', null, u.token)).body.expiresAt, plan.expiresAt, 'no second grant');
    // an approved request can no longer be replaced or rejected
    assert.equal((await w.call('POST', `/api/admin/payments/${req.id}/reject`, { reason: 'late' }, w.adminToken)).status, 409);
  } finally { w.close(); }
});

test('approval: refused while no receipt is on file', async () => {
  const w = await world();
  try {
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    const u = await w.user('payer8');
    const req = (await w.call('POST', '/api/payments/requests', { plan: 'pro' }, u.token)).body.request;
    const refused = await w.call('POST', `/api/admin/payments/${req.id}/approve`, {}, w.adminToken);
    assert.equal(refused.status, 409);
    assert.equal(refused.body.error, 'no_receipt');
    assert.equal((await w.call('GET', '/api/plans/me', null, u.token)).body.plan, 'free');
    assert.equal((await w.call('POST', `/api/admin/payments/${req.id}/approve`, {}, w.adminToken)).status, 409);
  } finally { w.close(); }
});

test('approval: racing approvals grant exactly once', async () => {
  const w = await world();
  try {
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    const u = await w.user('payer6');
    const req = (await w.call('POST', '/api/payments/requests', { plan: 'basic' }, u.token)).body.request;
    await w.call('POST', `/api/payments/requests/${req.id}/receipt`, { mime: 'image/png', data: PNG }, u.token);
    const results = await Promise.all(Array.from({ length: 5 }, () => w.call('POST', `/api/admin/payments/${req.id}/approve`, {}, w.adminToken)));
    assert.equal(results.filter((r) => r.status === 200).length, 1);
    assert.equal(results.filter((r) => r.status === 409).length, 4);
    const granted = results.find((r) => r.status === 200).body.expiresAt;
    assert.equal(new Date((await w.call('GET', '/api/plans/me', null, u.token)).body.expiresAt).toISOString(), new Date(granted).toISOString());
  } finally { w.close(); }
});

test('rejection: needs a reason, grants nothing, frees the user for a new request', async () => {
  const w = await world();
  try {
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    const u = await w.user('payer7');
    const req = (await w.call('POST', '/api/payments/requests', { plan: 'elite' }, u.token)).body.request;
    assert.equal((await w.call('POST', `/api/admin/payments/${req.id}/reject`, { reason: '' }, w.adminToken)).status, 400);
    assert.equal((await w.call('POST', `/api/admin/payments/${req.id}/reject`, { reason: 'no transfer found' }, u.token)).status, 403);
    assert.equal((await w.call('POST', `/api/admin/payments/${req.id}/reject`, { reason: 'no transfer found' }, w.adminToken)).status, 200);
    const mine = (await w.call('GET', '/api/payments/requests', null, u.token)).body.requests[0];
    assert.equal(mine.status, 'rejected');
    assert.equal(mine.rejectReason, 'no transfer found');
    assert.equal((await w.call('GET', '/api/plans/me', null, u.token)).body.plan, 'free');
    assert.equal((await w.call('POST', `/api/admin/payments/${req.id}/approve`, {}, w.adminToken)).status, 409);
    assert.equal((await w.call('POST', '/api/payments/requests', { plan: 'elite' }, u.token)).status, 201, 'a new request is allowed after rejection');
    const stats = await w.call('GET', '/api/admin/payments/stats', null, w.adminToken);
    assert.equal(stats.body.byStatus.rejected, 1);
    assert.equal(stats.body.byStatus.pending, 1);
  } finally { w.close(); }
});

const pointsOf = async (w, username) => (await w.db.query('SELECT points FROM users WHERE username_lower = $1', [username])).rows[0].points;

test('points packs: server sets price and points, approval credits once, rejection credits nothing', async () => {
  const w = await world();
  try {
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    const u = await w.user('buyer1');
    // the browser cannot choose the price or the points
    const tampered = await w.call('POST', '/api/payments/requests', { pack: 'p1000', points: 999999, usd: 0.01 }, u.token);
    assert.equal(tampered.status, 201);
    assert.equal(tampered.body.request.kind, 'points');
    assert.equal(tampered.body.request.points, 1000);
    assert.equal(tampered.body.request.amountUsd, 1.99);
    assert.equal(tampered.body.request.packId, 'p1000');
    assert.equal((await w.call('POST', '/api/payments/requests', { pack: 'p5500' }, u.token)).status, 409, 'one open request per user, plans or points alike');
    const reqId = tampered.body.request.id;
    await w.call('POST', `/api/payments/requests/${reqId}/receipt`, { mime: 'image/png', data: PNG }, u.token);

    const before = await pointsOf(w, 'buyer1');
    const ok = await w.call('POST', `/api/admin/payments/${reqId}/approve`, {}, w.adminToken);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.kind, 'points');
    assert.equal(ok.body.points, 1000);
    assert.equal(await pointsOf(w, 'buyer1'), before + 1000);
    // a second approval cannot credit again
    assert.equal((await w.call('POST', `/api/admin/payments/${reqId}/approve`, {}, w.adminToken)).status, 409);
    assert.equal(await pointsOf(w, 'buyer1'), before + 1000);
    // the user's list shows the item, not the bank details
    const mine = (await w.call('GET', '/api/payments/requests', null, u.token)).body.requests[0];
    assert.equal(mine.status, 'approved');
    assert.equal(mine.points, 1000);
    assert.equal(JSON.stringify(mine).includes('IBAN'), false);

    // rejected points request: nothing credited, and a new request is allowed
    const u2 = await w.user('buyer2');
    const r2 = (await w.call('POST', '/api/payments/requests', { pack: 'p5500' }, u2.token)).body.request;
    const before2 = await pointsOf(w, 'buyer2');
    assert.equal((await w.call('POST', `/api/admin/payments/${r2.id}/reject`, { reason: 'no transfer found' }, w.adminToken)).status, 200);
    assert.equal(await pointsOf(w, 'buyer2'), before2);
    assert.equal((await w.call('POST', '/api/payments/requests', { pack: 'p11500' }, u2.token)).status, 201);
  } finally { w.close(); }
});

test('points packs: invalid input is refused and a request takes exactly one item', async () => {
  const w = await world();
  try {
    await w.call('PUT', '/api/admin/payment-settings', BANK, w.adminToken);
    const u = await w.user('buyer3');
    assert.equal((await w.call('POST', '/api/payments/requests', { pack: 'p999' }, u.token)).body.error, 'invalid_pack');
    assert.equal((await w.call('POST', '/api/payments/requests', { plan: 'pro', pack: 'p1000' }, u.token)).body.error, 'invalid_request');
    assert.equal((await w.call('POST', '/api/payments/requests', {}, u.token)).body.error, 'invalid_request');
  } finally { w.close(); }
});
