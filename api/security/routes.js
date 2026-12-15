// Security Lab endpoints. Scans run synchronously on the stored file bytes; files are never executed.
import { runAllEngines, verdictOf } from './scanners.js';
import { explainFindings, testSecurityAi, securityAiConfig } from './ai.js';
import { createHash } from 'node:crypto';

const safeParse = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : (v || {}); } catch { return {}; } };
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

export function mountSecurityLab(app, { db, auth, adminOnly, wrap, env, fetchImpl = fetch }) {
  const now = () => new Date().toISOString();
  const audit = (actor, action, target) =>
    db.query('INSERT INTO scan_audit_logs (actor_id, action, target, created_at) VALUES ($1,$2,$3,$4)', [actor, action, String(target), now()]);

  // Start a scan of one of the user's own uploaded tool files.
  app.post('/api/security/scans', auth, wrap(async (req, res) => {
    const fileId = Number(req.body?.fileId);
    if (!Number.isInteger(fileId) || fileId <= 0) return res.status(400).json({ error: 'bad_file_id' });
    const f = (await db.query('SELECT id, owner_id, name, data FROM tool_files WHERE id = $1', [fileId])).rows[0];
    if (!f || (f.owner_id !== req.user.id && req.user.role !== 'admin')) return res.status(404).json({ error: 'not_found' });
    const buf = Buffer.from(f.data);
    const fileSha256 = sha256(buf);
    const job = (await db.query('INSERT INTO scan_jobs (owner_id, file_id, file_name, file_sha256, status, created_at) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [req.user.id, f.id, f.name, fileSha256, 'scanning', now()])).rows[0];
    const results = runAllEngines(f.name, buf);
    const verdict = verdictOf(results);
    for (const r of results) {
      await db.query('INSERT INTO scan_results (job_id, engine, status, summary, duration_ms) VALUES ($1,$2,$3,$4,$5)', [job.id, r.engine, r.status, r.summary, r.durationMs]);
      for (const x of r.findings) {
        await db.query('INSERT INTO security_findings (job_id, engine, rule, severity, file, line, message) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [job.id, x.engine, x.rule, x.severity, x.file, x.line, x.message]);
      }
    }
    const report = { tool: f.name, fileSha256, verdict, engines: results.map(({ engine, status, summary, durationMs }) => ({ engine, status, summary, durationMs })) };
    await db.query('INSERT INTO scan_reports (job_id, verdict, body, created_at) VALUES ($1,$2,$3,$4)', [job.id, verdict, JSON.stringify(report), now()]);
    await db.query('UPDATE scan_jobs SET status = $1, verdict = $2, finished_at = $3 WHERE id = $4', ['done', verdict, now(), job.id]);
    await audit(req.user.id, 'scan.start', job.id);
    res.status(201).json({ id: Number(job.id), verdict, engines: report.engines });
  }));

  app.get('/api/security/scans', auth, wrap(async (req, res) => {
    const rows = (await db.query('SELECT id, file_name, status, verdict, created_at, finished_at FROM scan_jobs WHERE owner_id = $1 ORDER BY id DESC LIMIT 50', [req.user.id])).rows;
    res.json({ items: rows.map((r) => ({ ...r, id: Number(r.id) })) });
  }));

  app.get('/api/security/scans/:id', auth, wrap(async (req, res) => {
    const job = (await db.query('SELECT * FROM scan_jobs WHERE id = $1', [Number(req.params.id)])).rows[0];
    if (!job || (job.owner_id !== req.user.id && req.user.role !== 'admin')) return res.status(404).json({ error: 'not_found' });
    const engines = (await db.query('SELECT engine, status, summary, duration_ms FROM scan_results WHERE job_id = $1', [job.id])).rows;
    const findings = (await db.query('SELECT engine, rule, severity, file, line, message FROM security_findings WHERE job_id = $1 ORDER BY id', [job.id])).rows;
    res.json({ id: Number(job.id), fileName: job.file_name, status: job.status, verdict: job.verdict, engines, findings });
  }));

  // AI explanation of real findings for the job owner.
  app.post('/api/security/scans/:id/explain', auth, wrap(async (req, res) => {
    const job = (await db.query('SELECT id, owner_id FROM scan_jobs WHERE id = $1', [Number(req.params.id)])).rows[0];
    if (!job || (job.owner_id !== req.user.id && req.user.role !== 'admin')) return res.status(404).json({ error: 'not_found' });
    const findings = (await db.query('SELECT engine, rule, severity, file, line, message FROM security_findings WHERE job_id = $1', [job.id])).rows;
    const r = await explainFindings(env, findings, fetchImpl);
    await db.query('INSERT INTO ai_usage_logs (job_id, purpose, model, status, tokens, created_at) VALUES ($1,$2,$3,$4,$5,$6)',
      [job.id, 'explain', r.model || null, r.ok ? 'ok' : (r.error || 'failed'), r.tokens ?? null, now()]);
    if (!r.ok) return res.status(503).json({ error: r.error });
    res.json({ text: r.text });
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

  return { configured: () => Boolean(securityAiConfig(env)) };
}

// Publishing gate: a tool that references an uploaded file may be saved only after its latest scan is clear.
// review_required and blocked both stop publication; a missing scan is refused too.
export async function scanClear(db, fileId, ownerId) {
  if (!Number.isInteger(Number(fileId)) || Number(fileId) <= 0) return { ok: false, error: 'file_not_owned' };
  fileId = Number(fileId);
  // 1. The file must exist and belong to the tool owner.
  const f = (await db.query('SELECT id, owner_id, data FROM tool_files WHERE id = $1', [fileId])).rows[0];
  if (!f || Number(f.owner_id) !== Number(ownerId)) return { ok: false, error: 'file_not_owned' };
  // 2. The newest scan for this file decides; an in-progress or missing scan blocks.
  const j = (await db.query('SELECT id, status, verdict, file_sha256 FROM scan_jobs WHERE file_id = $1 AND owner_id = $2 ORDER BY id DESC LIMIT 1', [fileId, ownerId])).rows[0];
  if (!j || j.status !== 'done') return { ok: false, error: 'scan_required' };
  // 3. The scan must match the bytes stored now (a re-uploaded file gets a new id, but guard anyway).
  if (!j.file_sha256 || j.file_sha256 !== sha256(Buffer.from(f.data))) return { ok: false, error: 'scan_outdated' };
  const scanJobId = Number(j.id);
  if (j.verdict === 'passed' || j.verdict === 'warning') return { ok: true, verdict: j.verdict, scanJobId, fileSha256: j.file_sha256 };
  return { ok: false, error: 'scan_blocked', verdict: j.verdict, scanJobId };
}
