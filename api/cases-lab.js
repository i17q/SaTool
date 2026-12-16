// قضايا التحقيق التعليمية (مجانية). الخادم يقرر الجلسة والفتح والنقاط والتلميحات والشهادة.
// مفاتيح الإجابة لا تخرج من الخادم أبداً. التقدم يُحفظ في user_kv بمفتاح cases_lab:<caseId>.
import { createHash } from 'node:crypto';
import { CASES_LAB } from './content/cases-lab.js';

export const CASES_LAB_SESSION_MINUTES = 120;
export const CASES_LAB_CERT_MIN_PERCENT = 60;
export const CASES_LAB_HINT_PENALTY = 0.25;
export const CASES_LAB_RETRY_FACTOR = 0.5;
export const CASES_LAB_MAX_WRONG = 20;
const KEY_PREFIX = 'cases_lab:';
const P = '/api/cases-lab';

// تطبيع النص العربي للمقارنة: إزالة التشكيل والتطويل، وتوحيد الألف والياء والتاء المربوطة
export function normalizeAnswer(input) {
  return String(input ?? '')
    .normalize('NFKC')
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/ـ/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function checkAnswer(task, answer) {
  const norm = normalizeAnswer(answer);
  if (!norm) return false;
  return task.acceptedAnswers.some((a) => normalizeAnswer(a) === norm);
}

// Track decides which section of the cases page a case appears in.
// A case may set `track` explicitly ('open' | 'investigation' | 'regular'); otherwise beginner cases are regular
// and the rest are investigations.
export const CASE_TRACKS = ['open', 'investigation', 'regular'];
export function caseTrack(c) {
  if (CASE_TRACKS.includes(c.track)) return c.track;
  return REGULAR_LEVELS.includes(c.level) ? 'regular' : 'investigation';
}
const REGULAR_LEVELS = ['سهل', 'مبتدئ'];

// الوصول المدفوع: القضية المدفوعة تفتح لمن لديه خطة مدفوعة فقط
export const PAID_PLANS = ['basic', 'pro', 'elite'];
export function caseTier(c) {
  return c.tier === 'paid' ? 'paid' : 'free';
}
export function isCaseLocked(c, premium) {
  return caseTier(c) === 'paid' && !premium;
}

// عرض مقفل: يعرض عنوان القضية ومستواها فقط، بلا أدلة ولا مهام ولا موقع
export function lockedView(c) {
  return {
    id: c.id,
    title: c.title,
    level: c.level,
    summary: c.summary,
    briefing: null,
    estimatedMinutes: c.estimatedMinutes,
    tier: 'paid',
    locked: true,
    characters: [],
    session: { state: 'none', remainingSeconds: 0, durationMinutes: CASES_LAB_SESSION_MINUTES },
    score: { earned: 0, max: maxPoints(c), percent: 0, complete: false, certificate: null },
    evidence: [],
    tasks: [],
    site: { name: c.site.name, pages: [] },
    active: false,
  };
}

export function emptyProgress() {
  return { openedEvidence: [], solvedTasks: {}, hintsUsed: {}, wrongAttempts: {}, startedAt: undefined, finishedAt: undefined };
}

export function getCase(id) {
  return CASES_LAB.find((c) => c.id === id);
}

export function isEvidenceAvailable(c, p, evidenceId) {
  const ev = c.evidence.find((e) => e.id === evidenceId);
  return !!ev && ev.requires.every((r) => p.openedEvidence.includes(r));
}

export function isTaskVisible(c, p, task) {
  return task.requiresEvidence.every((e) => p.openedEvidence.includes(e));
}

export function taskPoints(task, hintsUsed, solvedFirstTry) {
  const hintFactor = Math.max(0, 1 - CASES_LAB_HINT_PENALTY * hintsUsed);
  const tryFactor = solvedFirstTry ? 1 : CASES_LAB_RETRY_FACTOR;
  return Math.round(task.points * hintFactor * tryFactor);
}

export function earnedPoints(p) {
  return Object.values(p.solvedTasks).reduce((s, t) => s + t.earned, 0);
}

export function maxPoints(c) {
  return c.tasks.reduce((s, t) => s + t.points, 0);
}

export function scorePercent(c, p) {
  const max = maxPoints(c);
  return max ? Math.round((earnedPoints(p) / max) * 100) : 0;
}

export function isCaseComplete(c, p) {
  return c.tasks.every((t) => t.id in p.solvedTasks);
}

export function sessionState(p, now) {
  if (p.startedAt === undefined) return { state: 'none', remainingSeconds: 0 };
  const endsAt = p.startedAt + CASES_LAB_SESSION_MINUTES * 60_000;
  const remainingMs = Math.max(0, endsAt - now);
  if (p.finishedAt !== undefined) return { state: 'finished', remainingSeconds: Math.ceil(remainingMs / 1000) };
  if (remainingMs === 0) return { state: 'expired', remainingSeconds: 0 };
  return { state: 'active', remainingSeconds: Math.ceil(remainingMs / 1000) };
}

export function certificateId(userId, caseId) {
  // معرّف تجريبي يتعلق بالمستخدم والقضية. ليس شهادة رسمية
  const h = createHash('sha256').update(`${userId}:${caseId}`).digest('hex').slice(0, 8).toUpperCase();
  return `SAT-DEMO-${h}`;
}

// الرد للعميل: لا توجد أي إجابة صحيحة ولا تلميح غير مفتوح ولا دليل مغلق
export function buildView(c, p, viewer, now) {
  const session = sessionState(p, now);
  const active = session.state === 'active';
  const pct = scorePercent(c, p);
  const complete = isCaseComplete(c, p);
  const certificate = !complete ? null : pct >= CASES_LAB_CERT_MIN_PERCENT ? { id: certificateId(viewer.id, c.id), label: 'شهادة تجريبية' } : null;
  return {
    id: c.id,
    title: c.title,
    level: c.level,
    summary: c.summary,
    briefing: c.briefing,
    estimatedMinutes: c.estimatedMinutes,
    tier: caseTier(c),
    locked: false,
    characters: c.characters,
    session: { ...session, durationMinutes: CASES_LAB_SESSION_MINUTES },
    score: { earned: earnedPoints(p), max: maxPoints(c), percent: pct, complete, certificate },
    evidence: c.evidence.map((ev) => {
      const opened = p.openedEvidence.includes(ev.id);
      const available = isEvidenceAvailable(c, p, ev.id);
      return {
        id: ev.id,
        title: ev.title,
        kind: ev.kind,
        occurredAt: ev.occurredAt,
        characterId: ev.characterId || null,
        opened,
        available: available && !opened,
        requires: ev.requires.map((r) => c.evidence.find((e) => e.id === r)?.title || r),
        content: opened ? ev.content : null,
      };
    }),
    tasks: c.tasks.filter((t) => isTaskVisible(c, p, t)).map((t) => {
      const s = p.solvedTasks[t.id];
      return {
        id: t.id,
        prompt: t.prompt,
        points: t.points,
        solved: !!s,
        earned: s ? s.earned : null,
        wrongAttempts: p.wrongAttempts[t.id] || 0,
        hints: c.hints.filter((h) => h.taskId === t.id).map((h) => ({
          id: h.id,
          used: (p.hintsUsed[t.id] || []).includes(h.id),
          text: (p.hintsUsed[t.id] || []).includes(h.id) ? h.text : null,
        })),
      };
    }),
    site: {
      name: c.site.name,
      pages: c.site.pages.map((pg) => {
        const open = (pg.requiresEvidence || []).every((e) => p.openedEvidence.includes(e));
        return { path: pg.path, title: pg.title, locked: !open, body: active && open ? pg.body : null };
      }),
    },
    active,
  };
}

export function mountCasesLab(app, { db, auth, wrap, identify, planOf, entitlements }) {
  const now = () => Date.now();
  const premiumOf = async (userId) => {
    if (!userId || !planOf) return false;
    try {
      return (await entitlements.state(userId, 'bounty.paid_cases')).allowed;
    } catch {
      return false;
    }
  };
  const readProgress = async (userId, caseId) => {
    const row = (await db.query('SELECT value FROM user_kv WHERE user_id = $1 AND key = $2', [userId, KEY_PREFIX + caseId])).rows[0];
    if (!row) return emptyProgress();
    try {
      return { ...emptyProgress(), ...JSON.parse(row.value) };
    } catch {
      return emptyProgress();
    }
  };
  const writeProgress = async (userId, caseId, p) => {
    await db.query(
      `INSERT INTO user_kv (user_id, key, value) VALUES ($1,$2,$3)
       ON CONFLICT (user_id, key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`,
      [userId, KEY_PREFIX + caseId, JSON.stringify(p)],
    );
  };
  const viewerOf = async (req) => {
    try {
      return (await identify(req)) || null;
    } catch {
      return null;
    }
  };

  // قائمة القضايا (عامة). إن وُجد حساب يظهر تقدمه
  app.get(`${P}/cases`, wrap(async (req, res) => {
    const viewer = await viewerOf(req);
    const premium = viewer ? await premiumOf(viewer.id) : false;
    const list = [];
    for (const c of CASES_LAB) {
      const p = viewer ? await readProgress(viewer.id, c.id) : emptyProgress();
      const s = sessionState(p, now());
      list.push({
        tier: caseTier(c),
        locked: isCaseLocked(c, premium),
        id: c.id,
        title: c.title,
        level: c.level,
        summary: c.summary,
        estimatedMinutes: c.estimatedMinutes,
        tasksTotal: c.tasks.length,
        tasksSolved: Object.keys(p.solvedTasks).length,
        sessionState: s.state,
        track: caseTrack(c),
      });
    }
    res.json({ cases: list, signedIn: !!viewer });
  }));

  // تفاصيل قضية (عامة). بدون حساب تظهر القضية فقط بلا أدلة ولا مهام
  app.get(`${P}/cases/:id`, wrap(async (req, res) => {
    const c = getCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    const viewer = await viewerOf(req);
    if (isCaseLocked(c, viewer ? await premiumOf(viewer.id) : false)) return res.json(lockedView(c));
    const p = viewer ? await readProgress(viewer.id, c.id) : emptyProgress();
    res.json(buildView(c, p, viewer || { id: 0 }, now()));
  }));

  const guard = async (req, res) => {
    const c = getCase(req.params.id);
    if (!c) { res.status(404).json({ error: 'not_found' }); return null; }
    if (isCaseLocked(c, await premiumOf(req.user.id))) { res.status(402).json({ error: 'subscription_required' }); return null; }
    const p = await readProgress(req.user.id, c.id);
    return { c, p };
  };

  app.post(`${P}/cases/:id/start`, auth, wrap(async (req, res) => {
    const g = await guard(req, res);
    if (!g) return;
    const s = sessionState(g.p, now());
    if (s.state !== 'none') return res.status(409).json({ error: 'already_started', session: s.state });
    const p = { ...g.p, startedAt: now() };
    await writeProgress(req.user.id, g.c.id, p);
    res.json({ ok: true, view: buildView(g.c, p, req.user, now()) });
  }));

  app.post(`${P}/cases/:id/evidence/:eid/open`, auth, wrap(async (req, res) => {
    const g = await guard(req, res);
    if (!g) return;
    if (sessionState(g.p, now()).state !== 'active') return res.status(409).json({ error: 'session_inactive' });
    const { c } = g;
    const ev = c.evidence.find((e) => e.id === req.params.eid);
    if (!ev) return res.status(404).json({ error: 'not_found' });
    if (g.p.openedEvidence.includes(ev.id)) return res.json({ ok: true, view: buildView(c, g.p, req.user, now()) });
    if (!isEvidenceAvailable(c, g.p, ev.id)) return res.status(409).json({ error: 'locked' });
    const p = { ...g.p, openedEvidence: [...g.p.openedEvidence, ev.id] };
    await writeProgress(req.user.id, c.id, p);
    res.json({ ok: true, view: buildView(c, p, req.user, now()) });
  }));

  app.post(`${P}/cases/:id/tasks/:tid/answer`, auth, wrap(async (req, res) => {
    const g = await guard(req, res);
    if (!g) return;
    if (sessionState(g.p, now()).state !== 'active') return res.status(409).json({ error: 'session_inactive' });
    const { c } = g;
    const task = c.tasks.find((t) => t.id === req.params.tid);
    if (!task) return res.status(404).json({ error: 'not_found' });
    if (!isTaskVisible(c, g.p, task)) return res.status(409).json({ error: 'locked' });
    if (task.id in g.p.solvedTasks) return res.status(409).json({ error: 'already_solved' });
    const answer = req.body?.answer;
    if (typeof answer !== 'string' || answer.length > 300) return res.status(400).json({ error: 'bad_request' });
    const wrong = g.p.wrongAttempts[task.id] || 0;
    if (wrong >= CASES_LAB_MAX_WRONG) return res.status(429).json({ error: 'too_many_attempts' });
    if (!normalizeAnswer(answer)) return res.status(400).json({ error: 'empty_answer' });
    if (!checkAnswer(task, answer)) {
      const p = { ...g.p, wrongAttempts: { ...g.p.wrongAttempts, [task.id]: wrong + 1 } };
      await writeProgress(req.user.id, c.id, p);
      return res.json({ ok: true, correct: false, view: buildView(c, p, req.user, now()) });
    }
    const hintsUsed = (g.p.hintsUsed[task.id] || []).length;
    const earned = taskPoints(task, hintsUsed, wrong === 0);
    let p = { ...g.p, solvedTasks: { ...g.p.solvedTasks, [task.id]: { attempts: wrong + 1, solvedFirstTry: wrong === 0, earned } } };
    if (isCaseComplete(c, p)) p = { ...p, finishedAt: now() };
    await writeProgress(req.user.id, c.id, p);
    res.json({ ok: true, correct: true, earned, view: buildView(c, p, req.user, now()) });
  }));

  app.post(`${P}/cases/:id/hints/:hid`, auth, wrap(async (req, res) => {
    const g = await guard(req, res);
    if (!g) return;
    if (sessionState(g.p, now()).state !== 'active') return res.status(409).json({ error: 'session_inactive' });
    const { c } = g;
    const hint = c.hints.find((h) => h.id === req.params.hid);
    if (!hint) return res.status(404).json({ error: 'not_found' });
    if (!isTaskVisible(c, g.p, c.tasks.find((t) => t.id === hint.taskId))) return res.status(409).json({ error: 'locked' });
    const used = g.p.hintsUsed[hint.taskId] || [];
    if (!used.includes(hint.id)) {
      const p = { ...g.p, hintsUsed: { ...g.p.hintsUsed, [hint.taskId]: [...used, hint.id] } };
      await writeProgress(req.user.id, c.id, p);
      return res.json({ ok: true, view: buildView(c, p, req.user, now()) });
    }
    res.json({ ok: true, view: buildView(c, g.p, req.user, now()) });
  }));

  app.post(`${P}/cases/:id/end`, auth, wrap(async (req, res) => {
    const g = await guard(req, res);
    if (!g) return;
    const s = sessionState(g.p, now());
    if (s.state !== 'active') return res.status(409).json({ error: 'session_inactive' });
    const p = { ...g.p, finishedAt: now() };
    await writeProgress(req.user.id, g.c.id, p);
    res.json({ ok: true, view: buildView(g.c, p, req.user, now()) });
  }));

  // إعادة الضبط مسموحة بعد انتهاء الجلسة أو إنجازها فقط، حتى لا تتجاوز الجلسة مدتها
  app.post(`${P}/cases/:id/reset`, auth, wrap(async (req, res) => {
    const g = await guard(req, res);
    if (!g) return;
    const s = sessionState(g.p, now());
    if (s.state === 'active') return res.status(409).json({ error: 'session_active' });
    if (s.state === 'none') return res.json({ ok: true, view: buildView(g.c, emptyProgress(), req.user, now()) });
    await db.query('DELETE FROM user_kv WHERE user_id = $1 AND key = $2', [req.user.id, KEY_PREFIX + g.c.id]);
    res.json({ ok: true, view: buildView(g.c, emptyProgress(), req.user, now()) });
  }));
}
