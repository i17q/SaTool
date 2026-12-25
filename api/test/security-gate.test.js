import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import cyber from '../content/cyber-basics.js';

// Server-side publish gate end to end: file ownership, content fingerprint, newest scan state, warnings.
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

let base, server, db, app, admin;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await app.locals.learn.seed([cyber]);
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  admin = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;
});
test.after(() => server.close());

const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' })).body;
const up = (name, text, token) => fetch(base + `/api/tools/files?name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${token}` }, body: Buffer.from(text) }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }));
const scan = (fileId, token) => call('POST', '/api/security/scans', { fileId }, token);
const ops = (body, token) => call('POST', '/api/shared/satool_user_tools/ops', body, token);
const toolRow = async (id) => JSON.parse((await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_user_tools', id])).rows[0].data);

test('publish gate: clean scanned file publishes and the server writes the verdict', async () => {
  const u = await reg('gate_a');
  const f = await up('clean.py', 'print("hi")\n', u.token);
  assert.equal(f.status, 201);
  const s = await scan(f.body.id, u.token);
  assert.equal(s.status, 201);
  const add = await ops({ add: [{ id: 'g-clean', userId: u.user.id, name: 'Clean', fileId: f.body.id, securityVerdict: 'blocked', scanJobId: 999 }] }, u.token);
  assert.equal(add.status, 200);
  const row = await toolRow('g-clean');
  assert.equal(row.securityVerdict, 'passed', 'client-sent verdict must be ignored');
  assert.equal(row.scanJobId, s.body.id);
});

test('publish gate: a new file version without a scan cannot be attached on update', async () => {
  const u = await reg('gate_b');
  const v1 = await up('tool.py', 'print("v1")\n', u.token);
  await scan(v1.body.id, u.token);
  await ops({ add: [{ id: 'g-ver', userId: u.user.id, name: 'Ver', fileId: v1.body.id }] }, u.token);
  const v2 = await up('tool.py', 'print("v2 unscanned")\n', u.token);
  const upd = await ops({ update: [{ id: 'g-ver', userId: u.user.id, name: 'Ver', fileId: v2.body.id }] }, u.token);
  assert.equal(upd.status, 409);
  assert.equal(upd.body.error, 'scan_required');
  assert.equal((await toolRow('g-ver')).fileId, v1.body.id, 'tool must keep the scanned version');
});

test('publish gate: a scan of older bytes does not clear changed bytes', async () => {
  const u = await reg('gate_c');
  const f = await up('old.py', 'print("old")\n', u.token);
  await scan(f.body.id, u.token);
  // Simulate the stored bytes changing under the same id.
  await db.query('UPDATE tool_files SET data = $1 WHERE id = $2', [Buffer.from('print("new")\n'), f.body.id]);
  const r = await ops({ add: [{ id: 'g-stale', userId: u.user.id, name: 'Stale', fileId: f.body.id }] }, u.token);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'scan_outdated');
});

test('publish gate: cannot attach another user\'s file, even if it was scanned', async () => {
  const owner = await reg('gate_d');
  const other = await reg('gate_e');
  const f = await up('mine.py', 'print("mine")\n', owner.token);
  await scan(f.body.id, owner.token);
  const r = await ops({ add: [{ id: 'g-steal', userId: other.user.id, name: 'Steal', fileId: f.body.id }] }, other.token);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'file_not_owned');
});

test('warning: published with the warning verdict, and listed for admins with its findings', async () => {
  const u = await reg('gate_f');
  const f = await up('requirements.txt', 'requests\n', u.token);
  const s = await scan(f.body.id, u.token);
  assert.equal(s.body.verdict, 'warning');
  const add = await ops({ add: [{ id: 'g-warn', userId: u.user.id, name: 'Warn', fileId: f.body.id }] }, u.token);
  assert.equal(add.status, 200);
  assert.equal((await toolRow('g-warn')).securityVerdict, 'warning');
  const list = await call('GET', '/api/admin/security/warnings', null, admin);
  assert.equal(list.status, 200);
  const hit = list.body.items.find((i) => i.toolId === 'g-warn');
  assert.ok(hit, 'warning tool must be listed');
  assert.ok(hit.findings.length > 0, 'findings must be included');
  const notAdmin = await call('GET', '/api/admin/security/warnings', null, u.token);
  assert.notEqual(notAdmin.status, 200);
});


test('uploaded tool scans enforce the daily scan entitlement', async () => {
  const u = await reg('gate_quota');
  const f = await up('quota.py', 'print("safe")\\n', u.token);
  assert.equal(f.status, 201);
  const first = await scan(f.body.id, u.token);
  const second = await scan(f.body.id, u.token);
  const third = await scan(f.body.id, u.token);
  const fourth = await scan(f.body.id, u.token);
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.equal(third.status, 201);
  assert.equal(fourth.status, 403);
  assert.equal(fourth.body.error, 'limit_reached');
});


test('pasted-code community tools are scanned before they can be published', async () => {
  const u = await reg('gate_pasted');
  const blocked = await ops({ add: [{ id: 'g-pasted-bad', userId: u.user.id, name: 'Unsafe pasted tool', language: 'python', code: 'exec("print(1)")' }] }, u.token);
  assert.equal(blocked.status, 409);
  assert.equal(blocked.body.error, 'scan_blocked');
  const clean = await ops({ add: [{ id: 'g-pasted-good', userId: u.user.id, name: 'Clean pasted tool', language: 'python', code: 'print("SaTool")' }] }, u.token);
  assert.equal(clean.status, 200);
  assert.equal((await toolRow('g-pasted-good')).securityVerdict, 'passed');
});


test('file-backed tools cannot carry a second unscanned pasted-code payload', async () => {
  const u = await reg('gate_mixed');
  const f = await up('checked.py', 'print("checked")\\n', u.token);
  const s = await scan(f.body.id, u.token);
  assert.equal(s.status, 201);
  const r = await ops({ add: [{ id: 'g-mixed', userId: u.user.id, name: 'Mixed source', fileId: f.body.id, code: 'exec("unscanned")' }] }, u.token);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'multiple_content_sources');
});
