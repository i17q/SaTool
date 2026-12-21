// OAuth must not attach a provider login to an unverified local account with the same email.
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

let srv, base, db, providerEmail = 'victim@t.example';
const fakeFetch = async (url) => {
  const json = (o) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
  if (String(url).startsWith('https://oauth2.googleapis.com/token')) return json({ access_token: 'tok' });
  if (String(url).startsWith('https://openidconnect.googleapis.com/v1/userinfo')) return json({ email: providerEmail, email_verified: true, name: 'Victim' });
  throw new Error('unexpected ' + url);
};

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: 'boss@t.example', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({
    db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000, fetchImpl: fakeFetch,
    authEnv: { GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 'gsecret', APP_URL: 'https://app.test', API_URL: 'https://api.test' },
  });
  srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  base = `http://127.0.0.1:${srv.address().port}`;
});
after(() => srv?.close());

async function oauthLogin() {
  const start = await fetch(base + '/api/auth/oauth/google/start', { redirect: 'manual' });
  const loc = new URL(start.headers.get('location'));
  const state = loc.searchParams.get('state');
  const cookie = start.headers.get('set-cookie').split(';')[0];
  const cb = await fetch(`${base}/api/auth/oauth/google/callback?code=abc&state=${encodeURIComponent(state)}`, { redirect: 'manual', headers: { Cookie: cookie } });
  return decodeURIComponent(cb.headers.get('location') || '');
}

test('an unverified local account with the same email is not logged into by a provider login', async () => {
  // attacker registers the victim's address without verifying it
  const reg = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'attacker1', email: providerEmail, password: 'Passw0rd!long' }) });
  assert.equal(reg.status, 201);
  await db.query("UPDATE users SET email_verified = 0 WHERE username_lower = 'attacker1'");
  const loc = await oauthLogin();
  assert.ok(loc.includes('email_not_verified'), loc);
  assert.ok(!loc.includes('#token='), 'must not issue a token for the unverified account');
});
