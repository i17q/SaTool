import { STAFF_ROLES } from './roles.js';

const STAFF = new Set(STAFF_ROLES);
const now = () => new Date().toISOString();
const monthKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit' }).format(d).slice(0, 7);
const monthRange = (period) => {
  if (!/^\\d{4}-(0[1-9]|1[0-2])$/.test(period)) return null;
  const start = new Date(`${period}-01T00:00:00.000Z`);
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  return { start: start.toISOString(), end: end.toISOString() };
};
const safeText = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const safeUrl = (v) => {
  if (!v) return null;
  try { const u = new URL(String(v)); return u.protocol === 'https:' ? u.toString().slice(0, 500) : null; } catch { return null; }
};

export function mountStaffWorkspaces(app, { db, auth, wrap, adminOnly, supervisorGate, anyStaff }) {
  const metricsFor = async (userId, period) => {
    const range = monthRange(period);
    if (!range) throw new Error('invalid_period');
    const [tasks, activity, warnings] = await Promise.all([
      db.query(`SELECT COUNT(*) FILTER (WHERE status = 'approved') AS approved,
                       COUNT(*) FILTER (WHERE status = 'submitted') AS submitted,
                       COUNT(*) FILTER (WHERE status IN ('open','in_progress','revision')) AS pending
                FROM staff_tasks WHERE assigned_to = $1 AND created_at >= $2 AND created_at < $3`, [userId, range.start, range.end]),
      db.query('SELECT COUNT(*) AS total FROM admin_audit WHERE actor_id = $1 AND created_at >= $2 AND created_at < $3 AND status BETWEEN 200 AND 399', [userId, range.start, range.end]),
      db.query("SELECT COUNT(*) AS total FROM staff_warnings WHERE user_id = $1 AND status = 'active'", [userId]),
    ]);
    return {
      tasksApproved: Number(tasks.rows[0]?.approved || 0),
      tasksSubmitted: Number(tasks.rows[0]?.submitted || 0),
      tasksPending: Number(tasks.rows[0]?.pending || 0),
      successfulAdminActions: Number(activity.rows[0]?.total || 0),
      activeWarnings: Number(warnings.rows[0]?.total || 0),
    };
  };

  async function generateMonthlyReports(period = monthKey(new Date(Date.now() - 86400000))) {
    const range = monthRange(period);
    if (!range) throw new Error('invalid_period');
    const staff = (await db.query("SELECT id FROM users WHERE role = ANY($1::text[])", [STAFF_ROLES.filter((r) => r !== 'admin')])).rows;
    let created = 0;
    for (const person of staff) {
      const metrics = await metricsFor(person.id, period);
      const result = await db.query(
        `INSERT INTO staff_monthly_reports (user_id, period, metrics, generated_at)
         VALUES ($1,$2,$3::jsonb,now()) ON CONFLICT (user_id, period) DO NOTHING RETURNING id`,
        [person.id, period, JSON.stringify(metrics)]);
      if (result.rows.length) created++;
    }
    return { period, created, staff: staff.length };
  }
  app.locals.generateStaffMonthlyReports = generateMonthlyReports;

  app.get('/api/staff/workspace', auth, anyStaff, wrap(async (req, res) => {
    const isAdmin = req.user.role === 'admin';
    const period = monthKey();
    const targetId = isAdmin && /^\\d+$/.test(String(req.query.userId || '')) ? Number(req.query.userId) : Number(req.user.id);
    if (!isAdmin && targetId !== Number(req.user.id)) return res.status(403).json({ error: 'forbidden' });
    const target = (await db.query('SELECT id, username, display_name, role FROM users WHERE id = $1 AND role = ANY($2::text[])', [targetId, STAFF_ROLES])).rows[0];
    if (!target) return res.status(404).json({ error: 'staff_not_found' });
    const [tasks, warnings, reports, metrics, staff, allTasks] = await Promise.all([
      db.query('SELECT id,title,description,category,status,due_at,resource_url,evidence,created_at,updated_at FROM staff_tasks WHERE assigned_to = $1 ORDER BY CASE status WHEN \'open\' THEN 0 WHEN \'in_progress\' THEN 1 WHEN \'submitted\' THEN 2 ELSE 3 END, due_at NULLS LAST, id DESC LIMIT 100', [targetId]),
      db.query("SELECT id,reason,evidence,status,created_at FROM staff_warnings WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10", [targetId]),
      db.query('SELECT id,period,metrics,reflection,status,generated_at,submitted_at,review_note FROM staff_monthly_reports WHERE user_id = $1 ORDER BY period DESC LIMIT 6', [targetId]),
      metricsFor(targetId, period),
      ['admin','supervisor'].includes(req.user.role) ? db.query(`SELECT u.id,u.display_name,u.username,u.role,
          (SELECT COUNT(*) FROM staff_tasks t WHERE t.assigned_to=u.id AND t.status IN ('open','in_progress','revision')) AS pending_tasks,
          (SELECT COUNT(*) FROM staff_warnings w WHERE w.user_id=u.id AND w.status='active') AS active_warnings
        FROM users u WHERE u.role = ANY($1::text[]) AND u.role <> 'admin' ORDER BY u.role,u.display_name LIMIT 300`, [req.user.role === 'admin' ? STAFF_ROLES : ['moderator','trainer']]) : Promise.resolve({ rows: [] }),
      ['admin','supervisor'].includes(req.user.role) ? db.query(`SELECT t.*,u.display_name,u.username,u.role FROM staff_tasks t JOIN users u ON u.id=t.assigned_to WHERE ($1='admin' OR t.assigned_by=$2) ORDER BY t.created_at DESC LIMIT 200`, [req.user.role,req.user.id]) : Promise.resolve({ rows: [] }),
    ]);
    res.json({ staff: target, period, metrics, tasks: tasks.rows, warnings: warnings.rows, reports: reports.rows, staffDirectory: staff.rows, managedTasks: allTasks.rows });
  }));

  app.get('/api/staff/warnings', auth, adminOnly, wrap(async (_req, res) => {
    const rows = (await db.query(`SELECT w.*,u.username,u.display_name,u.role,issuer.username AS issuer_username
      FROM staff_warnings w JOIN users u ON u.id=w.user_id LEFT JOIN users issuer ON issuer.id=w.issued_by
      ORDER BY w.created_at DESC LIMIT 300`)).rows;
    res.json({ warnings: rows });
  }));

  app.post('/api/staff/tasks', auth, supervisorGate, wrap(async (req, res) => {
    const { assignedTo, title, description, category, dueAt, resourceUrl } = req.body || {};
    const id = Number(assignedTo);
    if (!Number.isInteger(id) || !safeText(title, 140) || !safeText(description, 2000)) return res.status(400).json({ error: 'invalid_task' });
    const target = (await db.query('SELECT id,role FROM users WHERE id = $1', [id])).rows[0];
    if (!target || !STAFF.has(target.role) || target.role === 'admin') return res.status(400).json({ error: 'invalid_assignee' });
    if (req.user.role === 'supervisor' && !['moderator','trainer'].includes(target.role)) return res.status(403).json({ error: 'assignment_scope' });
    const due = dueAt ? new Date(dueAt) : null;
    if (dueAt && Number.isNaN(due.getTime())) return res.status(400).json({ error: 'invalid_due_date' });
    if (resourceUrl && !safeUrl(resourceUrl)) return res.status(400).json({ error: 'https_resource_required' });
    const row = (await db.query(
      `INSERT INTO staff_tasks (assigned_to,assigned_by,title,description,category,due_at,resource_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [id, req.user.id, safeText(title,140), safeText(description,2000), safeText(category,40) || 'general', due?.toISOString() || null, safeUrl(resourceUrl)])).rows[0];
    res.status(201).json({ task: row });
  }));

  app.patch('/api/staff/tasks/:id', auth, anyStaff, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid_id' });
    const task = (await db.query('SELECT * FROM staff_tasks WHERE id = $1', [id])).rows[0];
    if (!task) return res.status(404).json({ error: 'not_found' });
    const isAdmin = req.user.role === 'admin';
    const isSupervisor = req.user.role === 'supervisor';
    const isOwner = Number(task.assigned_to) === Number(req.user.id);
    if (!isAdmin && !isSupervisor && !isOwner) return res.status(403).json({ error: 'forbidden' });
    if (isOwner && !isAdmin && !isSupervisor) {
      const status = req.body?.status;
      if (status !== undefined && !['in_progress','submitted'].includes(status)) return res.status(400).json({ error: 'invalid_status' });
      if (task.status === 'approved' || task.status === 'cancelled') return res.status(409).json({ error: 'task_closed' });
      const evidence = req.body?.evidence === undefined ? task.evidence : safeText(req.body.evidence, 4000);
      const next = status || task.status;
      const row = (await db.query('UPDATE staff_tasks SET status=$1,evidence=$2,updated_at=now() WHERE id=$3 RETURNING *', [next,evidence,id])).rows[0];
      return res.json({ task: row });
    }
    const action = req.body?.action;
    if (action === 'review') {
      const status = req.body?.status;
      if (!['approved','revision'].includes(status)) return res.status(400).json({ error: 'invalid_review' });
      const row = (await db.query('UPDATE staff_tasks SET status=$1,reviewed_by=$2,reviewed_at=now(),updated_at=now() WHERE id=$3 RETURNING *', [status,req.user.id,id])).rows[0];
      return res.json({ task: row });
    }
    if (!isAdmin) return res.status(403).json({ error: 'review_required' });
    const { title, description, dueAt, assignedTo } = req.body || {};
    const nextAssignee = assignedTo === undefined ? task.assigned_to : Number(assignedTo);
    if (!Number.isInteger(nextAssignee)) return res.status(400).json({ error: 'invalid_assignee' });
    const target = (await db.query('SELECT role FROM users WHERE id=$1', [nextAssignee])).rows[0];
    if (!target || !STAFF.has(target.role) || target.role === 'admin') return res.status(400).json({ error: 'invalid_assignee' });
    const row = (await db.query(
      'UPDATE staff_tasks SET title=$1,description=$2,due_at=$3,assigned_to=$4,updated_at=now() WHERE id=$5 RETURNING *',
      [title === undefined ? task.title : safeText(title,140), description === undefined ? task.description : safeText(description,2000), dueAt === undefined ? task.due_at : (dueAt ? new Date(dueAt).toISOString() : null), nextAssignee,id])).rows[0];
    res.json({ task: row });
  }));

  app.get('/api/staff/reports', auth, anyStaff, wrap(async (req, res) => {
    const isAdmin = req.user.role === 'admin';
    const period = typeof req.query.period === 'string' && /^\\d{4}-\\d{2}$/.test(req.query.period) ? req.query.period : null;
    const params = isAdmin ? [] : [req.user.id];
    const where = isAdmin ? '' : 'WHERE r.user_id = $1';
    const extra = period ? `${where ? ' AND' : ' WHERE'} r.period = $${params.length + 1}` : '';
    if (period) params.push(period);
    const rows = (await db.query(
      `SELECT r.*,u.username,u.display_name,u.role FROM staff_monthly_reports r JOIN users u ON u.id=r.user_id ${where}${extra} ORDER BY r.period DESC,u.role,u.display_name LIMIT 500`, params)).rows;
    res.json({ reports: rows });
  }));

  app.post('/api/staff/reports/submit', auth, anyStaff, wrap(async (req, res) => {
    const period = typeof req.body?.period === 'string' ? req.body.period : monthKey();
    const range = monthRange(period);
    const reflection = safeText(req.body?.reflection, 4000);
    if (!range || !reflection) return res.status(400).json({ error: 'invalid_report' });
    const metrics = await metricsFor(req.user.id, period);
    const row = (await db.query(
      `INSERT INTO staff_monthly_reports (user_id,period,metrics,reflection,status,submitted_at)
       VALUES ($1,$2,$3::jsonb,$4,'submitted',now())
       ON CONFLICT (user_id,period) DO UPDATE SET metrics=EXCLUDED.metrics,reflection=EXCLUDED.reflection,status='submitted',submitted_at=now(),review_note=''
       WHERE staff_monthly_reports.status <> 'approved' RETURNING *`,
      [req.user.id,period,JSON.stringify(metrics),reflection])).rows[0];
    if (!row) return res.status(409).json({ error: 'report_already_approved' });
    res.json({ report: row });
  }));

  app.patch('/api/staff/reports/:id/review', auth, adminOnly, wrap(async (req, res) => {
    const id = Number(req.params.id), status = req.body?.status, note = safeText(req.body?.note, 1000);
    if (!Number.isInteger(id) || !['approved','revision'].includes(status)) return res.status(400).json({ error: 'invalid_review' });
    const row = (await db.query('UPDATE staff_monthly_reports SET status=$1,reviewed_by=$2,reviewed_at=now(),review_note=$3 WHERE id=$4 RETURNING *', [status,req.user.id,note,id])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    res.json({ report: row });
  }));

  app.post('/api/staff/warnings', auth, adminOnly, wrap(async (req, res) => {
    const userId = Number(req.body?.userId), reason = safeText(req.body?.reason, 1200), evidence = safeText(req.body?.evidence, 3000);
    if (!Number.isInteger(userId) || !reason) return res.status(400).json({ error: 'invalid_warning' });
    const target = (await db.query('SELECT id,role FROM users WHERE id=$1', [userId])).rows[0];
    if (!target || !STAFF.has(target.role) || target.role === 'admin') return res.status(400).json({ error: 'invalid_target' });
    const warning = (await db.query('INSERT INTO staff_warnings (user_id,issued_by,reason,evidence) VALUES ($1,$2,$3,$4) RETURNING *', [userId,req.user.id,reason,evidence])).rows[0];
    const count = Number((await db.query("SELECT COUNT(*) AS n FROM staff_warnings WHERE user_id=$1 AND status='active'", [userId])).rows[0].n);
    res.status(201).json({ warning, activeWarnings: count, terminationReviewRequired: count >= 3 });
  }));

  app.patch('/api/staff/warnings/:id', auth, adminOnly, wrap(async (req, res) => {
    const id = Number(req.params.id), status = req.body?.status;
    if (!Number.isInteger(id) || !['resolved','dismissed'].includes(status)) return res.status(400).json({ error: 'invalid_warning_update' });
    const row = (await db.query('UPDATE staff_warnings SET status=$1,resolved_by=$2,resolved_at=now() WHERE id=$3 AND status IN (\'active\',\'appealed\') RETURNING *', [status,req.user.id,id])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    res.json({ warning: row });
  }));

  app.post('/api/staff/reports/generate', auth, adminOnly, wrap(async (req, res) => {
    const period = typeof req.body?.period === 'string' ? req.body.period : monthKey(new Date(Date.now() - 86400000));
    res.json(await generateMonthlyReports(period));
  }));
}
