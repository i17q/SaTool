// Security Lab endpoints. Scans run synchronously on the stored bytes; files are never executed.
import { explainFindings, testSecurityAi, securityAiConfig } from './ai.js';
import { runScan, scanClear, toolContent, SCAN_FRESH_MS, sha256 } from './engine.js';

export { scanClear };

const safeParse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : (v || {}); } catch { return {}; } };
const SOURCE_SQL = "COALESCE(t.source, 'upload')";

export function mountSecurityLab(app, { db, auth, adminOnly, wrap, env, fetchImpl = fetch, meter }) {
  const now = () => new Date().toISOString();
  const audit = (actor, action, target) =>
    db.query('INSERT INTO scan_audit_logs (actor_id, action, target, created_at) VALUES ($1,$2,$3,$4)', [actor, action, String(target), now()]);

  // Upload scan: owner (or admin) starts a scan of one of the owner's uploaded tool files.
  app.post('/api/security/scans', auth, wrap(async (req, res) => {
    const fileId = Number(req.body?.fileId);
    if (!Number.isInteger(fileId) || fileId <= 0) return res.status(400).json({ error: 'bad_file_id' });
    const f = (await db.query('SELECT id, owner_id, name, data FROM tool_files WHERE id = $1', [fileId])).rows[0];
    if (!f || (f.owner_id !== req.user.id && !['admin', 'super_admin'].includes(req.user.role))) return res.status(404).json({ error: 'not_found' });
    // The job belongs to the file's owner, so the publish gate finds it even when an admin starts the scan.
    const r = await runScan(db, { ownerId: f.owner_id, name: f.name, buf: Buffer.from(f.data), fileId: f.id, source: 'upload' });
    await audit(req.user.id, 'scan.start', r.id);
    res.status(201).json({ id: r.id, verdict: r.verdict, engines: r.engines });
  }));

  // Purchase scan: step 1 of buying a community tool. Scans the tool's current content and returns the result before any charge.
  app.post('/api/tools/purchase/scan', auth, wrap(async (req, res) => {
    const toolId = String(req.body?.toolId || '');
    const row = (await db.query('SELECT owner_id, data FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_user_tools', toolId])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    const tool = safeParse(row.data);
    if (tool.isPublic === false && row.owner_id !== req.user.id && !['admin', 'super_admin'].includes(req.user.role)) return res.status(404).json({ error: 'not_found' });
    if (row.owner_id === req.user.id || ['admin', 'super_admin'].includes(req.user.role)) return res.json({ exempt: true });
    const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [req.user.id, toolId])).rows[0];
    if (owned) return res.json({ already: true });
    const c = await toolContent(db, tool, row.owner_id);
    if (c.error) return res.status(409).json({ error: c.error });
    const r = await runScan(db, { ownerId: req.user.id, name: c.name, buf: c.buf, fileId: c.fileId, toolId, source: 'purchase' });
    const findings = (await db.query('SELECT engine, rule, severity, file, line, message FROM security_findings WHERE job_id = $1 ORDER BY id', [r.id])).rows;
    const price = Math.max(0, Math.floor(Number(tool.price ?? tool.pointsCost ?? tool.points ?? 0)) || 0);
    res.status(201).json({ scanJobId: r.id, verdict: r.verdict, allowed: r.verdict === 'passed' || r.verdict === 'warning', fileSha256: r.fileSha256, engines: r.engines, findings, price });
  }));

  app.get('/api/security/scans', auth, wrap(async (req, res) => {
    const rows = (await db.query('SELECT id, file_name, status, verdict, created_at, finished_at FROM scan_jobs WHERE owner_id = $1 ORDER BY id DESC LIMIT 50', [req.user.id])).rows;
    res.json({ items: rows.map((r) => ({ ...r, id: Number(r.id) })) });
  }));

  app.get('/api/security/scans/:id', auth, wrap(async (req, res) => {
    const job = (await db.query('SELECT j.*, t.source AS source, t.tool_id AS tool_id FROM scan_jobs j LEFT JOIN tool_scans t ON t.job_id = j.id WHERE j.id = $1', [Number(req.params.id)])).rows[0];
    if (!job || (job.owner_id !== req.user.id && !['admin', 'super_admin'].includes(req.user.role))) return res.status(404).json({ error: 'not_found' });
    const engines = (await db.query('SELECT engine, status, summary, duration_ms FROM scan_results WHERE job_id = $1', [job.id])).rows;
    const findings = (await db.query('SELECT engine, rule, severity, file, line, message FROM security_findings WHERE job_id = $1 ORDER BY id', [job.id])).rows;
    res.json({ id: Number(job.id), fileName: job.file_name, status: job.status, verdict: job.verdict, source: job.source || 'upload', toolId: job.tool_id || null, fileSha256: job.file_sha256 || null, finishedAt: job.finished_at, engines, findings });
  }));

  // AI explanation of real findings for the job owner.
  app.post('/api/security/scans/:id/explain', auth, wrap(async (req, res) => {
    const job = (await db.query('SELECT id, owner_id FROM scan_jobs WHERE id = $1', [Number(req.params.id)])).rows[0];
    if (!job || (job.owner_id !== req.user.id && !['admin', 'super_admin'].includes(req.user.role))) return res.status(404).json({ error: 'not_found' });
    const findings = (await db.query('SELECT engine, rule, severity, file, line, message FROM security_findings WHERE job_id = $1', [job.id])).rows;
    let r;
    try {
      const run = () => explainFindings(env, findings, fetchImpl);
      r = meter
        ? await meter.run({ purpose: 'explain', model: null, jobId: job.id, estimate: 1600, fn: async () => {
          const out = await run();
          if (!out.ok) throw Object.assign(new Error(out.error || 'failed'), { code: out.error || 'failed' });
          return { value: out, usage: out.usage };
        } })
        : await run();
    } catch (e) {
      if (e?.code === 'ai_budget_reached') return res.status(503).json({ error: 'ai_budget_reached' });
      return res.status(503).json({ error: e?.code || 'failed' });
    }
    if (!r.ok) return res.status(503).json({ error: r.error });
    res.json({ text: r.text });
  }));

  // Admin: every scan across uploads and purchases, with user, tool, version and verdict.
  app.get('/api/admin/security/scans', auth, adminOnly, wrap(async (req, res) => {
    const source = ['upload', 'purchase'].includes(req.query.source) ? req.query.source : null;
    const verdict = ['passed', 'warning', 'blocked', 'failed', 'review_required'].includes(req.query.verdict) ? req.query.verdict : null;
    const rows = (await db.query(
      `SELECT j.id, j.file_name, j.file_sha256, j.verdict, j.status, j.finished_at, u.username, ${SOURCE_SQL} AS source, t.tool_id
         FROM scan_jobs j LEFT JOIN tool_scans t ON t.job_id = j.id LEFT JOIN users u ON u.id = j.owner_id
        WHERE j.status = 'done' AND (CAST($1 AS TEXT) IS NULL OR ${SOURCE_SQL} = CAST($1 AS TEXT)) AND (CAST($2 AS TEXT) IS NULL OR j.verdict = CAST($2 AS TEXT))
        ORDER BY j.id DESC LIMIT 200`, [source, verdict])).rows;
    const items = [];
    for (const r of rows) {
      let toolName = null; let toolVersion = null;
      if (r.tool_id) {
        const t = (await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_user_tools', String(r.tool_id)])).rows[0];
        if (t) { const d = safeParse(t.data); toolName = d.name || null; toolVersion = d.scanFileSha256 || null; }
      }
      items.push({ id: Number(r.id), source: r.source, verdict: r.verdict, username: r.username || null, toolId: r.tool_id || null, toolName, fileName: r.file_name, versionSha256: r.file_sha256 || null, finishedAt: r.finished_at });
    }
    res.json({ items });
  }));

  // Admin: totals by source and verdict, plus Security AI usage.
  app.get('/api/admin/security/summary', auth, adminOnly, wrap(async (req, res) => {
    const counts = (await db.query(`SELECT ${SOURCE_SQL} AS source, j.verdict AS verdict, COUNT(*) AS n FROM scan_jobs j LEFT JOIN tool_scans t ON t.job_id = j.id WHERE j.status = 'done' GROUP BY 1, 2`)).rows;
    const ai = (await db.query('SELECT COUNT(*) AS calls, COALESCE(SUM(tokens), 0) AS tokens, SUM(CASE WHEN status = \'ok\' THEN 1 ELSE 0 END) AS ok FROM ai_usage_logs')).rows[0];
    res.json({
      bySourceVerdict: counts.map((r) => ({ source: r.source, verdict: r.verdict, count: Number(r.n) })),
      ai: { calls: Number(ai.calls), ok: Number(ai.ok), tokens: Number(ai.tokens) },
    });
  }));

  // Admin: real connection test of the Security AI provider.
  app.get('/api/admin/security/ai-status', auth, adminOnly, wrap(async (req, res) => {
    const status = await testSecurityAi(env, fetchImpl);
    await audit(req.user.id, 'security_ai.test', status.ok ? 'ok' : (status.error || 'failed'));
    res.json(status);
  }));

  app.get('/api/admin/security/ai-usage', auth, adminOnly, wrap(async (req, res) => {
    const rows = (await db.query('SELECT status, COUNT(*) AS n, COALESCE(SUM(tokens),0) AS tokens FROM ai_usage_logs GROUP BY status ORDER BY n DESC')).rows;
    res.json({ items: rows.map((r) => ({ status: r.status, count: Number(r.n), tokens: Number(r.tokens) })) });
  }));

  // Admin: published tools whose accepted scan verdict is Warning, with the findings behind it.
  app.get('/api/admin/security/warnings', auth, adminOnly, wrap(async (req, res) => {
    const tools = (await db.query("SELECT item_id, owner_id, data FROM shared_items WHERE key = 'satool_user_tools' AND data->>'securityVerdict' = 'warning'")).rows;
    const items = [];
    for (const t of tools) {
      const d = safeParse(t.data);
      const jobId = Number(d.scanJobId);
      const findings = Number.isInteger(jobId) && jobId > 0
        ? (await db.query('SELECT engine, rule, severity, file, line, message FROM security_findings WHERE job_id = $1 ORDER BY id', [jobId])).rows
        : [];
      items.push({ toolId: t.item_id, name: d.name || d.title || t.item_id, ownerId: Number(t.owner_id), scanJobId: Number.isInteger(jobId) ? jobId : null, findings });
    }
    res.json({ items });
  }));

  return { configured: () => Boolean(securityAiConfig(env)), sha256 };
}

export { SCAN_FRESH_MS };
