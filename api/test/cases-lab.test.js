// قضايا التحقيق التعليمية: الخادم يتحقق من الإجابات والجلسة والنقاط، ولا يسرّب مفاتيح الإجابة.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';
import { CASES_LAB } from '../content/cases-lab.js';
import * as L from '../cases-lab.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q);
    if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

let base, server, db, u1, u2;
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const P = '/api/cases-lab';
const VENDOR = 'vendor-invoice';
const EXPORT = 'export-after-hours';

// كل إجابة صحيحة وكل نص مغلق يجب ألا يظهر في الردود العامة
const SECRETS = CASES_LAB.flatMap((c) => [
  ...c.tasks.flatMap((t) => t.acceptedAnswers),
  ...c.hints.map((h) => h.text),
  ...c.evidence.map((e) => e.content.slice(0, 40)),
  ...c.site.pages.filter((p) => p.requiresEvidence).map((p) => p.body),
]);

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: ['https://ok.example'], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'longenough1' })).body.token;
  u1 = await reg('caseone');
  u2 = await reg('casetwo');
});
test.after(() => server.close());

test('public list and detail never contain answers or locked content', async () => {
  const list = await call('GET', `${P}/cases`);
  assert.equal(list.status, 200);
  assert.equal(list.body.cases.length, CASES_LAB.length);
  assert.equal(list.body.signedIn, false);
  const detail = await call('GET', `${P}/cases/${VENDOR}`);
  assert.equal(detail.status, 200);
  const blob = JSON.stringify([list.body, detail.body]);
  // الإجابات القصيرة مثل "5" تظهر في الأوقات والأرقام، لذا نفحص النصوص المميزة فقط
  for (const s of SECRETS.filter((x) => x.length >= 8)) assert.equal(blob.includes(s), false, `leaked: ${s.slice(0, 30)}`);
  assert.equal(blob.includes('"5"'), false);
  assert.equal(blob.includes('acceptedAnswers'), false);
  assert.equal(blob.includes('answer'), false);
  assert.equal(detail.body.session.state, 'none');
  assert.equal(detail.body.tasks.length, 0, 'tasks are hidden until evidence opens');
});

test('unknown case and anonymous writes are refused', async () => {
  assert.equal((await call('GET', `${P}/cases/nope`)).status, 404);
  assert.equal((await call('POST', `${P}/cases/${VENDOR}/start`)).status, 401);
  assert.equal((await call('POST', `${P}/cases/nope/start`, null, u1)).status, 404);
});

test('session starts once, lasts 120 minutes, and cannot be restarted', async () => {
  const r = await call('POST', `${P}/cases/${VENDOR}/start`, null, u1);
  assert.equal(r.status, 200);
  assert.equal(r.body.view.session.state, 'active');
  assert.ok(r.body.view.session.remainingSeconds > 7100 && r.body.view.session.remainingSeconds <= 7200);
  const again = await call('POST', `${P}/cases/${VENDOR}/start`, null, u1);
  assert.equal(again.status, 409);
  assert.equal(again.body.error, 'already_started');
});

test('evidence opens in order and only during an active session', async () => {
  assert.equal((await call('POST', `${P}/cases/${VENDOR}/evidence/v-gateway/open`, null, u1)).body.error, 'locked');
  const open = await call('POST', `${P}/cases/${VENDOR}/evidence/v-mail/open`, null, u1);
  assert.equal(open.status, 200);
  const ev = open.body.view.evidence.find((e) => e.id === 'v-mail');
  assert.equal(ev.opened, true);
  assert.ok(ev.content.includes('alwaha-supply.invalid'));
  // فتح نفس الدليل مرتين لا يغير شيئاً
  assert.equal((await call('POST', `${P}/cases/${VENDOR}/evidence/v-mail/open`, null, u1)).status, 200);
  // الدليل المغلق لا يظهر محتواه
  const gw = open.body.view.evidence.find((e) => e.id === 'v-gateway');
  assert.equal(gw.content, null);
  // مستخدم آخر لم يبدأ الجلسة
  assert.equal((await call('POST', `${P}/cases/${VENDOR}/evidence/v-mail/open`, null, u2)).body.error, 'session_inactive');
});

test('answers are graded on the server; wrong then right earns half points', async () => {
  // مهمة الـIP ما زالت مخفية قبل فتح سجل البوابة
  assert.equal((await call('POST', `${P}/cases/${VENDOR}/tasks/vi-ip/answer`, { answer: '203.0.113.47' }, u1)).body.error, 'locked');
  await call('POST', `${P}/cases/${VENDOR}/evidence/v-gateway/open`, null, u1);
  const wrong = await call('POST', `${P}/cases/${VENDOR}/tasks/vi-ip/answer`, { answer: '203.0.113.4' }, u1);
  assert.equal(wrong.body.correct, false);
  assert.equal(wrong.body.view.tasks.find((t) => t.id === 'vi-ip').wrongAttempts, 1);
  const right = await call('POST', `${P}/cases/${VENDOR}/tasks/vi-ip/answer`, { answer: ' 203.0.113.47 ' }, u1);
  assert.equal(right.body.correct, true);
  assert.equal(right.body.earned, 8); // round(15 * 0.5)
  assert.equal((await call('POST', `${P}/cases/${VENDOR}/tasks/vi-ip/answer`, { answer: '203.0.113.47' }, u1)).body.error, 'already_solved');
});

test('normalisation: case, diacritics and alef variants are accepted', async () => {
  await call('POST', `${P}/cases/${VENDOR}/evidence/v-mail/open`, null, u1);
  const r = await call('POST', `${P}/cases/${VENDOR}/tasks/vi-domain/answer`, { answer: '  Accounts@ALWAHA-supply.Invalid ' }, u1);
  assert.equal(r.body.correct, true, 'domain with uppercase and spaces must match');
  assert.equal(r.body.earned, 10, 'first try, no hints');
});

test('hints reveal text, cost 25 percent, and are shown only after use', async () => {
  const before = await call('GET', `${P}/cases/${VENDOR}`, null, u1);
  assert.equal(before.body.tasks.find((t) => t.id === 'vi-ip').hints[0].text, null);
  const h = await call('POST', `${P}/cases/${VENDOR}/hints/vi-h2`, null, u1);
  assert.equal(h.status, 200);
  const hintView = h.body.view.tasks.find((t) => t.id === 'vi-ip').hints[0];
  assert.equal(hintView.used, true);
  assert.ok(hintView.text.includes('from='));
  // هذه المهمة حُلت بالفعل، لذا نتحقق من الحساب بمهمة أخرى في القضية الثانية لاحقاً
});

test('site pages are gated by evidence and by an active session', async () => {
  const view = await call('GET', `${P}/cases/${VENDOR}`, null, u1);
  const contact = view.body.site.pages.find((p) => p.path === '/contact');
  assert.equal(contact.locked, true);
  assert.equal(contact.body, null);
  const home = view.body.site.pages.find((p) => p.path === '/');
  assert.equal(home.locked, false);
  assert.ok(home.body);
});

test('solving every task finishes the case and issues a demo certificate at 60 percent or more', async () => {
  await call('POST', `${P}/cases/${VENDOR}/evidence/v-vendor/open`, null, u1);
  const done = await call('POST', `${P}/cases/${VENDOR}/tasks/vi-action/answer`, { answer: 'التحقق عبر اتصال برقم معتمد في ملف المورد' }, u1);
  assert.equal(done.body.correct, true);
  // أول إجابة صحيحة مع تلميح واحد على مهمة الـIP، لذلك النسبة تكون فوق 60%
  const view = done.body.view;
  assert.equal(view.score.complete, true);
  assert.equal(view.session.state, 'finished');
  assert.ok(view.score.percent >= 60, `percent ${view.score.percent}`);
  assert.match(view.score.certificate.id, /^SAT-DEMO-[0-9A-F]{8}$/);
});

test('expired session blocks everything and reset is the only way to start again', async () => {
  // القضية الثانية بجلسة منتهية بالتزوير المباشر لقيمة التوقيت في قاعدة البيانات
  await call('POST', `${P}/cases/${EXPORT}/start`, null, u2);
  const row = (await db.query('SELECT value FROM user_kv WHERE user_id = $1 AND key = $2', [(await db.query('SELECT id FROM users WHERE username_lower = $1', ['casetwo'])).rows[0].id, `cases_lab:${EXPORT}`])).rows[0];
  const p = JSON.parse(row.value);
  p.startedAt = Date.now() - 121 * 60_000;
  await db.query('UPDATE user_kv SET value = $1 WHERE user_id = $2 AND key = $3', [JSON.stringify(p), (await db.query('SELECT id FROM users WHERE username_lower = $1', ['casetwo'])).rows[0].id, `cases_lab:${EXPORT}`]);

  const view = await call('GET', `${P}/cases/${EXPORT}`, null, u2);
  assert.equal(view.body.session.state, 'expired');
  assert.equal((await call('POST', `${P}/cases/${EXPORT}/evidence/e-access/open`, null, u2)).body.error, 'session_inactive');
  assert.equal((await call('POST', `${P}/cases/${EXPORT}/tasks/e-t1/answer`, { answer: '5' }, u2)).body.error, 'session_inactive');
  assert.equal((await call('POST', `${P}/cases/${EXPORT}/start`, null, u2)).status, 409);
  const reset = await call('POST', `${P}/cases/${EXPORT}/reset`, null, u2);
  assert.equal(reset.status, 200);
  assert.equal(reset.body.view.session.state, 'none');
  assert.equal((await call('POST', `${P}/cases/${EXPORT}/start`, null, u2)).status, 200);
});

test('reset is refused while the session is active', async () => {
  const r = await call('POST', `${P}/cases/${EXPORT}/reset`, null, u2);
  assert.equal(r.status, 409);
  assert.equal(r.body.error, 'session_active');
});

test('bad input is rejected and wrong attempts are capped', async () => {
  assert.equal((await call('POST', `${P}/cases/${EXPORT}/evidence/e-access/open`, null, u2)).status, 200);
  assert.equal((await call('POST', `${P}/cases/${EXPORT}/tasks/e-t1/answer`, { answer: 'x'.repeat(301) }, u2)).status, 400);
  assert.equal((await call('POST', `${P}/cases/${EXPORT}/tasks/e-t1/answer`, { answer: '  !!  ' }, u2)).status, 400);
  assert.equal((await call('POST', `${P}/cases/${EXPORT}/tasks/e-t1/answer`, {}, u2)).status, 400);
  for (let i = 0; i < L.CASES_LAB_MAX_WRONG; i++) {
    await call('POST', `${P}/cases/${EXPORT}/tasks/e-t1/answer`, { answer: `خطأ ${i}` }, u2);
  }
  const capped = await call('POST', `${P}/cases/${EXPORT}/tasks/e-t1/answer`, { answer: '5' }, u2);
  assert.equal(capped.status, 429);
  assert.equal(capped.body.error, 'too_many_attempts');
});

test('a user cannot see or change another user progress', async () => {
  const mine = await call('GET', `${P}/cases/${VENDOR}`, null, u1);
  const theirs = await call('GET', `${P}/cases/${VENDOR}`, null, u2);
  assert.equal(mine.body.session.state, 'finished');
  assert.equal(theirs.body.session.state, 'none');
  assert.equal(theirs.body.tasks.length, 0);
});

test('pure helpers: session math and point formula', () => {
  const p = { ...L.emptyProgress(), startedAt: 1_000_000 };
  assert.equal(L.sessionState(p, 1_000_000 + 7_199_000).remainingSeconds, 1);
  assert.equal(L.sessionState(p, 1_000_000 + 7_200_000).state, 'expired');
  assert.equal(L.taskPoints({ points: 20 }, 1, false), 8);
  assert.equal(L.taskPoints({ points: 15 }, 2, true), 8);
  assert.equal(L.certificateId(1, 'a'), L.certificateId(1, 'a'));
  assert.notEqual(L.certificateId(1, 'a'), L.certificateId(2, 'a'));
});

// سلامة المحتوى: كل مرجع يشير إلى عنصر موجود، وكل قضية قابلة للحل
test('content integrity: every reference resolves and every case is solvable', () => {
  const ids = new Set(CASES_LAB.map((c) => c.id));
  assert.equal(ids.size, CASES_LAB.length, 'case ids unique');
  for (const c of CASES_LAB) {
    assert.ok(c.tasks.length >= 2, `${c.id}: at least 2 tasks`);
    assert.ok(c.evidence.length >= 2, `${c.id}: at least 2 evidence`);
    const evIds = new Set(c.evidence.map((e) => e.id));
    const taskIds = new Set(c.tasks.map((t) => t.id));
    assert.equal(evIds.size, c.evidence.length, `${c.id}: evidence ids unique`);
    assert.equal(taskIds.size, c.tasks.length, `${c.id}: task ids unique`);
    for (const e of c.evidence) {
      for (const r of e.requires) assert.ok(evIds.has(r), `${c.id}: ${e.id} requires unknown ${r}`);
      if (e.characterId) assert.ok(c.characters.some((ch) => ch.id === e.characterId), `${c.id}: ${e.id} unknown character`);
    }
    for (const t of c.tasks) {
      for (const r of t.requiresEvidence) assert.ok(evIds.has(r), `${c.id}: ${t.id} requires unknown ${r}`);
      assert.ok(t.acceptedAnswers.length >= 1, `${c.id}: ${t.id} has answers`);
      assert.ok(t.points > 0, `${c.id}: ${t.id} points`);
      // كل إجابة مقبولة يجب أن تُطبَّع إلى نص غير فارغ، وإلا لن تُقبل أبداً
      for (const a of t.acceptedAnswers) assert.ok(L.normalizeAnswer(a).length > 0, `${c.id}: ${t.id} empty answer "${a}"`);
    }
    for (const h of c.hints) assert.ok(taskIds.has(h.taskId), `${c.id}: hint ${h.id} unknown task`);
    for (const pg of c.site.pages) {
      for (const r of pg.requiresEvidence || []) assert.ok(evIds.has(r), `${c.id}: page ${pg.path} unknown evidence`);
    }
  }
});

test('every case can be solved end to end with full score and a certificate', () => {
  for (const c of CASES_LAB) {
    // افتح كل الأدلة بترتيب الاعتماد، ثم أجب عن كل مهمة بأول إجابة مقبولة
    let p = { ...L.emptyProgress(), startedAt: 1 };
    let guard = 0;
    while (p.openedEvidence.length < c.evidence.length && guard++ < 50) {
      for (const e of c.evidence) {
        if (!p.openedEvidence.includes(e.id) && L.isEvidenceAvailable(c, p, e.id)) p = { ...p, openedEvidence: [...p.openedEvidence, e.id] };
      }
    }
    assert.equal(p.openedEvidence.length, c.evidence.length, `${c.id}: every evidence can be unlocked`);
    for (const t of c.tasks) {
      assert.ok(L.isTaskVisible(c, p, t), `${c.id}: ${t.id} visible after unlocking`);
      assert.ok(t.acceptedAnswers.some((a) => L.checkAnswer(t, a)), `${c.id}: ${t.id} accepts its own answer`);
      p = { ...p, solvedTasks: { ...p.solvedTasks, [t.id]: { attempts: 1, solvedFirstTry: true, earned: L.taskPoints(t, 0, true) } } };
    }
    assert.equal(L.isCaseComplete(c, p), true);
    assert.equal(L.scorePercent(c, p), 100, `${c.id}: full score without hints`);
  }
});

test('answers with near misses are rejected in every case', () => {
  for (const c of CASES_LAB) {
    for (const t of c.tasks) {
      assert.equal(L.checkAnswer(t, 'إجابة غير موجودة إطلاقاً'), false, `${c.id}/${t.id} accepted nonsense`);
    }
  }
});

test('case track: explicit track wins, easy cases are regular, the rest are investigations', () => {
  assert.equal(L.caseTrack({ level: 'متقدم', track: 'open' }), 'open');
  assert.equal(L.caseTrack({ level: 'سهل' }), 'regular');
  assert.equal(L.caseTrack({ level: 'مبتدئ' }), 'regular');
  assert.equal(L.caseTrack({ level: 'متوسط' }), 'investigation');
  assert.equal(L.caseTrack({ level: 'متقدم', track: 'unknown' }), 'investigation');
  for (const c of CASES_LAB) assert.ok(L.CASE_TRACKS.includes(L.caseTrack(c)), c.id);
});

// توزيع المستويات والاشتراك: 3 سهل و3 متوسط و3 صعب و4 خبير، والمجاني قضية واحدة من كل من سهل ومتوسط وصعب
test('level and tier layout: 3 easy, 3 medium, 3 hard, 4 expert; one free case in each of the first three levels', () => {
  const count = (lvl) => CASES_LAB.filter((c) => c.level === lvl).length;
  assert.equal(count('سهل'), 3);
  assert.equal(count('متوسط'), 3);
  assert.equal(count('صعب'), 3);
  assert.equal(count('خبير'), 4);
  assert.equal(CASES_LAB.length, 13);
  for (const lvl of ['سهل', 'متوسط', 'صعب']) {
    assert.equal(CASES_LAB.filter((c) => c.level === lvl && L.caseTier(c) === 'free').length, 1, lvl);
  }
  assert.equal(CASES_LAB.filter((c) => c.level === 'خبير' && L.caseTier(c) === 'free').length, 0, 'expert is all paid');
});

test('paid cases: free users see only the shell and every write is refused with 402', async () => {
  const paid = CASES_LAB.find((c) => L.caseTier(c) === 'paid' && c.level === 'خبير');
  const list = await call('GET', `${P}/cases`);
  const row = list.body.cases.find((c) => c.id === paid.id);
  assert.equal(row.tier, 'paid');
  assert.equal(row.locked, true);
  const detail = await call('GET', `${P}/cases/${paid.id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.locked, true);
  assert.equal(detail.body.briefing, null);
  assert.equal(detail.body.evidence.length, 0);
  assert.equal(detail.body.tasks.length, 0);
  const start = await call('POST', `${P}/cases/${paid.id}/start`, {}, u1);
  assert.equal(start.status, 402);
  assert.equal(start.body.error, 'subscription_required');
  const answer = await call('POST', `${P}/cases/${paid.id}/tasks/${paid.tasks[0].id}/answer`, { answer: 'x' }, u1);
  assert.equal(answer.status, 402);
});

test('free cases stay open to signed-in users without a paid plan', async () => {
  const free = CASES_LAB.find((c) => L.caseTier(c) === 'free' && c.level === 'صعب');
  const fresh = (await call('POST', '/api/auth/register', { username: 'casefresh', email: 'casefresh@t.example', password: 'longenough1' })).body.token;
  const start = await call('POST', `${P}/cases/${free.id}/start`, {}, fresh);
  assert.equal(start.status, 200);
  assert.equal(start.body.view.locked, false);
});

test('a subscriber can open and start a paid case', async () => {
  const paid = CASES_LAB.find((c) => L.caseTier(c) === 'paid' && c.level === 'خبير');
  const row = (await db.query('SELECT id FROM users WHERE username = $1', ['casetwo'])).rows[0];
  assert.ok(row, 'test user exists');
  const future = new Date(Date.now() + 30 * 86_400_000).toISOString();
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [row.id, 'pro', future]);
  const detail = await call('GET', `${P}/cases/${paid.id}`, null, u2);
  assert.equal(detail.body.locked, false);
  assert.equal(detail.body.tasks.length, 0, 'tasks still hidden before evidence opens');
  const start = await call('POST', `${P}/cases/${paid.id}/start`, {}, u2);
  assert.equal(start.status, 200);
  assert.equal(start.body.view.locked, false);
});
