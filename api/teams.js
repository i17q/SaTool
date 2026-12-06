// Team challenges: membership, ordered solo tasks, group tasks split into parts, scores. Answers are graded here only.
import { TEAMS, TEAM_TASKS } from './content/team-tasks.js';

const COOLDOWN_MS = 45_000;
const PASS = 2 / 3;
export { TEAMS, TEAM_TASKS };

export function mountTeams(app, { db, auth, wrap, credit, transaction }) {
  const one = async (sql, p) => (await db.query(sql, p)).rows[0];
  const nameOf = (r) => r.display_name || r.username;
  const myTeam = async (uid) => (await one('SELECT team FROM team_members WHERE user_id = $1', [uid]))?.team ?? null;
  const taskOf = (id) => TEAM_TASKS.find((t) => t.id === id);

  async function scores() {
    const out = { blue: { members: 0, score: 0 }, red: { members: 0, score: 0 } };
    for (const r of (await db.query('SELECT team, COUNT(*) AS n FROM team_members GROUP BY team')).rows) if (out[r.team]) out[r.team].members = Number(r.n);
    for (const r of (await db.query('SELECT m.team AS team, SUM(s.points) AS p FROM team_solo s JOIN team_members m ON m.user_id = s.user_id GROUP BY m.team')).rows) if (out[r.team]) out[r.team].score += Number(r.p || 0);
    for (const t of TEAM_TASKS.filter((x) => x.kind === 'group')) {
      for (const team of Object.keys(out)) {
        const n = Number((await one('SELECT COUNT(*) AS n FROM team_parts WHERE task_id = $1 AND team = $2', [t.id, team])).n);
        if (n >= t.parts.length) out[team].score += t.points * t.parts.length;
      }
    }
    return out;
  }

  app.get('/api/teams/overview', auth, wrap(async (req, res) => {
    const uid = req.user.id;
    const team = await myTeam(uid);
    const out = { team, teams: TEAMS, scores: await scores(), tasks: [], leaderboard: [] };
    if (team) {
      const done = new Set((await db.query('SELECT task_id FROM team_solo WHERE user_id = $1', [uid])).rows.map((r) => r.task_id));
      const solo = TEAM_TASKS.filter((t) => t.team === team && t.kind === 'solo').sort((a, b) => a.order - b.order);
      solo.forEach((t, i) => out.tasks.push({ id: t.id, kind: 'solo', title: t.title, desc: t.desc, difficulty: t.difficulty, points: t.points, questions: t.questions.length,
        done: done.has(t.id), locked: !done.has(t.id) && i > 0 && !done.has(solo[i - 1].id) }));
      for (const t of TEAM_TASKS.filter((x) => x.team === team && x.kind === 'group').sort((a, b) => a.order - b.order)) {
        const rows = (await db.query(`SELECT p.part, p.user_id, u.username, u.display_name FROM team_parts p JOIN users u ON u.id = p.user_id WHERE p.task_id = $1 AND p.team = $2`, [t.id, team])).rows;
        const parts = t.parts.map((p, i) => { const r = rows.find((x) => x.part === i); return { title: p.title, solvedBy: r ? nameOf(r) : null, mine: r?.user_id === uid }; });
        out.tasks.push({ id: t.id, kind: 'group', title: t.title, desc: t.desc, difficulty: t.difficulty, points: t.points, parts, done: parts.every((p) => p.solvedBy), iContributed: rows.some((r) => r.user_id === uid) });
      }
    }
    const soloRows = (await db.query(`SELECT u.id AS user_id, u.username, u.display_name, m.team, s.points, s.task_id FROM team_solo s JOIN team_members m ON m.user_id = s.user_id JOIN users u ON u.id = s.user_id`)).rows;
    const groupRows = (await db.query(`SELECT u.id AS user_id, u.username, u.display_name, m.team, p.task_id FROM team_parts p JOIN team_members m ON m.user_id = p.user_id JOIN users u ON u.id = p.user_id`)).rows;
    const ranked = new Map();
    for (const r of soloRows) {
      const entry = ranked.get(r.user_id) || { name: nameOf(r), team: r.team, points: 0, tasks: 0 };
      entry.points += Number(r.points) || 0; entry.tasks += 1; ranked.set(r.user_id, entry);
    }
    const groupCounts = new Map();
    for (const r of groupRows) groupCounts.set(`${r.team}:${r.task_id}`, (groupCounts.get(`${r.team}:${r.task_id}`) || 0) + 1);
    for (const r of groupRows) {
      const task = taskOf(r.task_id);
      if (!task || (groupCounts.get(`${r.team}:${r.task_id}`) || 0) < task.parts.length) continue;
      const entry = ranked.get(r.user_id) || { name: nameOf(r), team: r.team, points: 0, tasks: 0 };
      entry.points += task.points; entry.tasks += 1; ranked.set(r.user_id, entry);
    }
    out.leaderboard = [...ranked.values()].sort((a, b) => b.points - a.points || b.tasks - a.tasks || a.name.localeCompare(b.name)).slice(0, 10);
    res.json(out);
  }));

  app.post('/api/teams/join', auth, wrap(async (req, res) => {
    const team = req.body?.team;
    if (!TEAMS[team]) return res.status(400).json({ error: 'invalid_team' });
    if (await myTeam(req.user.id)) return res.status(409).json({ error: 'already_joined' });
    try { await db.query('INSERT INTO team_members (user_id, team, joined_at) VALUES ($1,$2,$3)', [req.user.id, team, new Date().toISOString()]); }
    catch { return res.status(409).json({ error: 'already_joined' }); }
    res.status(201).json({ team });
  }));

  // questions for a task (never the answers). For a group task the member picks a free part.
  app.get('/api/teams/tasks/:id', auth, wrap(async (req, res) => {
    const t = taskOf(req.params.id); const team = await myTeam(req.user.id);
    if (!t || t.team !== team) return res.status(404).json({ error: 'not_found' });
    if (t.kind === 'solo') {
      const open = await soloOpen(req.user.id, t);
      if (open !== 'open') return res.status(open === 'done' ? 409 : 403).json({ error: open });
      return res.json({ id: t.id, title: t.title, questions: t.questions.map((x) => ({ q: x.q, options: x.options })) });
    }
    const taken = (await db.query('SELECT part, user_id FROM team_parts WHERE task_id = $1 AND team = $2', [t.id, team])).rows;
    if (taken.some((r) => r.user_id === req.user.id)) return res.status(409).json({ error: 'already_contributed' });
    res.json({ id: t.id, title: t.title, parts: t.parts.map((p, i) => ({ index: i, title: p.title, taken: taken.some((r) => r.part === i), q: p.q, options: taken.some((r) => r.part === i) ? [] : p.options })) });
  }));

  async function soloOpen(uid, t) {
    const solo = TEAM_TASKS.filter((x) => x.team === t.team && x.kind === 'solo').sort((a, b) => a.order - b.order);
    if (await one('SELECT 1 AS x FROM team_solo WHERE user_id = $1 AND task_id = $2', [uid, t.id])) return 'done';
    const i = solo.findIndex((x) => x.id === t.id);
    if (i > 0 && !(await one('SELECT 1 AS x FROM team_solo WHERE user_id = $1 AND task_id = $2', [uid, solo[i - 1].id]))) return 'locked';
    return 'open';
  }

  const cooldown = async (uid, taskId) => {
    const last = (await db.query('SELECT at FROM team_attempts WHERE user_id = $1 AND task_id = $2 ORDER BY at DESC LIMIT 1', [uid, taskId])).rows[0];
    const wait = last ? COOLDOWN_MS - (Date.now() - new Date(last.at).getTime()) : 0;
    if (wait > 0) return Math.ceil(wait / 1000);
    await db.query('INSERT INTO team_attempts (user_id, task_id, at) VALUES ($1,$2,$3)', [uid, taskId, new Date().toISOString()]);
    return 0;
  };

  app.post('/api/teams/tasks/:id/submit', auth, wrap(async (req, res) => {
    const uid = req.user.id;
    const t = taskOf(req.params.id); const team = await myTeam(uid);
    if (!t || t.team !== team) return res.status(404).json({ error: 'not_found' });
    const answers = req.body?.answers;
    if (!Array.isArray(answers) || !answers.every((a) => Number.isInteger(a))) return res.status(400).json({ error: 'invalid_request' });

    if (t.kind === 'solo') {
      const open = await soloOpen(uid, t);
      if (open !== 'open') return res.status(open === 'done' ? 409 : 403).json({ error: open });
      if (answers.length !== t.questions.length) return res.status(400).json({ error: 'invalid_request' });
      const wait = await cooldown(uid, t.id);
      if (wait) return res.status(429).json({ error: 'cooldown', retryAfter: wait });
      const right = t.questions.filter((x, i) => answers[i] === x.answer).length;
      const passed = right / t.questions.length >= PASS;
      if (!passed) return res.json({ passed: false, right, total: t.questions.length });
      let points;
      try {
        const award = async (tx) => {
          await tx.query('INSERT INTO team_solo (user_id, task_id, points, at) VALUES ($1,$2,$3,$4)', [uid, t.id, t.points, new Date().toISOString()]);
          const updated = await tx.query('UPDATE users SET points = points + $1 WHERE id = $2 RETURNING points', [t.points, uid]);
          if (!updated.rows[0]) throw new Error('user_not_found');
          await tx.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [uid, t.points, `team task ${t.id}`, uid]);
          return updated.rows[0].points;
        };
        points = transaction ? await transaction(award) : await award(db);
      } catch (error) {
        if (error?.code === '23505' || /unique|constraint|done/i.test(String(error?.message || ''))) return res.status(409).json({ error: 'done' });
        throw error;
      }
      return res.json({ passed: true, right, total: t.questions.length, reward: t.points, points });
    }

    // group: one answer for one chosen part; each member may solve one part per task
    const part = Number(req.body?.part);
    if (!Number.isInteger(part) || part < 0 || part >= t.parts.length || answers.length !== 1) return res.status(400).json({ error: 'invalid_request' });
    const rows = (await db.query('SELECT part, user_id FROM team_parts WHERE task_id = $1 AND team = $2', [t.id, team])).rows;
    if (rows.some((r) => r.user_id === uid)) return res.status(409).json({ error: 'already_contributed' });
    if (rows.some((r) => r.part === part)) return res.status(409).json({ error: 'part_taken' });
    const wait = await cooldown(uid, t.id);
    if (wait) return res.status(429).json({ error: 'cooldown', retryAfter: wait });
    if (answers[0] !== t.parts[part].answer) return res.json({ passed: false });
    const finish = async (tx) => {
      // Serialize contributions to this group task: two final parts arriving together must not both miss completion.
      if (transaction) await tx.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`team-group:${team}:${t.id}`]);
      const rows = (await tx.query('SELECT part, user_id FROM team_parts WHERE task_id = $1 AND team = $2', [t.id, team])).rows;
      if (rows.some((r) => r.user_id === uid)) return { conflict: 'already_contributed' };
      if (rows.some((r) => r.part === part)) return { conflict: 'part_taken' };
      await tx.query('INSERT INTO team_parts (task_id, part, team, user_id, at) VALUES ($1,$2,$3,$4,$5)', [t.id, part, team, uid, new Date().toISOString()]);
      const all = (await tx.query('SELECT user_id FROM team_parts WHERE task_id = $1 AND team = $2', [t.id, team])).rows;
      let completed = all.length >= t.parts.length; let reward = 0; let points;
      if (completed) {
        // Claim each reward and credit its balance in the same transaction.
        for (const member of all) {
          const claimed = await tx.query('INSERT INTO rewards_once (user_id, ref) VALUES ($1,$2) ON CONFLICT (user_id, ref) DO NOTHING RETURNING user_id', [member.user_id, `team:group:${t.id}`]);
          if (!claimed.rows.length) continue;
          const updated = await tx.query('UPDATE users SET points = points + $1 WHERE id = $2 RETURNING points', [t.points, member.user_id]);
          if (!updated.rows[0]) throw new Error('user_not_found');
          await tx.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [member.user_id, t.points, `team group ${t.id}`, uid]);
          if (member.user_id === uid) { reward = t.points; points = updated.rows[0].points; }
        }
      }
      return { passed: true, completed, reward, points };
    };
    let result;
    try { result = transaction ? await transaction(finish) : await finish(db); }
    catch (error) {
      if (error?.code === '23505' || /unique|constraint/i.test(String(error?.message || ''))) return res.status(409).json({ error: 'part_taken' });
      throw error;
    }
    if (result.conflict) return res.status(409).json({ error: result.conflict });
    res.json(result);
  }));
}
