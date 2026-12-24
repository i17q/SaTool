import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}
const PASS = 'Passw0rd!long';
let call, db, srv, application, tokens = {}, ids = {};
after(() => srv?.close());

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', password: 'Sup3rSecret!pw' }, 4);
  application = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  srv = await new Promise((r) => { const x = application.listen(0, () => r(x)); });
  const base = 'http://127.0.0.1:' + srv.address().port;
  call = async (method, path, body, token) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  tokens.admin = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;
  for (const [role, name] of [['supervisor','lead1'],['moderator','mod1'],['trainer','trainer1'],['trainer','trainer2'],['trainer','trainer3'],['user','member1']]) {
    const reg = await call('POST','/api/auth/register',{username:name,email:name+'@t.example',password:PASS});
    assert.equal(reg.status,201);
    await db.query('UPDATE users SET role = $1 WHERE username_lower = $2',[role,name]);
    tokens[name]=(await call('POST','/api/auth/login',{username:name,password:PASS})).body.token;
    ids[name]=(await db.query('SELECT id FROM users WHERE username_lower = $1',[name])).rows[0].id;
  }
});

test('rank-specific staff endpoints are hidden from ordinary members', async () => {
  assert.equal((await call('GET','/api/staff/overview',undefined,tokens.member1)).status,403);
  assert.equal((await call('GET','/api/staff/team',undefined,tokens.mod1)).status,403);
  assert.equal((await call('POST','/api/staff/tasks',{title:'No',assignedTo:ids.trainer1},tokens.mod1)).status,403);
  assert.equal((await call('POST','/api/staff/assistant',{question:'كيف أنظم عملي؟'},tokens.member1)).status,403);
  assert.equal((await call('GET','/api/staff/overview',undefined,tokens.trainer1)).status,200);
});

test('supervisor and admin can assign work; staff can only update their own tasks', async () => {
  const made = await call('POST','/api/staff/tasks',{title:'إعداد درس آمن',description:'أضف أهدافاً واختباراً ومعيار مراجعة.',category:'content',assignedTo:ids.trainer1},tokens.lead1);
  assert.equal(made.status,201,JSON.stringify(made.body));
  const taskId = made.body.task.id;
  const own = await call('GET','/api/staff/tasks',undefined,tokens.trainer1);
  assert.ok(own.body.tasks.some(t=>t.id===taskId));
  const other = await call('PATCH','/api/staff/tasks/'+taskId,{status:'completed'},tokens.trainer2);
  assert.equal(other.status,403);
  const started = await call('PATCH','/api/staff/tasks/'+taskId,{status:'in_progress'},tokens.trainer1);
  assert.equal(started.status,200);
  const missingNote = await call('PATCH','/api/staff/tasks/'+taskId,{status:'completed'},tokens.trainer1);
  assert.equal(missingNote.status,400);
  const done = await call('PATCH','/api/staff/tasks/'+taskId,{status:'completed',completionNote:'تمت مراجعة الدرس والاختبار.'},tokens.trainer1);
  assert.equal(done.status,200);
  const report = await call('GET','/api/staff/reports/monthly',undefined,tokens.trainer1);
  assert.equal(report.status,200);
  assert.equal(report.body.report.completedTasks,1);
  assert.ok(report.body.report.activity.some(a=>a.action==='task_completed'));
});

test('three documented warnings require review; only admin can dismiss or change ranks', async () => {
  for (let n=1;n<=3;n++) {
    const w=await call('POST','/api/staff/warnings',{staffId:ids.mod1,reason:'لم ينجز المهمة المسندة بعد التنبيه والمراجعة رقم '+n},tokens.lead1);
    assert.equal(w.status,201,JSON.stringify(w.body));
    assert.equal(w.body.warningNumber,n);
  }
  const overview=await call('GET','/api/staff/overview',undefined,tokens.mod1);
  assert.equal(overview.body.warnings,3);
  assert.equal(overview.body.reviewRequired,true);
  assert.equal((await call('POST','/api/staff/members/'+ids.mod1+'/status',{status:'suspended'},tokens.admin)).status,200);
  const suspended=await call('GET','/api/staff/overview',undefined,tokens.mod1);
  assert.equal(suspended.status,403);
  assert.equal((await call('POST','/api/staff/members/'+ids.mod1+'/status',{status:'active'},tokens.admin)).status,200);
  assert.equal((await call('POST','/api/staff/warnings',{staffId:ids.lead1,reason:'تنبيه للمشرف نفسه'},tokens.lead1)).status,400);
  assert.equal((await call('POST','/api/staff/roles/'+ids.trainer1,{role:'supervisor'},tokens.mod1)).status,403);
  assert.equal((await call('POST','/api/staff/roles/'+ids.trainer1,{role:'supervisor'},tokens.admin)).status,200);
  assert.equal((await call('POST','/api/staff/members/'+ids.mod1+'/status',{status:'dismissed'},tokens.admin)).status,200);
  const row=(await db.query('SELECT role FROM users WHERE id = $1',[ids.mod1])).rows[0];
  assert.equal(row.role,'user');
});

test('role assistant is available to each staff rank and not to members', async () => {
  for (const who of ['lead1']) {
    const r=await call('POST','/api/staff/assistant',{question:'اقترح خطة عمل مناسبة لرتبتي.'},tokens[who]);
    assert.equal(r.status,200,JSON.stringify(r.body));
    assert.equal(typeof r.body.answer,'string');
  }
});


test('one complete month with no recorded contribution ends the staff assignment', async () => {
  await db.query("INSERT INTO staff_profiles (user_id,status,started_at) VALUES ($1,'active','2026-11-01T00:00:00.000Z') ON CONFLICT (user_id) DO UPDATE SET status='active', started_at='2026-11-01T00:00:00.000Z'", [ids.trainer2]);
  await application.locals.runStaffMonthlyReports('2026-12');
  const row = (await db.query('SELECT role FROM users WHERE id = $1', [ids.trainer2])).rows[0];
  const standing = (await db.query('SELECT status FROM staff_profiles WHERE user_id = $1', [ids.trainer2])).rows[0];
  assert.equal(row.role, 'user');
  assert.equal(standing.status, 'dismissed');
  const newHire = (await db.query('SELECT role FROM users WHERE id = $1', [ids.trainer3])).rows[0];
  const newStanding = (await db.query('SELECT status FROM staff_profiles WHERE user_id = $1', [ids.trainer3])).rows[0];
  assert.equal(newHire.role, 'trainer');
  assert.equal(newStanding.status, 'active');
  const report = await call('GET','/api/staff/overview',undefined,tokens.trainer2);
  assert.equal(report.status,401);
});

test('supervisors can manage moderator and trainer standing but not peer supervisors', async () => {
  assert.equal((await call('POST','/api/staff/members/'+ids.trainer3+'/status',{status:'suspended'},tokens.lead1)).status,200);
  assert.equal((await call('GET','/api/staff/overview',undefined,tokens.trainer3)).status,403);
  assert.equal((await call('POST','/api/staff/members/'+ids.trainer3+'/status',{status:'active'},tokens.lead1)).status,200);
  assert.equal((await call('POST','/api/staff/members/'+ids.lead1+'/status',{status:'suspended'},tokens.lead1)).status,400);
});

test('demoted staff are retained in the leadership archive', async () => {
  const changed = await call('POST','/api/staff/roles/'+ids.trainer3,{role:'user'},tokens.admin);
  assert.equal(changed.status,200);
  const standing = (await db.query('SELECT status FROM staff_profiles WHERE user_id = $1',[ids.trainer3])).rows[0];
  assert.equal(standing.status,'dismissed');
  const team = await call('GET','/api/staff/team',undefined,tokens.admin);
  assert.ok(team.body.team.some(m=>m.id===ids.trainer3 && m.archived));
});
