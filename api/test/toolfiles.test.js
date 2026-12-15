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

import cyber from '../content/cyber-basics.js';
import { SPECS } from '../content/specializations.js';

let base, server, db, app, boss;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await app.locals.learn.seed([cyber]);
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  boss = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;
});
test.after(() => server.close());
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' })).body.token;


const up = (name, bytes, token) => fetch(base + `/api/tools/files?name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${token}` }, body: bytes }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
const get = (id, token) => fetch(base + `/api/tools/files/${id}`, { headers: { Authorization: `Bearer ${token}` } });
const ZIP = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from('rest')]);

test('tool files: type checked by content, download rules follow the tool, owner can delete', async () => {
  const a = await reg('tf_a'), b = await reg('tf_b');
  assert.equal((await up('x.exe', Buffer.from('MZ'), a)).status, 400);
  assert.equal((await up('fake.zip', Buffer.from('not a zip'), a)).status, 400);
  assert.equal((await up('bin.py', Buffer.from([0x70, 0x00, 0x01]), a)).status, 400);
  assert.equal((await up('empty.txt', Buffer.alloc(0), a)).status, 400);
  assert.equal((await fetch(base + '/api/tools/files?name=a.py', { method: 'POST', body: 'print(1)' })).status, 401);
  const py = await up('tool.py', Buffer.from('print("hi")'), a); assert.equal(py.status, 201);
  const zip = await up('pack.zip', ZIP, a); assert.equal(zip.status, 201);
  // not attached to any public tool yet: only owner and admin can read it
  assert.equal((await get(py.body.id, b)).status, 404);
  assert.equal((await get(py.body.id, a)).status, 200);
  assert.equal((await get(py.body.id, boss)).status, 200);
  // a public tool that references the file releases it only to buyers, free tools included (after their purchase scan)
  const me = (await call('GET', '/api/auth/me', null, a)).body.user;
  assert.equal((await call('POST', '/api/security/scans', { fileId: py.body.id }, a)).status, 201);
  const tool = { id: 777, name: 't', userId: me.id, isPublic: true, price: 0, fileId: py.body.id, fileName: 'tool.py' };
  await call('POST', '/api/shared/satool_user_tools/ops', { add: [tool] }, a);
  assert.equal((await get(py.body.id, b)).status, 403);
  const s = await call('POST', '/api/tools/purchase/scan', { toolId: '777' }, b);
  assert.equal(s.status, 201);
  assert.equal((await call('POST', '/api/tools/purchase', { toolId: '777', scanJobId: s.body.scanJobId }, b)).status, 200);
  const dl = await get(py.body.id, b); assert.equal(dl.status, 200);
  assert.equal(dl.headers.get('content-disposition').startsWith('attachment'), true);
  assert.equal(await dl.text(), 'print("hi")');
  assert.equal((await get(py.body.id, a)).status, 200);
  // someone else cannot delete it
  await call('DELETE', `/api/tools/files/${zip.body.id}`, null, b);
  assert.equal((await get(zip.body.id, a)).status, 200);
  await call('DELETE', `/api/tools/files/${zip.body.id}`, null, a);
  assert.equal((await get(zip.body.id, a)).status, 404);
});

test('tool files: oversize upload is refused', async () => {
  const a = await reg('tf_c');
  const r = await up('big.txt', Buffer.alloc(26 * 1024 * 1024, 97), a);
  assert.equal(r.status, 413);
});

