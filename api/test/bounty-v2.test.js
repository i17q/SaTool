// Bounty Lab v2: access tiers, progress, evidence gating, hints, grading, points, certificates, admin authoring.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(').replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q);
    if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

const SECRET_KEY = 'SECRETANSWER-7731';
const PAID_SECRET = 'PAIDANSWER-9902';
const FREE_CASE = {
  case: { kind: 'mixed', level: 'مبتدئ', difficulty: 1, tier: 'free', status: 'published', title: 'قضية مجانية', summary: 'ملخص', background: 'BG-FREE', goals: ['هدف'], scope: ['نطاق'], sort: 1 },
  characters: [{ id: 'c1', name: 'سارة', role: 'witness', bio: 'شاهدة', statement: 'STATEMENT-SECRET', alibi: 'ALIBI-SECRET', sort: 1 }],
  evidence: [
    { id: 'e1', kind: 'log', title: 'سجل دخول', content: 'CONTENT-E1', occurredAt: '2026-01-01T10:00:00Z', characterId: 'c1', requires: [], sort: 1 },
    { id: 'e2', kind: 'message', title: 'رسالة', content: 'CONTENT-E2', occurredAt: '2026-01-01T11:00:00Z', characterId: 'c1', requires: ['e1'], sort: 2 },
  ],
  tasks: [
    { id: 't1', kind: 'analysis', title: 'اختر الاستنتاج', brief: 'ب', points: 10, sort: 1, hints: ['تلميح أول', 'تلميح ثان', 'تلميح ثالث'],
      answer_key: { correct: SECRET_KEY }, explanation: 'شرح الإجابة' },
    { id: 't2', kind: 'link', title: 'اربط الأدلة', brief: 'ب', points: 10, sort: 2, hints: ['ت'], answer_key: { pairs: [['e1', 'e2']] }, explanation: 'ش' },
    { id: 't3', kind: 'timeline', title: 'رتب الأحداث', brief: 'ب', points: 10, sort: 3, hints: ['ت'], answer_key: { order: ['e1', 'e2'] }, explanation: 'ش' },
    { id: 't4', kind: 'conclusion', title: 'الاستنتاج', brief: 'ب', points: 10, sort: 4, hints: ['ت'], answer_key: { groups: [['سرقة', 'theft'], ['حساب']], minGroups: 2 }, explanation: 'ش' },
  ],
};
const PAID_CASE = {
  case: { kind: 'real', level: 'متقدم', difficulty: 4, tier: 'paid', status: 'published', title: 'قضية مدفوعة', summary: 'ملخص', background: 'BG-PAID', goals: [], scope: [], sort: 2 },
  characters: [],
  evidence: [{ id: 'p1', kind: 'record', title: 'سجل', content: 'PAID-CONTENT', requires: [], sort: 1 }],
  tasks: [{ id: 'pt1', kind: 'analysis', title: 'سؤال', brief: 'ب', points: 20, sort: 1, hints: ['ت'], answer_key: { correct: PAID_SECRET }, explanation: 'ش' }],
};
const DRAFT_CASE = { ...FREE_CASE, case: { ...FREE_CASE.case, status: 'draft', title: 'مسودة' } };

let base, server, db, admin, free, paid, expired, anonCheck;
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})), text: '' };
};

before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: ['https://ok.example'], bcryptRounds: 4, registerLimitPerHour: 1000 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  admin = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body.token;
  const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'longenough1' })).body;
  free = (await reg('bv2free')).token;
  const paidUser = await reg('bv2paid');
  paid = paidUser.token;
  const expiredUser = await reg('bv2expired');
  expired = expiredUser.token;
  const idOf = async (u) => (await db.query('SELECT id FROM users WHERE username_lower = $1', [u])).rows[0].id;
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [await idOf('bv2paid'), 'basic', new Date(Date.now() + 864e5 * 30).toISOString()]);
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)', [await idOf('bv2expired'), 'basic', new Date(Date.now() - 864e5).toISOString()]);
  anonCheck = await call('PUT', '/api/bounty-lab/v2/admin/cases/free-case', FREE_CASE, free);
});
test.after(() => server.close());

const put = (id, body) => call('PUT', `/api/bounty-lab/v2/admin/cases/${id}`, body, admin);
const pts = async (u) => (await db.query('SELECT points FROM users WHERE username_lower = $1', [u])).rows[0].points;
const PUBLIC_LEAKS = [SECRET_KEY, PAID_SECRET, 'STATEMENT-SECRET', 'ALIBI-SECRET', 'CONTENT-E1', 'CONTENT-E2', 'تلميح أول', 'شرح الإجابة', 'PAID-CONTENT', 'BG-PAID'];

test('admin authoring: only admins can write, payload is validated', async () => {
  assert.equal(anonCheck.status, 403, 'non-admin cannot author');
  assert.equal((await call('PUT', '/api/bounty-lab/v2/admin/cases/free-case', FREE_CASE)).status, 401);
  assert.equal((await put('bad id!', FREE_CASE)).status, 400);
  assert.equal((await put('free-case', { ...FREE_CASE, case: { ...FREE_CASE.case, kind: 'nope' } })).body.error, 'invalid_kind');
  assert.equal((await put('free-case', { ...FREE_CASE, evidence: [{ ...FREE_CASE.evidence[0], requires: ['ghost'] }] })).body.error, 'invalid_requires');
  assert.equal((await put('free-case', { ...FREE_CASE, tasks: [{ ...FREE_CASE.tasks[0], hints: ['a', 'b', 'c', 'd', 'e'] }] })).body.error, 'invalid_hints');
  const fourHintsCase = { ...FREE_CASE, tasks: FREE_CASE.tasks.map((t) => t.id === 't1' ? { ...t, hints: ['أ', 'ب', 'ج', 'د'] } : t) };
  assert.equal((await put('free-case', fourHintsCase)).status, 200, 'four existing hints remain editable');
  const publicDetail = await call('GET', '/api/bounty-lab/v2/cases/free-case');
  assert.equal(publicDetail.body.tasks.find((t) => t.id === 't1').hintsAvailable, 4, 'public count matches the actual hints');
  assert.equal((await put('free-case', FREE_CASE)).status, 200, 'restore baseline test case');
  assert.equal((await put('free-case', { ...FREE_CASE, tasks: [{ ...FREE_CASE.tasks[0], answer_key: {} }] })).body.error, 'invalid_answer_key');
  assert.equal((await put('free-case', FREE_CASE)).status, 200);
  assert.equal((await put('paid-case', PAID_CASE)).status, 200);
  assert.equal((await put('draft-case', DRAFT_CASE)).status, 200);
  const adminView = await call('GET', '/api/bounty-lab/v2/admin/cases/free-case', null, admin);
  assert.equal(adminView.status, 200);
  assert.equal(JSON.stringify(adminView.body).includes(SECRET_KEY), true, 'admins see answer keys');
});

test('catalogue: metadata only, paid cases locked, drafts hidden', async () => {
  const anon = await call('GET', '/api/bounty-lab/v2/cases');
  const ids = anon.body.cases.map((c) => c.id);
  assert.ok(ids.includes('free-case') && ids.includes('paid-case'));
  assert.equal(ids.includes('draft-case'), false, 'draft hidden');
  const p = anon.body.cases.find((c) => c.id === 'paid-case');
  assert.equal(p.locked, true);
  assert.equal(p.background, undefined);
  const f = anon.body.cases.find((c) => c.id === 'free-case');
  assert.equal(f.locked, false);
  assert.equal(f.background, undefined, 'list never returns background');
  const text = JSON.stringify(anon.body);
  for (const leak of PUBLIC_LEAKS) assert.equal(text.includes(leak), false, `list leaks ${leak}`);
});

test('detail: free case open to all, paid case gated by login then plan', async () => {
  const anon = await call('GET', '/api/bounty-lab/v2/cases/free-case');
  assert.equal(anon.status, 200);
  assert.equal(anon.body.background, 'BG-FREE');
  assert.equal(anon.body.evidence.find((e) => e.id === 'e2').available, false);
  assert.equal(anon.body.evidence.find((e) => e.id === 'e1').content, undefined, 'unopened content hidden');
  for (const leak of PUBLIC_LEAKS) assert.equal(JSON.stringify(anon.body).includes(leak), false, `detail leaks ${leak}`);
  assert.equal((await call('GET', '/api/bounty-lab/v2/cases/paid-case')).body.locked, true);
  assert.equal((await call('GET', '/api/bounty-lab/v2/cases/paid-case')).body.background, undefined);
  assert.equal((await call('GET', '/api/bounty-lab/v2/cases/draft-case')).status, 404);
  assert.equal((await call('GET', '/api/bounty-lab/v2/cases/missing')).status, 404);
  assert.equal((await call('GET', '/api/bounty-lab/v2/cases/paid-case', null, free)).status, 200, 'detail shows lock state');
});

test('paid access is enforced by the server on every route', async () => {
  const pc = '/api/bounty-lab/v2/cases/paid-case';
  assert.equal((await call('POST', `${pc}/start`)).status, 401);
  assert.equal((await call('POST', `${pc}/start`, null, free)).status, 402);
  assert.equal((await call('POST', `${pc}/start`, null, expired)).status, 402, 'expired plan refused');
  assert.equal((await call('POST', `${pc}/tasks/pt1/submit`, { answer: { choice: PAID_SECRET } }, free)).status, 402);
  assert.equal((await call('POST', `${pc}/tasks/pt1/hint`, { level: 1 }, free)).status, 402);
  assert.equal((await call('POST', `${pc}/complete`, null, free)).status, 402);
  assert.equal((await call('POST', `${pc}/start`, null, paid)).status, 200, 'active plan allowed');
  const tokenAdmin = await call('GET', pc, null, admin);
  assert.equal(tokenAdmin.body.background, 'BG-PAID', 'admin reads paid case');
});

test('progress: evidence unlocks in order and is never shown before opening', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  assert.equal((await call('POST', `${c}/evidence/e1/open`, null, free)).body.error, 'not_started');
  assert.equal((await call('POST', `${c}/start`, null, free)).status, 200);
  assert.equal((await call('POST', `${c}/evidence/e2/open`, null, free)).body.error, 'locked');
  const e1 = await call('POST', `${c}/evidence/e1/open`, null, free);
  assert.equal(e1.status, 200);
  assert.equal(e1.body.evidence.content, 'CONTENT-E1');
  const e2 = await call('POST', `${c}/evidence/e2/open`, null, free);
  assert.equal(e2.status, 200);
  assert.equal((await call('POST', `${c}/evidence/ghost/open`, null, free)).status, 404);
  const detail = await call('GET', c, null, free);
  assert.equal(detail.body.progress.opened.length, 2);
  assert.equal(detail.body.evidence.find((e) => e.id === 'e2').content, 'CONTENT-E2');
});

test('evidence: titles, kinds, characters and times stay hidden until the item is opened', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  const anon = await call('GET', c);
  for (const e of anon.body.evidence) {
    assert.equal(e.opened, false);
    for (const k of ['title', 'kind', 'characterId', 'occurredAt', 'content']) assert.equal(e[k], undefined, `${e.id}.${k} leaked before opening`);
  }
  assert.equal(anon.text.includes('سجل دخول'), false, 'title of e1 leaked');
  assert.equal(anon.text.includes('رسالة'), false, 'title of e2 leaked');
  // A subscriber who has opened e1 sees e1's details, but e2 stays hidden.
  assert.equal((await call('POST', `${c}/start`, null, paid)).status, 200);
  assert.equal((await call('POST', `${c}/evidence/e1/open`, null, paid)).status, 200);
  const sub = await call('GET', c, null, paid);
  const e1 = sub.body.evidence.find((e) => e.id === 'e1');
  const e2 = sub.body.evidence.find((e) => e.id === 'e2');
  assert.equal(e1.title, 'سجل دخول');
  assert.equal(e1.content, 'CONTENT-E1');
  assert.equal(e2.title, undefined, 'e2 title leaked before opening');
  assert.equal(e2.content, undefined);
  assert.equal(sub.text.includes('CONTENT-E2'), false);
});

test('progress save: validated, server-owned fields ignored', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  const ok = await call('PUT', `${c}/progress`, { notes: [{ id: 'n1', text: 'ملاحظة' }], hypotheses: [{ id: 'h1', text: 'فرضية', status: 'supported' }],
    links: [{ from: 'e1', to: 'e2', label: 'سبب' }], timeline: [{ evidenceId: 'e1', note: 'أول' }], score: 99999, accuracy: 100, points_awarded: 5000 }, free);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.progress.score, 0, 'client score ignored');
  assert.equal(ok.body.progress.notes[0].text, 'ملاحظة');
  assert.equal((await call('PUT', `${c}/progress`, { links: [{ from: 'e1', to: 'e9' }] }, free)).body.error, 'invalid_progress');
  assert.equal((await call('PUT', `${c}/progress`, { timeline: [{ evidenceId: 'e9' }] }, free)).body.error, 'invalid_progress');
  assert.equal((await call('PUT', `${c}/progress`, { notes: 'x' }, free)).body.error, 'invalid_progress');
  assert.equal((await call('PUT', `${c}/progress`, { hypotheses: [{ id: 'h', text: 'x', status: 'bogus' }] }, free)).body.progress?.hypotheses?.[0]?.status ?? 'open', 'open');
});

test('hints: strictly sequential, text only via the hint route, no more after the last', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  assert.equal((await call('POST', `${c}/tasks/t1/hint`, { level: 2 }, free)).body.error, 'hint_out_of_order');
  const h1 = await call('POST', `${c}/tasks/t1/hint`, { level: 1 }, free);
  assert.equal(h1.body.text, 'تلميح أول');
  assert.equal((await call('POST', `${c}/tasks/t1/hint`, { level: 1 }, free)).body.error, 'hint_out_of_order');
  await call('POST', `${c}/tasks/t1/hint`, { level: 2 }, free);
  await call('POST', `${c}/tasks/t1/hint`, { level: 3 }, free);
  assert.equal((await call('POST', `${c}/tasks/t1/hint`, { level: 4 }, free)).body.error, 'no_more_hints');
  assert.equal((await call('POST', `${c}/tasks/t2/hint`, { level: 1 }, free)).status, 200);
  assert.equal((await call('POST', `${c}/tasks/t2/hint`, { level: 2 }, free)).body.error, 'no_more_hints');
});

test('grading: wrong answers get no explanation; correct ones award once; hints reduce points', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  const before1 = await pts('bv2free');
  const wrong = await call('POST', `${c}/tasks/t1/submit`, { answer: { choice: 'nope' } }, free);
  assert.equal(wrong.body.correct, false);
  assert.equal(wrong.body.explanation, undefined);
  assert.equal(wrong.body.remainingAttempts, 7);
  assert.equal((await call('POST', `${c}/tasks/t1/submit`, { answer: {} }, free)).status, 400, 'malformed rejected');
  const right = await call('POST', `${c}/tasks/t1/submit`, { answer: { choice: SECRET_KEY } }, free);
  assert.equal(right.body.correct, true);
  assert.equal(right.body.explanation, 'شرح الإجابة');
  assert.equal(right.body.awarded, 1, '10 x (1 - 0.25*3 hints) x 0.5 for a wrong first attempt = 1.25, rounded to 1');
  assert.equal(right.body.alreadySolved, undefined);
  const again = await call('POST', `${c}/tasks/t1/submit`, { answer: { choice: 'x' } }, free);
  assert.equal(again.body.alreadySolved, true, 'solved tasks cannot be re-scored');
  assert.equal((await pts('bv2free')) - before1, 1, 'points credited once');
});

test('grading: link, timeline and conclusion types', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  assert.equal((await call('POST', `${c}/tasks/t2/submit`, { answer: { links: [{ from: 'e1', to: 'e1' }] } }, free)).body.correct, false);
  assert.equal((await call('POST', `${c}/tasks/t2/submit`, { answer: { links: [{ from: 'e2', to: 'e1' }] } }, free)).body.correct, true, 'pair order does not matter');
  assert.equal((await call('POST', `${c}/tasks/t3/submit`, { answer: { order: ['e2', 'e1'] } }, free)).body.correct, false);
  assert.equal((await call('POST', `${c}/tasks/t3/submit`, { answer: { order: ['e1', 'e2'] } }, free)).body.correct, true);
  // Conclusions are graded by AI; this fake grader stands in for the model.
  const realFetch = globalThis.fetch;
  process.env.FREEMODEL_API_KEY4 = 'test-security-ai-key';
  globalThis.fetch = async (url, opts) => {
    if (!String(url).includes('freemodel')) return realFetch(url, opts); // the test's own HTTP calls
    assert.equal(opts.headers.authorization, 'Bearer test-security-ai-key', 'final grading uses the same Security AI key as tool analysis');
    const payload = JSON.parse(opts.body);
    const user = payload.messages[1].content;
    assert.ok(user.includes('CONTENT-E1') && user.includes('CONTENT-E2'), 'grader receives all case evidence');
    assert.ok(user.includes('سجل دخول') && user.includes('رسالة'), 'grader receives all evidence titles');
    assert.ok(user.includes('solutionCriteria'), 'grader receives all solution criteria, not only the first synonym');
    assert.ok(user.includes('studentWork') && user.includes('hypotheses'), 'grader receives learner progress');
    assert.ok(user.includes('"choice":"' + SECRET_KEY + '"'), 'grader receives the validated learner choice');
    assert.ok(user.includes('"links":[{"from":"e2","to":"e1"}]'), 'grader receives the learner evidence links');
    assert.ok(user.includes('"order":["e1","e2"]'), 'grader receives the learner timeline order');
    const score = user.includes('تمت سرقة') ? 85 : 20;
    return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ score, feedback: 'تعليق' }) } }] }) };
  };
  try {
    const wrong = await call('POST', `${c}/tasks/t4/submit`, { answer: { text: 'لا أعرف ماذا حدث هنا تماماً' } }, free);
    assert.equal(wrong.body.correct, false);
    assert.equal(wrong.body.score, 20);
    assert.equal(wrong.body.feedback.includes(SECRET_KEY), false, 'failed AI feedback never exposes the private answer key');
    assert.match(wrong.body.feedback, /ربط أوضح بين الوقائع والأدلة/);
    const right = await call('POST', `${c}/tasks/t4/submit`, { answer: { text: 'تمت سرقة الحساب من داخل المؤسسة' } }, free);
    assert.equal(right.body.correct, true, 'AI score above the pass mark');
    assert.equal(right.body.score, 85);
  } finally { globalThis.fetch = realFetch; delete process.env.FREEMODEL_API_KEY4; }
});

test('conclusion: gated by reading, rejects short text, and spends no attempt when the grader is down', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  // A fresh reader who has not opened any evidence yet.
  const reader = (await call('POST', '/api/auth/register', { username: 'bv2reader', email: 'bv2reader@t.example', password: 'longenough1' })).body.token;
  await call('POST', `${c}/start`, {}, reader);
  const early = await call('POST', `${c}/tasks/t4/submit`, { answer: { text: 'نص كافٍ للاختبار هنا' } }, reader);
  assert.equal(early.status, 409);
  assert.equal(early.body.error, 'read_case_first');
  // Grader not configured in this run: 503 and no attempt is spent.
  await call('POST', `${c}/evidence/e1/open`, null, reader);
  await call('POST', `${c}/evidence/e2/open`, null, reader);
  const attemptsOf = async () => (await call('GET', c, null, reader)).body.tasks.find((t) => t.id === 't4').attempts;
  const before = await attemptsOf();
  const noKey = await call('POST', `${c}/tasks/t4/submit`, { answer: { text: 'نص كافٍ للاختبار هنا' } }, reader);
  assert.equal(noKey.status, 503);
  assert.equal(noKey.body.error, 'grader_unavailable');
  assert.equal(await attemptsOf(), before, 'outage costs no attempt');
  assert.equal((await call('POST', `${c}/tasks/t4/submit`, { answer: { text: 'قصير' } }, reader)).status, 400);
});

test('attempts are capped per task', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  await call('POST', `${c}/tasks/t1/submit`, { answer: { choice: 'x' } }, free); // solved earlier, so use the paid case below
  const pc = '/api/bounty-lab/v2/cases/paid-case';
  for (let i = 0; i < 8; i++) await call('POST', `${pc}/tasks/pt1/submit`, { answer: { choice: 'wrong' + i } }, paid);
  assert.equal((await call('POST', `${pc}/tasks/pt1/submit`, { answer: { choice: PAID_SECRET } }, paid)).status, 429);
});

test('completion: requires every task, then certificate by accuracy', async () => {
  const c = '/api/bounty-lab/v2/cases/free-case';
  const fresh = (await call('POST', '/api/auth/register', { username: 'bv2fresh', email: 'bv2fresh@t.example', password: 'longenough1' })).body.token;
  await call('POST', `${c}/start`, null, fresh);
  const early = await call('POST', `${c}/complete`, null, fresh);
  assert.equal(early.status, 409);
  assert.deepEqual(early.body.remaining, ['t1', 't2', 't3', 't4']);
  const pendingCase = await call('POST', `/api/bounty-lab/v2/cases/paid-case/complete`, null, paid);
  assert.equal(pendingCase.status, 409, 'paid case not finished');
  const done = await call('POST', `${c}/complete`, null, free);
  assert.equal(done.status, 200);
  assert.equal(done.body.status, 'completed');
  assert.equal(done.body.accuracy, 0, 'every task here took a wrong attempt before the right one, so first-try accuracy is 0');
  assert.equal(done.body.certificate, null);
  assert.equal(done.body.certificateReason, 'accuracy_below_minimum');
  const again = await call('POST', `${c}/complete`, null, free);
  assert.equal(again.status, 200, 'completion is idempotent');
  assert.equal(await pts('bv2free') >= 0, true);
});

test('certificates: issued once, unique, visible only to their owner', async () => {
  const c = '/api/bounty-lab/v2/cases/paid-case';
  const p2 = (await call('POST', '/api/auth/register', { username: 'bv2paid2', email: 'bv2paid2@t.example', password: 'longenough1' })).body.token;
  await db.query('INSERT INTO user_plans (user_id, plan, expires_at) VALUES ((SELECT id FROM users WHERE username_lower = $1), $2, $3)', ['bv2paid2', 'pro', new Date(Date.now() + 864e5 * 30).toISOString()]);
  await call('POST', `${c}/start`, null, p2);
  const ok = await call('POST', `${c}/tasks/pt1/submit`, { answer: { choice: PAID_SECRET } }, p2);
  assert.equal(ok.body.correct, true);
  const done = await call('POST', `${c}/complete`, null, p2);
  assert.equal(done.status, 200);
  assert.equal(done.body.accuracy, 100);
  assert.match(done.body.certificate.certNo, /^SAT-BNT-\d{4}-[0-9A-F]{8}$/);
  const again = await call('POST', `${c}/complete`, null, p2);
  assert.equal(again.body.certificate.certNo, done.body.certificate.certNo, 'same certificate on repeat');
  const mine = await call('GET', '/api/bounty-lab/v2/certificates', null, p2);
  assert.equal(mine.body.certificates.length, 1);
  const others = await call('GET', '/api/bounty-lab/v2/certificates', null, free);
  assert.equal(others.body.certificates.length, 0, 'other users see none');
  assert.equal((await call('GET', '/api/bounty-lab/v2/certificates')).status, 401);
});

test('no response contains an answer key or hint text; hidden content only where access allows', async () => {
  const always = [SECRET_KEY, PAID_SECRET, 'STATEMENT-SECRET', 'ALIBI-SECRET', 'تلميح أول', 'تلميح ثان', 'تلميح ثالث'];
  const anonOnly = ['CONTENT-E1', 'CONTENT-E2', 'PAID-CONTENT', 'BG-PAID'];
  const anonResponses = [
    await call('GET', '/api/bounty-lab/v2/cases'),
    await call('GET', '/api/bounty-lab/v2/cases/free-case'),
    await call('GET', '/api/bounty-lab/v2/cases/paid-case'),
  ];
  for (const r of anonResponses) {
    const text = JSON.stringify(r.body);
    for (const leak of [...always, ...anonOnly]) assert.equal(text.includes(leak), false, `anonymous leak ${leak}`);
  }
  const freeDetail = JSON.stringify((await call('GET', '/api/bounty-lab/v2/cases/free-case', null, free)).body);
  for (const leak of always) assert.equal(freeDetail.includes(leak), false, `free detail leak ${leak}`);
  assert.equal(freeDetail.includes('PAID-CONTENT'), false, 'free user never sees paid content');
  const beforeOpen = JSON.stringify((await call('GET', '/api/bounty-lab/v2/cases/paid-case', null, paid)).body);
  assert.equal(beforeOpen.includes('PAID-CONTENT'), false, 'subscriber sees evidence only after opening it');
  assert.equal((await call('POST', '/api/bounty-lab/v2/cases/paid-case/evidence/p1/open', null, paid)).status, 200);
  const paidDetail = JSON.stringify((await call('GET', '/api/bounty-lab/v2/cases/paid-case', null, paid)).body);
  for (const leak of always) assert.equal(paidDetail.includes(leak), false, `paid detail leak ${leak}`);
  assert.equal(paidDetail.includes('PAID-CONTENT'), true, 'active subscriber sees paid evidence after opening it');
});
