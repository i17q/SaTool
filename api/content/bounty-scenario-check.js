// Structural checks for Bounty Lab scenarios, following src/lib/bounty/types.ts.
// The checks only report problems. They never remove a scenario, so a live paid scenario that is slightly off
// keeps working while its problems show up in the server log.
const LEVELS = ['مبتدئ', 'متوسط', 'متقدم'];
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
const strList = (v, min, max) => Array.isArray(v) && v.length >= min && v.length <= max && v.every(nonEmpty);

export function missionProblems(m, where) {
  const out = [];
  if (!m || typeof m !== 'object') return [`${where}: ليس كائناً`];
  if (!nonEmpty(m.id)) out.push(`${where}: id مفقود`);
  if (!nonEmpty(m.title)) out.push(`${where}: title مفقود`);
  if (!nonEmpty(m.brief)) out.push(`${where}: brief مفقود`);
  if (!strList(m.background, 3, 5)) out.push(`${where}: background يجب أن يحوي 3-5 فقرات`);
  if (!strList(m.steps, 4, 7)) out.push(`${where}: steps يجب أن تحوي 4-7 خطوات`);
  if (!(Array.isArray(m.hints) && m.hints.length === 3 && m.hints.every(nonEmpty))) out.push(`${where}: hints يجب أن تحوي 3 تلميحات`);
  if (!(m.example && nonEmpty(m.example.title) && nonEmpty(m.example.body))) out.push(`${where}: example غير مكتمل`);
  if (!strList(m.criteria, 3, 5)) out.push(`${where}: criteria يجب أن تحوي 3-5 بنود`);
  if (!strList(m.summary, 3, 4)) out.push(`${where}: summary يجب أن تحوي 3-4 نقاط`);
  if (!strList(m.skills, 2, 4)) out.push(`${where}: skills يجب أن تحوي 2-4 مهارات`);
  return out;
}

export function scenarioProblems(s) {
  if (!s || typeof s !== 'object') return ['ليس كائناً'];
  const out = [];
  for (const k of ['id', 'name', 'ar', 'category', 'industry', 'description', 'duration']) {
    if (!nonEmpty(s[k])) out.push(`${k} مفقود`);
  }
  if (!LEVELS.includes(s.level)) out.push('level غير معروف');
  if (!Array.isArray(s.tags)) out.push('tags يجب أن تكون قائمة');
  if (!strList(s.scope, 1, 20)) out.push('scope مفقود أو فارغ');
  if (!strList(s.learning, 1, 20)) out.push('learning مفقود أو فارغ');
  if (!strList(s.intro, 2, 4)) out.push('intro يجب أن يحوي 2-4 فقرات');
  if (!(Array.isArray(s.glossary) && s.glossary.length >= 4 && s.glossary.length <= 6 && s.glossary.every((g) => nonEmpty(g?.term) && nonEmpty(g?.def)))) out.push('glossary يجب أن يحوي 4-6 مصطلحات');
  if (!(Array.isArray(s.refs) && s.refs.length >= 2 && s.refs.length <= 4 && s.refs.every((r) => nonEmpty(r?.name) && /^https:\/\//.test(r?.url || '')))) out.push('refs يجب أن تحوي 2-4 مراجع https');
  if (!Array.isArray(s.missions) || s.missions.length !== 3) {
    out.push('missions يجب أن تكون 3 بالضبط');
  } else {
    s.missions.forEach((m, i) => out.push(...missionProblems(m, `mission ${i + 1}`)));
  }
  return out;
}

// Parses the scenario list from its environment variable. Returns the list and any problem worth logging.
export function parseScenarioList(raw) {
  if (raw === undefined || raw === '') return { targets: [], error: 'BOUNTY_SCENARIOS_JSON غير مضبوط: لن تظهر أي سيناريوهات مدفوعة' };
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return { targets: [], error: 'BOUNTY_SCENARIOS_JSON ليس JSON صالحاً' }; }
  if (!Array.isArray(parsed)) return { targets: [], error: 'BOUNTY_SCENARIOS_JSON يجب أن يكون قائمة' };
  const problems = parsed.map((s, i) => ({ index: i, id: s?.id, problems: scenarioProblems(s) })).filter((p) => p.problems.length);
  return { targets: parsed, error: null, problems };
}
