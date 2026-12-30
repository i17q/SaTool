import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1')
    .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  const db = {
    async query(sql, params = []) {
      const q = tr(sql);
      const st = s.prepare(q);
      if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) };
      st.run(...params);
      return { rows: [] };
    },
    async transaction(work) {
      s.exec('BEGIN');
      try {
        const result = await work({ query: db.query });
        s.exec('COMMIT');
        return result;
      } catch (error) {
        s.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return db;
}

const PASS = 'Passw0rd!long';
let db, server, base, adminToken, userToken, userId;
const oldEnv = {};
const envKeys = ['BANK_TRANSFER_ENABLED','BANK_TRANSFER_BANK_NAME','BANK_TRANSFER_BENEFICIARY','BANK_TRANSFER_IBAN','BANK_TRANSFER_CURRENCY','BANK_TRANSFER_USD_RATE'];
before(async () => {
  for (const key of envKeys) oldEnv[key] = process.env[key];
  Object.assign(process.env, {
    BANK_TRANSFER_ENABLED: '1',
    BANK_TRANSFER_BANK_NAME: 'Test Bank',
    BANK_TRANSFER_BENEFICIARY: 'Guardian Test',
    BANK_TRANSFER_IBAN: 'AE000000000000000000000',
    BANK_TRANSFER_CURRENCY: 'USD',
  });
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@bank.test', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  globalThis.__bankTransferTestCall = call;
  adminToken = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;
  const registered = await call('POST', '/api/auth/register', { username: 'bankbuyer', email: 'bankbuyer@bank.test', password: PASS });
  assert.equal(registered.status, 201);
  userId = registered.body.user.id;
  userToken = registered.body.token;
});
after(() => {
  server?.close();
  for (const key of envKeys) {
    if (oldEnv[key] === undefined) delete process.env[key];
    else process.env[key] = oldEnv[key];
  }
  delete globalThis.__bankTransferTestCall;
});
const call = (...args) => globalThis.__bankTransferTestCall(...args);

test('bank transfer checkout is configured from server values and ignores client prices', async () => {
  assert.equal((await call('GET', '/api/bank-transfer/config')).status, 401);
  const config = await call('GET', '/api/bank-transfer/config', undefined, userToken);
  assert.equal(config.status, 200);
  assert.equal(config.body.enabled, true);
  assert.equal(config.body.bank.iban, 'AE000000000000000000000');
  const created = await call('POST', '/api/bank-transfer/requests', {
    itemType: 'points', itemId: 'p1000', amount: 0.01, currency: 'EUR',
    senderName: 'Buyer', transferReference: 'TX-0001',
  }, userToken);
  assert.equal(created.status, 201);
  const row = (await db.query('SELECT * FROM bank_transfer_requests WHERE reference = $1', [created.body.request.reference])).rows[0];
  assert.equal(Number(row.amount), 1.99);
  assert.equal(row.currency, 'USD');
  assert.equal(row.status, 'pending');
  assert.equal(await (async () => (await db.query('SELECT points FROM users WHERE id=$1', [userId])).rows[0].points)(), 100);
});

test('duplicate transfer references and a second pending request are rejected', async () => {
  const duplicate = await call('POST', '/api/bank-transfer/requests', {
    itemType: 'points', itemId: 'p1000', senderName: 'Buyer', transferReference: 'TX-0001',
  }, userToken);
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error, 'transfer_reference_used');
  const another = await call('POST', '/api/bank-transfer/requests', {
    itemType: 'plan', itemId: 'basic', senderName: 'Buyer', transferReference: 'TX-0002',
  }, userToken);
  assert.equal(another.status, 409);
  assert.equal(another.body.error, 'pending_request_exists');
});

test('only admins can review, and approval grants points exactly once', async () => {
  const list = await call('GET', '/api/admin/bank-transfer/requests', undefined, userToken);
  assert.equal(list.status, 403);
  const pending = (await call('GET', '/api/admin/bank-transfer/requests', undefined, adminToken)).body.requests[0];
  const denied = await call('POST', `/api/admin/bank-transfer/requests/${pending.id}/review`, { decision: 'approve' }, userToken);
  assert.equal(denied.status, 403);
  const approved = await call('POST', `/api/admin/bank-transfer/requests/${pending.id}/review`, { decision: 'approve' }, adminToken);
  assert.equal(approved.status, 200);
  assert.equal(approved.body.status, 'approved');
  assert.equal((await db.query('SELECT points FROM users WHERE id=$1', [userId])).rows[0].points, 1100);
  const replay = await call('POST', `/api/admin/bank-transfer/requests/${pending.id}/review`, { decision: 'approve' }, adminToken);
  assert.equal(replay.status, 409);
  assert.equal(replay.body.error, 'already_reviewed');
  assert.equal((await db.query('SELECT COUNT(*) AS n FROM points_log WHERE user_id=$1', [userId])).rows[0].n, 1);
});

test('a verified plan transfer activates the selected server-defined plan', async () => {
  const created = await call('POST', '/api/bank-transfer/requests', {
    itemType: 'plan', itemId: 'pro', senderName: 'Buyer', transferReference: 'TX-0003',
  }, userToken);
  assert.equal(created.status, 201);
  const pending = (await call('GET', '/api/admin/bank-transfer/requests', undefined, adminToken)).body.requests[0];
  const approved = await call('POST', `/api/admin/bank-transfer/requests/${pending.id}/review`, { decision: 'approve' }, adminToken);
  assert.equal(approved.status, 200);
  const plan = (await db.query('SELECT plan, expires_at FROM user_plans WHERE user_id=$1', [userId])).rows[0];
  assert.equal(plan.plan, 'pro');
  assert.ok((new Date(plan.expires_at).getTime() - Date.now()) > 29 * 86400000);
});

test('rejecting a request grants no points or plan', async () => {
  const beforePoints = (await db.query('SELECT points FROM users WHERE id=$1', [userId])).rows[0].points;
  const created = await call('POST', '/api/bank-transfer/requests', {
    itemType: 'points', itemId: 'p5500', senderName: 'Buyer', transferReference: 'TX-0004',
  }, userToken);
  assert.equal(created.status, 201);
  const pending = (await call('GET', '/api/admin/bank-transfer/requests', undefined, adminToken)).body.requests[0];
  const rejected = await call('POST', `/api/admin/bank-transfer/requests/${pending.id}/review`, { decision: 'reject', note: 'Funds not received' }, adminToken);
  assert.equal(rejected.status, 200);
  assert.equal(rejected.body.status, 'rejected');
  assert.equal((await db.query('SELECT points FROM users WHERE id=$1', [userId])).rows[0].points, beforePoints);
  assert.equal((await db.query('SELECT status FROM bank_transfer_requests WHERE id=$1', [pending.id])).rows[0].status, 'rejected');
});
