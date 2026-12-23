// Admin activity log: every successful change made through /api/admin is recorded automatically,
// so nothing an admin does can be forgotten to log.
const SECRET = /pass|token|secret|code|key|data|hash/i;
const clean = (v, depth = 0) => {
  if (v === null || typeof v !== 'object') return typeof v === 'string' ? v.slice(0, 80) : v;
  if (depth > 2) return '…';
  if (Array.isArray(v)) return v.slice(0, 5).map((x) => clean(x, depth + 1));
  return Object.fromEntries(Object.entries(v).slice(0, 12).map(([k, x]) => [k, SECRET.test(k) ? '***' : clean(x, depth + 1)]));
};

const toISO = (v) => (v instanceof Date ? v.toISOString() : new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(String(v)) ? String(v) : String(v).replace(' ', 'T') + 'Z').toISOString());

export function mountAudit(app, { db, auth, adminOnly, wrap }) {
  app.use('/api/admin', (req, res, next) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
    res.on('finish', () => {
      if (res.statusCode >= 400 || !req.user || !['admin', 'super_admin'].includes(req.user.role)) return;
      const detail = JSON.stringify(clean(req.body || {})).slice(0, 400);
      db.query('INSERT INTO admin_audit (actor_id, method, path, status, detail) VALUES ($1,$2,$3,$4,$5)',
        [req.user.id, req.method, req.originalUrl.split("?")[0].slice(0, 200), res.statusCode, detail])
        .then(() => (Math.random() < 0.02 ? db.query('DELETE FROM admin_audit WHERE id < (SELECT COALESCE(MAX(id), 0) - 5000 FROM admin_audit)') : null))
        .catch((e) => console.error('audit failed', e.message));
    });
    next();
  });

  app.get('/api/admin/audit', auth, adminOnly, wrap(async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 100, 300);
    const { rows } = await db.query(
      `SELECT a.id, a.method, a.path, a.status, a.detail, a.created_at, u.username, u.display_name
         FROM admin_audit a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT $1`, [limit]);
    res.json({ items: rows.map((r) => ({ id: r.id, who: r.display_name || r.username || '؟', method: r.method, path: r.path, detail: r.detail, at: toISO(r.created_at) })) });
  }));
}
