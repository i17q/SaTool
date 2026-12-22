// Regression tests: recharge plan codes grant the plan; moderators cannot edit other members' chat messages.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

const PASS = 'Passw0rd!long';
let call, db, srv, tok = {}, ids = {};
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
  for (const name of ['member1', 'member2', 'mod1']) {
    assert.equal((await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: PASS })).status, 201);
    if (name === 'mod1') await db.query("UPDATE users SET role = 'moderator' WHERE username_lower = 'mod1'");
    tok[name] = (await call('POST', '/api/auth/login', { username: name, password: PASS })).body.token;
    ids[name] = (await db.query('SELECT id FROM users WHERE username_lower = $1', [name])).rows[0].id;
  }
  globalThis.__call = call;
});

test('a recharge code with a plan grants that plan once', async () => {
  const mk = await call('POST', '/api/admin/codes', { code: 'PROCODE1', points: 0, plan: 'pro', expiresInHours: 48 }, tok.admin);
  assert.equal(mk.status, 201, JSON.stringify(mk.body));
  const r = await call('POST', '/api/recharge/redeem', { code: 'PROCODE1' }, tok.member1);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.plan, 'pro');
  assert.ok(r.body.expiresAt);
  const row = (await db.query('SELECT plan FROM user_plans WHERE user_id = $1', [ids.member1])).rows[0];
  assert.equal(row.plan, 'pro');
  assert.equal((await call('POST', '/api/recharge/redeem', { code: 'PROCODE1' }, tok.member2)).status, 400);
});

test('a code naming a free or unknown plan is refused and not consumed', async () => {
  for (const [code, plan] of [['FREECODE1', 'free'], ['BOGUSCODE', 'platinum']]) {
    assert.equal((await call('POST', '/api/admin/codes', { code, points: 0, plan, expiresInHours: 48 }, tok.admin)).status, 201);
    assert.equal((await call('POST', '/api/recharge/redeem', { code }, tok.member2)).status, 400);
    const row = (await db.query('SELECT used_by FROM recharge_codes WHERE code = $1', [code])).rows[0];
    assert.equal(row.used_by, null);
  }
});

test('moderators cannot edit other members\' chat messages; admins and authors can', async () => {
  const post = await call('POST', '/api/chat/general', { content: 'hello from member1' }, tok.member1);
  assert.ok(post.status < 300, JSON.stringify(post.body));
  const id = post.body.message.id;
  assert.equal((await call('PATCH', `/api/chat/messages/${id}`, { content: 'changed by mod' }, tok.mod1)).status, 403);
  assert.equal((await call('PATCH', `/api/chat/messages/${id}`, { content: 'changed by admin' }, tok.admin)).status, 200);
  assert.equal((await call('PATCH', `/api/chat/messages/${id}`, { content: 'own edit' }, tok.member1)).status, 200);
});

test('paid built-in tool code is returned only to owners; free tools stay open', async () => {
  const denied = await call('GET', '/api/builtin/code/builtin:port-scanner', null, tok.member1);
  assert.equal(denied.status, 403);
  assert.equal(denied.body.code, undefined);
  assert.equal((await call('GET', '/api/builtin/code/builtin:port-scanner', null, tok.member2)).status, 403);
  await db.query("INSERT INTO tool_purchases (user_id, tool_id, tool_name, price, source, created_at) VALUES ($1, $2, 'Port scanner', 50, 'purchase', $3)", [ids.member1, 'builtin:port-scanner', new Date().toISOString()]);
  const owned = await call('GET', '/api/builtin/code/builtin:port-scanner', null, tok.member1);
  assert.equal(owned.status, 200);
  assert.ok(owned.body.code.includes('socket'));
  assert.equal((await call('GET', '/api/builtin/code/builtin:no-such-tool', null, tok.member1)).status, 404);
  const free = await call('GET', '/api/builtin/code/builtin:ip-lookup', null, tok.member2);
  assert.equal(free.status, 200);
  assert.ok(free.body.code.length > 0);
});

test('admin-uploaded priced tools: code and price come from the server only', async () => {
  const cfg = [
    { id: 'u1', name: 'Paid upload', price: 30, code: 'print("UPLOAD-SECRET")' },
    { id: 'f1', name: 'Free upload', price: 0, code: 'print("free")' },
  ];
  assert.equal((await call('PUT', '/api/admin/config/satool_uploaded_tools', { value: cfg }, tok.admin)).status, 200);

  // public config: priced code stripped, free code kept, price kept
  const pub = (await call('GET', '/api/config', null, null)).body.config.satool_uploaded_tools;
  const paid = pub.find((t) => t.id === 'u1');
  assert.equal(paid.price, 30);
  assert.equal(paid.code, undefined);
  assert.equal(pub.find((t) => t.id === 'f1').code, 'print("free")');
  assert.ok(!JSON.stringify(pub).includes('UPLOAD-SECRET'));

  // code endpoint: not owned -> 403; owned -> code
  assert.equal((await call('GET', '/api/builtin/code/upload:u1', null, tok.member2)).status, 403);
  // an admin browser that pulled the stripped config re-saves it without code: stored code must survive
  const stripped = pub.map((t) => ({ ...t }));
  assert.equal((await call('PUT', '/api/admin/config/satool_uploaded_tools', { value: stripped }, tok.admin)).status, 200);
  assert.equal((await call('GET', '/api/builtin/code/upload:u1', null, tok.member2)).status, 403);

  // purchase: scan first, server sets the price (client-supplied price is ignored), then code opens
  await db.query('UPDATE users SET points = 100 WHERE id = $1', [ids.member2]);
  const scan = await call('POST', '/api/builtin/purchase/scan', { key: 'upload:u1', price: 0 }, tok.member2);
  assert.equal(scan.status, 201, JSON.stringify(scan.body));
  const buy = await call('POST', '/api/builtin/purchase', { key: 'upload:u1', price: 0, scanJobId: scan.body.scanJobId }, tok.member2);
  assert.equal(buy.status, 200, JSON.stringify(buy.body));
  assert.equal(buy.body.points, 70);
  const owned = await call('GET', '/api/builtin/code/upload:u1', null, tok.member2);
  assert.equal(owned.status, 200);
  assert.ok(owned.body.code.includes('UPLOAD-SECRET'));
  // a purchase cannot be replayed without a fresh scan
  const replay = await call('POST', '/api/builtin/purchase', { key: 'upload:u1', scanJobId: scan.body.scanJobId }, tok.member1);
  assert.notEqual(replay.status, 200);
});
