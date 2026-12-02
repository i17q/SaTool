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
  pinned: Boolean(r.pinned), kind: r.kind || 'text',
});
const IMG = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };
const BAD_EXT = /\.(exe|bat|cmd|com|scr|msi|dll|sh|ps1|vbs|js|mjs|html?|svg|jar|apk)$/i;
const MAX_IMG = 600 * 1024, MAX_FILE = 500 * 1024;
const dmParts = (c) => { const m = /^dm:(\d+)-(\d+)$/.exec(c); return m ? [Number(m[1]), Number(m[2])] : null; };
export const dmChannel = (a, b) => `dm:${Math.min(a, b)}-${Math.max(a, b)}`;

export const DEFAULT_FILTER = { words: ['شتم', 'سب', 'قذر'], warnLimit: 3, muteMinutes: 30 };

export function mountChat(app, { db, auth, adminOnly, wrap, notify, pconfig }) {
  const sendHits = new Map(); // userId -> timestamps
  const presence = new Map(); // userId -> { name, role, seen }
  const presenceOnline = (id) => { const p = presence.get(id); return Boolean(p && Date.now() - p.seen <= ONLINE_MS); };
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
      users: users.slice(0, 8), onlineIds: users.map((u) => u.id),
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
    if (channel && channel.startsWith('dm:')) return res.json({ messages: [], channels: [] });
    const { rows } = channel
      ? await db.query('SELECT * FROM chat_messages WHERE channel = $1 ORDER BY id DESC LIMIT 200', [channel])
      : await db.query("SELECT * FROM chat_messages WHERE channel NOT LIKE 'dm:%' ORDER BY id DESC LIMIT 200");
    res.json({ messages: rows.map(toMessage), channels: [...CHANNELS, ...TEAM_CHANNELS] });
  }));

  // team channels are only for members of that team (staff can read them)
  const channelOk = async (req, channel) => {
    if (CHANNELS.includes(channel)) return true;
    const dm = dmParts(channel);
    if (dm) return dm[0] < dm[1] && dm.includes(req.user.id);
    if (!TEAM_CHANNELS.includes(channel)) return false;
    if (['admin', 'moderator'].includes(req.user.role)) return true;
    const m = (await db.query('SELECT team FROM team_members WHERE user_id = $1', [req.user.id])).rows[0];
    return m?.team === channel.slice(5);
  };


  // adds attachment info to a list of message rows
  async function present(rows) {
    const msgs = rows.map(toMessage);
    const ids = [...new Set(rows.map((r) => r.attach_id).filter(Boolean))];
    if (ids.length) {
      const meta = (await db.query(`SELECT id, name, mime, size FROM chat_attachments WHERE id IN (${ids.map((_, i) => `$${i + 1}`).join(',')})`, ids)).rows;
      const byId = new Map(meta.map((m) => [m.id, m]));
      rows.forEach((r, i) => { const a = byId.get(r.attach_id); if (a) msgs[i].attachment = { id: a.id, name: a.name, mime: a.mime, size: a.size }; });
    }
    return msgs;
  }
  const userCard = (u) => ({ id: u.id, name: u.display_name || u.username, username: u.username, role: u.role });

  // ---- private conversations (one channel per pair of people: dm:<low>-<high>) ----
  app.get('/api/chat/dms', auth, wrap(async (req, res) => {
    touch(req.user);
    const me = req.user.id;
    const chans = (await db.query(`SELECT DISTINCT channel FROM chat_messages WHERE channel LIKE 'dm:%' AND (channel LIKE $1 OR channel LIKE $2)`, [`dm:${me}-%`, `%-${me}`])).rows
      .map((r) => r.channel).filter((c) => dmParts(c)?.includes(me)).slice(0, 60);
    const items = [];
    let unreadTotal = 0;
    for (const c of chans) {
      const [a, b] = dmParts(c); const other = a === me ? b : a;
      const u = (await db.query('SELECT id, username, display_name, role FROM users WHERE id = $1', [other])).rows[0];
      if (!u) continue;
      const last = (await db.query('SELECT * FROM chat_messages WHERE channel = $1 ORDER BY id DESC LIMIT 1', [c])).rows[0];
      const read = (await db.query('SELECT last_id FROM chat_reads WHERE user_id = $1 AND channel = $2', [me, c])).rows[0]?.last_id || 0;
      const unread = Number((await db.query('SELECT COUNT(*) AS n FROM chat_messages WHERE channel = $1 AND id > $2 AND user_id <> $3', [c, read, me])).rows[0].n);
      unreadTotal += unread;
      items.push({ channel: c, user: userCard(u), online: presenceOnline(other), unread, last: last ? { content: last.kind === 'text' ? last.content : (last.kind === 'image' ? '📷 صورة' : '📎 ملف'), at: toISO(last.created_at), mine: last.user_id === me } : null });
    }
    items.sort((x, y) => (y.last?.at || '').localeCompare(x.last?.at || ''));
    res.json({ items, unread: unreadTotal });
  }));

  app.get('/api/chat/dm-with/:userId', auth, wrap(async (req, res) => {
    const other = Number(req.params.userId);
    if (!Number.isInteger(other) || other === req.user.id) return res.status(400).json({ error: 'invalid_request' });
    const u = (await db.query('SELECT id, username, display_name, role FROM users WHERE id = $1', [other])).rows[0];
    if (!u) return res.status(404).json({ error: 'not_found' });
    res.json({ channel: dmChannel(req.user.id, other), user: userCard(u), online: presenceOnline(other) });
  }));

  app.post('/api/chat/read/:channel', auth, wrap(async (req, res) => {
    const c = req.params.channel;
    if (!(await channelOk(req, c))) return res.status(404).json({ error: 'not_found' });
    const last = (await db.query('SELECT MAX(id) AS m FROM chat_messages WHERE channel = $1', [c])).rows[0]?.m || 0;
    await db.query('DELETE FROM chat_reads WHERE user_id = $1 AND channel = $2', [req.user.id, c]);
    await db.query('INSERT INTO chat_reads (user_id, channel, last_id) VALUES ($1,$2,$3)', [req.user.id, c, last]);
    res.json({ ok: true });
  }));

  // numbers shown on the chat page (public channels only)
  app.get('/api/chat/stats', auth, wrap(async (_req, res) => {
    const messages = Number((await db.query(`SELECT COUNT(*) AS n FROM chat_messages WHERE channel NOT LIKE 'dm:%'`)).rows[0].n);
    const members = Number((await db.query('SELECT COUNT(*) AS n FROM users')).rows[0].n);
    const days = new Set((await db.query(`SELECT created_at FROM chat_messages WHERE channel NOT LIKE 'dm:%' ORDER BY id DESC LIMIT 5000`)).rows.map((r) => toISO(r.created_at).slice(0, 10)));
    let online = 0; const now = Date.now();
    for (const p of presence.values()) if (now - p.seen <= ONLINE_MS) online++;
    res.json({ messages, members, online, activeDays: days.size });
  }));

  app.get('/api/chat/attachment/:id', auth, wrap(async (req, res) => {
    const id = Number(req.params.id);
    const m = (await db.query('SELECT channel FROM chat_messages WHERE attach_id = $1 LIMIT 1', [id])).rows[0];
    if (!m || !(await channelOk(req, m.channel))) return res.status(404).json({ error: 'not_found' });
    const a = (await db.query('SELECT * FROM chat_attachments WHERE id = $1', [id])).rows[0];
    if (!a) return res.status(404).json({ error: 'not_found' });
    const buf = Buffer.from(a.data, 'base64');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    if (IMG[a.mime]) { res.type(a.mime); }
    else { res.type('application/octet-stream'); res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(a.name)}`); }
    res.send(buf);
  }));

  app.get('/api/chat/:channel', auth, wrap(async (req, res) => {
    if (!(await channelOk(req, req.params.channel))) return res.status(404).json({ error: 'not_found' });
    touch(req.user);
    const where = ['channel = $1']; const args = [req.params.channel];
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    if (q) { args.push(`%${q.toLowerCase().replace(/[%_\\]/g, (c) => '\\' + c)}%`); where.push(`LOWER(content) LIKE $${args.length} ESCAPE '\\'`); }
    const type = req.query.type;
    if (type === 'image') where.push(`kind = 'image'`);
    else if (type === 'file') where.push(`kind = 'file'`);
    else if (type === 'link') where.push(`(content LIKE '%http://%' OR content LIKE '%https://%')`);
    const { rows } = await db.query(`SELECT * FROM chat_messages WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT 100`, args);
    const pins = (await db.query('SELECT * FROM chat_messages WHERE channel = $1 AND pinned = 1 ORDER BY id DESC LIMIT 5', [req.params.channel])).rows;
    res.json({ messages: await present(rows.reverse()), pinned: await present(pins) });
  }));

  app.post('/api/chat/:channel', auth, wrap(async (req, res) => {
    const channel = req.params.channel;
    if (!(await channelOk(req, channel))) return res.status(404).json({ error: 'not_found' });
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const att = req.body?.attachment;
    let file = null;
    if (att) {
      const name = typeof att.name === 'string' ? att.name.replace(/[\\/\r\n]/g, '_').slice(0, 120) : '';
      const mime = typeof att.mime === 'string' ? att.mime.toLowerCase() : '';
      const b64 = typeof att.data === 'string' ? att.data : '';
      if (!name || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64) || b64.length > 900_000) return res.status(400).json({ error: 'invalid_attachment' });
      const size = Buffer.from(b64, 'base64').length;
      const isImg = Boolean(IMG[mime]);
      if (isImg ? size > MAX_IMG : size > MAX_FILE) return res.status(413).json({ error: 'attachment_too_large' });
      if (!isImg && BAD_EXT.test(name)) return res.status(400).json({ error: 'attachment_type_blocked' });
      file = { name, mime: isImg ? mime : 'application/octet-stream', b64, size, kind: isImg ? 'image' : 'file' };
    }
    if ((!content && !file) || content.length > MAX_LEN) return res.status(400).json({ error: 'invalid_message' });
    const blocked = await moderate(req.user, content || ' ');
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
    const dm = dmParts(channel);
    const firstDm = dm ? Number((await db.query('SELECT COUNT(*) AS n FROM chat_messages WHERE channel = $1', [channel])).rows[0].n) === 0 : false;
    let attachId = null;
    if (file) {
      attachId = (await db.query('INSERT INTO chat_attachments (user_id, name, mime, size, data) VALUES ($1,$2,$3,$4,$5) RETURNING id', [req.user.id, file.name, file.mime, file.size, file.b64])).rows[0].id;
    }
    const ins = await db.query(
      'INSERT INTO chat_messages (channel, user_id, user_name, user_role, content, reply_to, attach_id, kind) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
      [channel, req.user.id, name, req.user.role, content, replyTo, attachId, file ? file.kind : 'text']);
    await db.query(
      'DELETE FROM chat_messages WHERE channel = $1 AND id <= COALESCE((SELECT id FROM chat_messages WHERE channel = $1 ORDER BY id DESC LIMIT 1 OFFSET $2), 0)',
      [channel, KEEP]);
    if (file) await db.query('DELETE FROM chat_attachments WHERE id NOT IN (SELECT attach_id FROM chat_messages WHERE attach_id IS NOT NULL)');
    if (firstDm && notify) {
      const other = dm[0] === req.user.id ? dm[1] : dm[0];
      await notify.toUser(other, { kind: 'info', title: 'رسالة خاصة جديدة', body: `${name} بدأ محادثة معك`, link: `/chat?dm=${req.user.id}`, actorId: req.user.id });
    }
    touch(req.user);
    res.status(201).json({ message: (await present(ins.rows))[0] });
  }));

  const loadOwn = async (req, res, allowAdmin) => {
    const id = Number(req.params.id);
    const { rows } = await db.query('SELECT * FROM chat_messages WHERE id = $1', [id]);
    const m = rows[0];
    if (!m) { res.status(404).json({ error: 'not_found' }); return null; }
    if (m.user_id !== req.user.id && !(allowAdmin && !dmParts(m.channel) && ['admin', 'moderator'].includes(req.user.role))) { res.status(403).json({ error: 'forbidden' }); return null; }
    return m;
  };

  app.patch('/api/chat/messages/:id', auth, wrap(async (req, res) => {
    const m = await loadOwn(req, res, false); if (!m) return;
    if (m.kind && m.kind !== 'text') return res.status(400).json({ error: 'invalid_request' });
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
    if (m.attach_id) await db.query('DELETE FROM chat_attachments WHERE id = $1', [m.attach_id]);
    res.json({ ok: true });
  }));

  app.post('/api/chat/messages/:id/react', auth, wrap(async (req, res) => {
    const emoji = req.body?.emoji;
    if (!EMOJIS.includes(emoji)) return res.status(400).json({ error: 'invalid_request' });
    const { rows } = await db.query('SELECT * FROM chat_messages WHERE id = $1', [Number(req.params.id)]);
    if (!rows[0] || !(await channelOk(req, rows[0].channel))) return res.status(404).json({ error: 'not_found' });
    const reactions = parseJSON(rows[0].reactions, {});
    const list = Array.isArray(reactions[emoji]) ? reactions[emoji] : [];
    reactions[emoji] = list.includes(req.user.id) ? list.filter((x) => x !== req.user.id) : [...list, req.user.id];
    if (reactions[emoji].length === 0) delete reactions[emoji];
    await db.query('UPDATE chat_messages SET reactions = $1 WHERE id = $2', [JSON.stringify(reactions), rows[0].id]);
    res.json({ reactions });
  }));

  // pin or unpin: staff in public channels, either person in a private chat
  app.post('/api/chat/messages/:id/pin', auth, wrap(async (req, res) => {
    const m = (await db.query('SELECT * FROM chat_messages WHERE id = $1', [Number(req.params.id)])).rows[0];
    if (!m || !(await channelOk(req, m.channel))) return res.status(404).json({ error: 'not_found' });
    if (!dmParts(m.channel) && !['admin', 'moderator'].includes(req.user.role)) return res.status(403).json({ error: 'forbidden' });
    const pinned = m.pinned ? 0 : 1;
    await db.query('UPDATE chat_messages SET pinned = $1 WHERE id = $2', [pinned, m.id]);
    res.json({ pinned: Boolean(pinned) });
  }));
}
