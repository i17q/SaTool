// Files attached to published tools (.py .txt .zip .rar .7z). Stored in the database, validated by content, downloaded
// only through an authenticated endpoint that applies the same purchase rule as tool code. Files are never executed here.
import express from 'express';

export const MAX_FILE = 25 * 1024 * 1024;
const USER_QUOTA = 100 * 1024 * 1024;
const TYPES = {
  py: { mime: 'text/x-python', text: true }, txt: { mime: 'text/plain', text: true },
  js: { mime: 'text/javascript', text: true }, mjs: { mime: 'text/javascript', text: true },
  jsx: { mime: 'text/javascript', text: true }, ts: { mime: 'text/plain', text: true },
  tsx: { mime: 'text/plain', text: true }, sh: { mime: 'text/plain', text: true },
  php: { mime: 'text/plain', text: true }, ps1: { mime: 'text/plain', text: true },
  go: { mime: 'text/plain', text: true }, html: { mime: 'text/html', text: true },
  css: { mime: 'text/css', text: true },
  zip: { mime: 'application/zip', magic: [0x50, 0x4b, 0x03, 0x04] },
  rar: { mime: 'application/vnd.rar', magic: [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07] },
  '7z': { mime: 'application/x-7z-compressed', magic: [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c] },
};

export function checkFile(name, buf) {
  const ext = String(name).toLowerCase().split('.').pop();
  const t = TYPES[ext];
  if (!t || name.indexOf('.') < 0) return null;
  if (!buf.length) return null;
  if (t.magic && !t.magic.every((b, i) => buf[i] === b)) return null;
  if (t.text && buf.subarray(0, 8192).includes(0)) return null; // binary data pretending to be text
  return { ext, mime: t.mime };
}

export function mountToolFiles(app, { db, auth, wrap, safeJson, entitlements }) {
  const uploads = new Map();
  const cleanName = (n) => String(n || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 100);

  app.post('/api/tools/files', auth, express.raw({ type: '*/*', limit: MAX_FILE }), wrap(async (req, res) => {
    const name = cleanName(req.query.name);
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const f = name && checkFile(name, buf);
    if (!f) return res.status(400).json({ error: 'invalid_tool_file' });
    const w = uploads.get(req.user.id) || [];
    const recent = w.filter((t) => Date.now() - t < 3600_000);
    if (recent.length >= 15 && req.user.role !== 'admin') return res.status(429).json({ error: 'rate_limited' });
    uploads.set(req.user.id, [...recent, Date.now()]);
    const used = Number((await db.query('SELECT COALESCE(SUM(size), 0) AS n FROM tool_files WHERE owner_id = $1', [req.user.id])).rows[0].n);
    const quotaBytes = entitlements ? (await entitlements.limitOf(req.user.id, 'uploads.tool_storage_mb')) * 1024 * 1024 : USER_QUOTA;
    if (req.user.role !== 'admin' && used + buf.length > quotaBytes) return res.status(413).json({ error: 'file_quota' });
    const ins = await db.query('INSERT INTO tool_files (owner_id, name, mime, size, data, created_at) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [req.user.id, name, f.mime, buf.length, buf, new Date().toISOString()]);
    res.status(201).json({ id: Number(ins.rows[0].id), name, size: buf.length });
  }));

  // multer-style size errors from express.raw
  app.use('/api/tools/files', (err, _req, res, next) => (err && err.type === 'entity.too.large' ? res.status(413).json({ error: 'file_too_large', max: MAX_FILE }) : next(err)));

  app.get('/api/tools/files/:id', auth, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid_request' });
    const f = (await db.query('SELECT id, owner_id, name, mime, size, data FROM tool_files WHERE id = $1', [id])).rows[0];
    if (!f) return res.status(404).json({ error: 'not_found' });
    if (f.owner_id !== req.user.id && req.user.role !== 'admin') {
      // only a tool published by the file's own owner can expose it
      const cands = (await db.query('SELECT item_id, owner_id, data FROM shared_items WHERE key = $1 AND owner_id = $4 AND (data LIKE $2 OR data LIKE $3) ORDER BY item_id', ['satool_user_tools', `%"fileId":${id},%`, `%"fileId":${id}}%`, f.owner_id])).rows;
      const t = cands.find((r) => safeJson(r.data, {}).isPublic !== false) || cands[0];
      const tool = t && safeJson(t.data, {});
      if (!tool || tool.isPublic === false) return res.status(404).json({ error: 'not_found' });
      // Uploaded files of community tools are released only to buyers (free tools included, after their purchase scan).
      const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [req.user.id, t.item_id])).rows[0];
      if (!owned) return res.status(403).json({ error: 'not_purchased' });
    }
    const data = Buffer.from(f.data);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(data.length));
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`);
    res.send(data);
  }));

  app.delete('/api/tools/files/:id', auth, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid_request' });
    await db.query('DELETE FROM tool_files WHERE id = $1 AND (owner_id = $2 OR $3 = 1)', [id, req.user.id, req.user.role === 'admin' ? 1 : 0]);
    res.json({ ok: true });
  }));
}
