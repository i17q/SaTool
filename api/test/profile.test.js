import { streakOf } from '../profile.js';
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


const login = async (u) => (await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Safari/605' }, body: JSON.stringify({ username: u, password: 'Passw0rd!long' }) })).json();

test('profile summary: level, rank, counts, specializations', async () => {
  const t = await reg('pf_a');
  const s = (await call('GET', '/api/profile/summary', null, t)).body;
  assert.equal(s.username, 'pf_a');
  assert.equal(s.level.level, 1);
  assert.equal(s.tier.name, 'مبتدئ');
  assert.ok(s.rank >= 1 && s.members >= 2);
  assert.equal(s.specs.main.id, 'python');
  assert.deepEqual(s.specs.extra, []);
  assert.equal(s.stats.certificates, 0);
  assert.equal(s.badges.filter((b) => !b.id.startsWith("spec:")).length, 8);
  assert.ok(s.badges.some((b) => b.id === "spec:cyber-fundamentals" && b.on === false));
  await call('POST', '/api/learn/plan', { specId: 'cyber-fundamentals' }, t);
  assert.equal((await call('GET', '/api/profile/summary', null, t)).body.specs.extra[0].id, 'cyber-fundamentals');
});

test('privacy: public, members, private', async () => {
  const t = await reg('pf_b'), other = await reg('pf_c');
  assert.equal((await call('PATCH', '/api/profile/settings', { privacy: 'nope' }, t)).status, 400);
  await call('PATCH', '/api/profile/settings', { bio: '  مبرمج  ', privacy: 'members' }, t);
  assert.equal((await call('GET', '/api/users/pf_b/profile')).status, 401);
  const m = await call('GET', '/api/users/pf_b/profile', null, other);
  assert.equal(m.status, 200); assert.equal(m.body.bio, 'مبرمج'); assert.equal(m.body.email, undefined);
  await call('PATCH', '/api/profile/settings', { privacy: 'public' }, t);
  assert.equal((await call('GET', '/api/users/pf_b/profile')).status, 200);
  await call('PATCH', '/api/profile/settings', { privacy: 'private' }, t);
  assert.equal((await call('GET', '/api/users/pf_b/profile', null, other)).body.error, 'profile_private');
  assert.equal((await call('GET', '/api/users/pf_b/profile', null, t)).status, 200);
  assert.equal((await call('GET', '/api/users/pf_b/profile', null, boss)).status, 200);
  // activity can be hidden from visitors but not from the owner
  await call('PATCH', '/api/profile/settings', { privacy: 'members', showActivity: false }, t);
  assert.equal((await call('GET', '/api/users/pf_b/profile', null, other)).body.activity, undefined);
  assert.ok((await call('GET', '/api/users/pf_b/profile', null, t)).body.activity);
  assert.equal((await call('GET', '/api/users/nobody/profile', null, t)).status, 404);
});

test('sessions: listed per sign-in, can be ended one by one or all others', async () => {
  await reg('pf_s');
  const a = (await login('pf_s')).token, b = (await login('pf_s')).token;
  const list = (await call('GET', '/api/auth/sessions', null, a)).body;
  assert.ok(list.sessions.length >= 2);
  assert.equal(list.sessions.filter((s) => s.current).length, 1);
  assert.match(list.sessions[0].device, /Safari على iOS/);
  const other = list.sessions.find((s) => !s.current);
  await call('DELETE', `/api/auth/sessions/${other.id}`, null, a);
  assert.equal((await call('GET', '/api/auth/sessions', null, b)).status, 401);
  assert.equal((await call('GET', '/api/auth/sessions', null, a)).status, 200);
  const c = (await login('pf_s')).token;
  await call('POST', '/api/auth/sessions/revoke-others', null, a);
  assert.equal((await call('GET', '/api/auth/sessions', null, c)).status, 401);
  assert.equal((await call('GET', '/api/auth/sessions', null, a)).status, 200);
  assert.equal((await call('GET', '/api/auth/sessions', null, a)).body.sessions.length, 1);
});

test('streakOf counts consecutive UAE days and expires after a missed day', () => {
  const at = (d, h = 12) => new Date(Date.UTC(2026, 11, d, h - 4, 0, 0)).toISOString(); // h is UAE local hour
  const now = Date.UTC(2026, 11, 10, 8, 0, 0); // 10 Dec, 12:00 UAE
  assert.deepEqual(streakOf([], now), { current: 0, best: 0 });
  assert.equal(streakOf([at(10), at(9), at(8)], now).current, 3);
  assert.equal(streakOf([at(9), at(8)], now).current, 2, 'yesterday keeps the streak alive');
  assert.equal(streakOf([at(8), at(7)], now).current, 0, 'a missed day resets it');
  assert.equal(streakOf([at(8), at(7), at(6), at(10)], now).best, 3);
  assert.equal(streakOf([at(10, 1), at(9, 23)], now).current, 2, 'UAE midnight boundary: 01:00 on the 10th and 23:00 on the 9th are two days');
  assert.equal(streakOf([at(10, 9), at(10, 20)], now).current, 1, 'several attempts in a day count once');
});
