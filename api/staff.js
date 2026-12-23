const STAFF_ROLES = ['moderator', 'supervisor', 'trainer'];
const TOP_ROLES = ['admin', 'super_admin'];
const isTop = (role) => TOP_ROLES.includes(role);
const isStaff = (role) => STAFF_ROLES.includes(role);
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const monthRange = (key) => {
  if (!monthPattern.test(key)) return null;
  const [y, m] = key.split('-').map(Number);
  const uaeOffset = 4 * 60 * 60 * 1000;
  const start = new Date(Date.UTC(y, m - 1, 1) - uaeOffset).toISOString();
  const end = new Date(Date.UTC(y, m, 1) - uaeOffset).toISOString();
  return { start, end };
};
const currentMonthKey = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai', year: 'numeric', month: '2-digit' }).formatToParts(new Date()).filter((x) => x.type !== 'literal').map((x) => [x.type, x.value])); return `${p.year}-${p.month}`; };
const roleLabel = (role) => ({ moderator: 'مودريتر', supervisor: 'مشرف', trainer: 'مدرب', admin: 'إداري', super_admin: 'إدارة عليا' }[role] || 'موظف');

export async function generateMonthlyStaffReports(db, monthKey) {
  const range = monthRange(monthKey);
  if (!range) throw new Error('invalid_month');
  const staff = (await db.query("SELECT id, role, display_name, username FROM users WHERE role IN ('moderator','supervisor','trainer') ORDER BY id")).rows;
  const generated = [];
  for (const person of staff) {
    const [activity, tasks, warnings, byArea] = await Promise.all([
      db.query("SELECT COUNT(*) AS total, COUNT(DISTINCT area) AS areas FROM staff_activity WHERE actor_id = $1 AND action <> 'assistant_used' AND created_at >= $2 AND created_at < $3", [person.id, range.start, range.end]),
      db.query("SELECT COUNT(*) AS assigned, COUNT(*) FILTER (WHERE status = 'done') AS completed, COUNT(*) FILTER (WHERE status IN ('open','in_progress','blocked')) AS pending FROM staff_tasks WHERE assigned_to = $1 AND created_at < $3 AND (created_at >= $2 OR updated_at >= $2)", [person.id, range.start, range.end]),
      db.query("SELECT COUNT(*) AS total FROM staff_warnings WHERE staff_id = $1 AND created_at >= $2 AND created_at < $3", [person.id, range.start, range.end]),
      db.query("SELECT area, COUNT(*) AS actions FROM staff_activity WHERE actor_id=$1 AND action <> 'assistant_used' AND created_at >= $2 AND created_at < $3 GROUP BY area ORDER BY actions DESC", [person.id, range.start, range.end]),
    ]);
    const summary = {
      month: monthKey, role: person.role, roleLabel: roleLabel(person.role),
      activityActions: Number(activity.rows[0]?.total || 0),
      areasTouched: Number(activity.rows[0]?.areas || 0),
      areaBreakdown: Object.fromEntries(byArea.rows.map((r) => [r.area, Number(r.actions) || 0])),
      tasksAssigned: Number(tasks.rows[0]?.assigned || 0),
      tasksCompleted: Number(tasks.rows[0]?.completed || 0),
      tasksPending: Number(tasks.rows[0]?.pending || 0),
      warningsReceived: Number(warnings.rows[0]?.total || 0),
      inactivityFlag: Number(activity.rows[0]?.total || 0) === 0 && Number(tasks.rows[0]?.completed || 0) === 0,
      generatedAt: new Date().toISOString(),
    };
    if (summary.inactivityFlag) await db.query("INSERT INTO staff_status (staff_id,status,reason) VALUES ($1,'review','لا توجد مساهمات مسجلة في التقرير الشهري') ON CONFLICT (staff_id) DO UPDATE SET status=CASE WHEN staff_status.status='dismissed' THEN 'dismissed' ELSE 'review' END, reason=EXCLUDED.reason, updated_at=CURRENT_TIMESTAMP", [person.id]);
    const saved = await db.query(
      `INSERT INTO staff_monthly_reports (staff_id, month_key, summary)
       VALUES ($1,$2,$3)
       ON CONFLICT (staff_id, month_key) DO UPDATE SET summary = EXCLUDED.summary, generated_at = CURRENT_TIMESTAMP
       RETURNING id, staff_id, month_key, summary, generated_at`,
      [person.id, monthKey, JSON.stringify(summary)]);
    generated.push(saved.rows[0]);
  }
  return generated;
}

export function mountStaff(app, { db, auth, wrap, assistant, notify }) {
  const topOnly = (req, res, next) => isTop(req.user?.role) ? next() : res.status(403).json({ error: 'forbidden' });
  const supervisorOrTop = (req, res, next) => (isTop(req.user?.role) || req.user?.role === 'supervisor') ? next() : res.status(403).json({ error: 'forbidden' });
  const staffOnly = (req, res, next) => isTop(req.user?.role) || isStaff(req.user?.role) ? next() : res.status(403).json({ error: 'forbidden' });
  const log = (actorId, action, area, details = {}) => db.query(
    'INSERT INTO staff_activity (actor_id, action, area, details) VALUES ($1,$2,$3,$4)',
    [actorId, String(action).slice(0, 80), String(area).slice(0, 60), JSON.stringify(details).slice(0, 3000)]
  );

  // Capture successful writes to existing admin tools as contribution records. Never store request bodies.
  app.use('/api/admin', auth, (req, res, next) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) || !req.user || (!isStaff(req.user.role) && !isTop(req.user.role))) return next();
    res.on('finish', () => {
      if (res.statusCode < 400) {
        const path = String(req.originalUrl || '').split('?')[0].slice(0, 180);
        const area = path.split('/')[3] || 'admin';
        log(req.user.id, req.method.toLowerCase(), area, { path, status: res.statusCode }).catch(() => {});
      }
    });
    next();
  });

  app.get('/api/staff/me', auth, staffOnly, wrap(async (req, res) => {
    const month = currentMonthKey();
    const [tasks, warnings, report] = await Promise.all([
      db.query("SELECT COUNT(*) FILTER (WHERE status IN ('open','in_progress','blocked')) AS pending, COUNT(*) FILTER (WHERE status = 'done') AS completed FROM staff_tasks WHERE assigned_to = $1", [req.user.id]),
      db.query("SELECT id, reason, status, created_at AS \"createdAt\" FROM staff_warnings WHERE staff_id = $1 ORDER BY created_at DESC LIMIT 10", [req.user.id]),
      db.query('SELECT month_key AS month, summary, generated_at AS \"generatedAt\" FROM staff_monthly_reports WHERE staff_id = $1 ORDER BY month_key DESC LIMIT 1', [req.user.id]),
    ]);
    const activeWarnings = Number((await db.query("SELECT COUNT(*) AS n FROM staff_warnings WHERE staff_id = $1 AND status IN ('active','appealed')", [req.user.id])).rows[0]?.n || 0);
    const employment = (await db.query("SELECT status, reason FROM staff_status WHERE staff_id=$1", [req.user.id])).rows[0] || { status: 'active', reason: '' };
    res.json({
      role: req.user.role, roleLabel: roleLabel(req.user.role), month, employment,
      tasks: { pending: Number(tasks.rows[0]?.pending || 0), completed: Number(tasks.rows[0]?.completed || 0) },
      warnings: warnings.rows, activeWarnings, warningLimit: 3,
      monthlyReport: report.rows[0] || null,
    });
  }));

  app.get('/api/staff/tasks', auth, staffOnly, wrap(async (req, res) => {
    const all = isTop(req.user.role) || req.user.role === 'supervisor';
    const rows = all
      ? (await db.query('SELECT t.*, u.display_name AS assignee_name, u.username AS assignee_username FROM staff_tasks t JOIN users u ON u.id = t.assigned_to ORDER BY t.due_at NULLS LAST, t.created_at DESC LIMIT 300')).rows
      : (await db.query('SELECT * FROM staff_tasks WHERE assigned_to = $1 ORDER BY due_at NULLS LAST, created_at DESC LIMIT 150', [req.user.id])).rows;
    res.json({ tasks: rows });
  }));

  app.post('/api/staff/tasks', auth, supervisorOrTop, wrap(async (req, res) => {
    const { assignedTo, title, description = '', priority = 'normal', dueAt = null } = req.body || {};
    const id = Number(assignedTo);
    if (!Number.isInteger(id) || typeof title !== 'string' || !title.trim() || title.length > 160 || typeof description !== 'string' || description.length > 3000 || !['low','normal','high','urgent'].includes(priority)) return res.status(400).json({ error: 'invalid_request' });
    const target = (await db.query('SELECT id, role FROM users WHERE id = $1', [id])).rows[0];
    if (!target || !isStaff(target.role)) return res.status(400).json({ error: 'invalid_assignee' });
    const due = dueAt ? new Date(dueAt) : null;
    if (due && Number.isNaN(due.getTime())) return res.status(400).json({ error: 'invalid_due_date' });
    const row = (await db.query(
      'INSERT INTO staff_tasks (assigned_to, created_by, title, description, priority, due_at) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [id, req.user.id, title.trim(), description.trim(), priority, due?.toISOString() || null])).rows[0];
    await log(req.user.id, 'task_created', 'staff_tasks', { taskId: row.id, assignedTo: id });
    await notify?.toUser(id, { kind: 'info', title: 'مهمة جديدة', body: row.title, link: '/admin/workspace', actorId: req.user.id });
    res.status(201).json({ task: row });
  }));

  app.patch('/api/staff/tasks/:id', auth, staffOnly, wrap(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'invalid_id' });
    const row = (await db.query('SELECT * FROM staff_tasks WHERE id = $1', [id])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    const manager = isTop(req.user.role) || req.user.role === 'supervisor';
    if (!manager && Number(row.assigned_to) !== Number(req.user.id)) return res.status(403).json({ error: 'not_owner' });
    const { status, title, description, priority, dueAt } = req.body || {};
    const nextStatus = status ?? row.status;
    if (!['open','in_progress','blocked','done','cancelled'].includes(nextStatus)) return res.status(400).json({ error: 'invalid_status' });
    if (!manager && (title !== undefined || description !== undefined || priority !== undefined || dueAt !== undefined)) return res.status(403).json({ error: 'manager_only' });
    const nextTitle = title === undefined ? row.title : String(title).trim();
    const nextDescription = description === undefined ? row.description : String(description).trim();
    const nextPriority = priority === undefined ? row.priority : priority;
    const due = dueAt === undefined ? row.due_at : dueAt ? new Date(dueAt) : null;
    if (!nextTitle || nextTitle.length > 160 || nextDescription.length > 3000 || !['low','normal','high','urgent'].includes(nextPriority) || (due && Number.isNaN(new Date(due).getTime()))) return res.status(400).json({ error: 'invalid_request' });
    const updated = (await db.query(
      `UPDATE staff_tasks SET title=$1, description=$2, priority=$3, due_at=$4, status=$5,
       completed_at=CASE WHEN $5='done' THEN COALESCE(completed_at,CURRENT_TIMESTAMP) ELSE NULL END,
       updated_at=CURRENT_TIMESTAMP WHERE id=$6 RETURNING *`,
      [nextTitle, nextDescription, nextPriority, due ? new Date(due).toISOString() : null, nextStatus, id])).rows[0];
    await log(req.user.id, nextStatus === 'done' ? 'task_completed' : 'task_updated', 'staff_tasks', { taskId: id, status: nextStatus });
    res.json({ task: updated });
  }));

  app.get('/api/staff/directory', auth, supervisorOrTop, wrap(async (_req, res) => {
    const rows = (await db.query("SELECT id, username, display_name, role, created_at FROM users WHERE role IN ('moderator','supervisor','trainer') ORDER BY role, display_name")).rows;
    res.json({ staff: rows });
  }));

  const getStaffReport = wrap(async (req, res) => {
    const month = req.params.month || currentMonthKey();
    if (!monthRange(month)) return res.status(400).json({ error: 'invalid_month' });
    const staffId = (isTop(req.user.role) || req.user.role === 'supervisor') && req.query.staffId ? Number(req.query.staffId) : req.user.id;
    if (!Number.isInteger(staffId)) return res.status(400).json({ error: 'invalid_staff' });
    const row = (await db.query('SELECT staff_id, month_key, summary, generated_at FROM staff_monthly_reports WHERE staff_id=$1 AND month_key=$2', [staffId, month])).rows[0];
    if (!row) return res.json({ report: null });
    res.json({ report: row });
  });
  app.get('/api/staff/reports', auth, staffOnly, getStaffReport);
  app.get('/api/staff/reports/:month', auth, staffOnly, getStaffReport);

  app.get('/api/staff/warnings', auth, staffOnly, wrap(async (req, res) => {
    const all = isTop(req.user.role) || req.user.role === 'supervisor';
    const rows = all
      ? (await db.query("SELECT w.id, w.staff_id, w.issued_by, w.reason, w.status, w.created_at, u.username, u.display_name, u.role, issuer.username AS issuer_username FROM staff_warnings w JOIN users u ON u.id=w.staff_id JOIN users issuer ON issuer.id=w.issued_by WHERE w.status IN ('active','appealed') ORDER BY w.created_at DESC LIMIT 300")).rows
      : (await db.query("SELECT id, staff_id, issued_by, reason, status, created_at FROM staff_warnings WHERE staff_id=$1 ORDER BY created_at DESC LIMIT 100", [req.user.id])).rows;
    res.json({ warnings: rows });
  }));

  app.post('/api/staff/warnings', auth, supervisorOrTop, wrap(async (req, res) => {
    const staffId = Number(req.body?.staffId);
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 1200) : '';
    if (!Number.isInteger(staffId) || !reason) return res.status(400).json({ error: 'invalid_request' });
    const target = (await db.query('SELECT id, role FROM users WHERE id=$1', [staffId])).rows[0];
    if (!target || !isStaff(target.role) || isTop(target.role) || (req.user.role === 'supervisor' && target.role === 'supervisor')) return res.status(400).json({ error: 'invalid_staff' });
    const count = Number((await db.query("SELECT COUNT(*) AS n FROM staff_warnings WHERE staff_id=$1 AND status IN ('active','appealed')", [staffId])).rows[0]?.n || 0);
    if (count >= 3) return res.status(409).json({ error: 'warning_limit_reached', requiresReview: true });
    const warning = (await db.query('INSERT INTO staff_warnings (staff_id, issued_by, reason) VALUES ($1,$2,$3) RETURNING *', [staffId, req.user.id, reason])).rows[0];
    await log(req.user.id, 'warning_issued', 'staff_warnings', { staffId, warningId: warning.id, warningNumber: count + 1 });
    await notify?.toUser(staffId, { kind: 'warning', title: 'إنذار إداري', body: reason, link: '/admin/workspace', actorId: req.user.id });
    if (count + 1 === 3) await db.query("INSERT INTO staff_status (staff_id,status,updated_by,reason) VALUES ($1,'review',$2,'وصل الموظف إلى ثلاثة إنذارات؛ يلزم مراجعة إدارية') ON CONFLICT (staff_id) DO UPDATE SET status=CASE WHEN staff_status.status='dismissed' THEN 'dismissed' ELSE 'review' END, updated_by=EXCLUDED.updated_by, reason=EXCLUDED.reason, updated_at=CURRENT_TIMESTAMP", [staffId, req.user.id]);
    res.status(201).json({ warning, warningNumber: count + 1, requiresReview: count + 1 === 3 });
  }));

  app.post('/api/staff/warnings/:id/appeal', auth, staffOnly, wrap(async (req, res) => {
    const id = Number(req.params.id);
    const row = (await db.query('SELECT * FROM staff_warnings WHERE id=$1', [id])).rows[0];
    if (!row || Number(row.staff_id) !== Number(req.user.id)) return res.status(404).json({ error: 'not_found' });
    if (row.status !== 'active') return res.status(409).json({ error: 'not_appealable' });
    await db.query("UPDATE staff_warnings SET status='appealed' WHERE id=$1", [id]);
    await log(req.user.id, 'warning_appealed', 'staff_warnings', { warningId: id });
    res.json({ ok: true });
  }));

  app.patch('/api/staff/warnings/:id/resolve', auth, supervisorOrTop, wrap(async (req, res) => {
    const id = Number(req.params.id);
    const resolution = typeof req.body?.resolution === 'string' ? req.body.resolution.trim().slice(0, 1200) : '';
    if (!Number.isInteger(id) || !resolution) return res.status(400).json({ error: 'invalid_request' });
    const row = (await db.query("UPDATE staff_warnings SET status='resolved', resolution=$1, resolved_at=CURRENT_TIMESTAMP WHERE id=$2 AND status IN ('active','appealed') RETURNING staff_id", [resolution, id])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    await log(req.user.id, 'warning_resolved', 'staff_warnings', { warningId: id, staffId: row.staff_id });
    await notify?.toUser(row.staff_id, { kind: 'info', title: 'تمت مراجعة الإنذار', body: resolution, link: '/admin/workspace', actorId: req.user.id });
    res.json({ ok: true });
  }));


  app.get('/api/staff/reviews', auth, topOnly, wrap(async (_req, res) => {
    const rows = (await db.query("SELECT u.id, u.username, u.display_name, u.role, s.status, s.reason, s.updated_at, (SELECT COUNT(*) FROM staff_warnings w WHERE w.staff_id=u.id AND w.status IN ('active','appealed')) AS active_warnings FROM users u LEFT JOIN staff_status s ON s.staff_id=u.id WHERE u.role IN ('moderator','supervisor','trainer') AND (s.status='review' OR EXISTS (SELECT 1 FROM staff_warnings w WHERE w.staff_id=u.id AND w.status IN ('active','appealed') GROUP BY w.staff_id HAVING COUNT(*) >= 3)) ORDER BY s.updated_at NULLS LAST, u.id")).rows;
    res.json({ reviews: rows });
  }));

  app.post('/api/staff/employment/:staffId/decision', auth, topOnly, wrap(async (req, res) => {
    const staffId = Number(req.params.staffId);
    const decision = req.body?.decision;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 1200) : '';
    if (!Number.isInteger(staffId) || !['retain','dismiss'].includes(decision) || !reason) return res.status(400).json({ error: 'invalid_request' });
    const target = (await db.query("SELECT id, role FROM users WHERE id=$1", [staffId])).rows[0];
    if (!target || !isStaff(target.role) || isTop(target.role)) return res.status(404).json({ error: 'not_found' });
    if (decision === 'dismiss') {
      await db.query("UPDATE users SET role='user' WHERE id=$1", [staffId]);
      await db.query("INSERT INTO staff_status (staff_id,status,updated_by,reason) VALUES ($1,'dismissed',$2,$3) ON CONFLICT (staff_id) DO UPDATE SET status='dismissed', updated_by=EXCLUDED.updated_by, reason=EXCLUDED.reason, updated_at=CURRENT_TIMESTAMP", [staffId, req.user.id, reason]);
      await log(req.user.id, 'staff_dismissed', 'staff_governance', { staffId, reason });
      await notify?.toUser(staffId, { kind: 'warning', title: 'إنهاء التكليف الإداري', body: reason, link: '/profile', actorId: req.user.id });
    } else {
      await db.query("INSERT INTO staff_status (staff_id,status,updated_by,reason) VALUES ($1,'active',$2,$3) ON CONFLICT (staff_id) DO UPDATE SET status='active', updated_by=EXCLUDED.updated_by, reason=EXCLUDED.reason, updated_at=CURRENT_TIMESTAMP", [staffId, req.user.id, reason]);
      await log(req.user.id, 'staff_retained', 'staff_governance', { staffId, reason });
      await notify?.toUser(staffId, { kind: 'info', title: 'تم اعتماد استمرارك', body: reason, link: '/admin/workspace', actorId: req.user.id });
    }
    res.json({ ok: true, decision });
  }));

  app.post('/api/staff/assistant', auth, staffOnly, wrap(async (req, res) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, 1000) : '';
    if (!question) return res.status(400).json({ error: 'question_required' });
    const fallback = {
      moderator: 'ابدأ بمراجعة البلاغات والتذاكر. وثّق سبب كل إجراء، ولا تتخذ قراراً خارج صلاحياتك. صعّد الحالات الحساسة للمشرف.',
      supervisor: 'راجع مهام الفريق وجودة التنفيذ والتقارير. وثّق معايير الإنجاز وامنح الموظف فرصة للرد قبل التوصية بأي إجراء.',
      trainer: 'اعمل على المسارات المخصصة لك فقط. رتّب الوحدات والدروس، وأضف شرحاً وتطبيقاً واختباراً، ثم احفظ المحتوى واطلب مراجعته.',
    };
    const answer = assistant ? await assistant({ role: req.user.role, question }) : (fallback[req.user.role] || 'راجع أدوات الإدارة وسجل كل إجراء.');
    await log(req.user.id, 'assistant_used', 'staff_assistant', { questionLength: question.length });
    res.json({ role: req.user.role, assistant: roleLabel(req.user.role), answer });
  }));

  app.post('/api/staff/reports/generate/:month', auth, topOnly, wrap(async (req, res) => {
    const reports = await generateMonthlyStaffReports(db, req.params.month);
    res.json({ generated: reports.length, reports });
  }));
}
