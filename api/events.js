// Weekly event: the admin publishes it (config key `weekly_event`), everyone reads it, entries/points/reviews live on the server.
const MAX_CODE = 30_000;
const num = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.trunc(n))) : fb; };
const toISO = (v) => {
  if (v instanceof Date) return v.toISOString();
  const t = String(v);
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t : t.replace(' ', 'T') + 'Z').toISOString();
};

const MAX_FILE_B64 = 2_000_000; // ~1.5 MB raw
const B64 = /^[A-Za-z0-9+/]*={0,2}$/;

import { staffModerate } from './roles.js';

export function mountEvents(app, { db, auth, adminOnly, wrap, credit, notify, safeJson, fetchImpl = globalThis.fetch, env = process.env }) {
  const loadEvent = async () => {
    const row = (await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['config', 'weekly_event'])).rows[0];
    const e = row ? safeJson(row.data, null) : null;
    if (!e || typeof e !== 'object' || !e.id || e.published === false) return null;
    const start = Date.parse(e.startsAt), end = Date.parse(e.endsAt);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
    const now = Date.now();
    return {
      event: {
        id: String(e.id).slice(0, 60), title: String(e.title || '').slice(0, 140), description: String(e.description || '').slice(0, 1000),
        challenge: String(e.challenge || '').slice(0, 1000), startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(),
        rewardPoints: num(e.rewardPoints, 0, 100000, 0), badge: String(e.badge || '').slice(0, 60),
        participationPoints: num(e.participationPoints, 0, 5000, 0), submissionPoints: num(e.submissionPoints, 0, 5000, 0),
        steps: (Array.isArray(e.steps) ? e.steps : []).slice(0, 6).map((s) => ({
          title: String(s?.title || '').slice(0, 100), description: String(s?.description || '').slice(0, 400),
          conditions: (Array.isArray(s?.conditions) ? s.conditions : []).slice(0, 12).map((c) => String(c).slice(0, 200)),
        })),
      },
      status: now < start ? 'upcoming' : now > end ? 'ended' : 'active',
    };
  };

  const entryOut = (r) => ({ id: r.id, status: r.status, score: r.score ?? null, bonus: r.bonus || 0, pointsAwarded: r.points_awarded || 0, hasCode: Boolean(r.code), fileName: r.file_name || '', hasFile: Boolean(r.file_data), submittedAt: toISO(r.created_at) });

  app.get('/api/events/weekly', wrap(async (_req, res) => {
    const cur = await loadEvent();
    if (!cur) return res.json({ event: null });
    const n = Number((await db.query('SELECT COUNT(*) AS n FROM event_entries WHERE event_id = $1', [cur.event.id])).rows[0].n);
    const top = (await db.query(
      `SELECT e.score, e.bonus, u.display_name, u.username FROM event_entries e JOIN users u ON u.id = e.user_id
        WHERE e.event_id = $1 AND e.status = 'approved' ORDER BY COALESCE(e.score, 0) DESC, e.bonus DESC, e.id ASC LIMIT 5`, [cur.event.id])).rows;
    res.json({ ...cur, participants: n, leaderboard: top.map((t) => ({ name: t.display_name || t.username, score: t.score ?? 0, bonus: t.bonus || 0 })) });
  }));

  app.get('/api/events/weekly/mine', auth, wrap(async (req, res) => {
    const cur = await loadEvent();
    if (!cur) return res.json({ entry: null });
    const r = (await db.query('SELECT * FROM event_entries WHERE event_id = $1 AND user_id = $2', [cur.event.id, req.user.id])).rows[0];
    res.json({ entry: r ? entryOut(r) : null });
  }));

  app.post('/api/events/weekly/submit', auth, wrap(async (req, res) => {
    const cur = await loadEvent();
    if (!cur) return res.status(404).json({ error: 'no_event' });
    if (cur.status !== 'active') return res.status(409).json({ error: cur.status === 'upcoming' ? 'event_not_started' : 'event_ended' });
    const code = typeof req.body?.code === 'string' ? req.body.code.slice(0, MAX_CODE) : '';
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName.slice(0, 120) : '';
    const fileData = typeof req.body?.fileData === 'string' ? req.body.fileData : '';
    if (fileData && (fileData.length > MAX_FILE_B64 || !B64.test(fileData) || !fileName)) return res.status(400).json({ error: 'invalid_file' });
    if (!code.trim() && !fileData) return res.status(400).json({ error: 'empty_submission' });
    const ins = await db.query(
      'INSERT INTO event_entries (event_id, user_id, code, file_name, file_data) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id',
      [cur.event.id, req.user.id, code, fileName, fileData]);
    if (!ins.rows[0]) return res.status(409).json({ error: 'already_submitted' });
    const pts = cur.event.participationPoints + cur.event.submissionPoints;
    let points = req.user.points;
    if (pts > 0) {
      points = await credit(req.user.id, pts, `weekly event ${cur.event.id}`) ?? points;
      await db.query('UPDATE event_entries SET points_awarded = $1 WHERE id = $2', [pts, ins.rows[0].id]);
    }
    await notify.toAdmins({ kind: 'info', title: 'مشاركة جديدة في حدث الأسبوع', body: req.user.display_name || req.user.username, link: '/admin/submissions', actorId: req.user.id });
    const r = (await db.query('SELECT * FROM event_entries WHERE id = $1', [ins.rows[0].id])).rows[0];
    res.status(201).json({ entry: entryOut(r), points, awarded: pts });
  }));

  // ---- admin: review entries ----
  app.get('/api/admin/events/entries', auth, staffModerate, wrap(async (req, res) => {
    const eventId = typeof req.query.eventId === 'string' ? req.query.eventId : (await loadEvent())?.event.id;
    if (!eventId) return res.json({ entries: [] });
    const { rows } = await db.query(
      `SELECT e.*, u.username, u.display_name FROM event_entries e JOIN users u ON u.id = e.user_id WHERE e.event_id = $1 ORDER BY e.id DESC LIMIT 500`, [eventId]);
    res.json({ entries: rows.map((r) => ({ ...entryOut(r), eventId: r.event_id, userId: r.user_id, username: r.username, displayName: r.display_name || r.username, code: r.code })) });
  }));

  app.get('/api/admin/events/entries/:id/file', auth, staffModerate, wrap(async (req, res) => {
    const row = (await db.query('SELECT file_name, file_data FROM event_entries WHERE id = $1', [Number(req.params.id)])).rows[0];
    if (!row || !row.file_data) return res.status(404).json({ error: 'not_found' });
    const safe = (row.file_name || 'file').replace(/[^\w.\-]+/g, '_').slice(0, 100);
    res.set('Content-Type', 'application/octet-stream');
    res.set('Content-Disposition', `attachment; filename="${safe}"`);
    res.set('X-Content-Type-Options', 'nosniff');
    res.send(Buffer.from(row.file_data, 'base64'));
  }));

  app.post('/api/admin/events/entries/:id/review', auth, staffModerate, wrap(async (req, res) => {
    const id = Number(req.params.id);
    const { status, score, bonus } = req.body || {};
    // bonus points are an economy decision: moderators can approve or reject, not award points
    if (bonus !== undefined && bonus !== null && req.user.role !== 'admin') return res.status(403).json({ error: 'admin_only_field' });
    if (!Number.isInteger(id) || !['approved', 'rejected', 'pending'].includes(status)) return res.status(400).json({ error: 'invalid_request' });
    const row = (await db.query('SELECT * FROM event_entries WHERE id = $1', [id])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    const sc = score === undefined || score === null || score === '' ? null : num(score, 0, 100, null);
    const previousBonus = Number(row.bonus) || 0;
    const newBonus = status === 'approved' ? num(bonus, 0, 100000, previousBonus) : previousBonus;
    if (newBonus < previousBonus) return res.status(400).json({ error: 'bonus_cannot_decrease' });
    const delta = newBonus - previousBonus;
    // Compare-and-swap the bonus value before crediting: concurrent reviews cannot pay
    // the same bonus twice from a stale read of the entry.
    let updatedEntry;
    if (typeof db.transaction === 'function') {
      try {
        updatedEntry = await db.transaction(async (tx) => {
          const updated = await tx.query(
            'UPDATE event_entries SET status = $1, score = $2, bonus = $3 WHERE id = $4 AND COALESCE(bonus, 0) = $5 RETURNING *',
            [status, sc, newBonus, id, previousBonus]
          );
          if (!updated.rows[0]) return null;
          if (delta > 0) {
            const credited = await credit(row.user_id, delta, `weekly event bonus ${row.event_id}`, req.user.id, tx);
            if (credited === undefined) throw Object.assign(new Error('review_credit_failed'), { code: 'review_credit_failed' });
          }
          return updated.rows[0];
        });
      } catch (error) {
        if (error.code === 'review_credit_failed') return res.status(409).json({ error: 'review_credit_failed' });
        throw error;
      }
    } else {
      // Lightweight test adapters without transaction support retain the compare-and-swap guard.
      const updated = await db.query(
        'UPDATE event_entries SET status = $1, score = $2, bonus = $3 WHERE id = $4 AND COALESCE(bonus, 0) = $5 RETURNING *',
        [status, sc, newBonus, id, previousBonus]
      );
      if (updated.rows[0] && delta > 0) {
        const credited = await credit(row.user_id, delta, `weekly event bonus ${row.event_id}`, req.user.id);
        if (credited === undefined) return res.status(409).json({ error: 'review_credit_failed' });
      }
      updatedEntry = updated.rows[0] || null;
    }
    if (!updatedEntry) return res.status(409).json({ error: 'review_conflict' });
    if (status !== row.status || delta > 0) {
      await notify.toUser(row.user_id, {
        kind: status === 'approved' ? 'success' : status === 'rejected' ? 'warning' : 'info',
        title: status === 'approved' ? 'تم قبول مشاركتك في حدث الأسبوع' : status === 'rejected' ? 'لم يتم قبول مشاركتك في حدث الأسبوع' : 'مشاركتك قيد المراجعة',
        body: [sc !== null ? `التقييم: ${sc}/100` : '', delta > 0 ? `مكافأة: ${delta} نقطة` : ''].filter(Boolean).join(' — '),
        link: '/contests', actorId: req.user.id,
      });
    }
    res.json({ entry: entryOut(updatedEntry) });
  }));

  // ---- reminders: bell + email for users who have not joined (start of event, and last 24h) ----
  const mailOn = Boolean(env.BREVO_API_KEY && env.MAIL_FROM);
  const appUrl = (env.APP_URL || 'https://satool.onrender.com').replace(/\/$/, '');
  const sendMail = async (to, subject, html) => {
    if (!mailOn) return;
    try {
      const r = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ sender: { email: env.MAIL_FROM, name: 'SaTool' }, to: [{ email: to }], subject, htmlContent: html }),
      });
      if (!r.ok) console.error('brevo reminder failed', r.status);
    } catch (e) { console.error('brevo reminder error', e.message); }
  };

  async function runReminders() {
    const cur = await loadEvent();
    if (!cur || cur.status !== 'active') return { sent: 0 };
    const left = Date.parse(cur.event.endsAt) - Date.now();
    const kind = left <= 24 * 3_600_000 ? 'last_day' : 'start';
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.display_name, u.username FROM users u
        WHERE NOT EXISTS (SELECT 1 FROM event_entries e WHERE e.event_id = $1 AND e.user_id = u.id)
          AND NOT EXISTS (SELECT 1 FROM event_reminders r WHERE r.event_id = $1 AND r.user_id = u.id AND r.kind = $2)
        ORDER BY u.id LIMIT 200`, [cur.event.id, kind]);
    const title = kind === 'last_day' ? 'آخر يوم للمشاركة في حدث الأسبوع' : 'حدث الأسبوع بدأ، شارك الآن';
    for (const u of rows) {
      await db.query('INSERT INTO event_reminders (event_id, user_id, kind) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [cur.event.id, u.id, kind]);
      await notify.toUser(u.id, { kind: 'info', title, body: cur.event.title, link: '/contests' });
      if (u.email) await sendMail(u.email, `${title} - SaTool`,
        `<div dir="rtl" style="font-family:Arial,sans-serif"><p>مرحباً ${u.display_name || u.username}،</p><p>${title}: <b>${cur.event.title}</b></p><p><a href="${appUrl}/contests">شارك الآن</a></p></div>`);
    }
    return { sent: rows.length };
  }

  return { runReminders };
}
