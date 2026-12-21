// Regression tests for the security review fixes (Dec 2026).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { vulnerabilityEngine } from '../security/scanners.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

const PASS = 'Passw0rd!long';
let call, db, srv, tok = {};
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
  }
});

test('clients cannot write entitlement usage counters', async () => {
  const r = await call('PUT', '/api/data/ent:ai_tools.scans:2026-12', { value: '0' }, tok.member1);
  assert.equal(r.status, 400);
  assert.equal(r.body.error, 'invalid_key');
});

test('a member cannot read another member\'s help requests', async () => {
  const uid = (await db.query("SELECT id FROM users WHERE username_lower = 'member1'")).rows[0].id;
  const add = await call('POST', '/api/shared/help_requests/ops', { add: [{ id: 'h1', userId: uid, title: 'private question' }] }, tok.member1);
  assert.ok(add.status < 300, JSON.stringify(add.body));
  const other = await call('GET', '/api/shared/help_requests', null, tok.member2);
  assert.equal(other.status, 200);
  assert.ok(!JSON.stringify(other.body).includes('private question'));
  const owner = await call('GET', '/api/shared/help_requests', null, tok.member1);
  assert.ok(JSON.stringify(owner.body).includes('private question'));
});

test('vulnerability regexes stay fast on very long lines', () => {
  const evil = 'SELECT '.repeat(20000) + ' no-match';
  const t = Date.now();
  vulnerabilityEngine('x.py', evil);
  assert.ok(Date.now() - t < 500, `took ${Date.now() - t} ms`);
});

test('the vulnerability rules still detect real findings', () => {
  const ids = (res) => res.findings.map((f) => f.rule);
  assert.ok(ids(vulnerabilityEngine('x.py', 'cur.execute("SELECT * FROM t WHERE id=" + uid)')).includes('vuln.sqli'));
  assert.ok(ids(vulnerabilityEngine('x.py', 'subprocess.run(cmd, shell=True)')).includes('vuln.shell-true'));
  assert.ok(ids(vulnerabilityEngine('x.py', 'yaml.load(data)')).includes('vuln.yaml-load'));
});
