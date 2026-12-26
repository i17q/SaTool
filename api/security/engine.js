// Unified scan engine. Upload scans (/publish) and purchase scans (/tools) both run through runScan,
// so they share the same engines, the same job log and the same version binding (SHA-256 of the bytes).
import { createHash } from 'node:crypto';
import { runAllEngines, verdictOf } from './scanners.js';

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
// A purchase must follow a scan this recent; older scans are asked to be repeated.
export const SCAN_FRESH_MS = 30 * 60_000;
const EXT = { python: '.py', javascript: '.js', js: '.js', typescript: '.ts', bash: '.sh', shell: '.sh', php: '.php', powershell: '.ps1', go: '.go' };

// Runs every engine on the bytes and records the job, its binding (source, tool, file, version), results, findings and report.
export async function runScan(db, { ownerId, name, buf, fileId = null, toolId = null, source }) {
  const now = () => new Date().toISOString();
  const fileSha256 = sha256(buf);
  const job = (await db.query('INSERT INTO scan_jobs (owner_id, file_id, file_name, file_sha256, status, created_at) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
    [ownerId, fileId, name, fileSha256, 'scanning', now()])).rows[0];
  await db.query('INSERT INTO tool_scans (job_id, source, tool_id, created_at) VALUES ($1,$2,$3,$4)', [job.id, source, toolId == null ? null : String(toolId), now()]);
  const results = runAllEngines(name, buf);
  const verdict = verdictOf(results);
  for (const r of results) {
    await db.query('INSERT INTO scan_results (job_id, engine, status, summary, duration_ms) VALUES ($1,$2,$3,$4,$5)', [job.id, r.engine, r.status, r.summary, r.durationMs]);
    for (const x of r.findings) {
      await db.query('INSERT INTO security_findings (job_id, engine, rule, severity, file, line, message) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [job.id, x.engine, x.rule, x.severity, x.file, x.line, x.message]);
    }
  }
  const engines = results.map(({ engine, status, summary, durationMs }) => ({ engine, status, summary, durationMs }));
  const report = { tool: name, source, toolId: toolId == null ? null : String(toolId), fileSha256, verdict, engines };
  await db.query('INSERT INTO scan_reports (job_id, verdict, body, created_at) VALUES ($1,$2,$3,$4)', [job.id, verdict, JSON.stringify(report), now()]);
  await db.query('UPDATE scan_jobs SET status = $1, verdict = $2, finished_at = $3 WHERE id = $4', ['done', verdict, now(), job.id]);
  return { id: Number(job.id), verdict, fileSha256, engines };
}

// The bytes a tool is made of: its uploaded file (owned by the tool's owner) or its pasted code.
export async function toolContent(db, tool, toolOwnerId) {
  if (tool.fileId != null && String(tool.code || '').trim()) return { error: 'multiple_content_sources' };
  if (tool.fileId != null) {
    const fid = Number(tool.fileId);
    if (!Number.isInteger(fid) || fid <= 0) return { error: 'file_not_owned' };
    const f = (await db.query('SELECT id, owner_id, name, data FROM tool_files WHERE id = $1', [fid])).rows[0];
    if (!f || Number(f.owner_id) !== Number(toolOwnerId)) return { error: 'file_not_owned' };
    return { buf: Buffer.from(f.data), name: f.name, fileId: fid };
  }
  const code = String(tool.code || '');
  if (!code.trim()) return { error: 'no_content' };
  const ext = EXT[String(tool.language || '').toLowerCase()] || '.txt';
  return { buf: Buffer.from(code, 'utf8'), name: `tool${ext}`, fileId: null };
}

// Publishing gate for an uploaded file: its owner, its current bytes, and its newest scan must agree.
export async function scanClear(db, fileId, ownerId) {
  if (!Number.isInteger(Number(fileId)) || Number(fileId) <= 0) return { ok: false, error: 'file_not_owned' };
  fileId = Number(fileId);
  const f = (await db.query('SELECT id, owner_id, data FROM tool_files WHERE id = $1', [fileId])).rows[0];
  if (!f || Number(f.owner_id) !== Number(ownerId)) return { ok: false, error: 'file_not_owned' };
  const j = (await db.query('SELECT id, status, verdict, file_sha256 FROM scan_jobs WHERE file_id = $1 AND owner_id = $2 ORDER BY id DESC LIMIT 1', [fileId, ownerId])).rows[0];
  if (!j || j.status !== 'done') return { ok: false, error: 'scan_required' };
  if (!j.file_sha256 || j.file_sha256 !== sha256(Buffer.from(f.data))) return { ok: false, error: 'scan_outdated' };
  return verdictGate(j);
}

// Verdict rule shared by both paths: Passed and Warning are allowed; anything else is refused.
export function verdictGate(job) {
  const scanJobId = Number(job.id);
  if (job.verdict === 'passed' || job.verdict === 'warning') return { ok: true, verdict: job.verdict, scanJobId, fileSha256: job.file_sha256 };
  return { ok: false, error: 'scan_blocked', verdict: job.verdict, scanJobId };
}
