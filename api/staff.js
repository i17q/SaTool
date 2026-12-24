import { requireRole } from './roles.js';

const STAFF = ['admin', 'supervisor', 'moderator', 'trainer'];
const staffGate = requireRole(...STAFF);
const leadGate = requireRole('admin', 'supervisor');
const adminGate = requireRole('admin');
const ROLE_LABEL = { admin: 'مدير النظام', supervisor: 'مشرف', moderator: 'مودريتر', trainer: 'مدرب' };
const isStaff = (role) => STAFF.includes(role);
const monthKey = (value) => /^\d{4}-\d{2}$/.test(String(value || '')) ? String(value) : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit' }).format(new Date());
const monthWindow = (key) => {
  const [y, m] = key.split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1) - 4 * 60 * 60 * 1000);
  const end = new Date(Date.UTC(y, m, 1) - 4 * 60 * 60 * 1000);
  return [start.toISOString(), end.toISOString()];
};
const safe = (v, max = 1000) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const profile = async (db, userId) => {
  await db.query("INSERT INTO staff_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING", [userId]);
  return (await db.query('SELECT status, started_at FROM staff_profiles WHERE user_id = $1', [userId])).rows[0];
};

export function mountStaff(app, { db, auth, wrap }) {
  // Successful mutations made through existing admin screens become staff work evidence.
  // We store route/action metadata only; never request bodies, secrets, or member content.
  app.use('/api/admin', (req, res, next) => {
    res.on('finish', () => {
      if (!req.user || !isStaff(req.user.role) || !['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) || res.statusCode >= 400) return;
      const route = String(req.originalUrl || req.path).split('?')[0].slice(0, 220);
      db.query(
        'INSERT INTO staff_activity (actor_id, action, target_type, target_id, summary, route) VALUES ($1,$2,$3,$4,$5,$6)',
        [req.user.id, 'admin_change', 'admin_route', '', `${req.method} ${route}`.slice(0, 240), route]
      ).catch((e) => console.error('staff activity log failed', e.message));
    });
    next();
  });


  const buildMonthlyReport = async (staffId, key) => {
    const [start, end] = monthWindow(key);
    const [activity, tasks, warnings] = await Promise.all([
      db.query('SELECT action, target_type, route, summary, created_at FROM staff_activity WHERE actor_id = $1 AND created_at >= $2 AND created_at < $3 ORDER BY created_at DESC LIMIT 500', [staffId, start, end]),
      db.query('SELECT id, title, category, status, completion_note, created_at, completed_at FROM staff_tasks WHERE assigned_to = $1 AND ((created_at >= $2 AND created_at < $3) OR (completed_at >= $2 AND completed_at < $3)) ORDER BY created_at DESC', [staffId, start, end]),
      db.query('SELECT warning_number, reason, created_at FROM staff_warnings WHERE staff_id = $1 AND created_at >= $2 AND created_at < $3 ORDER BY created_at', [staffId, start, end]),
    ]);
    const report = {
      month: key, timezone: 'Asia/Dubai', activityCount: activity.rows.length,
      activity: activity.rows.map((r) => ({ action: r.action, category: r.target_type, summary: r.summary, route: r.route, at: r.created_at })),
      tasks: tasks.rows.map((r) => ({ id: Number(r.id), title: r.title, category: r.category, status: r.status, completionNote: r.completion_note, createdAt: r.created_at, completedAt: r.completed_at })),
      completedTasks: tasks.rows.filter((r) => r.completed_at && r.completed_at >= start && r.completed_at < end).length,
      warnings: warnings.rows.map((r) => ({ number: Number(r.warning_number), reason: r.reason, at: r.created_at })),
      generatedAt: new Date().toISOString(),
    };
    await db.query('INSERT INTO staff_monthly_reports (staff_id, month_key, report) VALUES ($1,$2,$3) ON CONFLICT (staff_id, month_key) DO UPDATE SET report = EXCLUDED.report, generated_at = CURRENT_TIMESTAMP', [staffId, key, JSON.stringify(report)]);
    return report;
  };
  app.locals.runStaffMonthlyReports = async (month) => {
    let key = monthKey(month);
    if (!month) {
      const current = monthKey();
      const [year, m] = current.split('-').map(Number);
      key = new Date(Date.UTC(year, m - 2, 1)).toISOString().slice(0, 7);
    }
    const [monthStart] = monthWindow(key);
    const staff = (await db.query("SELECT id FROM users WHERE role IN ('supervisor','moderator','trainer') ORDER BY id")).rows;
    const reports = [];
    for (const row of staff) {
      const staffId = Number(row.id);
      const report = await buildMonthlyReport(staffId, key);
      const standing = await profile(db, staffId);
      const fullMonthOfTenure = new Date(standing.started_at).getTime() <= new Date(monthStart).getTime();
      if (report.activityCount === 0 && report.completedTasks === 0 && fullMonthOfTenure) {
        // One complete report month after appointment with no recorded work ends the staff assignment.
        // New staff are not penalized for the partial month in which they joined.
        await db.query("UPDATE staff_profiles SET status = 'dismissed' WHERE user_id = $1", [staffId]);
        await db.query("UPDATE users SET role = 'user' WHERE id = $1 AND role IN ('supervisor','moderator','trainer')", [staffId]);
        await db.query('DELETE FROM user_sessions WHERE user_id = $1', [staffId]);
      } else if (report.activityCount > 0 || report.completedTasks > 0) {
        await db.query("UPDATE staff_profiles SET status = 'active' WHERE user_id = $1 AND status IN ('inactive_review','active')", [staffId]);
      }
      reports.push({ staffId, report });
    }
    return { month: key, generated: reports.length };
  };

  app.get('/api/staff/overview', auth, staffGate, wrap(async (req, res) => {
    const p = await profile(db, req.user.id);
    const key = monthKey();
    const [start, end] = monthWindow(key);
    const [tasks, activity, warnings, report] = await Promise.all([
      db.query("SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed, SUM(CASE WHEN status <> 'completed' THEN 1 ELSE 0 END) AS open FROM staff_tasks WHERE assigned_to = $1 AND created_at >= $2 AND created_at < $3", [req.user.id, start, end]),
      db.query('SELECT COUNT(*) AS total FROM staff_activity WHERE actor_id = $1 AND created_at >= $2 AND created_at < $3', [req.user.id, start, end]),
      db.query('SELECT COUNT(*) AS total FROM staff_warnings WHERE staff_id = $1', [req.user.id]),
      db.query('SELECT report, generated_at FROM staff_monthly_reports WHERE staff_id = $1 ORDER BY month_key DESC LIMIT 1', [req.user.id]),
    ]);
    const t = tasks.rows[0] || {};
    res.json({
      role: req.user.role, roleLabel: ROLE_LABEL[req.user.role], status: p.status, startedAt: p.started_at,
      month: key, tasks: { total: Number(t.total) || 0, completed: Number(t.completed) || 0, open: Number(t.open) || 0 },
      activityCount: Number(activity.rows[0]?.total) || 0, warnings: Number(warnings.rows[0]?.total) || 0,
      warningLimit: 3, reviewRequired: Number(warnings.rows[0]?.total) >= 3,
      monthlyReport: report.rows[0] ? { report: JSON.parse(report.rows[0].report), generatedAt: report.rows[0].generated_at } : null,
    });
  }));

  app.get('/api/staff/tasks', auth, staffGate, wrap(async (req, res) => {
    const all = req.user.role === 'admin';
    const rows = all
      ? (await db.query('SELECT t.*, u.username, u.display_name, u.role AS assignee_role FROM staff_tasks t JOIN users u ON u.id = t.assigned_to ORDER BY CASE WHEN t.status = \'completed\' THEN 1 ELSE 0 END, t.due_at NULLS LAST, t.created_at DESC LIMIT 250')).rows
      : req.user.role === 'supervisor'
        ? (await db.query("SELECT t.*, u.username, u.display_name, u.role AS assignee_role FROM staff_tasks t JOIN users u ON u.id = t.assigned_to WHERE t.assigned_to = $1 OR u.role IN ('moderator','trainer') ORDER BY CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END, t.due_at NULLS LAST, t.created_at DESC LIMIT 250", [req.user.id])).rows
        : (await db.query('SELECT t.* FROM staff_tasks t WHERE t.assigned_to = $1 ORDER BY CASE WHEN t.status = \'completed\' THEN 1 ELSE 0 END, t.due_at NULLS LAST, t.created_at DESC LIMIT 100', [req.user.id])).rows;
    res.json({ tasks: rows.map((r) => ({
      id: Number(r.id), title: r.title, description: r.description, category: r.category, assignedTo: Number(r.assigned_to),
      assignedName: r.display_name || r.username || null, assignedRole: r.assignee_role || null, createdBy: Number(r.created_by),
      status: r.status, dueAt: r.due_at, completionNote: r.completion_note, createdAt: r.created_at, completedAt: r.completed_at,
    })) });
  }));

  app.post('/api/staff/tasks', auth, leadGate, wrap(async (req, res) => {
    const title = safe(req.body?.title, 140), description = safe(req.body?.description, 2000);
    const assignedTo = Number(req.body?.assignedTo), dueAt = req.body?.dueAt ? safe(req.body.dueAt, 40) : null;
    const category = ['content', 'moderation', 'support', 'quality', 'research', 'general'].includes(req.body?.category) ? req.body.category : 'general';
    if (!title || !Number.isInteger(assignedTo) || assignedTo < 1) return res.status(400).json({ error: 'invalid_task' });
    const target = (await db.query('SELECT u.id, u.role, p.status FROM users u LEFT JOIN staff_profiles p ON p.user_id = u.id WHERE u.id = $1', [assignedTo])).rows[0];
    if (!target || !isStaff(target.role) || target.role === 'admin' || target.status === 'suspended' || target.status === 'dismissed' || (req.user.role === 'supervisor' && !['moderator', 'trainer'].includes(target.role))) return res.status(400).json({ error: 'invalid_assignee' });
    const row = (await db.query('INSERT INTO staff_tasks (title, description, category, assigned_to, created_by, due_at) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *', [title, description, category, assignedTo, req.user.id, dueAt])).rows[0];
    await db.query('INSERT INTO staff_activity (actor_id, action, target_type, target_id, summary) VALUES ($1,$2,$3,$4,$5)', [req.user.id, 'task_created', 'staff_task', String(row.id), `تكليف: ${title}`]);
    res.status(201).json({ task: { id: Number(row.id), title: row.title, status: row.status, assignedTo } });
  }));

  app.patch('/api/staff/tasks/:id', auth, staffGate, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'invalid_id' });
    const row = (await db.query('SELECT t.*, u.role AS assignee_role FROM staff_tasks t JOIN users u ON u.id = t.assigned_to WHERE t.id = $1', [id])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    const canManage = req.user.role === 'admin' || Number(row.assigned_to) === Number(req.user.id) || (req.user.role === 'supervisor' && ['moderator', 'trainer'].includes(row.assignee_role));
    if (!canManage) return res.status(403).json({ error: 'forbidden' });
    const status = ['pending', 'in_progress', 'completed'].includes(req.body?.status) ? req.body.status : row.status;
    const note = req.body?.completionNote === undefined ? row.completion_note : safe(req.body.completionNote, 1000);
    if (status === 'completed' && note.trim().length < 10) return res.status(400).json({ error: 'completion_note_required' });
    const doneAt = status === 'completed' ? new Date().toISOString() : null;
    await db.query('UPDATE staff_tasks SET status = $1, completion_note = $2, updated_at = CURRENT_TIMESTAMP, completed_at = $3 WHERE id = $4', [status, note, doneAt, id]);
    await db.query('INSERT INTO staff_activity (actor_id, action, target_type, target_id, summary) VALUES ($1,$2,$3,$4,$5)', [req.user.id, status === 'completed' ? 'task_completed' : 'task_updated', 'staff_task', String(id), `تحديث مهمة: ${row.title}`]);
    res.json({ ok: true, status });
  }));

  app.get('/api/staff/team', auth, leadGate, wrap(async (req, res) => {
    const [monthStart, monthEnd] = monthWindow(monthKey());
    const rows = (await db.query("SELECT u.id, u.username, u.display_name, u.role, u.created_at, p.status FROM users u LEFT JOIN staff_profiles p ON p.user_id = u.id WHERE u.role IN ('supervisor','moderator','trainer') OR p.status = 'dismissed' ORDER BY CASE u.role WHEN 'supervisor' THEN 1 WHEN 'moderator' THEN 2 WHEN 'trainer' THEN 3 ELSE 4 END, u.id")).rows;
    const team = [];
    for (const u of rows) {
      const p = await profile(db, u.id);
      const warningCount = Number((await db.query('SELECT COUNT(*) AS n FROM staff_warnings WHERE staff_id = $1', [u.id])).rows[0]?.n) || 0;
      const activityCount = Number((await db.query('SELECT COUNT(*) AS n FROM staff_activity WHERE actor_id = $1 AND created_at >= $2 AND created_at < $3', [u.id, monthStart, monthEnd])).rows[0]?.n) || 0;
      team.push({ id: Number(u.id), username: u.username, displayName: u.display_name, role: u.role, status: p.status, warnings: warningCount, activityCount, archived: p.status === 'dismissed' || !isStaff(u.role) });
    }
    res.json({ team });
  }));

  app.get('/api/staff/warnings', auth, staffGate, wrap(async (req, res) => {
    const all = ['admin', 'supervisor'].includes(req.user.role);
    const rows = all
      ? (await db.query('SELECT w.*, s.username, s.display_name, a.username AS issuer FROM staff_warnings w JOIN users s ON s.id = w.staff_id JOIN users a ON a.id = w.issued_by ORDER BY w.created_at DESC LIMIT 200')).rows
      : (await db.query('SELECT w.*, a.username AS issuer FROM staff_warnings w JOIN users a ON a.id = w.issued_by WHERE w.staff_id = $1 ORDER BY w.created_at DESC LIMIT 50', [req.user.id])).rows;
    res.json({ warnings: rows.map((r) => ({ id: Number(r.id), staffId: Number(r.staff_id), staffName: r.display_name || r.username || null, issuer: r.issuer, reason: r.reason, number: Number(r.warning_number), at: r.created_at })) });
  }));

  app.post('/api/staff/warnings', auth, leadGate, wrap(async (req, res) => {
    const staffId = Number(req.body?.staffId), reason = safe(req.body?.reason, 1000);
    if (!Number.isInteger(staffId) || staffId < 1 || reason.length < 10) return res.status(400).json({ error: 'invalid_warning' });
    const target = (await db.query('SELECT id, role FROM users WHERE id = $1', [staffId])).rows[0];
    if (!target || !['supervisor', 'moderator', 'trainer'].includes(target.role) || (req.user.role === 'supervisor' && target.role === 'supervisor')) return res.status(400).json({ error: 'invalid_staff_member' });
    const count = Number((await db.query('SELECT COUNT(*) AS n FROM staff_warnings WHERE staff_id = $1', [staffId])).rows[0]?.n) || 0;
    if (count >= 3) return res.status(409).json({ error: 'warning_limit_reached', warnings: count });
    const number = count + 1;
    try {
      await db.query('INSERT INTO staff_warnings (staff_id, issued_by, reason, warning_number) VALUES ($1,$2,$3,$4)', [staffId, req.user.id, reason, number]);
    } catch (e) {
      if (e.code === '23505' || e.code === 'SQLITE_CONSTRAINT_UNIQUE') return res.status(409).json({ error: 'warning_limit_reached', warnings: 3 });
      throw e;
    }
    if (number === 3) {
      await profile(db, staffId);
      await db.query("UPDATE staff_profiles SET status = 'review_required' WHERE user_id = $1", [staffId]);
    }
    await db.query('INSERT INTO staff_activity (actor_id, action, target_type, target_id, summary) VALUES ($1,$2,$3,$4,$5)', [req.user.id, 'warning_issued', 'staff_member', String(staffId), `إنذار ${number} من 3`]);
    res.status(201).json({ ok: true, warningNumber: number, reviewRequired: number === 3 });
  }));

  app.get('/api/staff/reports/monthly', auth, staffGate, wrap(async (req, res) => {
    const staffId = ['admin', 'supervisor'].includes(req.user.role) && req.query.staffId ? Number(req.query.staffId) : req.user.id;
    if (!Number.isInteger(staffId) || staffId < 1 || (staffId !== req.user.id && !['admin', 'supervisor'].includes(req.user.role))) return res.status(403).json({ error: 'forbidden' });
    if (staffId !== req.user.id && !req.query.month) {
      const saved = (await db.query('SELECT report FROM staff_monthly_reports WHERE staff_id = $1 ORDER BY month_key DESC LIMIT 1', [staffId])).rows[0];
      if (saved) return res.json({ report: JSON.parse(saved.report) });
    }
    const report = await buildMonthlyReport(staffId, monthKey(req.query.month));
    res.json({ report });
  }));

  app.post('/api/staff/roles/:id', auth, adminGate, wrap(async (req, res) => {
    const id = Number(req.params.id), role = req.body?.role;
    if (!Number.isInteger(id) || id < 1 || !['supervisor', 'moderator', 'trainer', 'user'].includes(role)) return res.status(400).json({ error: 'invalid_role' });
    const target = (await db.query('SELECT id, role FROM users WHERE id = $1', [id])).rows[0];
    if (!target) return res.status(404).json({ error: 'not_found' });
    if (target.role === 'admin') return res.status(403).json({ error: 'cannot_change_admin_role' });
    await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
    if (isStaff(role)) {
      await profile(db, id);
      await db.query("UPDATE staff_profiles SET status = 'active', started_at = CURRENT_TIMESTAMP WHERE user_id = $1", [id]);
    } else if (isStaff(target.role)) {
      await db.query("UPDATE staff_profiles SET status = 'dismissed' WHERE user_id = $1", [id]);
    }
    await db.query('DELETE FROM user_sessions WHERE user_id = $1', [id]);
    await db.query('INSERT INTO staff_activity (actor_id, action, target_type, target_id, summary) VALUES ($1,$2,$3,$4,$5)', [req.user.id, 'role_changed', 'user', String(id), `تغيير رتبة المستخدم إلى ${ROLE_LABEL[role] || 'مستخدم'}`]);
    res.json({ ok: true, role });
  }));

  app.post('/api/staff/members/:id/status', auth, leadGate, wrap(async (req, res) => {
    const id = Number(req.params.id), status = req.body?.status;
    if (!Number.isInteger(id) || id < 1 || !['active', 'inactive_review', 'review_required', 'suspended', 'dismissed'].includes(status)) return res.status(400).json({ error: 'invalid_status' });
    const target = (await db.query('SELECT id, role FROM users WHERE id = $1', [id])).rows[0];
    if (!target || target.role === 'admin' || !isStaff(target.role) || (req.user.role === 'supervisor' && !['moderator', 'trainer'].includes(target.role))) return res.status(400).json({ error: 'invalid_staff_member' });
    await profile(db, id);
    await db.query('UPDATE staff_profiles SET status = $1 WHERE user_id = $2', [status, id]);
    if (status === 'dismissed') {
      await db.query("UPDATE users SET role = 'user' WHERE id = $1", [id]);
      await db.query('DELETE FROM user_sessions WHERE user_id = $1', [id]);
    }
    await db.query('INSERT INTO staff_activity (actor_id, action, target_type, target_id, summary) VALUES ($1,$2,$3,$4,$5)', [req.user.id, 'staff_status_changed', 'staff_member', String(id), `تغيير حالة الموظف إلى ${status}`]);
    res.json({ ok: true, status, role: status === 'dismissed' ? 'user' : target.role });
  }));
}
