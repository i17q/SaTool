// Per-user files from the file creator. Private to their owner; the quota depends on the plan.
const LIMITS = { free: 15, basic: 50, pro: 200, elite: 500 };
const MAX_BYTES = 200_000;
const TYPES = ['text', 'json', 'html', 'css', 'javascript', 'python', 'markdown'];

export function mountFiles(app, { db, auth, wrap, planOf }) {
  const clean = (b) => {
    const name = typeof b?.name === 'string' ? b.name.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 80) : '';
    const type = TYPES.includes(b?.type) ? b.type : 'text';
    const content = typeof b?.content === 'string' ? b.content : '';
    if (!name || Buffer.byteLength(content) > MAX_BYTES) return null;
    return { name, type, content };
  };
  const quota = async (uid) => { const { plan } = await planOf(uid); return LIMITS[plan] ?? LIMITS.free; };
  const row = (r, withContent) => ({ id: r.id, name: r.name, type: r.type, size: Buffer.byteLength(r.content ?? ''), updatedAt: r.updated_at, ...(withContent ? { content: r.content } : {}) });

  app.get('/api/files', auth, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT id, name, type, content, updated_at FROM user_files WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 600', [req.user.id]);
    res.json({ files: rows.map((r) => row(r, false)), limit: await quota(req.user.id), maxBytes: MAX_BYTES });
  }));
  app.get('/api/files/:id', auth, wrap(async (req, res) => {
    const r = (await db.query('SELECT * FROM user_files WHERE id = $1 AND user_id = $2', [Number(req.params.id), req.user.id])).rows[0];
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
    const own = (await db.query('SELECT id FROM user_files WHERE id = $1 AND user_id = $2', [Number(req.params.id), req.user.id])).rows[0];
    if (!own) return res.status(404).json({ error: 'not_found' });
    await db.query('UPDATE user_files SET name = $1, type = $2, content = $3, updated_at = $4 WHERE id = $5', [f.name, f.type, f.content, new Date().toISOString(), own.id]);
    res.json({ ok: true });
  }));
  app.delete('/api/files/:id', auth, wrap(async (req, res) => {
    await db.query('DELETE FROM user_files WHERE id = $1 AND user_id = $2', [Number(req.params.id), req.user.id]);
    res.json({ ok: true });
  }));
}
