// Per-user files from the file creator. Private to their owner; the quota depends on the plan.
const MAX_BYTES = 200_000;
const MAX_AI_IMAGE = 600 * 1024;
const MAX_AI_SOURCE = 500 * 1024;
const MAX_AI_PDF = 600 * 1024;
const AI_IMAGE_TYPES = { 'image/png': 'ai_image_png', 'image/jpeg': 'ai_image_jpg', 'image/webp': 'ai_image_webp' };
const AI_SOURCE_EXT = new Set(['txt','md','markdown','json','csv','js','jsx','ts','tsx','py','html','css','sql','xml','yaml','yml','log']);
const AI_MIME = { ai_image_png: 'image/png', ai_image_jpg: 'image/jpeg', ai_image_webp: 'image/webp', ai_pdf: 'application/pdf' };
const AI_TYPES = ['ai_image_png', 'ai_image_jpg', 'ai_image_webp', 'ai_pdf', 'ai_file', 'ai_tool'];
const TYPES = ['text', 'json', 'html', 'css', 'javascript', 'python', 'markdown'];

export function mountFiles(app, { db, auth, wrap, planOf, entitlements }) {
  const clean = (b) => {
    const name = typeof b?.name === 'string' ? b.name.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 80) : '';
    const type = TYPES.includes(b?.type) ? b.type : 'text';
    const content = typeof b?.content === 'string' ? b.content : '';
    if (!name || Buffer.byteLength(content) > MAX_BYTES) return null;
    return { name, type, content };
  };
  const quota = async (uid) => entitlements.limitOf(uid, 'uploads.files');
  const row = (r, withContent) => ({ id: r.id, name: r.name, type: r.type, size: Buffer.byteLength(r.content ?? ''), updatedAt: r.updated_at, ...(withContent ? { content: r.content } : {}) });

  // AI attachments reuse the existing per-user file store, so uploads survive app restarts
  // without introducing a new production-table migration or exposing files to other users.
  app.get('/api/ai/uploads', auth, wrap(async (req, res) => {
    const { rows } = await db.query(
      'SELECT id, name, type, LENGTH(content) AS content_length, updated_at FROM user_files WHERE user_id = $1 AND type IN ($2,$3,$4,$5,$6,$7) ORDER BY updated_at DESC LIMIT 100',
      [req.user.id, ...AI_TYPES]
    );
    res.json({ uploads: rows.map((r) => ({
      id: Number(r.id), name: r.name, type: r.type,
      kind: r.type.startsWith('ai_image_') ? 'image' : r.type === 'ai_tool' ? 'tool' : 'file',
      mime: AI_MIME[r.type] || 'text/plain',
      size: r.type.startsWith('ai_image_') || r.type === 'ai_pdf' ? Math.floor(Number(r.content_length) * 3 / 4) : Number(r.content_length),
      updatedAt: r.updated_at,
    })), limit: await quota(req.user.id), maxImageBytes: MAX_AI_IMAGE, maxSourceBytes: MAX_AI_SOURCE });
  }));

  app.post('/api/ai/uploads', auth, wrap(async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 100) : '';
    const mime = typeof req.body?.mime === 'string' ? req.body.mime.toLowerCase() : '';
    const data = typeof req.body?.data === 'string' ? req.body.data : '';
    const kind = req.body?.kind;
    if (!name || !/^[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4 !== 0) return res.status(400).json({ error: 'invalid_attachment' });
    const bytes = Buffer.from(data, 'base64');
    if (!bytes.length || bytes.toString('base64') !== data) return res.status(400).json({ error: 'invalid_attachment' });
    let type;
    if (AI_IMAGE_TYPES[mime]) {
      if (kind !== 'image' || bytes.length > MAX_AI_IMAGE) return res.status(413).json({ error: 'attachment_too_large' });
      const valid = mime === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
        : mime === 'image/jpeg' ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
          : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
      if (!valid) return res.status(415).json({ error: 'invalid_image' });
      type = AI_IMAGE_TYPES[mime];
    } else if (mime === 'application/pdf' && kind === 'file') {
      if (bytes.length > MAX_AI_PDF) return res.status(413).json({ error: 'attachment_too_large' });
      if (bytes.toString('ascii', 0, 5) !== '%PDF-') return res.status(415).json({ error: 'invalid_attachment' });
      type = 'ai_pdf';
    } else {
      const ext = name.split('.').pop()?.toLowerCase() || '';
      const codeExt = ['js','jsx','ts','tsx','py','html','css','sql','xml','yaml','yml'].includes(ext);
      const isTool = kind === 'tool' && codeExt;
      if (!AI_SOURCE_EXT.has(ext) || bytes.length > (isTool ? MAX_AI_SOURCE : 250_000) || bytes.includes(0)) return res.status(415).json({ error: 'unsupported_attachment' });
      type = isTool ? 'ai_tool' : 'ai_file';
    }
    const n = Number((await db.query('SELECT COUNT(*) AS n FROM user_files WHERE user_id = $1', [req.user.id])).rows[0].n);
    if (n >= (await quota(req.user.id))) return res.status(403).json({ error: 'file_limit' });
    const now = new Date().toISOString();
    const ins = await db.query(
      'INSERT INTO user_files (user_id, name, type, content, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$5) RETURNING id, name, type, updated_at',
      [req.user.id, name, type, data, now]
    );
    res.status(201).json({ upload: { id: Number(ins.rows[0].id), name, type, kind: type.startsWith('ai_image_') ? 'image' : type === 'ai_tool' ? 'tool' : 'file', mime: AI_MIME[type] || mime || 'text/plain', size: bytes.length, updatedAt: ins.rows[0].updated_at } });
  }));

  app.delete('/api/ai/uploads/:id', auth, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'invalid_request' });
    await db.query('DELETE FROM user_files WHERE id = $1 AND user_id = $2 AND type IN ($3,$4,$5,$6,$7,$8)', [id, req.user.id, ...AI_TYPES]);
    res.json({ ok: true });
  }));

  app.get('/api/files', auth, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT id, name, type, content, updated_at FROM user_files WHERE user_id = $1 AND type NOT IN ($2,$3,$4,$5,$6,$7) ORDER BY updated_at DESC LIMIT 600', [req.user.id, ...AI_TYPES]);
    const used = Number((await db.query('SELECT COUNT(*) AS n FROM user_files WHERE user_id = $1', [req.user.id])).rows[0].n);
    res.json({ files: rows.map((r) => row(r, false)), used, limit: await quota(req.user.id), maxBytes: MAX_BYTES });
  }));
  app.get('/api/files/:id', auth, wrap(async (req, res) => {
    const r = (await db.query('SELECT * FROM user_files WHERE id = $1 AND user_id = $2 AND type NOT IN ($3,$4,$5,$6,$7,$8)', [Number(req.params.id), req.user.id, ...AI_TYPES])).rows[0];
    if (!r) return res.status(404).json({ error: 'not_found' });
    res.json({ file: row(r, true) });
  }));
  app.post('/api/files', auth, wrap(async (req, res) => {
    const f = clean(req.body);
    if (!f) return res.status(400).json({ error: 'invalid_file' });
    const n = Number((await db.query('SELECT COUNT(*) AS n FROM user_files WHERE user_id = $1', [req.user.id])).rows[0].n);
    if (n >= (await quota(req.user.id))) return res.status(403).json({ error: 'file_limit' });
    const now = new Date().toISOString();
    const ins = await db.query('INSERT INTO user_files (user_id, name, type, content, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$5) RETURNING *', [req.user.id, f.name, f.type, f.content, now]);
    res.status(201).json({ file: row(ins.rows[0], true) });
  }));
  app.put('/api/files/:id', auth, wrap(async (req, res) => {
    const f = clean(req.body);
    if (!f) return res.status(400).json({ error: 'invalid_file' });
    const own = (await db.query('SELECT id FROM user_files WHERE id = $1 AND user_id = $2 AND type NOT IN ($3,$4,$5,$6,$7,$8)', [Number(req.params.id), req.user.id, ...AI_TYPES])).rows[0];
    if (!own) return res.status(404).json({ error: 'not_found' });
    await db.query('UPDATE user_files SET name = $1, type = $2, content = $3, updated_at = $4 WHERE id = $5', [f.name, f.type, f.content, new Date().toISOString(), own.id]);
    res.json({ ok: true });
  }));
  app.delete('/api/files/:id', auth, wrap(async (req, res) => {
    await db.query('DELETE FROM user_files WHERE id = $1 AND user_id = $2 AND type NOT IN ($3,$4,$5,$6,$7,$8)', [Number(req.params.id), req.user.id, ...AI_TYPES]);
    res.json({ ok: true });
  }));
}
