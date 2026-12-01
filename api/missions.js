// Missions: progress is computed here from server records only, and each mission pays once per period.
const DAY = 86_400_000;
const dubai = (ms = Date.now()) => new Date(ms + 4 * 3600_000);          // a Date whose UTC fields are Dubai wall-clock
const iso = (d) => d.toISOString().slice(0, 10);
// start/end (as real UTC instants) and a key for the current Dubai day / ISO week (Mon-Sun) / month
export function periodOf(kind, now = Date.now()) {
  const d = dubai(now);
  let start; let end; let key;
  if (kind === 'daily') { start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); end = start + DAY; key = iso(d); }
  else if (kind === 'weekly') { const dow = (d.getUTCDay() + 6) % 7; start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - dow * DAY; end = start + 7 * DAY; key = `w${iso(new Date(start))}`; }
  else { start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); end = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); key = `m${iso(new Date(start)).slice(0, 7)}`; }
  return { from: new Date(start - 4 * 3600_000).toISOString(), to: new Date(end - 4 * 3600_000).toISOString(), key, resetsAt: new Date(end - 4 * 3600_000).toISOString() };
}

export const MISSIONS = [
  { id: 'd-claim', period: 'daily', level: 'easy', reward: 10, target: 1, title: 'استلم مكافأتك اليومية', desc: 'افتح مكافأة اليوم من الصفحة الرئيسية.', metric: 'claimToday' },
  { id: 'd-sharp', period: 'daily', level: 'hard', reward: 60, target: 2, title: 'تفوّق في اختبارين', desc: 'اجتز اختبارين مختلفين (درس أو وحدة) اليوم بنسبة 90% أو أكثر.', metric: 'sharpToday' },
  { id: 'w-lessons', period: 'weekly', level: 'hard', reward: 150, target: 4, title: 'أكمل 4 دروس جديدة', desc: 'أكمل 4 دروس في خريطة التعلم خلال هذا الأسبوع.', metric: 'lessonsWeek' },
  { id: 'w-streak', period: 'weekly', level: 'hard', reward: 200, target: 7, title: 'سلسلة 7 أيام متتالية', desc: 'استلم المكافأة اليومية 7 أيام متتالية بلا انقطاع.', metric: 'streak' },
  { id: 'm-exams', period: 'monthly', level: 'hard', reward: 350, target: 2, title: 'اجتز اختبارين مختلفين للوحدات أو المسارات', desc: 'اجتز هذا الشهر اختبارين مختلفين من اختبارات الوحدات أو الاختبارات النهائية.', metric: 'examsMonth' },
  { id: 'm-cert', period: 'monthly', level: 'hard', reward: 600, target: 1, title: 'احصل على شهادة مسار', desc: 'أكمل مساراً كاملاً واجتز اختباره النهائي هذا الشهر.', metric: 'certMonth' },
  { id: 'm-streak', period: 'monthly', level: 'hard', reward: 800, target: 25, title: 'سلسلة 25 يوماً متتالية', desc: 'استلم المكافأة اليومية 25 يوماً متتالية.', metric: 'streak' },
];

export function mountMissions(app, { db, auth, wrap, credit, dubaiDay }) {
  const one = async (sql, p) => (await db.query(sql, p)).rows[0];
  const metrics = {
    async claimToday(uid) { const r = await one("SELECT day FROM claims WHERE user_id = $1 AND kind = 'daily'", [uid]); return r && r.day === dubaiDay() ? 1 : 0; },
    async streak(uid) { const r = await one("SELECT day, streak FROM claims WHERE user_id = $1 AND kind = 'daily'", [uid]); return r && (r.day === dubaiDay() || r.day === dubaiDay(-1)) ? r.streak : 0; },
    async sharpToday(uid, p) { return Number((await one("SELECT COUNT(DISTINCT scope) AS n FROM learn_attempts WHERE user_id = $1 AND score >= 90 AND at >= $2 AND at < $3", [uid, p.from, p.to])).n); },
    async lessonsWeek(uid, p) { return Number((await one('SELECT COUNT(*) AS n FROM learn_progress WHERE user_id = $1 AND completed_at >= $2 AND completed_at < $3', [uid, p.from, p.to])).n); },
    async examsMonth(uid, p) { return Number((await one("SELECT COUNT(DISTINCT scope) AS n FROM learn_attempts WHERE user_id = $1 AND scope LIKE '%:%' AND passed = 1 AND at >= $2 AND at < $3 AND (scope LIKE 'unit:%' OR scope LIKE 'final:%')", [uid, p.from, p.to])).n); },
    async certMonth(uid, p) { return Number((await one('SELECT COUNT(*) AS n FROM learn_exams WHERE user_id = $1 AND cert_no IS NOT NULL AND passed_at >= $2 AND passed_at < $3', [uid, p.from, p.to])).n); },
  };

  app.get('/api/missions', auth, wrap(async (req, res) => {
    const out = [];
    for (const m of MISSIONS) {
      const p = periodOf(m.period);
      const progress = Math.min(await metrics[m.metric](req.user.id, p), m.target);
      const claimed = Boolean(await one('SELECT 1 AS x FROM rewards_once WHERE user_id = $1 AND ref = $2', [req.user.id, `mission:${m.id}:${p.key}`]));
      out.push({ id: m.id, period: m.period, level: m.level, reward: m.reward, target: m.target, title: m.title, desc: m.desc, progress, done: progress >= m.target, claimed, resetsAt: p.resetsAt });
    }
    res.json({ missions: out });
  }));

  app.post('/api/missions/:id/claim', auth, wrap(async (req, res) => {
    const m = MISSIONS.find((x) => x.id === req.params.id);
    if (!m) return res.status(404).json({ error: 'not_found' });
    const p = periodOf(m.period);
    if ((await metrics[m.metric](req.user.id, p)) < m.target) return res.status(400).json({ error: 'not_completed' });
    try { await db.query('INSERT INTO rewards_once (user_id, ref) VALUES ($1,$2)', [req.user.id, `mission:${m.id}:${p.key}`]); }
    catch { return res.status(409).json({ error: 'already_claimed' }); }
    res.json({ reward: m.reward, points: await credit(req.user.id, m.reward, `mission ${m.id}`) });
  }));
}
