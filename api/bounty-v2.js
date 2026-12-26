// Bounty Lab investigations (v2). Case content lives in the bounty_* tables.
// The server decides access, grades answers, awards points and issues certificates.
// Answer keys, hints and hidden evidence never leave the server in a normal response.
import { randomBytes } from 'node:crypto';
import { gradeConclusion, MAX_ANSWER_CHARS } from './bounty-grader.js';

// A written conclusion passes at this AI score (0-100).
export const PASS_SCORE = 70;

export const CASE_KINDS = ['real', 'story', 'mixed'];
export const CASE_LEVELS = ['مبتدئ', 'متوسط', 'متقدم', 'سهل', 'صعب', 'خبير'];
export const CASE_TIERS = ['free', 'paid'];
export const CASE_STATUSES = ['draft', 'published', 'archived'];
export const TASK_KINDS = ['analysis', 'hypothesis', 'link', 'timeline', 'conclusion'];
export const EVIDENCE_KINDS = ['log', 'message', 'file', 'record', 'statement', 'network', 'device'];
export const HINTS_PER_TASK = 4;
export const MAX_ATTEMPTS = 8;
export const CERT_MIN_ACCURACY = 60;
export const CASE_BONUS_POINTS = 50;
const ID_RE = /^[a-z0-9][a-z0-9-]{1,59}$/;

// Normalises Arabic and Latin text for keyword matching (diacritics, common letter variants, punctuation).
export function normalizeText(s) {
  return String(s || '').normalize('NFKC').toLowerCase()
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

const pairKey = (a, b) => [String(a), String(b)].sort().join('|');

// Returns true/false for a well-formed answer, or null when the answer is malformed.
export function gradeAnswer(task, key, answer) {
  if (!answer || typeof answer !== 'object') return null;
  if (task.kind === 'analysis' || task.kind === 'hypothesis') {
    if (typeof answer.choice !== 'string' || !answer.choice) return null;
    return answer.choice === key.correct;
  }
  if (task.kind === 'link') {
    if (!Array.isArray(answer.links) || answer.links.length === 0 || answer.links.length > 60) return null;
    const given = new Set();
    for (const l of answer.links) {
      if (!l || typeof l.from !== 'string' || typeof l.to !== 'string') return null;
      given.add(pairKey(l.from, l.to));
    }
    const expected = new Set((key.pairs || []).map(([a, b]) => pairKey(a, b)));
    return given.size === expected.size && [...given].every((p) => expected.has(p));
  }
  if (task.kind === 'timeline') {
    if (!Array.isArray(answer.order) || answer.order.length === 0 || answer.order.length > 60) return null;
    const expected = key.order || [];
    return answer.order.length === expected.length && answer.order.every((id, i) => id === expected[i]);
  }
  // conclusion tasks are graded by AI in the submit handler, not here.
  return null;
}

// Validates the admin payload. Returns an error string or null.
export function validateCasePayload(id, body) {
  const c = body?.case;
  if (!ID_RE.test(id)) return 'invalid_id';
  if (!c || typeof c !== 'object') return 'missing_case';
  if (!CASE_KINDS.includes(c.kind)) return 'invalid_kind';
  if (!CASE_LEVELS.includes(c.level)) return 'invalid_level';
  if (!CASE_TIERS.includes(c.tier)) return 'invalid_tier';
  if (!CASE_STATUSES.includes(c.status)) return 'invalid_status';
  if (!Number.isInteger(c.difficulty) || c.difficulty < 1 || c.difficulty > 5) return 'invalid_difficulty';
  if (typeof c.title !== 'string' || !c.title.trim() || c.title.length > 160) return 'invalid_title';
  const chars = Array.isArray(body.characters) ? body.characters : [];
  const evid = Array.isArray(body.evidence) ? body.evidence : [];
  const tasks = Array.isArray(body.tasks) ? body.tasks : [];
  if (chars.length > 40 || evid.length > 120 || tasks.length > 40) return 'too_many_items';
  const seen = (list) => new Set(list.map((x) => x?.id));
  if (seen(chars).size !== chars.length || seen(evid).size !== evid.length || seen(tasks).size !== tasks.length) return 'duplicate_id';
  const evIds = seen(evid);
  for (const e of evid) {
    if (typeof e.id !== 'string' || !e.id || e.id.length > 40) return 'invalid_evidence_id';
    if (!EVIDENCE_KINDS.includes(e.kind)) return 'invalid_evidence_kind';
    if (typeof e.title !== 'string' || !e.title.trim()) return 'invalid_evidence_title';
    if (!Array.isArray(e.requires) || e.requires.some((r) => !evIds.has(r) || r === e.id)) return 'invalid_requires';
  }
  for (const t of tasks) {
    if (typeof t.id !== 'string' || !t.id || t.id.length > 40) return 'invalid_task_id';
    if (!TASK_KINDS.includes(t.kind)) return 'invalid_task_kind';
    if (!Number.isInteger(t.points) || t.points < 0 || t.points > 1000) return 'invalid_points';
    if (!Array.isArray(t.hints) || t.hints.length > HINTS_PER_TASK || t.hints.some((h) => typeof h !== 'string')) return 'invalid_hints';
    const k = t.answer_key || {};
    if (t.kind === 'analysis' || t.kind === 'hypothesis') { if (typeof k.correct !== 'string') return 'invalid_answer_key'; }
    if (t.kind === 'link') { if (!Array.isArray(k.pairs) || k.pairs.length === 0 || k.pairs.some((p) => !Array.isArray(p) || p.length !== 2)) return 'invalid_answer_key'; }
    if (t.kind === 'timeline') { if (!Array.isArray(k.order) || k.order.length === 0) return 'invalid_answer_key'; }
    if (t.kind === 'conclusion') { if (!Array.isArray(k.groups) || k.groups.length === 0 || k.groups.some((g) => !Array.isArray(g) || g.length === 0)) return 'invalid_answer_key'; }
  }
  return null;
}

export function mountBountyV2(app, { db, auth, adminOnly, wrap, identify, credit, safeJson, planOf, entitlements, meter }) {
  const P = '/api/bounty-lab/v2';
  const j = (v, d) => (typeof v === 'string' ? safeJson(v, d) : (v ?? d));
  const now = () => new Date().toISOString();

  const loadCase = async (id, { admin = false } = {}) => {
    const row = (await db.query('SELECT * FROM bounty_cases WHERE id = $1', [id])).rows[0];
    if (!row || (!admin && row.status !== 'published')) return null;
    return row;
  };
  const access = async (req, c) => {
    const viewer = await identify(req);
    if (!viewer) return { viewer: null, allowed: c.tier !== 'paid' };
    if (viewer.role === 'admin') return { viewer, allowed: true };
    const allowed = c.tier !== 'paid' || (await entitlements.state(viewer.id, 'bounty.paid_cases')).allowed;
    return { viewer, allowed };
  };
  // Sends 401 (no account) or 402 (no active plan) and returns null when the request must stop.
  const enforce = async (req, res, c, { login = false } = {}) => {
    const a = await access(req, c);
    if (login && !a.viewer) { res.status(401).json({ error: 'unauthorized' }); return null; }
    if (!a.allowed) { res.status(a.viewer ? 402 : 401).json({ error: a.viewer ? 'subscription_required' : 'unauthorized' }); return null; }
    return a;
  };
  const tasksOf = async (caseId) => (await db.query('SELECT * FROM bounty_tasks WHERE case_id = $1 ORDER BY sort, id', [caseId])).rows;
  const evidenceOf = async (caseId) => (await db.query('SELECT * FROM bounty_evidence WHERE case_id = $1 ORDER BY sort, id', [caseId])).rows;
  const charsOf = async (caseId) => (await db.query('SELECT * FROM bounty_characters WHERE case_id = $1 ORDER BY sort, id', [caseId])).rows;

  const readProgress = async (userId, caseId) => {
    const r = (await db.query('SELECT * FROM bounty_progress WHERE user_id = $1 AND case_id = $2', [userId, caseId])).rows[0];
    if (!r) return null;
    return {
      status: r.status, opened: j(r.opened_evidence, []), notes: j(r.notes, []), hypotheses: j(r.hypotheses, []),
      links: j(r.links, []), timeline: j(r.timeline, []), answers: j(r.answers, {}), hintsUsed: j(r.hints_used, {}),
      taskPoints: j(r.task_points, {}), score: r.score, accuracy: r.accuracy, pointsAwarded: r.points_awarded,
      startedAt: r.started_at, completedAt: r.completed_at || null,
    };
  };
  const saveProgress = async (userId, caseId, p) => {
    const tasks = await tasksOf(caseId);
    const solved = tasks.filter((t) => p.answers[t.id]?.solved).length;
    const firstTry = tasks.filter((t) => p.taskPoints[t.id]?.firstTry).length;
    const awarded = Object.values(p.taskPoints).reduce((n, x) => n + (x.awarded || 0), 0);
    p.score = awarded;
    p.accuracy = tasks.length ? Math.round((firstTry / tasks.length) * 100) : 0;
    p.pointsAwarded = awarded;
    await db.query(
      `UPDATE bounty_progress SET opened_evidence = $1, notes = $2, hypotheses = $3, links = $4, timeline = $5,
         answers = $6, hints_used = $7, task_points = $8, score = $9, accuracy = $10, points_awarded = $11,
         status = $12, completed_at = $13, updated_at = $14 WHERE user_id = $15 AND case_id = $16`,
      [JSON.stringify(p.opened), JSON.stringify(p.notes), JSON.stringify(p.hypotheses), JSON.stringify(p.links),
        JSON.stringify(p.timeline), JSON.stringify(p.answers), JSON.stringify(p.hintsUsed), JSON.stringify(p.taskPoints),
        p.score, p.accuracy, p.pointsAwarded, p.status, p.completedAt, now(), userId, caseId]);
    return { solved, total: tasks.length };
  };

  const publicCase = async (c, a, progress) => {
    const locked = !a.allowed;
    const base = {
      id: c.id, title: c.title, summary: c.summary, kind: c.kind, level: c.level, difficulty: c.difficulty,
      tier: c.tier, pointsTotal: c.points_total, locked,
    };
    if (locked) return base;
    const tasks = await tasksOf(c.id);
    const evidence = await evidenceOf(c.id);
    const opened = new Set(progress?.opened || []);
    return {
      ...base,
      background: c.background, goals: j(c.goals, []), scope: j(c.scope, []),
      characters: (await charsOf(c.id)).map((x) => ({ id: x.id, name: x.name, role: x.role, bio: x.bio })),
      evidence: evidence.map((e) => {
        const req = j(e.requires, []);
        const available = req.every((r) => opened.has(r));
        // Only opened evidence reveals its title, kind, character, time and content.
        const item = { id: e.id, opened: opened.has(e.id), available };
        if (item.opened) {
          Object.assign(item, { title: e.title, kind: e.kind, characterId: e.character_id, occurredAt: e.occurred_at, content: e.content });
        }
        return item;
      }),
      tasks: tasks.map((t) => ({
        id: t.id, kind: t.kind, title: t.title, brief: t.brief, points: t.points,
        hintsAvailable: j(t.hints, []).length, solved: Boolean(progress?.answers?.[t.id]?.solved),
        attempts: progress?.answers?.[t.id]?.attempts || 0,
      })),
      progress: progress ? { status: progress.status, score: progress.score, accuracy: progress.accuracy, opened: progress.opened, notes: progress.notes, hypotheses: progress.hypotheses, links: progress.links, timeline: progress.timeline, hintsUsed: progress.hintsUsed, taskPoints: progress.taskPoints, completedAt: progress.completedAt } : null,
    };
  };

  // ---------- public: catalogue and case detail ----------
  app.get(`${P}/cases`, wrap(async (req, res) => {
    const viewer = await identify(req);
    const rows = (await db.query("SELECT * FROM bounty_cases WHERE status = 'published' ORDER BY sort, id")).rows;
    const mine = viewer ? new Map((await db.query('SELECT case_id, status, score, accuracy FROM bounty_progress WHERE user_id = $1', [viewer.id])).rows.map((r) => [r.case_id, r])) : new Map();
    const cases = [];
    for (const c of rows) {
      const a = await access(req, c);
      const pr = mine.get(c.id);
      const meta = {
        id: c.id, title: c.title, summary: c.summary, kind: c.kind, level: c.level, difficulty: c.difficulty,
        tier: c.tier, pointsTotal: c.points_total, locked: !a.allowed,
      };
      cases.push({ ...meta, progress: pr ? { status: pr.status, score: pr.score, accuracy: pr.accuracy } : null });
    }
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ cases, loggedIn: Boolean(viewer) });
  }));

  app.get(`${P}/cases/:id`, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    const a = await access(req, c);
    const progress = a.viewer && a.allowed ? await readProgress(a.viewer.id, c.id) : null;
    res.setHeader('Cache-Control', 'private, no-store');
    res.json(await publicCase(c, a, progress));
  }));

  // ---------- progress: start, open evidence, save notes ----------
  app.post(`${P}/cases/:id/start`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    await db.query('INSERT INTO bounty_progress (user_id, case_id) VALUES ($1, $2) ON CONFLICT (user_id, case_id) DO NOTHING', [req.user.id, c.id]);
    res.json({ progress: await readProgress(req.user.id, c.id) });
  }));

  app.post(`${P}/cases/:id/evidence/:eid/open`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    const ev = (await db.query('SELECT * FROM bounty_evidence WHERE case_id = $1 AND id = $2', [c.id, req.params.eid])).rows[0];
    if (!ev) return res.status(404).json({ error: 'not_found' });
    const p = await readProgress(req.user.id, c.id);
    if (!p) return res.status(409).json({ error: 'not_started' });
    const missing = j(ev.requires, []).filter((r) => !p.opened.includes(r));
    if (missing.length) return res.status(409).json({ error: 'locked', missing });
    if (!p.opened.includes(ev.id)) {
      p.opened.push(ev.id);
      await saveProgress(req.user.id, c.id, p);
    }
    res.json({ evidence: { id: ev.id, title: ev.title, kind: ev.kind, characterId: ev.character_id, occurredAt: ev.occurred_at, content: ev.content, opened: true } });
  }));

  const clean = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  app.put(`${P}/cases/:id/progress`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    const p = await readProgress(req.user.id, c.id);
    if (!p) return res.status(409).json({ error: 'not_started' });
    const b = req.body || {};
    const opened = new Set(p.opened);
    const bad = (field) => res.status(400).json({ error: 'invalid_progress', field });
    if (b.notes !== undefined) {
      if (!Array.isArray(b.notes) || b.notes.length > 60) return bad('notes');
      p.notes = b.notes.map((n) => ({ id: clean(n?.id, 40), text: clean(n?.text, 1000) })).filter((n) => n.id && n.text);
    }
    if (b.hypotheses !== undefined) {
      if (!Array.isArray(b.hypotheses) || b.hypotheses.length > 20) return bad('hypotheses');
      const st = ['open', 'supported', 'rejected'];
      p.hypotheses = b.hypotheses.map((h) => ({ id: clean(h?.id, 40), text: clean(h?.text, 500), status: st.includes(h?.status) ? h.status : 'open' })).filter((h) => h.id && h.text);
    }
    if (b.links !== undefined) {
      if (!Array.isArray(b.links) || b.links.length > 80) return bad('links');
      if (b.links.some((l) => !l || !opened.has(l.from) || !opened.has(l.to) || l.from === l.to)) return bad('links');
      p.links = b.links.map((l) => ({ from: l.from, to: l.to, label: clean(l.label, 120) }));
    }
    if (b.timeline !== undefined) {
      if (!Array.isArray(b.timeline) || b.timeline.length > 80) return bad('timeline');
      if (b.timeline.some((t) => !t || !opened.has(t.evidenceId))) return bad('timeline');
      p.timeline = b.timeline.map((t) => ({ evidenceId: t.evidenceId, note: clean(t.note, 300) }));
    }
    await saveProgress(req.user.id, c.id, p);
    res.json({ progress: await readProgress(req.user.id, c.id) });
  }));

  // ---------- tasks: hints, submit, complete ----------
  const taskOf = async (caseId, tid) => (await db.query('SELECT * FROM bounty_tasks WHERE case_id = $1 AND id = $2', [caseId, tid])).rows[0];

  app.post(`${P}/cases/:id/tasks/:tid/hint`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    const task = await taskOf(c.id, req.params.tid);
    if (!task) return res.status(404).json({ error: 'not_found' });
    const p = await readProgress(req.user.id, c.id);
    if (!p) return res.status(409).json({ error: 'not_started' });
    if (p.answers[task.id]?.solved) return res.status(409).json({ error: 'already_solved' });
    const hints = j(task.hints, []);
    const used = Number(p.hintsUsed[task.id] || 0);
    const level = Number(req.body?.level);
    if (level !== used + 1) return res.status(409).json({ error: 'hint_out_of_order', nextLevel: used + 1 });
    if (level > hints.length) return res.status(409).json({ error: 'no_more_hints' });
    p.hintsUsed[task.id] = used + 1;
    await saveProgress(req.user.id, c.id, p);
    res.json({ level, total: hints.length, text: hints[level - 1] });
  }));

  app.post(`${P}/cases/:id/tasks/:tid/submit`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    const task = await taskOf(c.id, req.params.tid);
    if (!task) return res.status(404).json({ error: 'not_found' });
    const p = await readProgress(req.user.id, c.id);
    if (!p) return res.status(409).json({ error: 'not_started' });
    const st = p.answers[task.id] || { attempts: 0, solved: false };
    if (st.solved) return res.json({ correct: true, alreadySolved: true });
    if (st.attempts >= MAX_ATTEMPTS) return res.status(429).json({ error: 'attempts_exhausted' });
    if (task.kind === 'conclusion') {
      // The written conclusion is graded by AI, and only after the player has opened every piece of evidence.
      const unread = (await evidenceOf(c.id)).filter((e) => !(p.opened || []).includes(e.id)).length;
      if (unread) return res.status(409).json({ error: 'read_case_first', unread });
      const text = req.body?.answer?.text;
      if (typeof text !== 'string' || text.trim().length < 20 || text.length > MAX_ANSWER_CHARS) return res.status(400).json({ error: 'invalid_answer' });
      const key = j(task.answer_key, {});
      // The shared Security AI receives the complete private case file and learner progress.
      // This endpoint runs server-side only; answer keys and solution notes never reach the client.
      const [allEvidence, allTasks, allCharacters] = await Promise.all([
        evidenceOf(c.id), tasksOf(c.id), charsOf(c.id),
      ]);
      const caseContext = {
        caseTitle: c.title, caseSummary: c.summary, caseKind: c.kind, caseLevel: c.level,
        caseDifficulty: c.difficulty, background: c.background, goals: j(c.goals, []), scope: j(c.scope, []),
        characters: allCharacters.map((x) => ({ id: x.id, name: x.name, role: x.role, bio: x.bio })),
        evidence: allEvidence.map((e) => ({
          id: e.id, title: e.title, kind: e.kind, characterId: e.character_id,
          occurredAt: e.occurred_at, content: e.content, requires: j(e.requires, []),
        })),
        tasks: allTasks.map((t) => ({
          id: t.id, kind: t.kind, title: t.title, brief: t.brief, explanation: t.explanation,
          hints: j(t.hints, []), answerKey: j(t.answer_key, {}),
          learnerResult: {
            solved: Boolean(p.answers[t.id]?.solved), attempts: p.answers[t.id]?.attempts || 0,
            submittedAnswer: p.answers[t.id]?.answer || null,
          },
        })),
        keyPoints: key.groups || [],
        explanation: task.explanation,
        studentProgress: {
          openedEvidence: p.opened, notes: p.notes, hypotheses: p.hypotheses,
          links: p.links, timeline: p.timeline, hintsUsed: p.hintsUsed,
          taskResults: Object.fromEntries(Object.entries(p.answers).map(([id, value]) => [id, {
            solved: Boolean(value?.solved), attempts: value?.attempts || 0, score: value?.score ?? null,
          }])),
        },
        text,
      };
      const graded = await gradeConclusion(process.env, caseContext, undefined, meter);
      // A failed grader call costs no attempt, so the player is never penalised for an outage.
      if (!graded.ok) return res.status(503).json({ error: 'grader_unavailable' });
      st.attempts += 1;
      st.score = graded.score;
      st.answer = text.trim().slice(0, MAX_ANSWER_CHARS);
      p.answers[task.id] = st;
      const solved = graded.score >= PASS_SCORE;
      let awarded = 0;
      if (solved) {
        st.solved = true;
        const firstTry = st.attempts === 1;
        awarded = Math.round(task.points * (graded.score / 100) * (firstTry ? 1 : 0.5));
        p.taskPoints[task.id] = { awarded, firstTry };
        if (awarded > 0) {
          try {
            await db.query('INSERT INTO rewards_once (user_id, ref) VALUES ($1, $2)', [req.user.id, `bounty:${c.id}:${task.id}`]);
            await credit(req.user.id, awarded, `bounty ${c.id}:${task.id}`);
          } catch { /* already paid for this task */ }
        }
      }
      await saveProgress(req.user.id, c.id, p);
      return res.json({
        correct: solved, score: graded.score, feedback: solved ? graded.feedback : 'استنتاجك يحتاج إلى ربط أوضح بين الوقائع والأدلة، ومراجعة التسلسل والمنطق الذي يدعم النتيجة.', attempts: st.attempts,
        remainingAttempts: MAX_ATTEMPTS - st.attempts,
        ...(solved ? { awarded, explanation: task.explanation } : {}),
      });
    }
    const correct = gradeAnswer(task, j(task.answer_key, {}), req.body?.answer);
    if (correct === null) return res.status(400).json({ error: 'invalid_answer' });
    st.attempts += 1;
    // Retain only the validated, bounded answer shape so Security AI can understand the learner's full work.
    if (task.kind === 'analysis' || task.kind === 'hypothesis') {
      st.answer = { choice: req.body.answer.choice.slice(0, 120) };
    } else if (task.kind === 'link') {
      st.answer = { links: req.body.answer.links.map((link) => ({ from: link.from.slice(0, 40), to: link.to.slice(0, 40) })) };
    } else if (task.kind === 'timeline') {
      st.answer = { order: req.body.answer.order.map((id) => id.slice(0, 40)) };
    }
    p.answers[task.id] = st;
    if (correct) {
      st.solved = true;
      const hintsUsed = Number(p.hintsUsed[task.id] || 0);
      const firstTry = st.attempts === 1;
      const awarded = Math.round(task.points * Math.max(0, 1 - 0.25 * hintsUsed) * (firstTry ? 1 : 0.5));
      p.taskPoints[task.id] = { awarded, firstTry };
      if (awarded > 0) {
        try {
          await db.query('INSERT INTO rewards_once (user_id, ref) VALUES ($1, $2)', [req.user.id, `bounty:${c.id}:${task.id}`]);
          await credit(req.user.id, awarded, `bounty ${c.id}:${task.id}`);
        } catch { /* already paid for this task */ }
      }
    }
    await saveProgress(req.user.id, c.id, p);
    res.json({
      correct, attempts: st.attempts, remainingAttempts: MAX_ATTEMPTS - st.attempts,
      ...(correct ? { awarded: p.taskPoints[task.id].awarded, explanation: task.explanation } : {}),
    });
  }));

  const issueCertificate = async (userId, c, accuracy, score) => {
    const existing = (await db.query('SELECT * FROM bounty_certificates WHERE user_id = $1 AND case_id = $2', [userId, c.id])).rows[0];
    if (existing) return existing;
    const certNo = `SAT-BNT-${new Date().getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
    await db.query('INSERT INTO bounty_certificates (user_id, case_id, cert_no, score, accuracy) VALUES ($1,$2,$3,$4,$5)', [userId, c.id, certNo, score, accuracy]);
    return (await db.query('SELECT * FROM bounty_certificates WHERE user_id = $1 AND case_id = $2', [userId, c.id])).rows[0];
  };

  app.post(`${P}/cases/:id/complete`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    const p = await readProgress(req.user.id, c.id);
    if (!p) return res.status(409).json({ error: 'not_started' });
    const tasks = await tasksOf(c.id);
    const remaining = tasks.filter((t) => !p.answers[t.id]?.solved).map((t) => t.id);
    if (remaining.length) return res.status(409).json({ error: 'incomplete', remaining });
    const first = p.status !== 'completed';
    p.status = 'completed';
    p.completedAt = p.completedAt || now();
    const { total } = await saveProgress(req.user.id, c.id, p);
    if (first) {
      try {
        await db.query('INSERT INTO rewards_once (user_id, ref) VALUES ($1, $2)', [req.user.id, `bounty:${c.id}:complete`]);
        await credit(req.user.id, CASE_BONUS_POINTS, `bounty case complete ${c.id}`);
      } catch { /* already paid */ }
    }
    const eligible = p.accuracy >= CERT_MIN_ACCURACY;
    const cert = eligible ? await issueCertificate(req.user.id, c, p.accuracy, p.score) : null;
    res.json({
      status: 'completed', tasks: total, score: p.score, accuracy: p.accuracy,
      certificate: cert ? { certNo: cert.cert_no, issuedAt: cert.issued_at, caseId: c.id } : null,
      certificateReason: eligible ? null : 'accuracy_below_minimum', minAccuracy: CERT_MIN_ACCURACY,
    });
  }));

  // ---------- lab: a simulated target per case, open for a limited time ----------
  // The site only shows what the learner has unlocked: staff names/roles and opened evidence.
  const LAB_MINUTES = 120;
  const liveSession = async (userId, caseId) => {
    const r = (await db.query('SELECT * FROM bounty_lab_sessions WHERE user_id = $1 AND case_id = $2 AND stopped_at IS NULL ORDER BY id DESC', [userId, caseId])).rows[0];
    if (!r) return null;
    const expires = new Date(r.expires_at).getTime();
    return expires > Date.now() ? { expiresAt: new Date(expires).toISOString() } : null;
  };
  const labState = (caseId, s) => ({
    active: Boolean(s), url: `/lab/${caseId}`,
    expiresAt: s ? s.expiresAt : null,
    remainingSeconds: s ? Math.max(0, Math.floor((new Date(s.expiresAt).getTime() - Date.now()) / 1000)) : 0,
  });

  app.get(`${P}/cases/:id/lab`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    res.setHeader('Cache-Control', 'private, no-store');
    res.json(labState(c.id, await liveSession(req.user.id, c.id)));
  }));

  app.post(`${P}/cases/:id/lab/start`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    if (!(await readProgress(req.user.id, c.id))) return res.status(409).json({ error: 'not_started' });
    const expiresAt = new Date(Date.now() + LAB_MINUTES * 60000).toISOString();
    await db.query('UPDATE bounty_lab_sessions SET stopped_at = $1 WHERE user_id = $2 AND case_id = $3 AND stopped_at IS NULL', [now(), req.user.id, c.id]);
    await db.query('INSERT INTO bounty_lab_sessions (user_id, case_id, created_at, expires_at) VALUES ($1, $2, $3, $4)', [req.user.id, c.id, now(), expiresAt]);
    res.json(labState(c.id, { expiresAt }));
  }));

  app.post(`${P}/cases/:id/lab/stop`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    await db.query('UPDATE bounty_lab_sessions SET stopped_at = $1 WHERE user_id = $2 AND case_id = $3 AND stopped_at IS NULL', [now(), req.user.id, c.id]);
    res.json(labState(c.id, null));
  }));

  app.get(`${P}/cases/:id/lab/site`, auth, wrap(async (req, res) => {
    const c = await loadCase(req.params.id);
    if (!c) return res.status(404).json({ error: 'not_found' });
    if (!(await enforce(req, res, c))) return;
    const s = await liveSession(req.user.id, c.id);
    if (!s) return res.status(410).json({ error: 'lab_inactive' });
    const p = await readProgress(req.user.id, c.id);
    if (!p) return res.status(409).json({ error: 'not_started' });
    const opened = new Set(p.opened);
    const staff = (await charsOf(c.id)).map((ch) => ({ id: ch.id, name: ch.name, role: ch.role }));
    const records = (await evidenceOf(c.id)).filter((e) => opened.has(e.id))
      .map((e) => ({ id: e.id, title: e.title, kind: e.kind, content: e.content, occurredAt: e.occurred_at, characterId: e.character_id }));
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ site: { name: c.title, summary: c.summary }, staff, records, session: labState(c.id, s) });
  }));

  app.get(`${P}/certificates`, auth, wrap(async (req, res) => {
    const rows = (await db.query('SELECT cert_no, case_id, score, accuracy, issued_at FROM bounty_certificates WHERE user_id = $1 ORDER BY issued_at DESC', [req.user.id])).rows;
    res.json({ certificates: rows.map((r) => ({ certNo: r.cert_no, caseId: r.case_id, score: r.score, accuracy: r.accuracy, issuedAt: r.issued_at })) });
  }));

  // ---------- admin: author cases (answer keys are returned to admins only) ----------
  app.get(`${P}/admin/cases`, auth, adminOnly, wrap(async (req, res) => {
    const rows = (await db.query('SELECT id, title, kind, level, difficulty, tier, status, sort, points_total, updated_at FROM bounty_cases ORDER BY sort, id')).rows;
    res.json({ cases: rows });
  }));

  app.get(`${P}/admin/cases/:id`, auth, adminOnly, wrap(async (req, res) => {
    const c = await loadCase(req.params.id, { admin: true });
    if (!c) return res.status(404).json({ error: 'not_found' });
    res.json({
      case: { ...c, goals: j(c.goals, []), scope: j(c.scope, []) },
      characters: await charsOf(c.id), evidence: await evidenceOf(c.id),
      tasks: (await tasksOf(c.id)).map((t) => ({ ...t, hints: j(t.hints, []), answer_key: j(t.answer_key, {}) })),
    });
  }));

  app.put(`${P}/admin/cases/:id`, auth, adminOnly, wrap(async (req, res) => {
    const err = validateCasePayload(req.params.id, req.body);
    if (err) return res.status(400).json({ error: err });
    const { case: c } = req.body;
    const characters = req.body.characters || [];
    const evidence = req.body.evidence || [];
    const tasks = req.body.tasks || [];
    const pointsTotal = tasks.reduce((n, t) => n + t.points, 0);
    if (c.status === 'published' && tasks.length === 0) return res.status(400).json({ error: 'published_without_tasks' });
    const ts = now();
    await db.query(
      `INSERT INTO bounty_cases (id, kind, level, difficulty, tier, status, title, summary, background, goals, scope, sort, points_total, created_at, updated_at, published_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14,$15)
       ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, level = EXCLUDED.level, difficulty = EXCLUDED.difficulty, tier = EXCLUDED.tier,
         status = EXCLUDED.status, title = EXCLUDED.title, summary = EXCLUDED.summary, background = EXCLUDED.background,
         goals = EXCLUDED.goals, scope = EXCLUDED.scope, sort = EXCLUDED.sort, points_total = EXCLUDED.points_total,
         updated_at = EXCLUDED.updated_at, published_at = COALESCE(bounty_cases.published_at, EXCLUDED.published_at)`,
      [req.params.id, c.kind, c.level, c.difficulty, c.tier, c.status, c.title.trim(), clean(c.summary, 400), clean(c.background, 4000),
        JSON.stringify(c.goals || []), JSON.stringify(c.scope || []), Number(c.sort) || 0, pointsTotal, ts,
        c.status === 'published' ? ts : null]);
    for (const x of characters) {
      await db.query(
        `INSERT INTO bounty_characters (id, case_id, name, role, bio, statement, alibi, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (case_id, id) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, bio = EXCLUDED.bio, statement = EXCLUDED.statement, alibi = EXCLUDED.alibi, sort = EXCLUDED.sort`,
        [x.id, req.params.id, clean(x.name, 80), x.role, clean(x.bio, 600), clean(x.statement, 2000), clean(x.alibi, 600), Number(x.sort) || 0]);
    }
    for (const e of evidence) {
      await db.query(
        `INSERT INTO bounty_evidence (id, case_id, kind, title, content, occurred_at, character_id, requires, tags, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (case_id, id) DO UPDATE SET kind = EXCLUDED.kind, title = EXCLUDED.title, content = EXCLUDED.content, occurred_at = EXCLUDED.occurred_at,
           character_id = EXCLUDED.character_id, requires = EXCLUDED.requires, tags = EXCLUDED.tags, sort = EXCLUDED.sort`,
        [e.id, req.params.id, e.kind, clean(e.title, 160), clean(e.content, 20000), e.occurredAt || null, e.characterId || null,
          JSON.stringify(e.requires || []), JSON.stringify(e.tags || []), Number(e.sort) || 0]);
    }
    for (const t of tasks) {
      await db.query(
        `INSERT INTO bounty_tasks (id, case_id, kind, sort, title, brief, points, hints, answer_key, explanation) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (case_id, id) DO UPDATE SET kind = EXCLUDED.kind, sort = EXCLUDED.sort, title = EXCLUDED.title, brief = EXCLUDED.brief,
           points = EXCLUDED.points, hints = EXCLUDED.hints, answer_key = EXCLUDED.answer_key, explanation = EXCLUDED.explanation`,
        [t.id, req.params.id, t.kind, Number(t.sort) || 0, clean(t.title, 160), clean(t.brief, 2000), t.points,
          JSON.stringify(t.hints), JSON.stringify(t.answer_key || {}), clean(t.explanation, 2000)]);
    }
    res.json({ ok: true, id: req.params.id, status: c.status, pointsTotal });
  }));
}
