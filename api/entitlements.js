// Central plan entitlements: one catalogue of every feature that a plan can unlock or limit.
// Every server route that is plan-gated reads from here, so nothing depends on what the browser sends.
// Values are defaults; the admin can override any value from the admin panel (stored in private_config, no schema change).
// Usage counters live in user_kv (one row per user per feature per period), so they survive restarts.

export const PLAN_IDS = ['free', 'basic', 'pro', 'elite'];
export const PERIODS = ['day', 'month', 'total', 'concurrent'];

// kind 'bool': the feature is open or locked.  kind 'limit': a number per period (0 = locked).
export const FEATURES = [
  // Roadmap (learning tracks)
  { id: 'roadmap.premium_lessons', section: 'roadmap', label: 'الدروس المتقدمة', kind: 'bool', values: { free: false, basic: true, pro: true, elite: true } },
  { id: 'roadmap.optional_specs', section: 'roadmap', label: 'التخصصات الإضافية (بجانب Python الإلزامي)', kind: 'limit', period: 'total', values: { free: 2, basic: 2, pro: 3, elite: 5 } },
  { id: 'roadmap.final_exams', section: 'roadmap', label: 'الاختبارات النهائية للمسارات', kind: 'bool', values: { free: true, basic: true, pro: true, elite: true } },
  // Labs
  { id: 'labs.concurrent', section: 'labs', label: 'المختبرات المفتوحة في وقت واحد', kind: 'limit', period: 'concurrent', values: { free: 1, basic: 2, pro: 5, elite: 10 } },
  { id: 'labs.premium', section: 'labs', label: 'المختبرات المتقدمة', kind: 'bool', values: { free: false, basic: false, pro: false, elite: true } },
  { id: 'labs.runs', section: 'labs', label: 'تشغيل المختبرات (يومياً)', kind: 'limit', period: 'day', values: { free: 5, basic: 30, pro: 80, elite: 200 } },
  // Learning Room (AI assistant)
  { id: 'learning_room.ai_questions', section: 'learning_room', label: 'أسئلة المساعد التعليمي (يومياً)', kind: 'limit', period: 'day', values: { free: 15, basic: 50, pro: 150, elite: 500 } },
  // Assessments
  { id: 'assessments.attempts', section: 'assessments', label: 'محاولات الاختبارات والتقييمات (يومياً)', kind: 'limit', period: 'day', values: { free: 20, basic: 60, pro: 150, elite: 400 } },
  // Bounty Lab
  { id: 'bounty.paid_cases', section: 'bounty', label: 'القضايا المدفوعة', kind: 'bool', values: { free: false, basic: true, pro: true, elite: true } },
  { id: 'bounty.attempts', section: 'bounty', label: 'محاولات القضايا (يومياً)', kind: 'limit', period: 'day', values: { free: 10, basic: 60, pro: 150, elite: 400 } },
  // Marketplace
  { id: 'marketplace.purchases', section: 'marketplace', label: 'مشتريات الأدوات (شهرياً)', kind: 'limit', period: 'month', values: { free: 2, basic: 10, pro: 30, elite: 100 } },
  // Support: automatic AI replies to tickets (monthly). Values approved by the owner on 2026-12-18; editable from admin.
  { id: 'support.auto_replies', section: 'support', label: 'الردود التلقائية للدعم الفني (شهرياً)', kind: 'limit', period: 'month', values: { free: 3, basic: 20, pro: 60, elite: 150 } },
  // AI tools (security scanner)
  { id: 'ai_tools.scans', section: 'ai_tools', label: 'فحوصات الأدوات (يومياً)', kind: 'limit', period: 'day', values: { free: 3, basic: 20, pro: 60, elite: 150 } },
  { id: 'ai_tools.explanations', section: 'ai_tools', label: 'شرح نتائج الفحص بالذكاء الاصطناعي (يومياً)', kind: 'limit', period: 'day', values: { free: 2, basic: 15, pro: 40, elite: 100 } },
  // Courses (links are served by the server only; tier per course is set in course-catalog)
  { id: 'courses.paid', section: 'courses', label: 'الكورسات المدفوعة', kind: 'bool', values: { free: false, basic: true, pro: true, elite: true } },
  { id: 'courses.advanced', section: 'courses', label: 'الكورسات المتقدمة', kind: 'bool', values: { free: false, basic: false, pro: false, elite: true } },
  // Uploads
  { id: 'uploads.tool_storage_mb', section: 'uploads', label: 'مساحة ملفات الأدوات (ميغابايت)', kind: 'limit', period: 'total', values: { free: 100, basic: 250, pro: 500, elite: 1000 } },
  { id: 'marketplace.unlimited_publish', section: 'marketplace', label: 'نشر الأدوات دون فاصل زمني', kind: 'bool', values: { free: false, basic: false, pro: true, elite: true } },
  { id: 'uploads.files', section: 'uploads', label: 'عدد الملفات المرفوعة', kind: 'limit', period: 'total', values: { free: 15, basic: 50, pro: 200, elite: 500 } },
];

const byId = new Map(FEATURES.map((f) => [f.id, f]));
const dayKey = () => new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10); // Dubai day
const periodKey = (period) => (period === 'month' ? dayKey().slice(0, 7) : period === 'total' ? 'all' : dayKey());

export function makeEntitlements({ db, pconfig, getPlanOf }) {
  let cache = null; let cacheAt = 0;
  const overrides = async () => {
    if (cache && Date.now() - cacheAt < 5000) return cache;
    const raw = await pconfig.get('entitlements', {});
    cache = raw && typeof raw === 'object' ? raw : {}; cacheAt = Date.now();
    return cache;
  };
  const invalidate = () => { cache = null; };

  // the value a plan gets for a feature: admin override if valid, otherwise the default
  const valueFor = async (featureId, plan) => {
    const f = byId.get(featureId);
    if (!f) throw new Error(`unknown feature ${featureId}`);
    const ov = (await overrides())[featureId]?.[plan];
    if (f.kind === 'bool' && typeof ov === 'boolean') return ov;
    if (f.kind === 'limit' && Number.isInteger(ov) && ov >= 0) return ov;
    return f.values[plan] ?? f.values.free;
  };

  const planFor = async (userId) => {
    const p = await getPlanOf()(userId);
    return PLAN_IDS.includes(p.plan) ? p : { plan: 'free', expiresAt: null };
  };

  // open lab sessions for a user; expired ones are not counted
  const activeLabs = async (userId) => Number((await db.query('SELECT COUNT(*) AS n FROM lab_sessions WHERE user_id = $1 AND ended_at IS NULL AND expires_at > $2', [userId, new Date().toISOString()])).rows[0]?.n || 0);
  const usageKey = (f) => `ent:${f.id}:${periodKey(f.period)}`;
  const usedOf = async (userId, f) => {
    if (f.period === 'concurrent') return activeLabs(userId);
    return Number((await db.query('SELECT value FROM user_kv WHERE user_id = $1 AND key = $2', [userId, usageKey(f)])).rows[0]?.value || 0);
  };
  const addUsage = async (userId, f, n) => {
    const cur = await usedOf(userId, f);
    const next = Math.max(0, cur + n);
    await db.query(
      `INSERT INTO user_kv (user_id, key, value, updated_at) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`,
      [userId, usageKey(f), String(next)]);
  };

  // full answer for one user and one feature
  const state = async (userId, featureId) => {
    const f = byId.get(featureId);
    if (!f) throw new Error(`unknown feature ${featureId}`);
    const { plan, expiresAt } = await planFor(userId);
    const value = await valueFor(featureId, plan);
    if (f.kind === 'bool') return { id: f.id, section: f.section, label: f.label, kind: 'bool', plan, expiresAt, allowed: value === true, value };
    const used = await usedOf(userId, f);
    return { id: f.id, section: f.section, label: f.label, kind: 'limit', period: f.period, plan, expiresAt, allowed: used < value, value, used, remaining: Math.max(0, value - used) };
  };

  // number a user may use for a limit feature (used by code that needs the cap, e.g. optional specs)
  const limitOf = async (userId, featureId) => (await state(userId, featureId)).value;

  // Serialises check-and-reserve per key inside this process, so parallel requests cannot all pass one check.
  // The app runs as one web instance; a multi-instance deployment would need an atomic counter in the database.
  const locks = new Map();
  const withLock = (key, fn) => {
    const prev = locks.get(key) || Promise.resolve();
    const run = prev.catch(() => {}).then(fn);
    const tail = run.catch(() => {});
    locks.set(key, tail);
    tail.then(() => { if (locks.get(key) === tail) locks.delete(key); });
    return run;
  };

  // route middleware: refuses locked features, reserves one use for limit features, refunds it when the route fails
  const gate = (featureId) => async (req, res, next) => {
    try {
      const f = byId.get(featureId);
      const reserved = await withLock(`${req.user.id}:${featureId}`, async () => {
        const st = await state(req.user.id, featureId);
        if (!st.allowed) return { denied: st };
        if (st.kind === 'limit') await addUsage(req.user.id, f, 1);
        return { ok: true, limit: st.kind === 'limit' };
      });
      if (reserved.denied) {
        const st = reserved.denied;
        return res.status(403).json({ error: st.kind === 'bool' ? 'plan_required' : 'limit_reached', feature: featureId, plan: st.plan, limit: st.value, used: st.used ?? null, period: st.period ?? null });
      }
      if (reserved.limit) {
        res.on('finish', () => {
          if (res.statusCode >= 400) withLock(`${req.user.id}:${featureId}`, () => addUsage(req.user.id, f, -1)).catch(() => {});
        });
      }
      return next();
    } catch (e) { console.error(e); return res.status(500).json({ error: 'server_error' }); }
  };

  // what the user sees: every feature with their plan's value and usage
  const forUser = async (userId) => {
    const { plan, expiresAt } = await planFor(userId);
    const features = [];
    for (const f of FEATURES) features.push(await state(userId, f.id));
    return { plan, expiresAt, features };
  };

  // the catalogue with every plan's value (public for pricing, admin for editing)
  const matrix = async () => {
    const ov = await overrides();
    return FEATURES.map((f) => ({
      id: f.id, section: f.section, label: f.label, kind: f.kind, period: f.period ?? null,
      values: Object.fromEntries(PLAN_IDS.map((p) => [p, ov[f.id]?.[p] !== undefined && typeof ov[f.id][p] === typeof f.values[p] ? ov[f.id][p] : f.values[p]])),
      defaults: f.values,
    }));
  };

  // validated save: only known features, only the right type per kind
  const saveOverrides = async (values) => {
    if (!values || typeof values !== 'object') throw new Error('invalid');
    const clean = {};
    for (const [id, perPlan] of Object.entries(values)) {
      const f = byId.get(id);
      if (!f || !perPlan || typeof perPlan !== 'object') throw new Error(`invalid feature ${id}`);
      for (const p of PLAN_IDS) {
        if (perPlan[p] === undefined) continue;
        const v = perPlan[p];
        if (f.kind === 'bool' && typeof v !== 'boolean') throw new Error(`${id}.${p} must be boolean`);
        if (f.kind === 'limit' && (!Number.isInteger(v) || v < 0 || v > 100000)) throw new Error(`${id}.${p} must be an integer 0..100000`);
        (clean[id] ??= {})[p] = v;
      }
    }
    await pconfig.set('entitlements', clean);
    invalidate();
    return clean;
  };

  // check-and-reserve one use without a route (used by background AI work); release gives it back when the work fails
  const reserve = (userId, featureId) => withLock(`${userId}:${featureId}`, async () => {
    const f = byId.get(featureId);
    const st = await state(userId, featureId);
    if (!st.allowed) return { denied: st };
    if (st.kind === 'limit') await addUsage(userId, f, 1);
    return { ok: true, limit: st.kind === 'limit' };
  });
  const release = (userId, featureId) => withLock(`${userId}:${featureId}`, () => addUsage(userId, byId.get(featureId), -1)).catch(() => {});

  return { FEATURES, state, gate, reserve, release, limitOf, valueFor, forUser, matrix, saveOverrides, invalidate, activeLabs, withLock };
}

// public and admin routes for the catalogue
export function mountEntitlements(app, { auth, adminOnly, wrap, ent }) {
  app.get('/api/plans/matrix', wrap(async (_req, res) => res.json({ features: await ent.matrix() })));
  app.get('/api/plans/entitlements', auth, wrap(async (req, res) => res.json(await ent.forUser(req.user.id))));
  app.get('/api/admin/entitlements', auth, adminOnly, wrap(async (_req, res) => res.json({ features: await ent.matrix() })));
  app.put('/api/admin/entitlements', auth, adminOnly, wrap(async (req, res) => {
    try { await ent.saveOverrides(req.body?.values); }
    catch (e) { return res.status(400).json({ error: 'invalid_request', detail: String(e.message || e) }); }
    res.json({ features: await ent.matrix() });
  }));
}
