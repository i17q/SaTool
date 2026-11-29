// Public site counters: members, visitors (distinct devices ever) and devices active in the last 2 minutes.
const ONLINE_MS = 120_000;
const DEVICE_RE = /^[A-Za-z0-9_-]{8,64}$/;

export function mountStats(app, { db, wrap }) {
  const seen = new Map(); // deviceId -> last ping
  const ipHits = new Map();

  app.post('/api/stats/ping', wrap(async (req, res) => {
    const id = req.body?.deviceId;
    if (typeof id !== 'string' || !DEVICE_RE.test(id)) return res.status(400).json({ error: 'invalid_request' });
    const now = Date.now();
    const hits = (ipHits.get(req.ip) || []).filter((t) => now - t < 60_000);
    if (hits.length >= 30) return res.status(429).json({ error: 'rate_limited' });
    hits.push(now); ipHits.set(req.ip, hits);
    if (!seen.has(id) && seen.size < 20000) {
      await db.query('INSERT INTO visitors (device_id) VALUES ($1) ON CONFLICT (device_id) DO NOTHING', [id]);
    }
    seen.set(id, now);
    res.json({ ok: true });
  }));

  app.get('/api/stats', wrap(async (_req, res) => {
    const now = Date.now();
    let online = 0;
    for (const [id, t] of seen) { if (now - t > ONLINE_MS) seen.delete(id); else online++; }
    const members = Number((await db.query('SELECT COUNT(*) AS n FROM users')).rows[0].n);
    const visitors = Number((await db.query('SELECT COUNT(*) AS n FROM visitors')).rows[0].n);
    res.json({ members, visitors, online });
  }));
}
