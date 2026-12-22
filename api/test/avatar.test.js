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
  srv.unref(); // a failing assertion must not keep the whole test run alive
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
  const boss = (await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).body.token;
  const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' })).body;
  return { call, boss, reg, db, close: () => { srv.closeAllConnections?.(); srv.close(); } };
};


const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

test('profile picture: validated by content, shown publicly, removable', async () => {
  const { call, reg, close, db } = await mk();
  const a = await reg('pic_user');
  assert.equal((await call('GET', `/api/avatar/${a.user.id}`)).status, 404);
  assert.equal((await call('PUT', '/api/auth/avatar', { data: PNG })).status, 401);
  assert.equal((await call('PUT', '/api/auth/avatar', { data: Buffer.from('<svg onload=alert(1)>').toString('base64') }, a.token)).body.error, 'invalid_image');
  assert.equal((await call('PUT', '/api/auth/avatar', { data: 'not base64!!' }, a.token)).status, 400);
  assert.equal((await call('PUT', '/api/auth/avatar', { data: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(210 * 1024)]).toString('base64') }, a.token)).status, 413);
  const ok = await call('PUT', '/api/auth/avatar', { data: PNG }, a.token);
  assert.equal(ok.status, 200); assert.ok(ok.body.avatarV > 0);
  assert.equal((await call('GET', '/api/auth/me', null, a.token)).body.user.avatarV, ok.body.avatarV);
  // default visibility is 'members': an anonymous visitor gets nothing, the owner gets the image
  assert.equal((await call('GET', `/api/avatar/${a.user.id}`)).status, 404);
  assert.equal((await call('GET', `/api/avatar/${a.user.id}`, null, a.token)).status, 200);
  // once the owner makes the profile public, anonymous visitors may see it
  await db.query("UPDATE users SET privacy = 'public' WHERE id = $1", [a.user.id]);
  assert.equal((await call('GET', `/api/avatar/${a.user.id}`)).status, 200); // no token needed: an <img> cannot send one
  assert.equal((await call('DELETE', '/api/auth/avatar', null, a.token)).status, 200);
  assert.equal((await call('GET', `/api/avatar/${a.user.id}`)).status, 404);
  assert.equal((await call('GET', '/api/auth/me', null, a.token)).body.user.avatarV, 0);
  close();
});
