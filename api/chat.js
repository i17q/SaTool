// Community chat: messages live on the server so everyone sees the same thing, plus who is online.
export const CHANNELS = ['challenges', 'general', 'support', 'lessons', 'security', 'programming', 'projects', 'games', 'ideas'];
export const TEAM_CHANNELS = ['team-blue', 'team-red'];
const EMOJIS = ['😀', '😂', '❤️', '👍', '😮', '😢', '🎉', '🔥', '⭐', '💯'];
const MAX_LEN = 1000;
const KEEP = 500;
const ONLINE_MS = 90_000;

const parseJSON = (t, fb) => { try { return JSON.parse(t); } catch { return fb; } };
const toISO = (v) => {
  if (v instanceof Date) return v.toISOString();
  const t = String(v);
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z').toISOString();
};
const toMessage = (r) => ({
  id: r.id, channelId: r.channel, userId: r.user_id, userName: r.user_name, userRole: r.user_role,
  content: r.content, replyTo: r.reply_to ?? undefined, reactions: parseJSON(r.reactions, {}),
  edited: Boolean(r.edited), timestamp: toISO(r.created_at),
});

export const DEFAULT_FILTER = { words: ['شتم', 'سب', 'قذر'], warnLimit: 3, muteMinutes: 30 };

export function mountChat(app, { db, auth, adminOnly, wrap, notify, pconfig }) {
  const sendHits = new Map(); // userId -> timestamps
  const presence = new Map(); // userId -> { name, role, seen }
  const touch = (u) => presence.set(u.id, { name: u.display_name || u.username, role: u.role, seen: Date.now() });

  app.get('/api/chat/online', auth, wrap(async (req, res) => {
    touch(req.user);
    const now = Date.now();
    const users = [];
    for (const [id, p] of presence) {
      if (now - p.seen > ONLINE_MS) presence.delete(id); else users.push({ id, name: p.name, role: p.role });
    }
    const staff = (await db.query(`SELECT id, username, display_name, role FROM users WHERE role IN ('admin','moderator','trainer') ORDER BY id LIMIT 60`)).rows;
    const onlineIds = new Set(users.map((u) => u.id));
    const roles = { admin: [], moderator: [], trainer: [] };
    for (const s of staff) roles[s.role]?.push({ id: s.id, name: s.display_name || s.username, online: onlineIds.has(s.id) });
    const total = Number((await db.query('SELECT COUNT(*) AS n FROM users')).rows[0].n);
    const staffCount = staff.length;
    const onlineStaff = staff.filter((s) => onlineIds.has(s.id)).length;
    res.json({
      count: users.length,
      users: users.slice(0, 5), // first five online
      roles,
      members: { total: Math.max(0, total - staffCount), online: Math.max(0, users.length - onlineStaff) },
    });
  }));

  // ---- moderation: muted users cannot post; banned words are refused and count as warnings ----
  const filterCfg = async () => ({ ...DEFAULT_FILTER, ...(await pconfig.get('chat_filter', {})) });
  async function moderate(user, content) {
    if (['admin', 'moderator'].includes(user.role)) return null;
    const mute = (await db.query('SELECT until, reason FROM chat_mutes WHERE user_id = $1', [user.id])).rows[0];
    if (mute) {
      if (new Date(mute.until).getTime() > Date.now()) return { status: 403, body: { error: 'muted', until: mute.until } };
      await db.query('DELETE FROM chat_mutes WHERE user_id = $1', [user.id]);
    }
    const cfg = await filterCfg();
    const text = content.toLowerCase();
    if (!cfg.words.some((w) => w && text.includes(String(w).toLowerCase()))) return null;
    const cur = (await db.query('SELECT count FROM chat_warnings WHERE user_id = $1', [user.id])).rows[0];
    const count = (cur?.count || 0) + 1;
    if (cur) await db.query('UPDATE chat_warnings SET count = $1 WHERE user_id = $2', [count, user.id]);
    else await db.query('INSERT INTO chat_warnings (user_id, count) VALUES ($1,$2)', [user.id, count]);
    if (count >= cfg.warnLimit) {
      const until = new Date(Date.now() + cfg.muteMinutes * 60_000).toISOString();
      await db.query('DELETE FROM chat_mutes WHERE user_id = $1', [user.id]);
      await db.query('INSERT INTO chat_mutes (user_id, until, reason, by_id) VALUES ($1,$2,$3,NULL)', [user.id, until, 'كلمات ممنوعة متكررة']);
      await db.query('UPDATE chat_warnings SET count = 0 WHERE user_id = $1', [user.id]);
      return { status: 403, body: { error: 'muted', until } };
    }
    return { status: 400, body: { error: 'banned_word', warnings: count, limit: cfg.warnLimit } };
  }

  app.get('/api/admin/chat/moderation', auth, adminOnly, wrap(async (_req, res) => {
    const mutes = (await db.query('SELECT m.user_id, m.until, m.reason, u.username, u.display_name FROM chat_mutes m JOIN users u ON u.id = m.user_id ORDER BY m.until DESC LIMIT 200')).rows
      .filter((m) => new Date(m.until).getTime() > Date.now()).map((m) => ({ userId: m.user_id, name: m.display_name || m.username, until: m.until, reason: m.reason || '' }));
    const warnings = (await db.query('SELECT w.user_id, w.count, u.username, u.display_name FROM chat_warnings w JOIN users u ON u.id = w.user_id WHERE w.count > 0 ORDER BY w.count DESC LIMIT 200')).rows.map((w) => ({ userId: w.user_id, name: w.display_name || w.username, count: w.count }));
    res.json({ filter: await filterCfg(), mutes, warnings });
  }));
  app.put('/api/admin/chat/filter', auth, adminOnly, wrap(async (req, res) => {
    const { words, warnLimit, muteMinutes } = req.body || {};
    if (!Array.isArray(words) || words.length > 300 || !words.every((w) => typeof w === 'string' && w.trim() && w.length <= 40)) return res.status(400).json({ error: 'invalid_request' });
    if (!Number.isInteger(warnLimit) || warnLimit < 1 || warnLimit > 20 || !Number.isInteger(muteMinutes) || muteMinutes < 1 || muteMinutes > 10080) return res.status(400).json({ error: 'invalid_request' });
    await pconfig.set('chat_filter', { words: [...new Set(words.map((w) => w.trim()))], warnLimit, muteMinutes }, req.user.id);
    res.json({ ok: true });
  }));
  app.post('/api/admin/chat/mute', auth, adminOnly, wrap(async (req, res) => {
    const { userId, minutes, reason } = req.body || {};
    if (!Number.isInteger(userId) || !Number.isInteger(minutes) || minutes < 1 || minutes > 43200) return res.status(400).json({ error: 'invalid_request' });
    const u = (await db.query('SELECT id, role FROM users WHERE id = $1', [userId])).rows[0];
    if (!u || u.role === 'admin') return res.status(400).json({ error: 'invalid_request' });
    const until = new Date(Date.now() + minutes * 60_000).toISOString();
    await db.query('DELETE FROM chat_mutes WHERE user_id = $1', [userId]);
    await db.query('INSERT INTO chat_mutes (user_id, until, reason, by_id) VALUES ($1,$2,$3,$4)', [userId, until, String(reason || '').slice(0, 120), req.user.id]);
    await notify.toUser(userId, { kind: 'warning', title: 'تم كتم حسابك في الدردشة', body: String(reason || '').slice(0, 100) || 'مخالفة قواعد الدردشة', link: '/chat', actorId: req.user.id });
    res.json({ until });
  }));
  app.delete('/api/admin/chat/mute/:userId', auth, adminOnly, wrap(async (req, res) => {
    await db.query('DELETE FROM chat_mutes WHERE user_id = $1', [Number(req.params.userId)]);
    res.json({ ok: true });
  }));
  app.post('/api/admin/chat/warnings/reset', auth, adminOnly, wrap(async (_req, res) => { await db.query('UPDATE chat_warnings SET count = 0'); res.json({ ok: true }); }));
  // latest messages across all channels, for review and deletion
  app.get('/api/admin/chat/messages', auth, adminOnly, wrap(async (req, res) => {
    const channel = typeof req.query.channel === 'string' && req.query.channel ? req.query.channel : null;
    const { rows } = channel
      ? await db.query('SELECT * FROM chat_messages WHERE channel = $1 ORDER BY id DESC LIMIT 200', [channel])
      : await db.query('SELECT * FROM chat_messages ORDER BY id DESC LIMIT 200');
    res.json({ messages: rows.map(toMessage), channels: [...CHANNELS, ...TEAM_CHANNELS] });
  }));

  // team channels are only for members of that team (staff can read them)
  const channelOk = async (req, channel) => {
    if (CHANNELS.includes(channel)) return true;
    if (!TEAM_CHANNELS.includes(channel)) return false;
    if (['admin', 'moderator'].includes(req.user.role)) return true;
    const m = (await db.query('SELECT team FROM team_members WHERE user_id = $1', [req.user.id])).rows[0];
    return m?.team === channel.slice(5);
  };

  app.get('/api/chat/:channel', auth, wrap(async (req, res) => {
    if (!(await channelOk(req, req.params.channel))) return res.status(404).json({ error: 'not_found' });
    touch(req.user);
    const { rows } = await db.query('SELECT * FROM chat_messages WHERE channel = $1 ORDER BY id DESC LIMIT 100', [req.params.channel]);
    res.json({ messages: rows.reverse().map(toMessage) });
  }));

  app.post('/api/chat/:channel', auth, wrap(async (req, res) => {
    const channel = req.params.channel;
    if (!(await channelOk(req, channel))) return res.status(404).json({ error: 'not_found' });
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!content || content.length > MAX_LEN) return res.status(400).json({ error: 'invalid_message' });
    const blocked = await moderate(req.user, content);
    if (blocked) return res.status(blocked.status).json(blocked.body);
    const now = Date.now();
    const hits = (sendHits.get(req.user.id) || []).filter((t) => now - t < 60_000);
    if (hits.length >= 15) return res.status(429).json({ error: 'rate_limited' });
    hits.push(now); sendHits.set(req.user.id, hits);
    let replyTo = null;
    if (Number.isInteger(req.body?.replyTo)) {
      const r = await db.query('SELECT id, user_id FROM chat_messages WHERE id = $1 AND channel = $2', [req.body.replyTo, channel]);
      if (r.rows[0]) {
        replyTo = r.rows[0].id;
        if (notify && r.rows[0].user_id !== req.user.id) {
          await notify.toUser(r.rows[0].user_id, { kind: 'info', title: 'رد على رسالتك في الدردشة', body: `${req.user.display_name || req.user.username}: ${content.slice(0, 100)}`, link: '/chat', actorId: req.user.id });
        }
      }
    }
    const name = req.user.display_name || req.user.username;
    const ins = await db.query(
      'INSERT INTO chat_messages (channel, user_id, user_name, user_role, content, reply_to) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [channel, req.user.id, name, req.user.role, content, replyTo]);
    await db.query(
      'DELETE FROM chat_messages WHERE channel = $1 AND id <= COALESCE((SELECT id FROM chat_messages WHERE channel = $1 ORDER BY id DESC LIMIT 1 OFFSET $2), 0)',
      [channel, KEEP]);
    touch(req.user);
    res.status(201).json({ message: toMessage(ins.rows[0]) });
  }));

  const loadOwn = async (req, res, allowAdmin) => {
    const id = Number(req.params.id);
    const { rows } = await db.query('SELECT * FROM chat_messages WHERE id = $1', [id]);
    const m = rows[0];
    if (!m) { res.status(404).json({ error: 'not_found' }); return null; }
    if (m.user_id !== req.user.id && !(allowAdmin && ['admin', 'moderator'].includes(req.user.role))) { res.status(403).json({ error: 'forbidden' }); return null; }
    return m;
  };

  app.patch('/api/chat/messages/:id', auth, wrap(async (req, res) => {
    const m = await loadOwn(req, res, false); if (!m) return;
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (!content || content.length > MAX_LEN) return res.status(400).json({ error: 'invalid_message' });
    const blocked = await moderate(req.user, content);
    if (blocked) return res.status(blocked.status).json(blocked.body);
    await db.query('UPDATE chat_messages SET content = $1, edited = 1 WHERE id = $2', [content, m.id]);
    res.json({ ok: true });
  }));

  app.delete('/api/chat/messages/:id', auth, wrap(async (req, res) => {
    const m = await loadOwn(req, res, true); if (!m) return;
    await db.query('DELETE FROM chat_messages WHERE id = $1', [m.id]);
    res.json({ ok: true });
  }));

  app.post('/api/chat/messages/:id/react', auth, wrap(async (req, res) => {
    const emoji = req.body?.emoji;
    if (!EMOJIS.includes(emoji)) return res.status(400).json({ error: 'invalid_request' });
    const { rows } = await db.query('SELECT * FROM chat_messages WHERE id = $1', [Number(req.params.id)]);
    if (!rows[0]) return res.status(404).json({ error: 'not_found' });
    const reactions = parseJSON(rows[0].reactions, {});
    const list = Array.isArray(reactions[emoji]) ? reactions[emoji] : [];
    reactions[emoji] = list.includes(req.user.id) ? list.filter((x) => x !== req.user.id) : [...list, req.user.id];
    if (reactions[emoji].length === 0) delete reactions[emoji];
    await db.query('UPDATE chat_messages SET reactions = $1 WHERE id = $2', [JSON.stringify(reactions), rows[0].id]);
    res.json({ reactions });
  }));
}
