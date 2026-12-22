// Two-factor secrets are sealed at rest. The enrol, enable and disable flow still works with the key set.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { sealSecret, openSecret, isSealed } from '../secret-box.js';
import { codeAt } from '../totp.js';

const KEY = Buffer.from('ab'.repeat(32), 'hex');

test('a sealed secret opens with the key and is tamper-evident', () => {
  const sealed = sealSecret('JBSWY3DPEHPK3PXP', KEY);
  assert.ok(isSealed(sealed));
  assert.ok(!sealed.includes('JBSWY3DPEHPK3PXP'));
  assert.equal(openSecret(sealed, KEY), 'JBSWY3DPEHPK3PXP');
  const bytes = Buffer.from(sealed.slice('enc:v1:'.length), 'base64');
  bytes[bytes.length - 1] ^= 1;
  assert.throws(() => openSecret('enc:v1:' + bytes.toString('base64'), KEY));
  assert.throws(() => openSecret(sealed, Buffer.from('cd'.repeat(32), 'hex')));
});

test('without a key secrets stay plain, and a sealed secret cannot be opened', () => {
  assert.equal(sealSecret('ABC', null), 'ABC');
  assert.equal(openSecret('ABC', null), 'ABC');
  assert.throws(() => openSecret(sealSecret('ABC', KEY), null), /two_factor_key_missing/);
});

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

let call, db, srv, token, uid;
const PASS = 'Passw0rd!long';
const prev = process.env.TWOFA_ENC_KEY;
before(async () => {
  process.env.TWOFA_ENC_KEY = KEY.toString('hex');
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  call = async (method, path, body, t) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  token = (await call('POST', '/api/auth/login', { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' })).body.token;
  uid = (await db.query("SELECT id FROM users WHERE username_lower = 'boss'")).rows[0].id;
});
after(() => { srv?.close(); if (prev === undefined) delete process.env.TWOFA_ENC_KEY; else process.env.TWOFA_ENC_KEY = prev; });

test('enrol stores a sealed secret; enable and disable still accept a valid code', async () => {
  const setup = await call('POST', '/api/auth/2fa/setup', null, token);
  assert.equal(setup.status, 200, JSON.stringify(setup.body));
  const stored = (await db.query('SELECT secret FROM user_2fa WHERE user_id = $1', [uid])).rows[0].secret;
  assert.ok(isSealed(stored));
  assert.ok(!stored.includes(setup.body.secret));
  const code = codeAt(setup.body.secret, Math.floor(Date.now() / 30000));
  const en = await call('POST', '/api/auth/2fa/enable', { code }, token);
  assert.equal(en.status, 200, JSON.stringify(en.body));
  const wrong = await call('POST', '/api/auth/2fa/disable', { code: '000000' }, token);
  assert.equal(wrong.status, 400);
  const off = await call('POST', '/api/auth/2fa/disable', { code: codeAt(setup.body.secret, Math.floor(Date.now() / 30000) + 1) }, token);
  assert.equal(off.status, 200, JSON.stringify(off.body));
});
