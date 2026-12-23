// Profile: stats, level, specializations and skills, badges, activity log, privacy, and the list of signed-in devices.
import { CORE_ID } from './content/specializations.js';

const PRIVACY = ['public', 'members', 'private'];
export const levelOf = (xp) => {
  const level = 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 100));
  const from = 100 * (level - 1) ** 2, to = 100 * level ** 2;
  return { level, xp, from, to, pct: Math.min(100, Math.round(((xp - from) / (to - from)) * 100)) };
};
const TIERS = [[1, 'مبتدئ', '🌱'], [3, 'برونزي', '🥉'], [5, 'فضي', '🥈'], [8, 'ذهبي', '🥇'], [12, 'ماسي', '💎']];
// Consecutive days with at least one learning attempt (lesson quiz or exam). Days are counted in UAE time (UTC+4).
// The streak is still alive if the last active day was yesterday; it is 0 once a full day has been missed.
export const streakOf = (times, now = Date.now()) => {
  const day = (t) => Math.floor((t + 4 * 3600 * 1000) / 86400000);
  const days = [...new Set(times.map((t) => day(Date.parse(t))).filter((n) => Number.isFinite(n)))].sort((a, b) => b - a);
  const today = day(now);
  if (!days.length || days[0] < today - 1) return { current: 0, best: bestRun(days) };
  let cur = 1;
  for (let i = 1; i < days.length && days[i] === days[i - 1] - 1; i++) cur++;
  return { current: cur, best: Math.max(cur, bestRun(days)) };
};
const bestRun = (daysDesc) => { let best = 0, run = 0, prev = null; for (const d of daysDesc) { run = prev !== null && d === prev - 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; } return best; };
export const tierOf = (level) => [...TIERS].reverse().find((t) => level >= t[0]) || TIERS[0];

export function mountProfile(app, { db, auth, wrap, safeJson, identify }) {
  const one = async (sql, p) => Number((await db.query(sql, p)).rows[0]?.n || 0);

  async function build(u, { activity }) {
    const sp = app.locals.specs;
    const [xp, ahead, total, messages, contests, tools, lessons, pyDone] = await Promise.all([
      one('SELECT COALESCE(SUM(delta), 0) AS n FROM points_log WHERE user_id = $1 AND delta > 0', [u.id]),
      one('SELECT COUNT(*) AS n FROM users WHERE banned = 0 AND points > $1', [u.points]),
      one('SELECT COUNT(*) AS n FROM users WHERE banned = 0', []),
      one("SELECT COUNT(*) AS n FROM chat_messages WHERE user_id = $1 AND channel NOT LIKE 'dm:%'", [u.id]),
      one('SELECT COUNT(*) AS n FROM event_entries WHERE user_id = $1', [u.id]),
      one("SELECT COUNT(*) AS n FROM shared_items WHERE key = 'satool_user_tools' AND owner_id = $1", [u.id]),
      one('SELECT COUNT(*) AS n FROM learn_progress WHERE user_id = $1 AND passed = 1', [u.id]),
      one('SELECT COUNT(*) AS n FROM py_progress WHERE user_id = $1 AND done = 1', [u.id]),
    ]);
    const certs = (await db.query('SELECT cert_no, cert_data, passed_at FROM learn_exams WHERE user_id = $1 AND cert_no IS NOT NULL ORDER BY passed_at DESC', [u.id])).rows
      .map((r) => ({ no: r.cert_no, title: safeJson(r.cert_data, {}).title || safeJson(r.cert_data, {}).trackTitle || 'شهادة', at: r.passed_at }));
    const lv = levelOf(xp), tier = tierOf(lv.level);

    const byId = new Map((await sp.all()).map((s) => [s.id, s]));
    const planIds = await sp.planOf(u.id);
    const sum = await sp.summarize(u.id, false);
    const row = (id) => { const s = byId.get(id), x = sum[id]; return { id, ar: s.ar, icon: s.icon, lessons: x.lessons, done: x.done, maintenance: x.maintenance }; };
    const specs = { main: row(CORE_ID), extra: planIds.map(row) };
    const skills = [];
    if (pyDone >= 4) skills.push(...byId.get(CORE_ID).skills);
    for (const id of planIds) { const x = sum[id]; if (x.lessons && x.done / x.lessons >= 0.5) skills.push(...byId.get(id).skills); }

    const badges = [
      { id: 'lesson1', icon: '📖', name: 'أول درس', on: lessons >= 1 }, { id: 'lesson10', icon: '🧠', name: 'متعلّم مجتهد', on: lessons >= 10 },
      { id: 'cert', icon: '🎓', name: 'حامل شهادة', on: certs.length >= 1 }, { id: 'py', icon: '🐍', name: 'مبرمج بايثون', on: pyDone >= 8 },
      { id: 'maker', icon: '🧩', name: 'مساهم بأداة', on: tools >= 1 }, { id: 'talk', icon: '💬', name: 'مشارك في الدردشة', on: messages >= 25 },
      { id: 'contest', icon: '🏁', name: 'مشارك في المسابقات', on: contests >= 1 }, { id: 'p1000', icon: '💎', name: '1000 نقطة', on: xp >= 1000 },
    ];
    // one badge per specialization whose published lessons the learner has finished
    for (const [id, x] of Object.entries(sum)) {
      const sp = byId.get(id); if (!sp || !x.lessons || x.maintenance) continue;
      badges.push({ id: `spec:${id}`, icon: sp.icon, name: `أتممت تخصص ${sp.ar}`, on: x.done >= x.lessons });
    }
    const out = {
      id: u.id, username: u.username, displayName: u.display_name, bio: u.bio || '', role: u.role, avatarV: Number(u.avatar_v) || 0, joinedAt: u.created_at,
      level: lv, tier: { name: tier[1], icon: tier[2] }, rank: ahead + 1, members: total,
      streak: streakOf((await db.query('SELECT at FROM learn_attempts WHERE user_id = $1 ORDER BY at DESC LIMIT 800', [u.id])).rows.map((r) => r.at)),
      stats: { points: u.points, certificates: certs.length, messages, contests, tools, lessons, pyTasks: pyDone },
      specs, skills: [...new Set(skills)], badges, certificates: certs.slice(0, 6),
    };
    if (activity) {
      const msgs = (await db.query("SELECT id, content, created_at FROM chat_messages WHERE user_id = $1 AND channel NOT LIKE 'dm:%' AND kind = 'text' ORDER BY id DESC LIMIT 5", [u.id])).rows;
      const tl = (await db.query("SELECT item_id, data, updated_at FROM shared_items WHERE key = 'satool_user_tools' AND owner_id = $1 ORDER BY updated_at DESC LIMIT 5", [u.id])).rows;
      const ent = (await db.query('SELECT event_id, status, created_at FROM event_entries WHERE user_id = $1 ORDER BY id DESC LIMIT 5', [u.id])).rows;
      out.activity = {
        messages: msgs.map((m) => ({ text: String(m.content).slice(0, 120), at: m.created_at })),
        tools: tl.map((t) => ({ name: safeJson(t.data, {}).name || '', at: t.updated_at, hasFile: Boolean(safeJson(t.data, {}).fileId) })),
        contests: ent.map((e) => ({ event: e.event_id, status: e.status, at: e.created_at })),
        certificates: certs.slice(0, 5),
      };
    }
    return out;
  }

  app.get('/api/profile/summary', auth, wrap(async (req, res) => res.json(await build(req.user, { activity: true }))));

  // someone else's profile, as far as their privacy setting allows
  app.get('/api/users/:username/profile', wrap(async (req, res) => {
    const viewer = await identify(req);
    const u = (await db.query('SELECT * FROM users WHERE username_lower = $1', [String(req.params.username).toLowerCase()])).rows[0];
    if (!u || u.banned) return res.status(404).json({ error: 'not_found' });
    const mine = viewer?.id === u.id, admin = ['admin', 'super_admin'].includes(viewer?.role);
    if (!mine && !admin && (u.privacy === 'private' || (u.privacy !== 'public' && !viewer))) return res.status(u.privacy === 'private' ? 403 : 401).json({ error: u.privacy === 'private' ? 'profile_private' : 'unauthorized' });
    const full = await build(u, { activity: mine || admin || u.show_activity !== 0 });
    res.json({ ...full, privacy: u.privacy, isMe: mine });
  }));

  app.patch('/api/profile/settings', auth, wrap(async (req, res) => {
    const { bio, privacy, showActivity } = req.body || {};
    if (bio !== undefined) {
      if (typeof bio !== 'string') return res.status(400).json({ error: 'invalid_request' });
      await db.query('UPDATE users SET bio = $1 WHERE id = $2', [bio.trim().slice(0, 160), req.user.id]);
    }
    if (privacy !== undefined) {
      if (!PRIVACY.includes(privacy)) return res.status(400).json({ error: 'invalid_request' });
      await db.query('UPDATE users SET privacy = $1 WHERE id = $2', [privacy, req.user.id]);
    }
    if (showActivity !== undefined) await db.query('UPDATE users SET show_activity = $1 WHERE id = $2', [showActivity ? 1 : 0, req.user.id]);
    const u = (await db.query('SELECT bio, privacy, show_activity FROM users WHERE id = $1', [req.user.id])).rows[0];
    res.json({ ok: true, bio: u.bio, privacy: u.privacy, showActivity: u.show_activity !== 0 });
  }));

  // ---- signed-in devices ----
  app.get('/api/auth/sessions', auth, wrap(async (req, res) => {
    const rows = (await db.query('SELECT id, device, ip, created_at, last_seen FROM user_sessions WHERE user_id = $1 ORDER BY last_seen DESC', [req.user.id])).rows;
    res.json({ current: req.sid, sessions: rows.map((r) => ({ id: r.id, device: r.device, ip: r.ip, createdAt: r.created_at, lastSeen: r.last_seen, current: r.id === req.sid })) });
  }));
  app.delete('/api/auth/sessions/:id', auth, wrap(async (req, res) => {
    await db.query('DELETE FROM user_sessions WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    res.json({ ok: true });
  }));
  app.post('/api/auth/sessions/revoke-others', auth, wrap(async (req, res) => {
    await db.query('DELETE FROM user_sessions WHERE user_id = $1 AND id <> $2', [req.user.id, req.sid || '']);
    res.json({ ok: true });
  }));
}
