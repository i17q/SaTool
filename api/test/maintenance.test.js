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


const hour = 3600_000;
const iso = (ms) => new Date(Date.now() + ms).toISOString();

test('maintenance is enforced by the server: visitors get 503, admins pass, sections are respected', async () => {
  const { call, boss, reg, close } = await mk();
  const u = await reg('plain_user');
  // off by default
  assert.equal((await call('GET', '/api/maintenance')).body.active, false);
  assert.equal((await call('GET', '/api/chat/general', null, u.token)).status, 200);
  // only admins can change it
  assert.equal((await call('PUT', '/api/admin/maintenance', { enabled: true })).status, 401);
  assert.equal((await call('PUT', '/api/admin/maintenance', { enabled: true }, u.token)).status, 403);
  // partial maintenance without sections is refused, junk is refused
  assert.equal((await call('PUT', '/api/admin/maintenance', { enabled: true, mode: 'partial', sections: [] }, boss)).body.error, 'no_sections');
  assert.equal((await call('PUT', '/api/admin/maintenance', { enabled: true, mode: 'x' }, boss)).status, 400);
  assert.equal((await call('PUT', '/api/admin/maintenance', { links: { discord: 'javascript:alert(1)' } }, boss)).body.error, 'invalid_link');
  assert.equal((await call('PUT', '/api/admin/maintenance', { startAt: iso(hour), endAt: iso(0) }, boss)).body.error, 'end_before_start');
  // chat only
  let r = await call('PUT', '/api/admin/maintenance', { enabled: true, mode: 'partial', sections: ['chat', 'nonsense'], endAt: iso(2 * hour) }, boss);
  assert.equal(r.status, 200); assert.deepEqual(r.body.settings.sections, ['chat']);
  assert.equal((await call('GET', '/api/chat/general', null, u.token)).status, 503);
  assert.equal((await call('GET', '/api/chat/general', null, u.token)).body.error, 'maintenance');
  // Express route matching is case-insensitive: the maintenance guard must be too.
  assert.equal((await call('GET', '/API/CHAT/GENERAL', null, u.token)).status, 503);
  assert.equal((await call('GET', '/api/chat/general')).status, 503); // not even without a token
  assert.equal((await call('GET', '/api/chat/general', null, boss)).status, 200); // admin passes
  assert.equal((await call('GET', '/api/chat/general', null, 'forged.token.value')).status, 503);
  assert.equal((await call('GET', '/api/plans/me', null, u.token)).status, 200); // other sections keep working
  // Every API family belonging to a selected section is covered, even before its route handler.
  await call('PUT', '/api/admin/maintenance', { mode: 'partial', sections: ['tools'] }, boss);
  for (const path of ['/api/tools', '/api/security', '/api/security-lab', '/api/builtin']) assert.equal((await call('GET', path, null, u.token)).status, 503, path);
  await call('PUT', '/api/admin/maintenance', { mode: 'partial', sections: ['courses'] }, boss);
  for (const path of ['/api/learn', '/api/certificates', '/api/labs', '/api/practice-exams', '/api/courses']) assert.equal((await call('GET', path, null, u.token)).status, 503, path);
  await call('PUT', '/api/admin/maintenance', { mode: 'partial', sections: ['challenges'] }, boss);
  for (const path of ['/api/teams', '/api/events', '/api/games', '/api/missions', '/api/bounty-lab/v2', '/api/cases-lab']) assert.equal((await call('GET', path, null, u.token)).status, 503, path);
  await call('PUT', '/api/admin/maintenance', { mode: 'partial', sections: ['ai'] }, boss);
  for (const [method, path] of [['POST', '/api/ai/ask'], ['POST', '/api/staff/assistant']]) assert.equal((await call(method, path, {}, u.token)).status, 503, path);
  await call('PUT', '/api/admin/maintenance', { mode: 'partial', sections: ['files'] }, boss);
  assert.equal((await call('GET', '/api/files', null, u.token)).status, 503);
  await call('PUT', '/api/admin/maintenance', { mode: 'partial', sections: ['plans'] }, boss);
  assert.equal((await call('GET', '/api/invoices', null, u.token)).status, 503);
  await call('PUT', '/api/admin/maintenance', { mode: 'partial', sections: ['support'] }, boss);
  assert.equal((await call('GET', '/api/support', null, u.token)).status, 503);
  await call('PUT', '/api/admin/maintenance', { mode: 'partial', sections: ['dashboard'] }, boss);
  for (const path of ['/api/profile/summary', '/api/auth/profile', '/api/auth/avatar', '/api/auth/change-password', '/api/auth/sessions', '/api/notifications']) assert.equal((await call('GET', path, null, u.token)).status, 503, path);
  const pub = (await call('GET', '/api/maintenance', null, u.token)).body;
  assert.equal(pub.active, true); assert.equal(pub.bypass, false); assert.deepEqual(pub.affected, ['dashboard']);
  assert.equal((await call('GET', '/api/maintenance', null, boss)).body.bypass, true);
  // full maintenance: everything except status, sign-in and admin
  await call('PUT', '/api/admin/maintenance', { mode: 'full' }, boss);
  assert.equal((await call('GET', '/api/plans/me', null, u.token)).status, 503);
  assert.equal((await call('GET', '/api/auth/me', null, u.token)).status, 200); // read-only session check remains available
  assert.equal((await call('PATCH', '/api/auth/profile', { displayName: 'Changed' }, u.token)).status, 503); // account mutations are not exempt
  assert.equal((await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).status, 200);
  assert.equal((await call('GET', '/api/plans/me', null, boss)).status, 200);
  assert.equal((await call('GET', '/api/admin/stats', null, u.token)).status, 403);
  // switching off lets everyone back in
  await call('PUT', '/api/admin/maintenance', { enabled: false }, boss);
  assert.equal((await call('GET', '/api/plans/me', null, u.token)).status, 200);
  close();
});

test('maintenance schedule, auto end, progress and extend', async () => {
  const { call, boss, reg, close } = await mk();
  const u = await reg('plain_user');
  // scheduled for later: not active yet, but announced
  await call('PUT', '/api/admin/maintenance', { enabled: true, mode: 'full', startAt: iso(hour), endAt: iso(3 * hour) }, boss);
  let p = (await call('GET', '/api/maintenance')).body;
  assert.equal(p.active, false); assert.equal(p.upcoming, true);
  assert.equal((await call('GET', '/api/plans/me', null, u.token)).status, 200);
  // running: automatic progress follows the clock
  await call('PUT', '/api/admin/maintenance', { startAt: iso(-hour), endAt: iso(hour) }, boss);
  p = (await call('GET', '/api/maintenance')).body;
  assert.equal(p.active, true); assert.ok(p.progress >= 49 && p.progress <= 51, `progress ${p.progress}`);
  // manual progress and the list of updates shown to people
  await call('PUT', '/api/admin/maintenance', { progressMode: 'manual', progress: 30, updates: [{ text: 'تحسين الدردشة', done: true }, { text: '', done: false }, { text: 'إصلاح الأخطاء' }] }, boss);
  p = (await call('GET', '/api/maintenance')).body;
  assert.equal(p.progress, 30); assert.equal(p.updates.length, 2); assert.equal(p.updates[0].done, true);
  assert.equal((await call('PUT', '/api/admin/maintenance', { progress: 101 }, boss)).status, 400);
  // the end time passes: the site opens by itself, with no one clicking anything
  await call('PUT', '/api/admin/maintenance', { startAt: iso(-2 * hour), endAt: iso(-1000) }, boss);
  assert.equal((await call('GET', '/api/maintenance')).body.active, false);
  assert.equal((await call('GET', '/api/plans/me', null, u.token)).status, 200);
  // extending an ended maintenance brings it back
  const before = Date.now();
  const e = await call('POST', '/api/admin/maintenance/extend', { minutes: 90 }, boss);
  assert.equal(e.status, 200);
  assert.ok(Date.parse(e.body.settings.endAt) >= before + 89 * 60000);
  assert.equal((await call('GET', '/api/maintenance')).body.active, true);
  assert.equal((await call('POST', '/api/admin/maintenance/extend', { minutes: 0 }, boss)).status, 400);
  assert.equal((await call('POST', '/api/admin/maintenance/extend', { minutes: 5 }, u.token)).status, 403);
  close();
});
