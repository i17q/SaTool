import { staffModerate, staffPerformance } from './roles.js';
// Specializations: a fixed catalog (content/specializations.js) plus admin-controlled availability and per-user plans.
// One mandatory core (Python) and at most MAX_OPTIONAL chosen extras. A specialization is selectable only while it is
// published AND has at least one published track with lessons, so nothing unfinished is ever offered.
import { SPECS, CATEGORIES, CORE_ID } from './content/specializations.js';

export const MAX_OPTIONAL = 2;
// Only these are open; every other specialization is under maintenance until the admin opens it.
export const OPEN_BY_DEFAULT = new Set(['python', 'web-dev', 'cyber-fundamentals', 'ai', 'cloud-computing', 'ethical-hacking', 'network-security', 'web-security', 'blue-team', 'forensics', 'incident-response', 'cryptography', 'software-dev', 'javascript', 'mobile-dev', 'game-dev', 'red-team', 'malware-analysis', 'cloud-security', 'linux-admin', 'ml', 'data-analysis', 'data-science', 'deep-learning', 'python-automation', 'devops', 'databases', 'system-admin', 'network-admin', 'virtualization']);
const DEFAULTS = {
  'cyber-fundamentals': { published: true, trackIds: ['cyber-basics'] },
  python: { published: true, trackIds: ['python-core'] },
  'web-dev': { published: true, trackIds: ['web-basics'] },
  ai: { published: true, trackIds: ['ai-basics'] },
  'cloud-computing': { published: true, trackIds: ['cloud-basics'] },
  'ethical-hacking': { published: true, trackIds: ['ethical-hacking-track'] },
  'network-security': { published: true, trackIds: ['network-security-track'] },
  'web-security': { published: true, trackIds: ['web-security-track'] },
  'blue-team': { published: true, trackIds: ['blue-team-track'] },
  forensics: { published: true, trackIds: ['forensics-track'] },
  'incident-response': { published: true, trackIds: ['incident-response-track'] },
  cryptography: { published: true, trackIds: ['cryptography-track'] },
  'software-dev': { published: true, trackIds: ['software-dev-track'] },
  'javascript': { published: true, trackIds: ['javascript-track'] },
  'mobile-dev': { published: true, trackIds: ['mobile-dev-track'] },
  'game-dev': { published: true, trackIds: ['game-dev-track'] },
  'red-team': { published: true, trackIds: ['red-team-track'] },
  'malware-analysis': { published: true, trackIds: ['malware-analysis-track'] },
  'cloud-security': { published: true, trackIds: ['cloud-security-track'] },
  'linux-admin': { published: true, trackIds: ['linux-admin-track'] },
  'ml': { published: true, trackIds: ['ml-track'] },
  'data-analysis': { published: true, trackIds: ['data-analysis-track'] },
  'data-science': { published: true, trackIds: ['data-science-track'] },
  'deep-learning': { published: true, trackIds: ['deep-learning-track'] },
  'python-automation': { published: true, trackIds: ['python-automation-track'] },
  'devops': { published: true, trackIds: ['devops-track'] },
  'databases': { published: true, trackIds: ['databases-track'] },
  'system-admin': { published: true, trackIds: ['system-admin-track'] },
  'network-admin': { published: true, trackIds: ['network-admin-track'] },
  'virtualization': { published: true, trackIds: ['virtualization-track'] },
};
const BUILTIN = new Set(SPECS.map((s) => s.id));
const SPEC_ID_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;
const CAT_IDS = new Set(CATEGORIES.map((c) => c.id));
const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const list = (v, n, k) => (Array.isArray(v) ? v : String(v ?? '').split('\n')).map((x) => clip(x, n)).filter(Boolean).slice(0, k);
// A specialization created by the admin. Same shape as the bundled catalog entries.
export function cleanSpec(x, id) {
  return {
    id, cat: CAT_IDS.has(x?.cat) && x.cat !== 'core' ? x.cat : 'dev', ar: clip(x?.ar, 80), en: clip(x?.en, 80) || clip(x?.ar, 80),
    icon: clip(x?.icon, 8) || '📘', level: ['beginner', 'intermediate', 'advanced', 'expert'].includes(x?.level) ? x.level : 'beginner',
    hours: Math.min(Math.max(Number(x?.hours) || 10, 1), 500), desc: clip(x?.desc, 600), goals: list(x?.goals, 200, 10), skills: list(x?.skills, 60, 15),
    prereqs: list(x?.prereqs, 40, 5).filter((p) => SPEC_ID_RE.test(p)),
  };
}

export function mountSpecs(app, { db, auth, adminOnly, wrap, safeJson, identify, loadTracks, outline, progressOf, entitlements }) {
  // bundled catalog plus specializations the admin created from the panel
  const allSpecs = async () => {
    const rows = (await db.query('SELECT id, data FROM custom_specs ORDER BY created_at, id')).rows;
    const extra = rows.filter((r) => !BUILTIN.has(r.id)).map((r) => ({ ...cleanSpec(safeJson(r.data, {}), r.id), custom: true }));
    return [...SPECS, ...extra];
  };
  const specMap = async () => new Map((await allSpecs()).map((s) => [s.id, s]));
  const settings = async () => {
    const rows = (await db.query('SELECT spec_id, published, track_ids, maintenance FROM spec_settings')).rows;
    const m = new Map(rows.map((r) => [r.spec_id, { published: Boolean(r.published), trackIds: safeJson(r.track_ids, []), maintenance: r.maintenance === null || r.maintenance === undefined ? undefined : Boolean(r.maintenance) }]));
    return (id) => {
      const x = m.get(id) || DEFAULTS[id] || { published: false, trackIds: [] };
      return { ...x, maintenance: x.maintenance ?? !OPEN_BY_DEFAULT.has(id) };
    };
  };

  // counts and learner progress for every spec, from the real tracks
  const hasLab = (l) => Boolean(l.lab);
  const summarize = async (userId, admin) => {
    const st = await settings();
    const tracks = new Map((await loadTracks(admin)).map((t) => [t.id, t]));
    const prog = userId ? await progressOf(userId) : { lessons: {}, exams: {} };
    const out = {};
    for (const s of await allSpecs()) {
      const cfg = st(s.id);
      let units = 0, lessons = 0, done = 0, minutes = 0, certified = 0, next = null, practiceTotal = 0, practiceDone = 0;
      const attached = []; const levels = new Set([s.level]);
      for (const tid of cfg.trackIds) {
        const t = tracks.get(tid); if (!t) continue;
        const o = await outline(t, admin);
        const ls = o.units.flatMap((u) => u.lessons);
        if (!ls.length) continue;
        attached.push(t.id);
        for (const lesson of ls) levels.add(lesson.level || t.level || s.level);
        units += o.units.length; lessons += ls.length; minutes += ls.reduce((n, l) => n + (l.minutes || 0), 0);
        done += ls.filter((l) => prog.lessons[l.id]?.done).length;
        practiceTotal += ls.filter(hasLab).length; practiceDone += ls.filter((l) => hasLab(l) && prog.lessons[l.id]?.lab).length;
        if (!next) { const n = ls.find((l) => !prog.lessons[l.id]?.done); if (n) next = { trackId: t.id, lessonId: n.id, title: n.title, minutes: n.minutes || 0 }; }
        if (prog.exams[`final:${t.id}`]?.passed) certified++;
      }
      out[s.id] = { next, levels: [...levels], practice: { done: practiceDone, total: practiceTotal }, published: cfg.published, maintenance: cfg.maintenance, trackIds: cfg.trackIds, tracks: attached, available: !cfg.maintenance && cfg.published && attached.length > 0, units, lessons, done, minutes, certified };
    }
    return out;
  };
  // lessons of a track whose every specialization is under maintenance are closed to learners, enforced here and not just hidden
  const closedTracks = async () => {
    const st = await settings(); const attachedTo = new Map();
    for (const sp of await allSpecs()) for (const tid of st(sp.id).trackIds) { const a = attachedTo.get(tid) || []; a.push(st(sp.id).maintenance); attachedTo.set(tid, a); }
    return new Set([...attachedTo].filter(([, a]) => a.every(Boolean)).map(([t]) => t));
  };
  app.use('/api/learn', wrap(async (req, res, next) => {
    let m, track = null;
    if ((m = /^\/tracks\/([^/]+)\/?$/i.exec(req.path))) track = m[1];
    else if ((m = /^\/lessons\/([^/]+)/i.exec(req.path))) track = (await db.query('SELECT track_id FROM learn_lessons WHERE id = $1', [m[1]])).rows[0]?.track_id;
    else if ((m = /^\/exams\/(?:final:([^:/]+)|unit:([^:/]+):)/i.exec(decodeURIComponent(req.path)))) track = m[1] || m[2];
    if (!track || !(await closedTracks()).has(track)) return next();
    const u = await (async () => { try { return req.headers.authorization ? await identify(req) : null; } catch { return null; } })();
    if (u && ['admin', 'super_admin'].includes(u.role)) return next();
    return res.status(503).json({ error: 'spec_maintenance' });
  }));
  const planOf = async (userId) => { const m = await specMap(); return (await db.query('SELECT spec_id FROM user_specs WHERE user_id = $1 ORDER BY added_at', [userId])).rows.map((r) => r.spec_id).filter((id) => m.has(id) && id !== CORE_ID); };

  const maxOptional = async (uid) => (entitlements ? entitlements.limitOf(uid, 'roadmap.optional_specs') : MAX_OPTIONAL);
  app.locals.specs = { summarize, planOf, all: allSpecs };
  const card = (s, x) => ({ id: s.id, cat: s.cat, ar: s.ar, en: s.en, icon: s.icon, level: s.level, levels: x.levels || [s.level], hours: s.hours, desc: s.desc, available: x.available, maintenance: x.maintenance, lessons: x.lessons, done: x.done, next: x.next, practice: x.practice });

  app.get('/api/learn/specs', auth, wrap(async (req, res) => {
    const sum = await summarize(req.user.id, false);
    res.json({ categories: CATEGORIES, max: await maxOptional(req.user.id), core: CORE_ID, plan: await planOf(req.user.id), specs: (await allSpecs()).map((s) => card(s, sum[s.id])) });
  }));

  app.get('/api/learn/specs/:id', auth, wrap(async (req, res) => {
    const byId = await specMap();
    const s = byId.get(req.params.id);
    if (!s) return res.status(404).json({ error: 'not_found' });
    const sum = (await summarize(req.user.id, false))[s.id];
    const tracks = new Map((await loadTracks(false)).map((t) => [t.id, t]));
    const prog = await progressOf(req.user.id);
    const curriculum = [];
    for (const tid of sum.tracks) {
      const t = tracks.get(tid); const o = await outline(t);
      curriculum.push({ id: t.id, title: t.title, level: t.level, goals: t.goals, skills: t.skills, requirements: t.requirements,
        units: o.units.map((u) => ({ id: u.id, title: u.title, lessons: u.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, done: Boolean(prog.lessons[l.id]?.done), hasLab: Boolean(l.lab), hasExercises: Boolean(l.exercises?.length), quiz: (l.quiz || []).length })) })),
        final: Boolean(prog.exams[`final:${t.id}`]?.passed) });
    }
    const plan = await planOf(req.user.id);
    res.json({
      spec: { ...card(s, sum), goals: s.goals, skills: s.skills, prereqs: s.prereqs.map((p) => ({ id: p, ar: byId.get(p)?.ar || p })) },
      stats: { practice: sum.practice, units: sum.units, lessons: sum.lessons, done: sum.done, minutes: sum.minutes, labs: curriculum.flatMap((c) => c.units.flatMap((u) => u.lessons)).filter((l) => l.hasLab).length,
        quizzes: curriculum.flatMap((c) => c.units.flatMap((u) => u.lessons)).reduce((n, l) => n + l.quiz, 0), exams: curriculum.length },
      curriculum, inPlan: s.id === CORE_ID || plan.includes(s.id), core: s.id === CORE_ID, planFull: plan.length >= (await maxOptional(req.user.id)),
    });
  }));

  app.post('/api/learn/plan', auth, wrap(async (req, res) => {
    const id = String(req.body?.specId || '');
    const s = (await specMap()).get(id);
    if (!s || id === CORE_ID) return res.status(400).json({ error: 'invalid_request' });
    const sp = (await summarize(req.user.id, false))[id];
    if (sp.maintenance) return res.status(503).json({ error: 'spec_maintenance' });
    if (!sp.available) return res.status(403).json({ error: 'spec_not_available' });
    const plan = await planOf(req.user.id);
    if (plan.includes(id)) return res.json({ plan });
    if (plan.length >= (await maxOptional(req.user.id))) return res.status(409).json({ error: 'plan_full' });
    await db.query('INSERT INTO user_specs (user_id, spec_id, added_at) VALUES ($1,$2,$3)', [req.user.id, id, new Date().toISOString()]);
    res.status(201).json({ plan: await planOf(req.user.id) });
  }));

  app.delete('/api/learn/plan/:id', auth, wrap(async (req, res) => {
    if (req.params.id === CORE_ID) return res.status(400).json({ error: 'core_required' });
    await db.query('DELETE FROM user_specs WHERE user_id = $1 AND spec_id = $2', [req.user.id, req.params.id]);
    res.json({ plan: await planOf(req.user.id) });
  }));

  // ---- Python lab: code is run in the learner's own browser, so the server only stores their code and completion (no rewards depend on it) ----
  app.get('/api/learn/pylab', auth, wrap(async (req, res) => {
    const rows = (await db.query('SELECT task_id, code, done FROM py_progress WHERE user_id = $1', [req.user.id])).rows;
    res.json({ tasks: Object.fromEntries(rows.map((r) => [r.task_id, { code: r.code, done: Boolean(r.done) }])) });
  }));
  app.put('/api/learn/pylab/:task', auth, wrap(async (req, res) => {
    const id = req.params.task;
    if (!/^[a-z0-9-]{1,40}$/.test(id)) return res.status(400).json({ error: 'invalid_request' });
    const code = typeof req.body?.code === 'string' ? req.body.code.slice(0, 20000) : '';
    const now = new Date().toISOString();
    const ex = (await db.query('SELECT done FROM py_progress WHERE user_id = $1 AND task_id = $2', [req.user.id, id])).rows[0];
    const done = req.body?.done || ex?.done ? 1 : 0; // completion is never taken back by a later save
    if (ex) await db.query('UPDATE py_progress SET code = $1, done = $2, updated_at = $3 WHERE user_id = $4 AND task_id = $5', [code, done, now, req.user.id, id]);
    else await db.query('INSERT INTO py_progress (user_id, task_id, code, done, updated_at) VALUES ($1,$2,$3,$4,$5)', [req.user.id, id, code, done, now]);
    res.json({ ok: true, done: Boolean(done) });
  }));

  // What stops a specialization from being opened, and what is only worth a look.
  const readiness = async (spec, cfg, tracks) => {
    const block = [], warn = []; let pub = 0, drafts = 0, quizzes = 0;
    const attached = cfg.trackIds.map((id) => tracks.get(id)).filter(Boolean);
    if (!attached.length) block.push('لا يوجد مسار مرتبط بالتخصص');
    for (const t of attached) {
      const all = (await outline(t, true)).units.flatMap((u) => u.lessons), live = (await outline(t, false)).units.flatMap((u) => u.lessons);
      pub += live.length; drafts += all.length - live.length; quizzes += live.reduce((n, l) => n + (l.quiz?.length || 0), 0);
      if (!t.published) warn.push(`المسار «${t.title}» غير منشور`);
    }
    if (attached.length && !pub) block.push('لا يوجد أي درس منشور في المسارات المرتبطة');
    if (drafts) warn.push(`${drafts} درس مسودة غير منشور`);
    if (pub && quizzes < 8) warn.push('أسئلة الاختبارات قليلة (أقل من 8)');
    if ((spec.goals || []).length < 2) warn.push('أضف هدفين على الأقل');
    if (!(spec.skills || []).length) warn.push('أضف مهارات التخصص');
    if (String(spec.desc || '').length < 20) warn.push('الوصف قصير');
    return { ok: !block.length, block, warn, published: pub, drafts };
  };
  // ---- admin ----
  app.get('/api/admin/learn/specs', auth, staffModerate, wrap(async (_req, res) => {
    const sum = await summarize(null, true);
    const users = (await db.query('SELECT spec_id, COUNT(*) AS n FROM user_specs GROUP BY spec_id')).rows;
    const n = Object.fromEntries(users.map((r) => [r.spec_id, Number(r.n)]));
    const list = await allSpecs(); const st = await settings(); const tmap = new Map((await loadTracks(true)).map((t) => [t.id, t]));
    const ready = {}; for (const sp of list) ready[sp.id] = await readiness(sp, st(sp.id), tmap);
    res.json({ categories: CATEGORIES.filter((c) => c.id !== 'core'), specs: list.map((s) => ({ ready: ready[s.id], id: s.id, ar: s.ar, en: s.en, icon: s.icon, cat: s.cat, custom: Boolean(s.custom), level: s.level, hours: s.hours, desc: s.desc, goals: s.goals, skills: s.skills, prereqs: s.prereqs, ...sum[s.id], learners: n[s.id] || 0 })), tracks: (await loadTracks(true)).map((t) => ({ id: t.id, title: t.title, published: t.published })) });
  }));
  // Learning performance for admins: aggregates only, no learner names or per-person data.
  app.get('/api/admin/learn/performance', auth, staffPerformance, wrap(async (_req, res) => {
    const sum = await summarize(null, true);
    const tracks = new Map((await loadTracks(true)).map((t) => [t.id, t]));
    const bag = (rows, k) => new Map(rows.map((r) => [r[k], r]));
    const prog = bag((await db.query('SELECT lesson_id, COUNT(*) AS started, SUM(passed) AS done, SUM(lab_done) AS labs, AVG(seconds) AS secs FROM learn_progress GROUP BY lesson_id')).rows, 'lesson_id');
    const att = bag((await db.query('SELECT scope, COUNT(*) AS n, SUM(passed) AS p, AVG(score) AS a FROM learn_attempts GROUP BY scope')).rows, 'scope');
    const num = (v) => Number(v) || 0;
    const specs = []; const lessonRows = [];
    for (const s of await allSpecs()) {
      const x = sum[s.id]; if (!x || !x.tracks.length) continue;
      const ids = []; let examN = 0, examSum = 0, examPass = 0, examAtt = 0;
      for (const tid of x.tracks) {
        const o = await outline(tracks.get(tid), true);
        for (const u of o.units) {
          for (const l of u.lessons) { ids.push(l.id); const a = att.get(`lesson:${l.id}`), p = prog.get(l.id); lessonRows.push({ spec: s.ar, track: tid, id: l.id, title: l.title, started: num(p?.started), done: num(p?.done), attempts: num(a?.n), failRate: a && num(a.n) ? Math.round(((num(a.n) - num(a.p)) / num(a.n)) * 100) : null, avgScore: a ? Math.round(num(a.a)) : null, avgMinutes: p ? Math.round(num(p.secs) / 60) : null, labs: num(p?.labs), hasLab: hasLab(l) }); }
          const ua = att.get(`unit:${tid}:${u.id}`); if (ua) { examAtt += num(ua.n); examPass += num(ua.p); examN += num(ua.n); examSum += num(ua.a) * num(ua.n); }
        }
        const fa = att.get(`final:${tid}`); if (fa) { examAtt += num(fa.n); examPass += num(fa.p); examN += num(fa.n); examSum += num(fa.a) * num(fa.n); }
      }
      const ph = ids.map((_, i) => `$${i + 1}`).join(',');
      const perUser = (await db.query(`SELECT user_id, COUNT(*) AS c FROM learn_progress WHERE passed = 1 AND lesson_id IN (${ph}) GROUP BY user_id`, ids)).rows;
      const started = (await db.query(`SELECT COUNT(DISTINCT user_id) AS n FROM learn_progress WHERE lesson_id IN (${ph})`, ids)).rows[0];
      const finished = perUser.filter((r) => num(r.c) >= ids.length).length;
      const enrolled = s.id === CORE_ID ? num((await db.query('SELECT COUNT(*) AS n FROM users')).rows[0].n) : num((await db.query('SELECT COUNT(*) AS n FROM user_specs WHERE spec_id = $1', [s.id])).rows[0].n);
      specs.push({ id: s.id, ar: s.ar, icon: s.icon, lessons: ids.length, enrolled, started: num(started.n), finished, completionRate: num(started.n) ? Math.round((finished / num(started.n)) * 100) : 0,
        lessonsCompleted: perUser.reduce((n, r) => n + num(r.c), 0), examAttempts: examAtt, examPassRate: examAtt ? Math.round((examPass / examAtt) * 100) : null, avgExamScore: examN ? Math.round(examSum / examN) : null });
    }
    const hardest = lessonRows.filter((l) => l.attempts >= 1 && l.failRate !== null).sort((a, b) => b.failRate - a.failRate || b.attempts - a.attempts).slice(0, 8);
    const labs = lessonRows.filter((l) => l.labs > 0).sort((a, b) => b.labs - a.labs).slice(0, 5).map((l) => ({ name: `تدريب: ${l.title}`, count: l.labs }));
    const py = (await db.query('SELECT task_id, SUM(done) AS n FROM py_progress GROUP BY task_id ORDER BY n DESC LIMIT 5')).rows.filter((r) => num(r.n) > 0).map((r) => ({ name: `مختبر بايثون: ${r.task_id}`, count: num(r.n) }));
    const exams = [...att.entries()].filter(([k]) => !k.startsWith('lesson:')).map(([k, v]) => ({ name: k.startsWith('final:') ? `الاختبار النهائي: ${k.slice(6)}` : `اختبار وحدة: ${k.split(':').slice(1).join(' / ')}`, count: num(v.n) })).sort((a, b) => b.count - a.count).slice(0, 5);
    const quizzes = lessonRows.filter((l) => l.attempts > 0).sort((a, b) => b.attempts - a.attempts).slice(0, 5).map((l) => ({ name: `اختبار درس: ${l.title}`, count: l.attempts }));
    const activities = [...labs, ...py, ...exams, ...quizzes].sort((a, b) => b.count - a.count).slice(0, 8);
    res.json({ specs, hardest, activities, generatedAt: new Date().toISOString() });
  }));
  // create or edit a custom specialization (bundled ones are fixed; only their availability can change)
  app.put('/api/admin/learn/spec-catalog/:id', auth, staffModerate, wrap(async (req, res) => {
    const id = req.params.id;
    if (!SPEC_ID_RE.test(id)) return res.status(400).json({ error: 'invalid_id', message: 'المعرّف: حروف إنجليزية صغيرة وأرقام وشرطة، من 2 إلى 40 حرفاً' });
    if (BUILTIN.has(id)) return res.status(409).json({ error: 'builtin_spec', message: 'هذا تخصص أساسي من النظام ولا يمكن تعديل بياناته' });
    const d = cleanSpec(req.body?.spec, id);
    if (!d.ar) return res.status(400).json({ error: 'title_required', message: 'اسم التخصص بالعربية مطلوب' });
    if (d.desc.length < 10) return res.status(400).json({ error: 'desc_required', message: 'اكتب وصفاً للتخصص (10 أحرف على الأقل)' });
    const ex = (await db.query('SELECT 1 AS x FROM custom_specs WHERE id = $1', [id])).rows[0];
    await db.query(
      `INSERT INTO custom_specs (id, data, created_at) VALUES ($1,$2,$3)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [id, JSON.stringify(d), new Date().toISOString()]);
    // A new specialization starts hidden and under maintenance until the admin attaches a published track and opens it.
    await db.query(
      `INSERT INTO spec_settings (spec_id, published, track_ids, maintenance) VALUES ($1,0,$2,1)
       ON CONFLICT (spec_id) DO NOTHING`,
      [id, '[]']);
    res.json({ ok: true, created: !ex });
  }));
  app.delete('/api/admin/learn/spec-catalog/:id', auth, staffModerate, wrap(async (req, res) => {
    const id = req.params.id;
    if (BUILTIN.has(id)) return res.status(409).json({ error: 'builtin_spec', message: 'لا يمكن حذف تخصص أساسي. أخفِه أو ضعه في الصيانة.' });
    const n = Number((await db.query('SELECT COUNT(*) AS n FROM user_specs WHERE spec_id = $1', [id])).rows[0].n);
    if (n > 0) return res.status(409).json({ error: 'has_learners', message: `لا يمكن الحذف: ${n} متعلم مسجّل في هذا التخصص. أخفِه بدلاً من ذلك.` });
    await db.query('DELETE FROM custom_specs WHERE id = $1', [id]);
    await db.query('DELETE FROM spec_settings WHERE spec_id = $1', [id]);
    res.json({ ok: true });
  }));
  app.put('/api/admin/learn/specs/:id', auth, staffModerate, wrap(async (req, res) => {
    if (!(await specMap()).has(req.params.id)) return res.status(404).json({ error: 'not_found' });
    const spec0 = (await specMap()).get(req.params.id);
    const opening = req.body?.maintenance === false || (req.body?.published && req.body?.maintenance === undefined);
    if (opening) {
      const tmap = new Map((await loadTracks(true)).map((t) => [t.id, t]));
      const ids = (Array.isArray(req.body?.trackIds) ? req.body.trackIds : []).map(String);
      const rd = await readiness(spec0, { trackIds: ids }, tmap);
      if (!rd.ok) return res.status(422).json({ error: 'not_ready', problems: rd.block, message: `لا يمكن فتح التخصص: ${rd.block.join('، ')}` });
    }
    const published = req.body?.published ? 1 : 0;
    const maint = req.body?.maintenance === undefined ? null : req.body.maintenance ? 1 : 0;
    const trackIds = (Array.isArray(req.body?.trackIds) ? req.body.trackIds : []).map((x) => String(x).slice(0, 60)).slice(0, 10);
    await db.query(
      `INSERT INTO spec_settings (spec_id, published, track_ids, maintenance) VALUES ($1,$2,$3,$4)
       ON CONFLICT (spec_id) DO UPDATE SET
         published = EXCLUDED.published,
         track_ids = EXCLUDED.track_ids,
         maintenance = COALESCE(EXCLUDED.maintenance, spec_settings.maintenance)`,
      [req.params.id, published, JSON.stringify(trackIds), maint]);
    res.json({ ok: true });
  }));
}
