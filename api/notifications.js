// Site-wide notifications. Events are created by the server where they happen, so every device sees the same list.
// user_id NULL = everyone; actor_id is excluded so people are not notified about their own actions.
const toISO = (v) => {
  if (v instanceof Date) return v.toISOString();
  const t = String(v);
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z').toISOString();
};
const clip = (s, n) => String(s ?? '').slice(0, n);

export function makeNotifier(db) {
  const insert = async (userId, { kind = 'info', title, body = '', link = '', actorId = null }) => {
    try {
      await db.query(
        'INSERT INTO notifications (user_id, actor_id, kind, title, body, link) VALUES ($1,$2,$3,$4,$5,$6)',
        [userId, actorId, kind, clip(title, 120), clip(body, 300), clip(link, 200)]);
      if (Math.random() < 0.02) {
        await db.query('DELETE FROM notifications WHERE created_at < $1', [new Date(Date.now() - 60 * 86_400_000).toISOString()]);
      }
    } catch (e) { console.error('notify failed', e.message); } // a notification must never break the action itself
  };
  return {
    toUser: (userId, p) => insert(userId, p),
    broadcast: (p) => insert(null, p),
    toAdmins: async (p) => {
      try {
        const { rows } = await db.query(`SELECT id FROM users WHERE role IN ('admin','super_admin')`);
        for (const r of rows) if (r.id !== p.actorId) await insert(r.id, p);
      } catch (e) { console.error('notify admins failed', e.message); }
    },
  };
}

export function mountNotifications(app, { db, auth, wrap }) {
  const visible = 'WHERE (n.user_id = $1 OR n.user_id IS NULL) AND (n.actor_id IS NULL OR n.actor_id <> $1)';

  app.get('/api/notifications', auth, wrap(async (req, res) => {
    const { rows } = await db.query(
      `SELECT n.id, n.kind, n.title, n.body, n.link, n.created_at,
              CASE WHEN r.notif_id IS NULL THEN 0 ELSE 1 END AS is_read
         FROM notifications n
         LEFT JOIN notification_reads r ON r.notif_id = n.id AND r.user_id = $1
         ${visible}
         ORDER BY n.id DESC LIMIT 40`, [req.user.id]);
    const items = rows.map((r) => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, link: r.link, read: Boolean(Number(r.is_read)), timestamp: toISO(r.created_at) }));
    res.json({ items, unread: items.filter((i) => !i.read).length });
  }));

  app.post('/api/notifications/read', auth, wrap(async (req, res) => {
    let ids = [];
    if (req.body?.all) {
      const { rows } = await db.query(
        `SELECT n.id FROM notifications n
           LEFT JOIN notification_reads r ON r.notif_id = n.id AND r.user_id = $1
           ${visible} AND r.notif_id IS NULL ORDER BY n.id DESC LIMIT 100`, [req.user.id]);
      ids = rows.map((r) => r.id);
    } else if (Array.isArray(req.body?.ids)) {
      ids = req.body.ids.filter(Number.isInteger).slice(0, 100);
    }
    for (const id of ids) {
      await db.query('INSERT INTO notification_reads (user_id, notif_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.user.id, id]);
    }
    res.json({ ok: true });
  }));
}
