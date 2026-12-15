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

let base, server, db, app;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' }, 4);
  app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const mk = async (name, points = 0) => { const r = (await call('POST', '/api/auth/register', { username: name, email: `${name}@t.example`, password: 'longenough1' })).body; await db.query('UPDATE users SET points = $1 WHERE id = $2', [points, r.user.id]); return { id: r.user.id, token: r.token }; };
const pts = async (id) => (await db.query('SELECT points FROM users WHERE id = $1', [id])).rows[0].points;

test('point packs: discounts are computed from the 1000-point rate', async () => {
  const c = (await call('GET', '/api/economy/config')).body;
  assert.deepEqual(c.packs.map((p) => [p.points, p.usd]), [[1000, 6.99], [5500, 13.99], [11500, 23.99], [25000, 30]]);
  assert.equal(c.packs[0].discountPercent, 0);
  assert.ok(c.packs[1].discountPercent > 50 && c.packs[3].discountPercent > c.packs[2].discountPercent);
  assert.deepEqual(c.plans.map((p) => [p.id, p.days]), [['free', 0], ['basic', 30], ['pro', 30], ['elite', 60]]);
});

test('plans are bought with server-side prices, expire, and can be gifted', async () => {
  const a = await mk('planner', 16000); const b = await mk('receiver', 0);
  assert.equal((await call('GET', '/api/plans/me', undefined, a.token)).body.plan, 'free');
  assert.equal((await call('POST', '/api/plans/buy', { plan: 'elite' }, a.token)).status, 400); // 25000 > 16000
  const r = (await call('POST', '/api/plans/buy', { plan: 'pro', cost: 1 }, a.token)).body; // client cost is ignored
  assert.equal(r.plan, 'pro'); assert.equal(await pts(a.id), 1000);
  const days = (new Date(r.expiresAt) - Date.now()) / 86400000; assert.ok(days > 29.9 && days < 30.1);
  assert.equal((await call('GET', '/api/plans/me', undefined, a.token)).body.plan, 'pro');
  await db.query("UPDATE user_plans SET expires_at = '2000-01-01T00:00:00.000Z' WHERE user_id = $1", [a.id]);
  assert.equal((await call('GET', '/api/plans/me', undefined, a.token)).body.plan, 'free'); // expired
  await db.query('UPDATE users SET points = 30000 WHERE id = $1', [a.id]);
  assert.equal((await call('POST', '/api/plans/gift', { plan: 'elite', toUsername: 'receiver' }, a.token)).status, 200);
  assert.equal(await pts(a.id), 5000);
  const g = (await call('GET', '/api/plans/me', undefined, b.token)).body; assert.equal(g.plan, 'elite');
  assert.ok((new Date(g.expiresAt) - Date.now()) / 86400000 > 59.9);
  assert.equal((await call('PUT', '/api/data/satool_user_plan_' + b.id, { value: 'x' }, b.token)).status >= 400, true); // cannot forge the plan key
});

// Purchase = scan first (POST /api/tools/purchase/scan), then charge with that scan (POST /api/tools/purchase).
const buyTool = async (token, toolId) => {
  const s = await call('POST', '/api/tools/purchase/scan', { toolId }, token);
  if (s.body.already || s.body.exempt) return s;
  return call('POST', '/api/tools/purchase', { toolId, scanJobId: s.body.scanJobId }, token);
};

test('community tool sale splits 90/5/5 and publishing is limited for free users', async () => {
  const author = await mk('maker', 0); const buyer = await mk('shopper', 1000);
  const tool = { id: 'tool-a', userId: author.id, name: 'ماسح', price: 200, code: 'print(1)' };
  assert.equal((await call('POST', '/api/shared/satool_user_tools/ops', { add: [tool] }, author.token)).status, 200);
  const second = await call('POST', '/api/shared/satool_user_tools/ops', { add: [{ ...tool, id: 'tool-b' }] }, author.token);
  assert.equal(second.status, 429); assert.equal(second.body.error, 'publish_limit');
  const bossId = (await db.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1")).rows[0].id;
  const t0 = (await db.query('SELECT balance FROM treasury WHERE id = 1')).rows[0].balance; const b0 = await pts(bossId);
  const r = (await buyTool(buyer.token, 'tool-a')).body; // client price ignored
  assert.deepEqual(r.split, { author: 180, admin: 10, treasury: 10 });
  assert.equal(await pts(buyer.id), 800); assert.equal(await pts(author.id), 180); assert.equal(await pts(bossId), b0 + 10);
  assert.equal((await db.query('SELECT balance FROM treasury WHERE id = 1')).rows[0].balance, t0 + 10);
  assert.equal((await buyTool(buyer.token, 'tool-a')).body.already, true); // no double charge
  assert.equal(await pts(buyer.id), 800);
  assert.equal((await call('GET', '/api/tools/purchases', undefined, buyer.token)).body.purchases.length, 1);
  // paid code stays private until purchased
  const other = await mk('lurker', 0);
  const seen = (await call('GET', '/api/shared/satool_user_tools', undefined, other.token)).body.items.find((x) => x.id === 'tool-a');
  assert.equal(seen.code, undefined); assert.equal(seen.locked, true);
  assert.equal((await call('GET', '/api/tools/code/tool-a', undefined, other.token)).status, 403);
  assert.equal((await call('GET', '/api/tools/code/tool-a', undefined, buyer.token)).status, 200);
  assert.equal((await call('GET', '/api/economy/publish-status', undefined, author.token)).body.allowed, false);
  assert.equal((await call('POST', '/api/tools/purchase', { toolId: 'nope' }, buyer.token)).status, 404);
  // a pro subscriber publishes without the 3-day wait
  await db.query('UPDATE users SET points = 20000 WHERE id = $1', [author.id]);
  await call('POST', '/api/plans/buy', { plan: 'pro' }, author.token);
  assert.equal((await call('POST', '/api/shared/satool_user_tools/ops', { add: [{ ...tool, id: 'tool-c' }] }, author.token)).status, 200);
});
