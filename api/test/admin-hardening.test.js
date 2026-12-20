// Admin hardening: shorter staff tokens, optional two-factor requirement for admin routes.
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
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; }, raw: s };
}
const PASS = 'Sup3rSecret!pw';
let call, db, srv, adminToken, memberToken, adminId;
after(() => { srv?.close(); delete process.env.ADMIN_REQUIRE_2FA; });

const lifetimeSeconds = (token) => {
  const p = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
  return p.exp - p.iat;
};

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: PASS }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  call = async (method, path, body, token) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  adminToken = (await call('POST', '/api/auth/login', { username: 'boss', password: PASS })).body.token;
  adminId = (await db.query('SELECT id FROM users WHERE username_lower = $1', ['boss'])).rows[0].id;
  const reg = await call('POST', '/api/auth/register', { username: 'member1', email: 'member1@t.example', password: 'Passw0rd!long' });
  assert.equal(reg.status, 201, JSON.stringify(reg.body));
  memberToken = (await call('POST', '/api/auth/login', { username: 'member1', password: 'Passw0rd!long' })).body.token;
});

test('staff tokens expire after 12 hours, member tokens after 7 days', () => {
  assert.equal(lifetimeSeconds(adminToken), 12 * 3600);
  assert.equal(lifetimeSeconds(memberToken), 7 * 24 * 3600);
});

test('with ADMIN_REQUIRE_2FA on, an admin without two-factor sign-in is refused on admin routes', async () => {
  process.env.ADMIN_REQUIRE_2FA = '1';
  try {
    const r = await call('GET', '/api/admin/stats', null, adminToken);
    assert.equal(r.status, 403);
    assert.equal(r.body.error, 'two_factor_required');
    // the account itself still loads, so the admin can reach the enrolment screen
    assert.equal((await call('GET', '/api/auth/me', null, adminToken)).status, 200);
  } finally {
    delete process.env.ADMIN_REQUIRE_2FA;
  }
});

test('once two-factor sign-in is enabled, the admin gets through with the flag on', async () => {
  db.raw.prepare('INSERT INTO user_2fa (user_id, secret, enabled, last_step) VALUES (?, ?, 1, 0)').run(adminId, 'JBSWY3DPEHPK3PXP');
  process.env.ADMIN_REQUIRE_2FA = '1';
  try {
    assert.equal((await call('GET', '/api/admin/stats', null, adminToken)).status, 200);
  } finally {
    delete process.env.ADMIN_REQUIRE_2FA;
  }
});

test('with the flag off (default), admin routes do not check two-factor sign-in', async () => {
  db.raw.prepare('DELETE FROM user_2fa WHERE user_id = ?').run(adminId);
  delete process.env.ADMIN_REQUIRE_2FA;
  assert.equal((await call('GET', '/api/admin/stats', null, adminToken)).status, 200);
});
