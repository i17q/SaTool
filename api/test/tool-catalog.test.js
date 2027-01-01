// Tool catalog: public metadata, admin-only edits, validation.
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


test('catalog is public, has no code, and defaults to the admin section', async () => {
  const w = await world();
  try {
    const r = await w.call('GET', '/api/tools/catalog');
    assert.equal(r.status, 200);
    assert.ok(r.body.tools.length > 0);
    assert.ok(r.body.tools.every((t) => !('code' in t)));
    assert.ok(r.body.tools.every((t) => t.priceCents === 0 && t.section === 'admin'));
  } finally { w.close(); }
});

test('only admins can list or edit tool details', async () => {
  const w = await world();
  try {
    const alice = await w.user('alice');
    const key = (await w.call('GET', '/api/tools/catalog')).body.tools[0].key;
    assert.equal((await w.call('GET', '/api/admin/tool-overrides', null, alice.token)).status, 403);
    assert.equal((await w.call('PUT', `/api/admin/tool-overrides/${encodeURIComponent(key)}`, { priceCents: 500 }, alice.token)).status, 403);
    assert.equal((await w.call('PUT', `/api/admin/tool-overrides/${encodeURIComponent(key)}`, { priceCents: 500 })).status, 401);
  } finally { w.close(); }
});

test('admin edits show in the public catalog, with validation', async () => {
  const w = await world();
  try {
    const key = (await w.call('GET', '/api/tools/catalog')).body.tools[0].key;
    const path = `/api/admin/tool-overrides/${encodeURIComponent(key)}`;
    const ok = await w.call('PUT', path, { name: '  Pro Scanner  ', description: 'Scans things', priceCents: 499, section: 'ai' }, w.adminToken);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.tool.name, 'Pro Scanner');
    assert.equal(ok.body.tool.priceCents, 499);
    assert.equal(ok.body.tool.section, 'ai');
    const pub = (await w.call('GET', '/api/tools/catalog')).body.tools.find((t) => t.key === key);
    assert.equal(pub.name, 'Pro Scanner');
    assert.equal(pub.priceCents, 499);
    assert.equal(pub.section, 'ai');
    assert.ok(!('code' in pub));

    // A later partial edit keeps the other fields.
    await w.call('PUT', path, { priceCents: 700 }, w.adminToken);
    const again = (await w.call('GET', '/api/tools/catalog')).body.tools.find((t) => t.key === key);
    assert.equal(again.name, 'Pro Scanner');
    assert.equal(again.priceCents, 700);
    assert.equal(again.section, 'ai');

    assert.equal((await w.call('PUT', path, { priceCents: -1 }, w.adminToken)).body.error, 'invalid_price');
    assert.equal((await w.call('PUT', path, { priceCents: 1.5 }, w.adminToken)).body.error, 'invalid_price');
    assert.equal((await w.call('PUT', path, { priceCents: 100001 }, w.adminToken)).body.error, 'invalid_price');
    assert.equal((await w.call('PUT', path, { section: 'other' }, w.adminToken)).body.error, 'invalid_section');
    assert.equal((await w.call('PUT', path, { name: '   ' }, w.adminToken)).body.error, 'invalid_name');
    assert.equal((await w.call('PUT', path, { description: 'x'.repeat(501) }, w.adminToken)).body.error, 'invalid_description');
    assert.equal((await w.call('PUT', '/api/admin/tool-overrides/builtin%3Anope', { priceCents: 1 }, w.adminToken)).status, 404);
  } finally { w.close(); }
});
