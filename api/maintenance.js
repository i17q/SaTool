// Maintenance mode, enforced on the server. The page the visitors see is only a view of this state:
// while maintenance is active, API requests from anyone who is not a signed-in admin are refused here.

export const SECTIONS = [
  { id: 'tools', label: 'الأدوات', routes: ['tools', 'community-tools', 'my-tools', 'security-lab'], api: ['/api/tools', '/api/security', '/api/security-lab', '/api/builtin'] },
  { id: 'chat', label: 'الدردشة', routes: ['chat'], api: ['/api/chat'] },
  { id: 'courses', label: 'الدورات والمسارات', routes: ['courses', 'cert-paths', 'roadmap', 'labs', 'certificates'], api: ['/api/learn', '/api/certificates', '/api/labs', '/api/practice-exams', '/api/courses'] },
  { id: 'challenges', label: 'التحديات والمسابقات', routes: ['challenges', 'contests', 'tasks', 'games', 'roulette', 'cases-lab'], api: ['/api/teams', '/api/events', '/api/games', '/api/missions', '/api/bounty-lab/v2', '/api/cases-lab'] },
  { id: 'ai', label: 'المساعد الذكي', routes: ['ai-bot'], api: ['/api/ai', '/api/staff/assistant'] },
  { id: 'files', label: 'منشئ الملفات', routes: ['file-creator'], api: ['/api/files'] },
  { id: 'plans', label: 'الخطط والنقاط والشحن', routes: ['plans', 'recharge', 'points', 'my-invoices', 'invoice'], api: ['/api/plans', '/api/economy', '/api/recharge', '/api/gifts', '/api/points', '/api/claims', '/api/invoices'] },
  { id: 'support', label: 'الدعم', routes: ['support'], api: ['/api/support'] },
  { id: 'dashboard', label: 'لوحة المستخدم والملف الشخصي', routes: ['dashboard', 'profile'], api: ['/api/profile', '/api/auth/profile', '/api/auth/avatar', '/api/auth/change-password', '/api/auth/sessions', '/api/notifications'] },
];

// these always answer, so that visitors can see the status and an admin can still sign in
const EXEMPT = ['/api/maintenance', '/api/admin'];
const AUTH_EXEMPT = new Set([
  'GET /api/auth/me', 'GET /api/auth/providers',
  'POST /api/auth/register', 'POST /api/auth/login', 'POST /api/auth/forgot',
  'POST /api/auth/reset', 'POST /api/auth/verify-email', 'POST /api/auth/resend-code',
]);
const authFlowExempt = (method, path) => AUTH_EXEMPT.has(`${method} ${path}`)
  || (method === 'GET' && /^\/api\/auth\/oauth\/(google|github)\/(start|callback)$/.test(path));

const DEFAULTS = {
  enabled: false, mode: 'full', sections: [], title: '', message: 'نعتذر عن الإزعاج، نعمل حالياً على تحسين وتطوير المنصة.',
  startAt: null, endAt: null, progressMode: 'auto', progress: 0, updates: [], links: {}, updatedAt: null,
};
const LINK_KEYS = ['discord', 'telegram', 'youtube', 'x', 'whatsapp'];

const isoOrNull = (v) => { if (v === null || v === undefined || v === '') return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? undefined : d.toISOString(); };

export function normalize(body, prev = DEFAULTS) {
  const b = body && typeof body === 'object' ? body : {};
  const out = { ...DEFAULTS, ...prev };
  if ('enabled' in b) out.enabled = Boolean(b.enabled);
  if ('mode' in b) { if (!['full', 'partial'].includes(b.mode)) return { error: 'invalid_request' }; out.mode = b.mode; }
  if ('sections' in b) {
    if (!Array.isArray(b.sections)) return { error: 'invalid_request' };
    out.sections = [...new Set(b.sections.filter((s) => SECTIONS.some((x) => x.id === s)))];
  }
  if ('title' in b) out.title = String(b.title ?? '').trim().slice(0, 80);
  if ('message' in b) out.message = String(b.message ?? '').trim().slice(0, 500);
  for (const k of ['startAt', 'endAt']) if (k in b) { const v = isoOrNull(b[k]); if (v === undefined) return { error: 'invalid_time' }; out[k] = v; }
  if (out.startAt && out.endAt && new Date(out.endAt) <= new Date(out.startAt)) return { error: 'end_before_start' };
  if ('progressMode' in b) { if (!['auto', 'manual'].includes(b.progressMode)) return { error: 'invalid_request' }; out.progressMode = b.progressMode; }
  if ('progress' in b) { const n = Number(b.progress); if (!Number.isInteger(n) || n < 0 || n > 100) return { error: 'invalid_request' }; out.progress = n; }
  if ('updates' in b) {
    if (!Array.isArray(b.updates) || b.updates.length > 12) return { error: 'invalid_request' };
    out.updates = b.updates.map((u) => ({ text: String(u?.text ?? '').trim().slice(0, 120), done: Boolean(u?.done) })).filter((u) => u.text);
  }
  if ('links' in b) {
    const l = b.links && typeof b.links === 'object' ? b.links : {};
    out.links = {};
    for (const k of LINK_KEYS) {
      const v = typeof l[k] === 'string' ? l[k].trim() : '';
      if (!v) continue;
      if (!/^https:\/\/[^\s]{3,200}$/.test(v)) return { error: 'invalid_link' };
      out.links[k] = v;
    }
  }
  if (out.mode === 'partial' && out.enabled && out.sections.length === 0) return { error: 'no_sections' };
  return { value: out };
}

export function view(s, now = Date.now()) {
  const start = s.startAt ? Date.parse(s.startAt) : null, end = s.endAt ? Date.parse(s.endAt) : null;
  const started = start === null || now >= start;
  const ended = end !== null && now >= end;
  const active = Boolean(s.enabled && started && !ended);
  let progress = s.progress;
  if (s.progressMode === 'auto' && start !== null && end !== null) progress = Math.max(0, Math.min(100, Math.round(((now - start) / (end - start)) * 100)));
  if (ended) progress = 100;
  return {
    active, upcoming: Boolean(s.enabled && !started && !ended),
    mode: s.mode, affected: s.mode === 'full' ? SECTIONS.map((x) => x.id) : s.sections,
    sections: SECTIONS.map(({ id, label, routes }) => ({ id, label, routes })),
    title: s.title, message: s.message, startAt: s.startAt, endAt: s.endAt, progress,
    updates: s.updates, links: s.links, updatedAt: s.updatedAt, serverTime: new Date(now).toISOString(),
  };
}

export function mountMaintenance(app, { db, auth, adminOnly, wrap, identify, notify }) {
  let cache = null, cachedAt = 0;
  async function load() {
    if (cache && Date.now() - cachedAt < 3000) return cache;
    const r = (await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['config', 'maintenance'])).rows[0];
    let v = {};
    try { v = r ? JSON.parse(r.data) : {}; } catch { v = {}; }
    cache = { ...DEFAULTS, ...v }; cachedAt = Date.now();
    return cache;
  }
  async function save(value, actorId) {
    const data = JSON.stringify(value);
    const ex = (await db.query('SELECT seq FROM shared_items WHERE key = $1 AND item_id = $2', ['config', 'maintenance'])).rows[0];
    if (ex) await db.query('UPDATE shared_items SET data = $1, updated_at = CURRENT_TIMESTAMP WHERE key = $2 AND item_id = $3', [data, 'config', 'maintenance']);
    else await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$3,$4)', ['config', 'maintenance', actorId, data]);
    cache = null;
  }
  const affectedBy = (v, path) => v.mode === 'full' || SECTIONS.some((s) => v.affected.includes(s.id) && s.api.some((p) => path === p || path.startsWith(p + '/')));

  // the guard: runs before every API route
  app.use('/api', wrap(async (req, res, next) => {
    const v = view(await load());
    if (!v.active) return next();
    const rawPath = req.path.startsWith('/api') ? req.path : `/api${req.path}`;
    const path = rawPath.toLowerCase();
    if (EXEMPT.some((p) => path === p || path.startsWith(p + '/'))) return next();
    if (path === '/api/config' && req.method === 'GET') return next();
    if (path === '/api/healthz' && req.method === 'GET') return next();
    if (authFlowExempt(req.method, path)) return next();
    if (!affectedBy(v, path)) return next();
    const u = await identify(req);
    if (u && ['admin', 'supervisor'].includes(u.role)) return next();
    res.setHeader('Retry-After', '60');
    return res.status(503).json({ error: 'maintenance' });
  }));

  // public status: also tells an admin that they are being let through
  app.get('/api/maintenance', wrap(async (req, res) => {
    const v = view(await load());
    const u = v.active ? await identify(req) : null;
    res.json({ ...v, bypass: Boolean(u && ['admin', 'supervisor'].includes(u.role)) });
  }));

  app.get('/api/admin/maintenance', auth, adminOnly, wrap(async (_req, res) => {
    const s = await load();
    res.json({ settings: s, status: view(s), sections: SECTIONS.map(({ id, label }) => ({ id, label })) });
  }));

  app.put('/api/admin/maintenance', auth, adminOnly, wrap(async (req, res) => {
    const prev = await load();
    const r = normalize(req.body, prev);
    if (r.error) return res.status(400).json({ error: r.error });
    r.value.updatedAt = new Date().toISOString();
    await save(r.value, req.user.id);
    const was = view(prev).active, now = view(r.value).active;
    if (was !== now && notify) {
      await notify.broadcast({ kind: now ? 'warning' : 'success', title: now ? 'وضع الصيانة مفعّل' : 'انتهت الصيانة', body: now ? 'قد تتوقف بعض الخدمات مؤقتاً' : 'الموقع يعمل بشكل طبيعي', link: '/', actorId: req.user.id });
    }
    res.json({ settings: r.value, status: view(r.value) });
  }));

  app.post('/api/admin/maintenance/extend', auth, adminOnly, wrap(async (req, res) => {
    const minutes = Number(req.body?.minutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 60 * 24 * 14) return res.status(400).json({ error: 'invalid_request' });
    const s = await load();
    const base = Math.max(Date.now(), s.startAt ? Date.parse(s.startAt) : 0, s.endAt ? Date.parse(s.endAt) : 0);
    const next = { ...s, endAt: new Date(base + minutes * 60000).toISOString(), updatedAt: new Date().toISOString() };
    await save(next, req.user.id);
    res.json({ settings: next, status: view(next) });
  }));
}
