// Learning map: tracks -> units -> lessons, stored in the database and managed by admins.
// Quizzes and exams are graded here so scores, unlocking and rewards cannot be forged from the browser.
import { randomInt, randomBytes } from 'node:crypto';
import { staffTrain, staffModerate, staffLead } from './roles.js';
import { mountSpecs } from './specs.js';
import { CERT_QUESTION_BANKS } from './certification-exams.js';

export const PASS_PERCENT = 70;
const LESSON_POINTS = 20;
const UNIT_EXAM_POINTS = 60;
const UNIT_EXAM_SIZE = 10;
const FINAL_EXAM_SIZE = 20;
const ID_RE = /^[a-z0-9][a-z0-9_-]{1,60}$/;
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strList = (v, max, n) => (Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, n) : []);

function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = randomInt(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

// ---------- validation / normalisation of admin-written content ----------
export function cleanQuestion(q) {
  if (!q || typeof q !== 'object') return null;
  const type = ['mcq', 'tf', 'order'].includes(q.type) ? q.type : 'mcq';
  const text = str(q.q, 600);
  const options = strList(q.options, 300, 8);
  if (!text || options.length < 2) return null;
  if (type === 'tf' && options.length !== 2) return null;
  let answer = q.answer;
  if (type === 'order') answer = options.map((_, i) => i); // options are stored in the correct order
  else if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return null;
  return { type, q: text, options, answer, why: str(q.why, 600) };
}

export function cleanLesson(l, trackId, keepIncompleteExercises = false) {
  const quiz = (Array.isArray(l.quiz) ? l.quiz : []).map(cleanQuestion).filter(Boolean).slice(0, 40);
  const sections = (Array.isArray(l.sections) ? l.sections : []).slice(0, 30).map((s) => ({
    title: str(s?.title, 160),
    body: strList(s?.body, 3000, 20),
    example: str(s?.example, 3000),
    code: str(s?.code, 3000),
    note: str(s?.note, 1000),
    image: /^https:\/\//.test(String(s?.image || '')) ? String(s.image).slice(0, 500) : '',
    imageCaption: str(s?.imageCaption, 200),
    video: /^https:\/\/(www\.)?(youtube\.com\/embed\/|player\.vimeo\.com\/video\/)/.test(String(s?.video || '')) ? String(s.video).slice(0, 300) : '',
    table: s?.table && Array.isArray(s.table.head) && Array.isArray(s.table.rows)
      ? { head: strList(s.table.head, 80, 6), rows: s.table.rows.slice(0, 20).map((r) => strList(r, 200, 6)) } : undefined,
  })).filter((s) => s.title || s.body.length);
  const act = l.activity && typeof l.activity === 'object' ? l.activity : null;
  let activity;
  if (act && ['match', 'order', 'sort'].includes(act.type)) {
    if (act.type === 'match') {
      const pairs = (Array.isArray(act.pairs) ? act.pairs : []).map((p) => ({ left: str(p?.left, 120), right: str(p?.right, 200) })).filter((p) => p.left && p.right).slice(0, 8);
      if (pairs.length >= 3) activity = { type: 'match', title: str(act.title, 120), pairs };
    } else if (act.type === 'order') {
      const items = strList(act.items, 200, 10);
      if (items.length >= 3) activity = { type: 'order', title: str(act.title, 120), items };
    } else {
      const buckets = (Array.isArray(act.buckets) ? act.buckets : []).map((b) => ({ name: str(b?.name, 80), items: strList(b?.items, 120, 6) })).filter((b) => b.name && b.items.length).slice(0, 4);
      if (buckets.length >= 2) activity = { type: 'sort', title: str(act.title, 120), buckets };
    }
  }
  const lb = l.lab && typeof l.lab === 'object' ? l.lab : null;
  let lab;
  if (lb) {
    const steps = (Array.isArray(lb.steps) ? lb.steps : []).map(cleanQuestion).filter(Boolean).filter((s) => s.type !== 'order').slice(0, 10);
    if (steps.length >= 2) lab = { title: str(lb.title, 160), scenario: str(lb.scenario, 2000), steps };
  }
  // code exercises: the learner's code runs in their own browser and its printed output is compared with `expected`
  const exercises = (Array.isArray(l.exercises) ? l.exercises : []).map((x) => {
    const web = x?.kind === 'web';
    const base = { kind: web ? 'web' : 'py', title: str(x?.title, 120), task: str(x?.task, 800), hint: str(x?.hint, 800) };
    if (!web) {
      // a hint that is just the full solution is not a hint: it is shown only as the last step of the hint ladder
      const solution = typeof x?.solution === 'string' ? x.solution.trim().slice(0, 2500) : '';
      if (solution && base.hint.trim() === solution) base.hint = '';
      base.hints = strList(x?.hints, 400, 3);
      base.solution = solution;
    }
    if (!web) return { ...base, starter: typeof x?.starter === 'string' ? x.starter.slice(0, 3000) : '', expected: typeof x?.expected === 'string' ? x.expected.trim().slice(0, 1000) : '' };
    // web exercises are checked in the learner's sandboxed preview against these declarative checks (see src/lib/webcheck.js)
    const checks = (Array.isArray(x.checks) ? x.checks : []).map((c) => {
      if (!c || typeof c.sel !== 'string' || !c.sel || !str(c.msg, 160)) return null;
      const o = { sel: c.sel.slice(0, 120), msg: str(c.msg, 160) };
      if (Number.isInteger(c.count) && c.count >= 0 && c.count <= 50) o.count = c.count;
      if (typeof c.text === 'string') o.text = c.text.slice(0, 200);
      if (typeof c.click === 'string') o.click = c.click.slice(0, 120);
      for (const k of ['css', 'attr']) if (c[k] && typeof c[k] === 'object') o[k] = Object.fromEntries(Object.entries(c[k]).slice(0, 6).map(([a, b]) => [String(a).slice(0, 40), String(b).slice(0, 120)]));
      return o;
    }).filter(Boolean).slice(0, 10);
    return { ...base, starter: typeof x?.starter === 'string' ? x.starter.slice(0, 6000) : '', expected: '', checks };
  }).filter((x) => keepIncompleteExercises || (x.title && x.task && (x.kind === 'web' ? x.checks.length : x.expected))).slice(0, 20);
  return {
    id: l.id, trackId, title: str(l.title, 160), minutes: Math.min(Math.max(Number(l.minutes) || 10, 1), 240),
    level: ['specialist', 'beginner', 'intermediate', 'advanced', 'expert', 'master'].includes(l.level) ? l.level : 'beginner',
    intro: str(l.intro, 3000), goals: strList(l.goals, 240, 8), prereqs: strList(l.prereqs, 200, 6),
    labPremium: Boolean(l.labPremium), contentPremium: Boolean(l.contentPremium || l.level === 'advanced' || l.labPremium),
    sections, terms: (Array.isArray(l.terms) ? l.terms : []).map((t) => ({ term: str(t?.term, 80), def: str(t?.def, 400) })).filter((t) => t.term && t.def).slice(0, 20),
    summary: strList(l.summary, 400, 10),
    cards: (Array.isArray(l.cards) ? l.cards : []).map((c) => ({ front: str(c?.front, 200), back: str(c?.back, 400) })).filter((c) => c.front && c.back).slice(0, 20),
    activity, lab, exercises, quiz,
  };
}

// A lesson may only be published when it holds real teaching material.
export function lessonProblems(l) {
  const p = [];
  if (!l.title) p.push('title');
  if (!l.intro || l.intro.length < 40) p.push('intro');
  if (l.goals.length < 2) p.push('goals(2+)');
  if (l.sections.length < 2) p.push('sections(2+)');
  if (l.sections.reduce((n, s) => n + s.body.join(' ').length, 0) < 4000) p.push('content(4000+ chars)');
  if (l.summary.length < 2) p.push('summary(2+)');
  if (l.quiz.length < 8) p.push('quiz(8+)');
  if ((l.exercises || []).length < 3) p.push('exercises(3+)');
  return p;
}

export function cleanTrack(t) {
  const units = (Array.isArray(t.units) ? t.units : []).slice(0, 30).map((u) => ({
    id: ID_RE.test(String(u?.id)) ? u.id : null, title: str(u?.title, 160),
    lessons: (Array.isArray(u?.lessons) ? u.lessons : []).filter((x) => ID_RE.test(String(x))).slice(0, 40),
  })).filter((u) => u.id && u.title);
  return {
    id: t.id, title: str(t.title, 160), description: str(t.description, 2000), icon: str(t.icon, 8) || '📘',
    level: ['specialist', 'beginner', 'intermediate', 'advanced', 'expert', 'master'].includes(t.level) ? t.level : 'beginner',
    category: str(t.category, 40) || 'general', goals: strList(t.goals, 240, 10), skills: strList(t.skills, 80, 15),
    requirements: str(t.requirements, 400), points: Math.min(Math.max(Number(t.points) || 100, 0), 1000),
    visual: { layout: ['board', 'grid', 'timeline'].includes(t.visual?.layout) ? t.visual.layout : 'board', theme: ['cyber', 'blueprint', 'minimal'].includes(t.visual?.theme) ? t.visual.theme : 'cyber', accent: ['cyan', 'blue', 'violet', 'amber'].includes(t.visual?.accent) ? t.visual.accent : 'cyan' },
    units,
  };
}

export function mountLearn(app, { db, auth, adminOnly, wrap, credit, safeJson, identify, timing, planOf, entitlements }) {
  // Anti-farming limits. Relaxed automatically inside the node test runner (so unrelated suites stay fast); the
  // security tests pass `timing` explicitly to exercise the real rules.
  const relaxed = process.env.LEARN_TIMING === 'off' || (process.env.NODE_TEST_CONTEXT && process.env.LEARN_TIMING !== 'strict');
  const T = {
    lessonReadFactor: 0.2, lessonReadFloor: 45, lessonReadCap: 240, examSecondsPerQuestion: 4,
    lessonFailCooldown: 60, examFailCooldown: 600, examDailyAttempts: 5, lessonTtl: 3 * 3600, examTtl: 45 * 60,
    ...(relaxed ? { lessonReadFloor: 0, lessonReadFactor: 0, examSecondsPerQuestion: 0, lessonFailCooldown: 0, examFailCooldown: 0, examDailyAttempts: 1000 } : {}),
    ...(timing || {}),
  };
  const nowIso = () => new Date().toISOString();
  const plus = (sec) => new Date(Date.now() + sec * 1000).toISOString();
  // A session is the server's record of exactly which questions one learner was shown. It can be used once, and only
  // after a minimum time has passed, so answers cannot be read off one response and replayed in the next.
  const openSession = async (userId, scope, qids, ttl, readSec) => {
    const open = (await db.query('SELECT id FROM exam_sessions WHERE user_id = $1 AND scope = $2 AND used = 0 AND expires_at > $3 ORDER BY issued_at DESC LIMIT 1', [userId, scope, nowIso()])).rows[0];
    if (open && (scope.startsWith('lesson:') || scope.startsWith('lab:'))) return open.id; // reloading a lesson page keeps the same session (and its clock)
    const id = randomBytes(16).toString('hex');
    await db.query('INSERT INTO exam_sessions (id, user_id, scope, qids, issued_at, ready_at, expires_at, used) VALUES ($1,$2,$3,$4,$5,$6,$7,0)',
      [id, userId, scope, JSON.stringify(qids), nowIso(), plus(readSec), plus(ttl)]);
    return id;
  };
  // a lab opens only if the user is under the concurrent-lab limit of their plan; reopening the same lab is free
  const LAB_SESSION_MS = 30 * 60 * 1000;
  const endStaleLabs = (userId) => db.query("UPDATE lab_sessions SET ended_at = $2, status = 'expired' WHERE user_id = $1 AND ended_at IS NULL AND expires_at <= $2", [userId, nowIso()]);
  const claimLabSlot = (userId, lessonId) => {
    if (!entitlements) return Promise.resolve({ ok: true });
    return entitlements.withLock(`lab-slot:${userId}`, () => claimLabSlotOnce(userId, lessonId));
  };
  const claimLabSlotOnce = async (userId, lessonId) => {
    await endStaleLabs(userId);
    const key = `lab:${lessonId}`;
    const mine = (await db.query('SELECT id FROM lab_sessions WHERE user_id = $1 AND lab_key = $2 AND ended_at IS NULL AND expires_at > $3', [userId, key, nowIso()])).rows[0];
    if (mine) return { ok: true };
    const st = await entitlements.state(userId, 'labs.concurrent');
    if (!st.allowed) return { ok: false, reason: 'concurrency_limit', limit: st.value, active: st.used };
    await db.query('INSERT INTO lab_sessions (user_id, lab_key, started_at, expires_at, status) VALUES ($1,$2,$3,$4,\'active\')', [userId, key, nowIso(), new Date(Date.now() + LAB_SESSION_MS).toISOString()]);
    return { ok: true };
  };
  const takeSession = async (userId, scope, id) => {
    const row = typeof id === 'string' && /^[0-9a-f]{32}$/.test(id) ? (await db.query('SELECT id, user_id, scope, qids, issued_at, ready_at, expires_at, used FROM exam_sessions WHERE id = $1', [id])).rows[0] : null;
    if (!row || row.user_id !== userId || row.scope !== scope) return { status: 400, error: 'invalid_session' };
    if (row.used) return { status: 409, error: 'session_used' };
    if (row.expires_at <= nowIso()) return { status: 410, error: 'session_expired' };
    if (row.ready_at > nowIso()) return { status: 429, error: 'too_fast', retryAfter: Math.ceil((Date.parse(row.ready_at) - Date.now()) / 1000) };
    const took = await db.query('UPDATE exam_sessions SET used = 1 WHERE id = $1 AND used = 0 RETURNING id', [id]);
    if (!took.rows.length) return { status: 409, error: 'session_used' };
    return { qids: safeJson(row.qids, []), seconds: Math.max(0, Math.round((Date.now() - Date.parse(row.issued_at)) / 1000)) };
  };
  // after a failed attempt the learner waits; exams are also capped per day
  const attemptGate = async (req, scope, cooldown, daily) => {
    if (req.user.role === 'admin') return null;
    const last = (await db.query('SELECT at, passed FROM learn_attempts WHERE user_id = $1 AND scope = $2 ORDER BY at DESC LIMIT 1', [req.user.id, scope])).rows[0];
    if (last && !last.passed && cooldown > 0) {
      const wait = Math.ceil((Date.parse(last.at) + cooldown * 1000 - Date.now()) / 1000);
      if (wait > 0) return { status: 429, error: 'cooldown', retryAfter: wait };
    }
    if (daily) {
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const n = Number((await db.query('SELECT COUNT(*) AS n FROM learn_attempts WHERE user_id = $1 AND scope = $2 AND at > $3', [req.user.id, scope, since])).rows[0].n);
      if (n >= daily) return { status: 429, error: 'daily_limit', retryAfter: 3600 };
    }
    return null;
  };
  const loadTracks = async (all) => {
    const { rows } = await db.query(`SELECT id, sort, published, data FROM learn_tracks ${all ? '' : 'WHERE published = 1'} ORDER BY sort, id`);
    return rows.map((r) => ({ ...safeJson(r.data, {}), id: r.id, sort: r.sort, published: Boolean(r.published) }));
  };
  const loadLessons = async (trackId, all) => {
    const { rows } = await db.query(`SELECT id, published, data FROM learn_lessons WHERE track_id = $1 ${all ? '' : 'AND published = 1'}`, [trackId]);
    return rows.map((r) => ({ ...safeJson(r.data, {}), id: r.id, published: Boolean(r.published) }));
  };
  // the ordered list of published lessons of a track, grouped by unit
  const outline = async (track, all = false) => {
    const lessons = await loadLessons(track.id, all);
    const byId = new Map(lessons.map((l) => [l.id, l]));
    const units = track.units.map((u) => ({ ...u, lessons: u.lessons.map((id) => byId.get(id)).filter(Boolean) })).filter((u) => u.lessons.length);
    return { units, byId };
  };
  const progressOf = async (userId) => {
    const lp = (await db.query('SELECT * FROM learn_progress WHERE user_id = $1', [userId])).rows;
    const ex = (await db.query('SELECT * FROM learn_exams WHERE user_id = $1', [userId])).rows;
    return {
      lessons: Object.fromEntries(lp.map((r) => [r.lesson_id, { best: r.best, done: Boolean(r.passed), seconds: r.seconds, lab: Boolean(r.lab_done), at: r.completed_at }])),
      exams: Object.fromEntries(ex.map((r) => [r.scope, { best: r.best, passed: Boolean(r.passed), attempts: r.attempts, at: r.passed_at, certNo: r.cert_no }])),
    };
  };
  // which lessons / exams a learner may open now
  const gate = (units, prog, trackId) => {
    const open = new Set(); const unitState = {};
    let prevAllDone = true;
    for (const u of units) {
      const done = u.lessons.map((l) => Boolean(prog.lessons[l.id]?.done));
      let chain = prevAllDone;
      for (let i = 0; i < u.lessons.length; i++) { if (chain) open.add(u.lessons[i].id); chain = chain && done[i]; }
      const all = done.every(Boolean);
      const needsExam = u.lessons.length >= 2;
      const examPassed = !needsExam || Boolean(prog.exams[`unit:${trackId}:${u.id}`]?.passed);
      unitState[u.id] = { lessonsDone: all, examOpen: all && needsExam, examPassed: all && examPassed };
      prevAllDone = all && examPassed;
    }
    return { open, unitState, finalOpen: units.length > 0 && prevAllDone };
  };

  const premiumAccess = async (userId) => (entitlements ? (await entitlements.state(userId, 'roadmap.premium_lessons')).allowed : false);
  const labPremiumAccess = async (userId) => (entitlements ? (await entitlements.state(userId, 'labs.premium')).allowed : false);
  // Never send lab answer keys to the browser. The client receives shuffled options with original indexes;
  // only the server grades the submitted choices.
  // Python exercises: the expected output and the full solution stay on the server (see /check and /solution below).
  const publicExercise = (x) => {
    if (!x || typeof x !== 'object' || x.kind === 'web') return x;
    const { expected, solution, ...rest } = x;
    return { ...rest, hasSolution: Boolean(solution) };
  };
  const publicLesson = (l, hasPremium, labAccess = false) => ({ ...l, exercises: Array.isArray(l.exercises) ? l.exercises.map(publicExercise) : l.exercises, ...(l.contentPremium && !hasPremium ? { intro: 'هذا شرح متقدم ضمن المحتوى المميز. تظهر أهداف الدرس وملخصه، ويتطلب الشرح التفصيلي اشتراكاً مدفوعاً.', sections: [], terms: [], cards: [], summary: ['الملخص التفصيلي متاح ضمن الاشتراك المميز.'], activity: undefined, exercises: undefined } : {}), quiz: undefined, quizCount: l.quiz.length, lab: l.lab && (!l.labPremium || labAccess) ? { title: l.lab.title, scenario: l.lab.scenario, steps: l.lab.steps.map((s, n) => ({ id: `${l.id}:lab:${n}`, q: s.q, options: shuffle(s.options.map((t, i) => ({ i, t }))) })) } : undefined, contentLocked: Boolean(l.contentPremium && !hasPremium), labLocked: Boolean(l.lab && l.labPremium && !labAccess), labRequiredPlan: l.labPremium ? 'elite' : null, requiredPlan: l.contentPremium ? 'basic' : (l.labPremium ? 'elite' : null) });
  // questions for the client never carry the answer; options are shuffled with their original index
  const serveQuestions = (qs) => qs.map((q) => ({
    id: q.id, type: q.type, q: q.q,
    options: shuffle(q.options.map((t, i) => ({ i, t }))),
  }));
  const grade = (q, given) => {
    if (q.type === 'order') return Array.isArray(given) && given.length === q.options.length && given.every((v, i) => v === i);
    return Number.isInteger(given) && given === q.answer;
  };

  mountSpecs(app, { db, auth, adminOnly, wrap, safeJson, identify, loadTracks, outline, progressOf, entitlements });

  // ---- learner endpoints ----
  app.get('/api/learn/tracks', auth, wrap(async (req, res) => {
    const tracks = await loadTracks(false);
    const prog = await progressOf(req.user.id);
    const out = [];
    for (const t of tracks) {
      const { units } = await outline(t);
      const total = units.reduce((n, u) => n + u.lessons.length, 0);
      if (!total) continue;
      const done = units.flatMap((u) => u.lessons).filter((l) => prog.lessons[l.id]?.done).length;
      out.push({ id: t.id, title: t.title, description: t.description, icon: t.icon, level: t.level, category: t.category,
        units: units.length, lessons: total, minutes: units.flatMap((u) => u.lessons).reduce((n, l) => n + (l.minutes || 0), 0),
        done, certified: Boolean(prog.exams[`final:${t.id}`]?.passed), points: t.points });
    }
    res.json({ tracks: out });
  }));

  app.get('/api/learn/tracks/:id', auth, wrap(async (req, res) => {
    const row = (await db.query('SELECT id, published, data FROM learn_tracks WHERE id = $1', [req.params.id])).rows[0];
    if (!row || (!row.published && req.user.role !== 'admin')) return res.status(404).json({ error: 'not_found' });
    const track = { ...safeJson(row.data, {}), id: row.id };
    const { units } = await outline(track);
    const prog = await progressOf(req.user.id);
    const hasPremium = await premiumAccess(req.user.id);
    const g = gate(units, prog, track.id);
    res.json({
      track: { ...track, units: undefined },
      units: units.map((u) => ({ id: u.id, title: u.title, state: g.unitState[u.id], exam: prog.exams[`unit:${track.id}:${u.id}`] || null,
        lessons: u.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, level: l.level, quiz: l.quiz.length, hasLab: Boolean(l.lab), hasExercises: Boolean(l.exercises?.length), labPremium: Boolean(l.labPremium), labLocked: Boolean(l.labPremium && !hasPremium), contentPremium: Boolean(l.contentPremium), contentLocked: Boolean(l.contentPremium && !hasPremium),
          unlocked: g.open.has(l.id), progress: prog.lessons[l.id] || null })) })),
      final: { open: g.finalOpen, ...(prog.exams[`final:${track.id}`] || {}) },
      passPercent: PASS_PERCENT,
    });
  }));

  app.get('/api/learn/lessons/:id', auth, wrap(async (req, res) => {
    const row = (await db.query('SELECT id, track_id, published, data FROM learn_lessons WHERE id = $1', [req.params.id])).rows[0];
    if (!row || (!row.published && req.user.role !== 'admin')) return res.status(404).json({ error: 'not_found' });
    const lesson = { ...safeJson(row.data, {}), id: row.id };
    const trow = (await db.query('SELECT id, data FROM learn_tracks WHERE id = $1', [row.track_id])).rows[0];
    const track = { ...safeJson(trow?.data, {}), id: row.track_id };
    const { units } = await outline(track);
    const prog = await progressOf(req.user.id);
    const g = gate(units, prog, track.id);
    if (req.user.role !== 'admin' && !g.open.has(lesson.id)) return res.status(403).json({ error: 'locked' });
    await db.query(`INSERT INTO learn_progress (user_id, lesson_id, started_at) VALUES ($1,$2,$3) ON CONFLICT (user_id, lesson_id) DO NOTHING`, [req.user.id, lesson.id, new Date().toISOString()]);
    const hasPremium = await premiumAccess(req.user.id);
    const flat = units.flatMap((u) => u.lessons.map((l) => l.id));
    const i = flat.indexOf(lesson.id);
    const gateErr = await attemptGate(req, `lesson:${lesson.id}`, T.lessonFailCooldown, 0);
    const seen = (await db.query('SELECT COUNT(*) AS n FROM learn_attempts WHERE user_id = $1 AND scope = $2', [req.user.id, `lesson:${lesson.id}`])).rows[0].n;
    const readSec = Number(seen) > 0 ? 0 : Math.min(Math.max((lesson.minutes || 10) * 60 * T.lessonReadFactor, T.lessonReadFloor), T.lessonReadCap);
    const sessionId = await openSession(req.user.id, `lesson:${lesson.id}`, lesson.quiz.map((_, n) => `${lesson.id}:${n}`), T.lessonTtl, T.lessonReadFloor || T.lessonReadFactor ? readSec : 0);
    const labAccess = await labPremiumAccess(req.user.id);
    const canUseLab = Boolean(lesson.lab && (!lesson.labPremium || labAccess));
    const labLocked = Boolean(lesson.lab && lesson.labPremium && !labAccess);
    let labBlocked = null;
    let labSlot = { ok: true };
    if (canUseLab) labSlot = await claimLabSlot(req.user.id, lesson.id);
    if (canUseLab && !labSlot.ok) labBlocked = labSlot.reason;
    const labSessionId = canUseLab && labSlot.ok ? await openSession(req.user.id, `lab:${lesson.id}`, lesson.lab.steps.map((_, n) => `${lesson.id}:lab:${n}`), T.lessonTtl, Math.min(60, lesson.lab.steps.length * T.examSecondsPerQuestion)) : null;
    const pub = publicLesson(lesson, hasPremium, labAccess);
    pub.labLocked = labLocked;
    pub.exercises = await exercisesWithState(req.user.id, lesson, pub);
    res.json({
      sessionId, labSessionId, labBlocked, retryAfter: gateErr?.retryAfter || 0,
      lesson: pub, questions: serveQuestions(lesson.quiz.map((q, n) => ({ ...q, id: `${lesson.id}:${n}` }))),
      next: i >= 0 && i < flat.length - 1 ? flat[i + 1] : null, trackTitle: track.title, passPercent: PASS_PERCENT,
    });
  }));

  // Python exercises: the output is compared here, and the solution is released only after two real attempts.
  const normOut = (s) => String(s).replace(/\r/g, '').trim().split('\n').map((l) => l.trimEnd()).join('\n');
  const EXERCISE_TRY_CAP = 200;
  const exerciseCtx = async (user, lessonId, n) => {
    const row = (await db.query('SELECT id, track_id, published, data FROM learn_lessons WHERE id = $1', [lessonId])).rows[0];
    if (!row || !row.published) return { error: 404 };
    const lesson = { ...safeJson(row.data, {}), id: row.id };
    const item = Number.isInteger(n) && Array.isArray(lesson.exercises) ? lesson.exercises[n] : null;
    if (!item || item.kind === 'web') return { error: 404 };
    const trow = (await db.query('SELECT data FROM learn_tracks WHERE id = $1', [row.track_id])).rows[0];
    const { units } = await outline({ ...safeJson(trow?.data, {}), id: row.track_id });
    const prog = await progressOf(user.id);
    if (user.role !== 'admin' && !gate(units, prog, row.track_id).open.has(lesson.id)) return { error: 403 };
    return { lesson, item, scope: `ex:${lesson.id}:${n}` };
  };
  const exerciseTries = async (userId, scope) => {
    const rows = (await db.query('SELECT passed FROM learn_attempts WHERE user_id = $1 AND scope = $2', [userId, scope])).rows;
    return { tries: rows.length, done: rows.some((r) => Number(r.passed) === 1) };
  };
  const exercisesWithState = async (userId, lesson, pub) => Promise.all((pub.exercises || []).map(async (x, n) => (
    x && x.kind !== 'web' ? { ...x, ...(await exerciseTries(userId, `ex:${lesson.id}:${n}`)) } : x)));
  app.post('/api/learn/lessons/:id/exercises/:n/check', auth, wrap(async (req, res) => {
    const c = await exerciseCtx(req.user, String(req.params.id), Number(req.params.n));
    if (c.error) return res.status(c.error).json({ error: c.error === 403 ? 'locked' : 'not_found' });
    const before = await exerciseTries(req.user.id, c.scope);
    if (before.tries >= EXERCISE_TRY_CAP) return res.status(429).json({ error: 'too_many_attempts' });
    const out = typeof req.body?.out === 'string' ? req.body.out.slice(0, 20000) : '';
    const ok = normOut(out) === normOut(String(c.item.expected || ''));
    await db.query('INSERT INTO learn_attempts (user_id, scope, score, passed, at) VALUES ($1,$2,$3,$4,$5)', [req.user.id, c.scope, ok ? 100 : 0, ok ? 1 : 0, new Date().toISOString()]);
    res.json({ ok, ...(await exerciseTries(req.user.id, c.scope)) });
  }));
  app.post('/api/learn/lessons/:id/exercises/:n/solution', auth, wrap(async (req, res) => {
    const c = await exerciseCtx(req.user, String(req.params.id), Number(req.params.n));
    if (c.error) return res.status(c.error).json({ error: c.error === 403 ? 'locked' : 'not_found' });
    if (!c.item.solution) return res.status(404).json({ error: 'no_solution' });
    const st = await exerciseTries(req.user.id, c.scope);
    if (!st.done && st.tries < 2) return res.status(403).json({ error: 'solution_locked', tries: st.tries });
    res.json({ solution: String(c.item.solution) });
  }));

  // Practical labs are graded server-side; client-side completion flags are never trusted.
  // the user's open lab sessions and their limit; ending one frees a slot (rows are kept for audit)
  app.get('/api/labs/sessions', auth, wrap(async (req, res) => {
    await endStaleLabs(req.user.id);
    const rows = (await db.query('SELECT lab_key, started_at, expires_at FROM lab_sessions WHERE user_id = $1 AND ended_at IS NULL AND expires_at > $2 ORDER BY started_at', [req.user.id, nowIso()])).rows;
    const st = entitlements ? await entitlements.state(req.user.id, 'labs.concurrent') : { value: 0 };
    res.json({ sessions: rows, limit: st.value, active: rows.length });
  }));
  app.delete('/api/labs/sessions/:lessonId', auth, wrap(async (req, res) => {
    const r = await db.query("UPDATE lab_sessions SET ended_at = $3, status = 'ended' WHERE user_id = $1 AND lab_key = $2 AND ended_at IS NULL", [req.user.id, `lab:${req.params.lessonId}`, nowIso()]);
    res.json({ ok: true, ended: r.rowCount ?? 0 });
  }));
  app.post('/api/learn/lessons/:id/lab/submit', auth, wrap(async (req, res) => {
    const row = (await db.query('SELECT id, track_id, published, data FROM learn_lessons WHERE id = $1', [req.params.id])).rows[0];
    if (!row || !row.published) return res.status(404).json({ error: 'not_found' });
    const lesson = { ...safeJson(row.data, {}), id: row.id };
    if (!lesson.lab) return res.status(404).json({ error: 'lab_not_found' });
    const trow = (await db.query('SELECT data FROM learn_tracks WHERE id = $1', [row.track_id])).rows[0];
    const { units } = await outline({ ...safeJson(trow?.data, {}), id: row.track_id });
    const prog = await progressOf(req.user.id);
    if (!gate(units, prog, row.track_id).open.has(lesson.id)) return res.status(403).json({ error: 'locked' });
    if (lesson.labPremium && !(await labPremiumAccess(req.user.id))) return res.status(403).json({ error: 'plan_required' });
    const blocked = await attemptGate(req, `lab:${lesson.id}`, T.lessonFailCooldown, 0);
    if (blocked) return res.status(blocked.status).json({ error: blocked.error, retryAfter: blocked.retryAfter });
    const sess = await takeSession(req.user.id, `lab:${lesson.id}`, req.body?.sessionId);
    if (sess.error) return res.status(sess.status).json({ error: sess.error, retryAfter: sess.retryAfter });
    const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const steps = sess.qids.map((id) => {
      const m = /^(.+):lab:(\d+)$/.exec(id);
      return m && m[1] === lesson.id ? lesson.lab.steps[Number(m[2])] : null;
    });
    if (!steps.length || steps.some((s) => !s)) return res.status(400).json({ error: 'invalid_session' });
    const detail = steps.map((s, i) => ({ q: s.q, ok: Number.isInteger(answers[sess.qids[i]]) && answers[sess.qids[i]] === s.answer, why: s.why }));
    const score = Math.round(detail.filter((x) => x.ok).length / detail.length * 100);
    const passed = score >= PASS_PERCENT;
    const now = new Date().toISOString();
    await db.query('INSERT INTO learn_attempts (user_id, scope, score, passed, at) VALUES ($1,$2,$3,$4,$5)', [req.user.id, `lab:${lesson.id}`, score, passed ? 1 : 0, now]);
    if (passed) {
      await db.query('UPDATE learn_progress SET lab_done = 1 WHERE user_id = $1 AND lesson_id = $2', [req.user.id, lesson.id]);
      await db.query("UPDATE lab_sessions SET ended_at = $2, status = 'completed' WHERE user_id = $1 AND lab_key = $3 AND ended_at IS NULL", [req.user.id, now, `lab:${lesson.id}`]);
    }
    res.json({ score, passed, passPercent: PASS_PERCENT, detail });
  }));

  // grade a lesson quiz; passing completes the lesson and pays once
  app.post('/api/learn/lessons/:id/submit', auth, wrap(async (req, res) => {
    const row = (await db.query('SELECT id, track_id, published, data FROM learn_lessons WHERE id = $1', [req.params.id])).rows[0];
    if (!row || !row.published) return res.status(404).json({ error: 'not_found' });
    const lesson = { ...safeJson(row.data, {}), id: row.id };
    const trow = (await db.query('SELECT data FROM learn_tracks WHERE id = $1', [row.track_id])).rows[0];
    const { units } = await outline({ ...safeJson(trow?.data, {}), id: row.track_id });
    const prog = await progressOf(req.user.id);
    if (!gate(units, prog, row.track_id).open.has(lesson.id)) return res.status(403).json({ error: 'locked' });
    const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const blocked = await attemptGate(req, `lesson:${lesson.id}`, T.lessonFailCooldown, 0);
    if (blocked) return res.status(blocked.status).json({ error: blocked.error, retryAfter: blocked.retryAfter });
    const sess = await takeSession(req.user.id, `lesson:${lesson.id}`, req.body?.sessionId);
    if (sess.error) return res.status(sess.status).json({ error: sess.error, retryAfter: sess.retryAfter });
    const results = lesson.quiz.map((q, n) => ({ q, id: `${lesson.id}:${n}`, ok: grade(q, answers[`${lesson.id}:${n}`]) }));
    const score = Math.round((results.filter((d) => d.ok).length / Math.max(results.length, 1)) * 100);
    const passed = score >= PASS_PERCENT;
    // correct answers are shown only after a pass; a failed attempt gets the explanation but not the answer key
    const detail = results.map(({ q, id, ok }) => ({ id, ok, why: q.why, q: q.q, ...(passed ? { correct: q.type === 'order' ? q.options : q.options[q.answer] } : {}) }));
    const seconds = Math.min(sess.seconds, 3600);
    const now = new Date().toISOString();
    const prev = prog.lessons[lesson.id];
    await db.query(
      `INSERT INTO learn_progress (user_id, lesson_id, best, passed, seconds, lab_done, started_at, completed_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET best = GREATEST(learn_progress.best, EXCLUDED.best), passed = GREATEST(learn_progress.passed, EXCLUDED.passed),
         seconds = learn_progress.seconds + EXCLUDED.seconds, lab_done = GREATEST(learn_progress.lab_done, EXCLUDED.lab_done),
         completed_at = COALESCE(learn_progress.completed_at, EXCLUDED.completed_at)`,
      [req.user.id, lesson.id, score, passed ? 1 : 0, seconds, prev?.lab ? 1 : 0, now, passed ? now : null]);
    await db.query('INSERT INTO learn_attempts (user_id, scope, score, passed, at) VALUES ($1,$2,$3,$4,$5)', [req.user.id, `lesson:${lesson.id}`, score, passed ? 1 : 0, now]);
    let reward = 0; let points;
    if (passed && !prev?.done) {
      try { await db.query('INSERT INTO rewards_once (user_id, ref) VALUES ($1,$2)', [req.user.id, `learn:lesson:${lesson.id}`]); reward = LESSON_POINTS; } catch { /* already paid */ }
      if (reward) points = await credit(req.user.id, reward, `lesson ${lesson.id}`);
    }
    res.json({ score, passed, passPercent: PASS_PERCENT, detail, reward, points });
  }));

  // ---- exams: random questions drawn from the lessons' banks ----
  async function examContext(req, scope) {
    const [kind, tid, uid] = scope.split(':');
    const trow = (await db.query('SELECT id, data FROM learn_tracks WHERE id = $1 AND published = 1', [tid || ''])).rows[0];
    if (!trow || !['unit', 'final'].includes(kind)) return { error: 404 };
    const t = { ...safeJson(trow.data, {}), id: trow.id };
    const { units } = await outline(t);
    const track = { t, units };
    let pool; let size;
    if (kind === 'unit') {
      const unit = units.find((x) => x.id === uid);
      if (!unit) return { error: 404 };
      pool = unit.lessons; size = UNIT_EXAM_SIZE;
    } else { pool = units.flatMap((u) => u.lessons); size = FINAL_EXAM_SIZE; }
    const prog = await progressOf(req.user.id);
    const g = gate(track.units, prog, tid);
    const ok = kind === 'unit' ? g.unitState[uid].examOpen : g.finalOpen;
    if (!ok) return { error: 403 };
    const bank = pool.flatMap((l) => l.quiz.map((q, n) => ({ ...q, id: `${l.id}:${n}` })));
    return { track, bank, size, kind, ref: kind === 'unit' ? `${tid}:${uid}` : tid, prog };
  }

  app.get('/api/learn/exams/:scope', auth, wrap(async (req, res) => {
    const c = await examContext(req, req.params.scope);
    if (c.error) return res.status(c.error).json({ error: c.error === 403 ? 'locked' : 'not_found' });
    const scopeKey = `${c.kind}:${c.ref}`;
    const blocked = await attemptGate(req, scopeKey, T.examFailCooldown, T.examDailyAttempts);
    if (blocked) return res.status(blocked.status).json({ error: blocked.error, retryAfter: blocked.retryAfter });
    const picked = shuffle(c.bank).slice(0, c.size);
    const sessionId = await openSession(req.user.id, scopeKey, picked.map((q) => q.id), T.examTtl, picked.length * T.examSecondsPerQuestion);
    res.json({ sessionId, questions: serveQuestions(picked), passPercent: PASS_PERCENT, total: picked.length, expiresInSec: T.examTtl });
  }));

  app.post('/api/learn/exams/:scope', auth, wrap(async (req, res) => {
    const c = await examContext(req, req.params.scope);
    if (c.error) return res.status(c.error).json({ error: c.error === 403 ? 'locked' : 'not_found' });
    const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const scopeKey = `${c.kind}:${c.ref}`;
    const blocked = await attemptGate(req, scopeKey, T.examFailCooldown, T.examDailyAttempts);
    if (blocked) return res.status(blocked.status).json({ error: blocked.error, retryAfter: blocked.retryAfter });
    const sess = await takeSession(req.user.id, scopeKey, req.body?.sessionId);
    if (sess.error) return res.status(sess.status).json({ error: sess.error, retryAfter: sess.retryAfter });
    // grade exactly the questions this session served; anything unanswered counts as wrong
    const byId = new Map(c.bank.map((q) => [q.id, q]));
    const served = sess.qids.map((id) => byId.get(id)).filter(Boolean);
    if (!served.length) return res.status(400).json({ error: 'invalid_session' });
    const graded = served.map((q) => ({ q, ok: grade(q, answers[q.id]) }));
    const passScore = Math.round((graded.filter((d) => d.ok).length / graded.length) * 100);
    const detail = graded.map(({ q, ok }) => ({ id: q.id, ok, why: q.why, q: q.q, ...(passScore >= PASS_PERCENT ? { correct: q.type === 'order' ? q.options : q.options[q.answer] } : {}) }));
    const score = Math.round((detail.filter((d) => d.ok).length / detail.length) * 100);
    const passed = score >= PASS_PERCENT;
    const scope = scopeKey;
    const was = c.prog.exams[scope]?.passed;
    const now = new Date().toISOString();
    let certNo = null; let certData = null;
    if (c.kind === 'final' && passed && !was) {
      const units = c.track.units;
      const lessonsN = units.reduce((n, u) => n + u.lessons.length, 0);
      certNo = `SAT-${now.slice(0, 4)}-${randomBytes(4).toString('hex').toUpperCase()}`;
      certData = JSON.stringify({ name: req.user.display_name || req.user.username, trackId: c.ref, title: c.track.t.title, level: c.track.t.level,
        minutes: units.flatMap((u) => u.lessons).reduce((n, l) => n + (l.minutes || 0), 0), lessons: lessonsN, completed: lessonsN, completion: 100, score, issuedAt: now });
    }
    await db.query(
      `INSERT INTO learn_exams (user_id, scope, best, passed, attempts, passed_at, cert_no, cert_data) VALUES ($1,$2,$3,$4,1,$5,$6,$7)
       ON CONFLICT (user_id, scope) DO UPDATE SET best = GREATEST(learn_exams.best, EXCLUDED.best), passed = GREATEST(learn_exams.passed, EXCLUDED.passed),
         attempts = learn_exams.attempts + 1, passed_at = COALESCE(learn_exams.passed_at, EXCLUDED.passed_at), cert_no = COALESCE(learn_exams.cert_no, EXCLUDED.cert_no),
         cert_data = COALESCE(learn_exams.cert_data, EXCLUDED.cert_data)`,
      [req.user.id, scope, score, passed ? 1 : 0, passed ? now : null, certNo, certData]);
    await db.query('INSERT INTO learn_attempts (user_id, scope, score, passed, at) VALUES ($1,$2,$3,$4,$5)', [req.user.id, scope, score, passed ? 1 : 0, now]);
    let reward = 0; let points;
    if (passed && !was) {
      const amount = c.kind === 'unit' ? UNIT_EXAM_POINTS : (c.track.t.points || 100);
      try { await db.query('INSERT INTO rewards_once (user_id, ref) VALUES ($1,$2)', [req.user.id, `learn:${scope}`]); reward = amount; } catch { /* already paid */ }
      if (reward) points = await credit(req.user.id, reward, `exam ${scope}`);
    }
    res.json({ score, passed, passPercent: PASS_PERCENT, detail, reward, points, certNo: certNo || c.prog.exams[scope]?.certNo || null });
  }));


  // ---- standalone practice exams: grading and certificate issuance are server-authoritative ----
  const practiceNames = {
    itf: "ITF+ (أساسيات تقنية المعلومات)", aplus: "CompTIA A+", networkplus: "Network+",
    securityplus: "Security+", cysa: "CySA+", ejpt: "eJPT", pentest: "PenTest+", oscp: "OSCP",
  };
  app.get('/api/practice-exams/:id', auth, wrap(async (req, res) => {
    const id = String(req.params.id || '');
    const bank = CERT_QUESTION_BANKS[id];
    if (!bank || !practiceNames[id]) return res.status(404).json({ error: 'not_found' });
    const scope = `practice:${id}`;
    const picked = shuffle(bank);
    const sessionId = await openSession(req.user.id, scope, picked.map((q) => q.id), 45 * 60, Math.min(60, picked.length * T.examSecondsPerQuestion));
    res.json({ sessionId, questions: picked.map((q) => ({ id: q.id, text: q.text, options: shuffle(q.options) })), total: picked.length, durationSec: 30 * 60, passPercent: 70 });
  }));
  app.post('/api/practice-exams/:id/submit', auth, wrap(async (req, res) => {
    const id = String(req.params.id || '');
    const bank = CERT_QUESTION_BANKS[id];
    if (!bank || !practiceNames[id]) return res.status(404).json({ error: 'not_found' });
    const scope = `practice:${id}`;
    // same attempt limits as the other exams, so the grader cannot be used to probe the bank
    const blocked = await attemptGate(req, scope, T.examFailCooldown, T.examDailyAttempts);
    if (blocked) return res.status(blocked.status).json({ error: blocked.error, retryAfter: blocked.retryAfter });
    const sess = await takeSession(req.user.id, scope, req.body?.sessionId);
    if (sess.error) return res.status(sess.status).json({ error: sess.error, retryAfter: sess.retryAfter });
    const byId = new Map(bank.map((q) => [q.id, q]));
    const served = sess.qids.map((qid) => byId.get(qid)).filter(Boolean);
    if (served.length !== bank.length) return res.status(400).json({ error: 'invalid_session' });
    const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const graded = served.map((q) => ({ q, ok: answers[q.id] === q.correctAnswer }));
    const correct = graded.filter((g) => g.ok).length;
    const score = Math.round(correct / served.length * 100);
    const passed = score >= 70;
    // the answer key and explanations are released only after a pass, never on a failed attempt
    const detail = graded.map(({ q, ok }) => ({ id: q.id, text: q.text, userAnswer: typeof answers[q.id] === 'string' ? answers[q.id] : '', ok,
      ...(passed ? { correctAnswer: q.correctAnswer, explanation: q.explanation } : {}) }));
    const now = new Date().toISOString();
    const previous = (await db.query('SELECT cert_no, cert_data, best FROM learn_exams WHERE user_id = $1 AND scope = $2', [req.user.id, scope])).rows[0];
    let certNo = previous?.cert_no || null;
    let certData = previous?.cert_data ? safeJson(previous.cert_data, {}) : null;
    if (passed && !certNo) {
      certNo = `SAT-${now.slice(0, 4)}-${randomBytes(4).toString('hex').toUpperCase()}`;
      certData = { kind: 'practice', name: req.user.display_name || req.user.username, title: practiceNames[id], level: 'beginner',
        minutes: 30, lessons: served.length, completed: served.length, completion: 100, score, correct, total: served.length, issuedAt: now };
    } else if (passed && certData && score > Number(certData.score || 0)) {
      certData = { ...certData, score, correct, total: served.length };
    }
    await db.query(
      `INSERT INTO learn_exams (user_id, scope, best, passed, attempts, passed_at, cert_no, cert_data)
       VALUES ($1,$2,$3,$4,1,$5,$6,$7)
       ON CONFLICT (user_id, scope) DO UPDATE SET best = GREATEST(learn_exams.best, EXCLUDED.best),
         passed = GREATEST(learn_exams.passed, EXCLUDED.passed), attempts = learn_exams.attempts + 1,
         passed_at = COALESCE(learn_exams.passed_at, EXCLUDED.passed_at),
         cert_no = COALESCE(learn_exams.cert_no, EXCLUDED.cert_no),
         cert_data = CASE WHEN learn_exams.cert_data IS NULL THEN EXCLUDED.cert_data ELSE learn_exams.cert_data END`,
      [req.user.id, scope, score, passed ? 1 : 0, passed ? now : null, certNo, certData ? JSON.stringify(certData) : null]);
    await db.query('INSERT INTO learn_attempts (user_id, scope, score, passed, at) VALUES ($1,$2,$3,$4,$5)', [req.user.id, scope, score, passed ? 1 : 0, now]);
    const stored = (await db.query('SELECT cert_no, cert_data FROM learn_exams WHERE user_id = $1 AND scope = $2', [req.user.id, scope])).rows[0];
    const certificate = stored?.cert_no ? { no: stored.cert_no, ...safeJson(stored.cert_data, {}) } : null;
    res.json({ score, passed, correct, total: served.length, detail, certificate });
  }));

  // The name shown on a certificate is the holder's current account name (display name, then username).
  // The stored name is only a fallback, and the stored record itself is never rewritten.
  const certificateView = (no, cellData, account) => {
    const d = safeJson(cellData, {});
    const current = String(account?.display_name || account?.username || '').trim();
    return { no, ...d, name: current || d.name || '' };
  };
  // ---- certificates: the owner lists their own; anyone holding the QR link can verify one by its number ----
  app.get('/api/learn/certificates', auth, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT e.cert_no, e.cert_data, u.username, u.display_name FROM learn_exams e JOIN users u ON u.id = e.user_id WHERE e.user_id = $1 AND e.cert_no IS NOT NULL ORDER BY e.passed_at DESC', [req.user.id]);
    res.json({ certificates: rows.map((r) => certificateView(r.cert_no, r.cert_data, r)) });
  }));
  const verifyHits = new Map();
  app.get('/api/certificates/:no', wrap(async (req, res) => {
    const now = Date.now();
    const h = (verifyHits.get(req.ip) || []).filter((t) => now - t < 60_000);
    if (h.length >= 40) return res.status(429).json({ error: 'rate_limited' });
    h.push(now); verifyHits.set(req.ip, h);
    const no = String(req.params.no).toUpperCase();
    if (!/^SAT-\d{4}-[0-9A-F]{8}$/.test(no)) return res.status(404).json({ valid: false });
    const row = (await db.query('SELECT e.cert_data, u.username, u.display_name FROM learn_exams e JOIN users u ON u.id = e.user_id WHERE e.cert_no = $1', [no])).rows[0];
    if (!row) return res.status(404).json({ valid: false });
    res.json({ valid: true, certificate: certificateView(no, row.cert_data, row) });
  }));

  app.get('/api/learn/progress', auth, wrap(async (req, res) => res.json(await progressOf(req.user.id))));

  // ---- trainer ownership ----
  // A trainer may only read or change tracks whose owner_id is their own id. Admin may change anything.
  const trackOwnerRow = async (id) => (await db.query('SELECT id, owner_id FROM learn_tracks WHERE id = $1', [id])).rows[0] || null;
  const canEditTrack = (user, row) => user.role === 'admin' || user.role === 'supervisor' || (user.role === 'trainer' && Boolean(row) && row.owner_id !== null && row.owner_id !== undefined && Number(row.owner_id) === Number(user.id));
  const validOwner = async (v) => {
    if (v === null) return { ok: true, id: null };
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1) return { ok: false };
    const u = (await db.query('SELECT id, role FROM users WHERE id = $1', [n])).rows[0];
    return u && u.role === 'trainer' ? { ok: true, id: n } : { ok: false };
  };

  // ---- admin content management (admin, or trainer for their own tracks) ----
  app.get('/api/admin/learn', auth, staffTrain, wrap(async (req, res) => {
    const isAdmin = req.user.role !== 'trainer'; // trainers see their own tracks only
    const owners = new Map((await db.query('SELECT id, owner_id FROM learn_tracks')).rows.map((r) => [r.id, r.owner_id === null || r.owner_id === undefined ? null : Number(r.owner_id)]));
    const tracks = (await loadTracks(true))
      .filter((t) => isAdmin || owners.get(t.id) === Number(req.user.id))
      .map((t) => ({ ...t, ownerId: owners.get(t.id) ?? null }));
    const ids = new Set(tracks.map((t) => t.id));
    const lessons = (await db.query('SELECT id, track_id, published, data FROM learn_lessons ORDER BY id')).rows
      .filter((r) => isAdmin || ids.has(r.track_id))
      .map((r) => {
        const raw = safeJson(r.data, {});
        const lesson = cleanLesson({ ...raw, id: r.id }, r.track_id);
        const chars = lesson.sections.reduce((n, section) => n + section.body.join(" ").length, 0);
        return { id: r.id, trackId: r.track_id, published: Boolean(r.published), title: raw?.title || r.id,
          quality: { sections: lesson.sections.length, chars, quiz: lesson.quiz.length, exercises: lesson.exercises.length, terms: lesson.terms.length, hasLab: Boolean(lesson.lab) },
          problems: lessonProblems(lesson) };
      });
    res.json({ tracks, lessons });
  }));
  // trainer's view of their own tracks: lesson progress counts only, never learner names
  app.get('/api/admin/learn/my-performance', auth, staffTrain, wrap(async (req, res) => {
    const own = req.user.role !== 'trainer'
      ? (await db.query('SELECT id FROM learn_tracks')).rows
      : (await db.query('SELECT id FROM learn_tracks WHERE owner_id = $1', [req.user.id])).rows;
    const trackIds = own.map((r) => r.id);
    if (!trackIds.length) return res.json({ tracks: [] });
    const ph = trackIds.map((_, i) => `$${i + 1}`).join(',');
    const lessons = (await db.query(`SELECT id, track_id, data FROM learn_lessons WHERE track_id IN (${ph}) ORDER BY id`, trackIds)).rows;
    const progress = new Map();
    const lessonIds = lessons.map((l) => l.id);
    if (lessonIds.length) {
      const ph2 = lessonIds.map((_, i) => `$${i + 1}`).join(',');
      for (const r of (await db.query(`SELECT lesson_id, COUNT(*) AS started, SUM(passed) AS done FROM learn_progress WHERE lesson_id IN (${ph2}) GROUP BY lesson_id`, lessonIds)).rows) {
        progress.set(r.lesson_id, { started: Number(r.started) || 0, done: Number(r.done) || 0 });
      }
    }
    res.json({ tracks: trackIds.map((tid) => ({ id: tid, lessons: lessons.filter((l) => l.track_id === tid).map((l) => {
      const p = progress.get(l.id) || { started: 0, done: 0 };
      return { id: l.id, title: safeJson(l.data, {}).title || l.id, started: p.started, done: p.done };
    }) })) });
  }));
  app.get('/api/admin/learn/stats', auth, staffLead, wrap(async (_req, res) => {
    const n = async (sql) => Number((await db.query(sql)).rows[0].n || 0);
    const perLesson = (await db.query('SELECT lesson_id, COUNT(*) AS done FROM learn_progress GROUP BY lesson_id ORDER BY done DESC LIMIT 50')).rows.map((r) => ({ lessonId: r.lesson_id, done: Number(r.done) }));
    const attempts = await n('SELECT COUNT(*) AS n FROM learn_attempts');
    const passed = await n('SELECT COUNT(*) AS n FROM learn_attempts WHERE passed = 1');
    res.json({
      learners: await n('SELECT COUNT(DISTINCT user_id) AS n FROM learn_attempts'),
      lessonsCompleted: await n('SELECT COUNT(*) AS n FROM learn_progress'),
      attempts, passRate: attempts ? Math.round((passed / attempts) * 100) : 0,
      certificates: await n('SELECT COUNT(*) AS n FROM learn_exams WHERE cert_no IS NOT NULL'), perLesson,
    });
  }));
  app.get('/api/admin/learn/certificates', auth, staffLead, wrap(async (_req, res) => {
    const { rows } = await db.query('SELECT e.cert_no, e.cert_data, e.passed_at, u.username, u.display_name FROM learn_exams e JOIN users u ON u.id = e.user_id WHERE e.cert_no IS NOT NULL ORDER BY e.passed_at DESC LIMIT 300');
    res.json({ certificates: rows.map((r) => { const d = safeJson(r.cert_data, {}); return { no: r.cert_no, user: r.display_name || r.username, username: r.username, title: d.title || d.trackTitle || d.track || '', score: d.score ?? null, at: r.passed_at }; }) });
  }));
  // revoking removes the certificate number, so its QR page stops verifying
  app.delete('/api/admin/learn/certificates/:no', auth, staffLead, wrap(async (req, res) => {
    await db.query('UPDATE learn_exams SET cert_no = NULL, cert_data = NULL WHERE cert_no = $1', [req.params.no]);
    res.json({ ok: true });
  }));
  app.get('/api/admin/learn/lessons/:id', auth, staffTrain, wrap(async (req, res) => {
    const row = (await db.query('SELECT id, track_id, published, data FROM learn_lessons WHERE id = $1', [req.params.id])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    if (!canEditTrack(req.user, await trackOwnerRow(row.track_id))) return res.status(403).json({ error: 'not_owner' });
    res.json({ lesson: { ...safeJson(row.data, {}), id: row.id, published: Boolean(row.published) } });
  }));
  app.put('/api/admin/learn/tracks/:id', auth, staffTrain, wrap(async (req, res) => {
    const id = req.params.id;
    if (!ID_RE.test(id)) return res.status(400).json({ error: 'invalid_id' });
    const cur = await trackOwnerRow(id);
    if (cur ? !canEditTrack(req.user, cur) : !['admin', 'supervisor', 'trainer'].includes(req.user.role)) return res.status(403).json({ error: 'not_owner' });
    const t = cleanTrack({ ...(req.body?.track || {}), id });
    if (!t.title) return res.status(400).json({ error: 'title_required' });
    const sort = Number.isInteger(req.body?.track?.sort) ? req.body.track.sort : 0;
    const published = req.body?.track?.published ? 1 : 0;
    // Admin/supervisor can assign a trainer; a trainer-created track is automatically assigned to its creator.
    let owner = cur ? cur.owner_id : (req.user.role === 'trainer' ? req.user.id : null);
    if (['admin', 'supervisor'].includes(req.user.role) && req.body?.track && Object.prototype.hasOwnProperty.call(req.body.track, 'ownerId')) {
      const v = await validOwner(req.body.track.ownerId);
      if (!v.ok) return res.status(400).json({ error: 'invalid_owner', message: 'المالك يجب أن يكون مدرباً موجوداً' });
      owner = v.id;
    }
    await db.query(
      `INSERT INTO learn_tracks (id, sort, published, data, owner_id) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (id) DO UPDATE SET sort = EXCLUDED.sort, published = EXCLUDED.published, data = EXCLUDED.data, owner_id = EXCLUDED.owner_id, updated_at = CURRENT_TIMESTAMP`,
      [id, sort, published, JSON.stringify(t), owner]);
    res.json({ ok: true, warnings: await trackWarnings(id, t.units) });
  }));
  app.delete('/api/admin/learn/tracks/:id', auth, staffTrain, wrap(async (req, res) => {
    const current = await trackOwnerRow(req.params.id);
    if (!canEditTrack(req.user, current)) return res.status(403).json({ error: 'not_owner' });
    await db.query('DELETE FROM learn_lessons WHERE track_id = $1', [req.params.id]);
    await db.query('DELETE FROM learn_tracks WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  }));
  app.put('/api/admin/learn/lessons/:id', auth, staffTrain, wrap(async (req, res) => {
    const id = req.params.id;
    const body = req.body;
    if (!body || typeof body !== 'object' || !body.lesson || typeof body.lesson !== 'object' || Array.isArray(body.lesson)) return res.status(400).json({ error: 'invalid_request' });
    const trackId = body.lesson.trackId;
    if (!ID_RE.test(id) || typeof trackId !== 'string' || !ID_RE.test(trackId)) return res.status(400).json({ error: 'invalid_id' });
    const wantPublish = Boolean(req.body.lesson.published);
    const l = cleanLesson({ ...req.body.lesson, id }, trackId, !wantPublish);
    const problems = lessonProblems(l);
    if (wantPublish && problems.length) return res.status(422).json({ error: 'incomplete_lesson', problems });
    const data = JSON.stringify(l);
    if (data.length > 200_000) return res.status(413).json({ error: 'too_large' });
    if (req.user.role === 'trainer') {
      // a trainer may only write lessons into their own tracks, and may only move a lesson out of one they own
      if (!canEditTrack(req.user, await trackOwnerRow(trackId))) return res.status(403).json({ error: 'not_owner' });
      const was = (await db.query('SELECT track_id FROM learn_lessons WHERE id = $1', [id])).rows[0];
      if (was && was.track_id !== trackId && !canEditTrack(req.user, await trackOwnerRow(was.track_id))) return res.status(403).json({ error: 'not_owner' });
    }
    if (!(await trackRow(trackId))) return res.status(404).json({ error: 'track_not_found', message: 'المسار غير موجود. احفظ المسار أولاً.' });
    const prev = (await db.query('SELECT track_id FROM learn_lessons WHERE id = $1', [id])).rows[0];
    await db.query(
      `INSERT INTO learn_lessons (id, track_id, published, data) VALUES ($1,$2,$3,$4)
       ON CONFLICT (id) DO UPDATE SET track_id = EXCLUDED.track_id, published = EXCLUDED.published, data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`,
      [id, trackId, wantPublish ? 1 : 0, data]);
    if (prev && prev.track_id !== trackId) await detachLesson(prev.track_id, id);
    const attachedTo = await attachLesson(trackId, id);
    res.json({ ok: true, problems, attachedTo, ...lessonReport(l) });
  }));
  // validate a lesson without saving it: what would be cleaned away, and what blocks publishing
  app.post('/api/admin/learn/lesson-check', auth, staffTrain, wrap(async (req, res) => {
    const raw = req.body?.lesson;
    if (!raw || typeof raw !== 'object') return res.status(400).json({ error: 'lesson_required' });
    const l = cleanLesson({ ...raw, id: 'check' }, 'check');
    res.json({ ...lessonReport(l), lesson: l });
  }));
  // bulk import: { track?, lessons: [{id, ...}], publish, overwrite, dryRun }
  app.post('/api/admin/learn/import', auth, staffTrain, wrap(async (req, res) => {
    const b = req.body || {}; const dry = b.dryRun !== false;
    const lessons = Array.isArray(b.lessons) ? b.lessons.slice(0, 60) : [];
    const results = [];
    let trackId = b.track?.id ? String(b.track.id) : String(b.trackId || '');
    if (b.track) {
      if (!ID_RE.test(trackId)) return res.status(400).json({ error: 'invalid_id', message: 'معرّف المسار غير صالح' });
      const t = cleanTrack({ ...b.track, id: trackId });
      if (!t.title) return res.status(400).json({ error: 'title_required', message: 'عنوان المسار مطلوب' });
      const exists = await trackRow(trackId);
      results.push({ kind: 'track', id: trackId, action: exists ? (b.overwrite ? 'update' : 'skip_exists') : 'create' });
      const existingOwner = exists ? await trackOwnerRow(trackId) : null;
      if (exists ? !canEditTrack(req.user, existingOwner) : !['admin', 'supervisor', 'trainer'].includes(req.user.role)) return res.status(403).json({ error: 'not_owner' });
      if (!dry && (!exists || b.overwrite)) {
        const owner = exists ? (await trackOwnerRow(trackId)).owner_id : (req.user.role === 'trainer' ? req.user.id : null);
        await db.query(`INSERT INTO learn_tracks (id, sort, published, data, owner_id) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO UPDATE SET sort = EXCLUDED.sort, published = EXCLUDED.published, data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`, [trackId, Number(b.track.sort) || 0, b.track.published ? 1 : 0, JSON.stringify(t), owner]);
      }
    }
    if (!ID_RE.test(trackId) || (!dry && !(await trackRow(trackId)))) return res.status(400).json({ error: 'track_required', message: 'حدد مساراً موجوداً أو أرفق بيانات المسار' });
    for (const raw of lessons) {
      const id = String(raw?.id || '');
      if (!ID_RE.test(id)) { results.push({ kind: 'lesson', id, action: 'invalid_id' }); continue; }
      const l = cleanLesson({ ...raw, id }, trackId); const rep = lessonReport(l);
      const exists = (await db.query('SELECT track_id FROM learn_lessons WHERE id = $1', [id])).rows[0];
      if (exists && exists.track_id !== trackId) { results.push({ kind: 'lesson', id, action: 'skip_other_track', track: exists.track_id }); continue; }
      if (exists && !b.overwrite) { results.push({ kind: 'lesson', id, action: 'skip_exists', ...rep }); continue; }
      const publish = Boolean(b.publish) && !rep.problems.length;
      results.push({ kind: 'lesson', id, action: exists ? 'update' : 'create', willPublish: publish, ...rep });
      if (dry) continue;
      const data = JSON.stringify(l); if (data.length > 200_000) { results[results.length - 1].action = 'too_large'; continue; }
      await db.query(`INSERT INTO learn_lessons (id, track_id, published, data) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO UPDATE SET published = EXCLUDED.published, data = EXCLUDED.data, updated_at = CURRENT_TIMESTAMP`, [id, trackId, publish ? 1 : 0, data]);
      await attachLesson(trackId, id);
    }
    res.json({ ok: true, dryRun: dry, results });
  }));
  app.get('/api/admin/learn/export/:trackId', auth, staffTrain, wrap(async (req, res) => {
    const r = await trackRow(req.params.trackId); if (!r) return res.status(404).json({ error: 'not_found' });
    if (!canEditTrack(req.user, await trackOwnerRow(r.id))) return res.status(403).json({ error: 'not_owner' });
    const ls = (await db.query('SELECT id, published, data FROM learn_lessons WHERE track_id = $1', [r.id])).rows;
    res.json({ track: { ...r.data, id: r.id, sort: r.sort, published: Boolean(r.published) }, lessons: ls.map((x) => ({ ...safeJson(x.data, {}), id: x.id, published: Boolean(x.published) })) });
  }));
  app.delete('/api/admin/learn/lessons/:id', auth, staffTrain, wrap(async (req, res) => {
    const prev = (await db.query('SELECT track_id FROM learn_lessons WHERE id = $1', [req.params.id])).rows[0];
    if (prev && !canEditTrack(req.user, await trackOwnerRow(prev.track_id))) return res.status(403).json({ error: 'not_owner' });
    if (prev) await detachLesson(prev.track_id, req.params.id);
    await db.query('DELETE FROM learn_lessons WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  }));


  // ---- helpers for the admin editor ----
  const trackRow = async (id) => { const r = (await db.query('SELECT id, sort, published, data FROM learn_tracks WHERE id = $1', [id])).rows[0]; return r ? { ...r, data: safeJson(r.data, {}) } : null; };
  const saveUnits = async (id, data) => db.query('UPDATE learn_tracks SET data = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [JSON.stringify(data), id]);
  // a lesson that is in no unit is invisible to learners, so a new lesson joins the last unit (or a new one) automatically
  const attachLesson = async (trackId, lessonId) => {
    const r = await trackRow(trackId); if (!r) return null;
    const units = r.data.units || [];
    if (units.some((u) => u.lessons.includes(lessonId))) return null;
    let u = units[units.length - 1];
    if (!u) { u = { id: 'u-main', title: 'الدروس', lessons: [] }; units.push(u); }
    u.lessons.push(lessonId);
    await saveUnits(trackId, { ...r.data, units });
    return u.title;
  };
  const detachLesson = async (trackId, lessonId) => {
    const r = await trackRow(trackId); if (!r) return;
    const units = (r.data.units || []).map((u) => ({ ...u, lessons: u.lessons.filter((x) => x !== lessonId) }));
    await saveUnits(trackId, { ...r.data, units });
  };
  const lessonReport = (l) => ({
    problems: lessonProblems(l),
    stats: { sections: l.sections.length, chars: l.sections.reduce((n, x) => n + x.body.join(' ').length, 0), quiz: l.quiz.length, terms: l.terms.length, exercises: (l.exercises || []).length, hasLab: Boolean(l.lab) },
  });
  // compare a track against what learners would see
  const trackWarnings = async (id, units) => {
    const rows = (await db.query('SELECT id, published FROM learn_lessons WHERE track_id = $1', [id])).rows;
    const have = new Map(rows.map((r) => [r.id, Boolean(r.published)])); const w = [];
    const placed = new Set(units.flatMap((u) => u.lessons));
    for (const x of placed) if (!have.has(x)) w.push(`الدرس «${x}» مذكور في الوحدات لكنه غير موجود`);
    for (const [x, pub] of have) if (!placed.has(x)) w.push(`الدرس «${x}» غير مضاف لأي وحدة فلن يظهر للمتعلمين`);
    for (const [x, pub] of have) if (!pub && placed.has(x)) w.push(`الدرس «${x}» مسودة وغير منشور`);
    return w;
  };
  // Bundled content reaches an already-seeded database without touching admin edits:
  // lessons never seen before are added (a lesson the admin deleted stays deleted), and the unit layout is
  // re-applied once only when every lesson currently in it is a bundled one (i.e. the admin added none of their own).
  const syncTrack = async (t) => {
    const track = cleanTrack(t.track); const row = await trackRow(track.id); if (!row) return;
    const logged = new Set((await db.query("SELECT ref FROM content_sync_log WHERE kind = 'lesson'")).rows.map((r) => r.ref));
    const existing = new Set((await db.query('SELECT id FROM learn_lessons WHERE track_id = $1', [track.id])).rows.map((r) => r.id));
    const added = [];
    for (const raw of t.lessons) {
      const l = cleanLesson(raw, track.id);
      if (existing.has(l.id) || logged.has(l.id)) { if (!logged.has(l.id)) await db.query("INSERT INTO content_sync_log (kind, ref) VALUES ('lesson', $1)", [l.id]); continue; }
      if ((await db.query('SELECT 1 AS x FROM learn_lessons WHERE id = $1', [l.id])).rows[0]) continue;
      const bad = lessonProblems(l);
      await db.query('INSERT INTO learn_lessons (id, track_id, published, data) VALUES ($1,$2,$3,$4)', [l.id, track.id, bad.length ? 0 : 1, JSON.stringify(l)]);
      await db.query("INSERT INTO content_sync_log (kind, ref) VALUES ('lesson', $1)", [l.id]);
      added.push(l.id);
    }
    // one-time repair: a bundled lesson that was stored unpublished because the old copy failed the publish rules
    // is replaced by the bundled version once, only if the stored copy is still incomplete and the bundled one is complete
    for (const raw of t.lessons) {
      const l = cleanLesson(raw, track.id);
      if (added.includes(l.id) || lessonProblems(l).length) continue;
      if ((await db.query("SELECT 1 AS x FROM content_sync_log WHERE kind = 'repair' AND ref = $1", [l.id])).rows[0]) continue;
      await db.query("INSERT INTO content_sync_log (kind, ref) VALUES ('repair', $1)", [l.id]);
      const cur = (await db.query('SELECT published, data FROM learn_lessons WHERE id = $1 AND track_id = $2', [l.id, track.id])).rows[0];
      if (!cur || Boolean(cur.published)) continue;
      const stored = cleanLesson({ ...safeJson(cur.data, {}), id: l.id }, track.id);
      if (!lessonProblems(stored).length) continue;
      await db.query('UPDATE learn_lessons SET published = 1, data = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [JSON.stringify(l), l.id]);
      console.log(`learn sync: repaired ${l.id}`);
    }
    if (!added.length) return;
    const fresh = await trackRow(track.id);
    const units = Array.isArray(fresh.data.units) ? fresh.data.units.map((u) => ({ ...u, lessons: Array.isArray(u.lessons) ? [...u.lessons] : [] })) : [];
    const addedSet = new Set(added);
    const existingUnitIds = new Set(units.map((u) => u.id));
    // Merge only newly declared unit IDs. Existing unit order and learner progress are never rewritten.
    const incomingUnits = track.units
      .filter((u) => !existingUnitIds.has(u.id))
      .map((u) => ({ ...u, lessons: u.lessons.filter((id) => addedSet.has(id)) }))
      .filter((u) => u.lessons.length);
    const placed = new Set([...units.flatMap((u) => u.lessons), ...incomingUnits.flatMap((u) => u.lessons)]);
    const unplaced = added.filter((id) => !placed.has(id));
    const nextUnits = [...units, ...incomingUnits];
    for (const id of unplaced) {
      const declared = track.units.find((u) => u.lessons.includes(id));
      let target = declared ? nextUnits.find((u) => u.id === declared.id) : null;
      if (!target) target = nextUnits[nextUnits.length - 1];
      if (!target) { target = { id: 'u-main', title: 'الدروس', lessons: [] }; nextUnits.push(target); }
      target.lessons.push(id);
    }
    await saveUnits(track.id, { ...fresh.data, units: nextUnits });
    console.log(`learn sync: ${track.id} +${added.join(',')}`);
  };

  // bundled starter content is imported once; later admin edits are never overwritten
  return {
    async seed(content) {
      for (const t of content) {
        const exists = (await db.query('SELECT 1 AS x FROM learn_tracks WHERE id = $1', [t.track.id])).rows[0];
        if (exists) { await syncTrack(t); continue; }
        const track = cleanTrack(t.track);
        await db.query('INSERT INTO learn_tracks (id, sort, published, data) VALUES ($1,$2,1,$3)', [track.id, t.track.sort || 0, JSON.stringify(track)]);
        for (const raw of t.lessons) {
          const l = cleanLesson(raw, track.id);
          const bad = lessonProblems(l);
          if (bad.length) { console.error(`seed: lesson ${l.id} not published (${bad.join(',')})`); }
          await db.query('INSERT INTO learn_lessons (id, track_id, published, data) VALUES ($1,$2,$3,$4)', [l.id, track.id, bad.length ? 0 : 1, JSON.stringify(l)]);
        }
      }
    },
  };
}
