import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { codeAt } from '../totp.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT').replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}


const mk = async () => {
  const db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
  const boss = (await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).body.token;
  const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' })).body;
  return { call, boss, reg, db, close: () => { srv.closeAllConnections?.(); srv.close(); } };
};



const setSite = (call, boss, v) => call('PUT', '/api/admin/config/site_settings', { value: v }, boss);

test('feature switches: a switched-off area refuses members but not admins', async () => {
  const { call, boss, reg, close } = await mk();
  const u = await reg('feat_user');
  await setSite(call, boss, { chatEnabled: false });
  assert.equal((await call('GET', '/api/chat/channels', null, u.token)).body.error, 'feature_disabled');
  assert.notEqual((await call('GET', '/api/chat/channels', null, boss)).body.error, 'feature_disabled');
  await setSite(call, boss, { chatEnabled: true });
  assert.notEqual((await call('GET', '/api/chat/channels', null, u.token)).body.error, 'feature_disabled');
  close();
});

test('registration settings: user cap, password length, starting points', async () => {
  const { call, boss, close } = await mk();
  const r = (n, pw = 'Passw0rd!long') => call('POST', '/api/auth/register', { username: n, email: `${n}@t.example`, password: pw });
  await setSite(call, boss, { minPasswordLength: 14, defaultPoints: 250 });
  assert.equal((await r('short_pw', 'Passw0rd!12')).status, 400);
  const ok = await r('long_pw_user', 'Passw0rd!longer1');
  assert.ok(ok.status < 300);
  assert.equal(ok.body.user.points, 250);
  await setSite(call, boss, { maxUsers: 2 });
  assert.equal((await r('over_cap', 'Passw0rd!longer1')).body.error, 'registration_full');
  close();
});

test('full backup: admin only, no secrets', async () => {
  const { call, boss, reg, close } = await mk();
  const u = await reg('bk_user');
  assert.equal((await call('GET', '/api/admin/database/backup', null, u.token)).status, 403);
  const b = await call('GET', '/api/admin/database/backup', null, boss);
  assert.equal(b.status, 200);
  assert.ok(Array.isArray(b.body.tables.users));
  assert.ok(!JSON.stringify(b.body).includes('password_hash'));
  assert.ok(!JSON.stringify(b.body).includes('$2'));
  close();
});

test('private admin config writes are safe when updates race', async () => {
  const { call, boss, close } = await mk();
  const payloads = [
    { words: ['spam'], warnLimit: 3, muteMinutes: 30 },
    { words: ['spam', 'scam'], warnLimit: 4, muteMinutes: 45 },
  ];
  const results = await Promise.all(payloads.map((body) => call('PUT', '/api/admin/chat/filter', body, boss)));
  assert.deepEqual(results.map((r) => r.status), [200, 200]);
  close();
});
