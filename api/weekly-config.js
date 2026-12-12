// Shape check for the weekly event config saved by staff. Returns a list of problems (empty = valid).
// Limits mirror what events.js reads, so a saved event always renders and scores correctly.
const ID_RE = /^[A-Za-z0-9_-]{1,60}$/;
const isStr = (v, max) => typeof v === 'string' && v.length <= max;
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

export function weeklyEventProblems(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return ['value must be an object'];
  const p = [];
  if (typeof v.id !== 'string' || !ID_RE.test(v.id)) p.push('id');
  if (typeof v.title !== 'string' || !v.title.trim() || v.title.length > 140) p.push('title');
  if (v.description !== undefined && !isStr(v.description, 1000)) p.push('description');
  if (v.challenge !== undefined && !isStr(v.challenge, 1000)) p.push('challenge');
  if (v.badge !== undefined && !isStr(v.badge, 60)) p.push('badge');
  const start = typeof v.startsAt === 'string' ? Date.parse(v.startsAt) : NaN;
  const end = typeof v.endsAt === 'string' ? Date.parse(v.endsAt) : NaN;
  if (!Number.isFinite(start)) p.push('startsAt');
  if (!Number.isFinite(end)) p.push('endsAt');
  else if (Number.isFinite(start) && end <= start) p.push('endsAt must be after startsAt');
  if (!isInt(v.rewardPoints ?? 0, 0, 100000)) p.push('rewardPoints');
  if (!isInt(v.participationPoints ?? 0, 0, 5000)) p.push('participationPoints');
  if (!isInt(v.submissionPoints ?? 0, 0, 5000)) p.push('submissionPoints');
  if (v.published !== undefined && typeof v.published !== 'boolean') p.push('published');
  if (v.steps !== undefined) {
    if (!Array.isArray(v.steps) || v.steps.length > 6) p.push('steps');
    else v.steps.forEach((s, i) => {
      if (!s || typeof s !== 'object' || !isStr(s.title, 100) || !isStr(s.description ?? '', 400)) p.push(`steps[${i}]`);
      else if (s.conditions !== undefined && (!Array.isArray(s.conditions) || s.conditions.length > 12 || s.conditions.some((c) => !isStr(c, 200)))) p.push(`steps[${i}].conditions`);
    });
  }
  return p;
}
