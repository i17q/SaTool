// The scenario checker reports structural problems; it never changes the list it receives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scenarioProblems, parseScenarioList } from '../content/bounty-scenario-check.js';

// A fictional scenario used only for tests. It contains no real company, host or working attack detail.
const mission = (n) => ({
  id: `m${n}`, title: `مهمة ${n}`, brief: 'وصف حالة خيالية.',
  background: ['خلفية 1', 'خلفية 2', 'خلفية 3'],
  steps: ['خطوة 1', 'خطوة 2', 'خطوة 3', 'خطوة 4'],
  hints: ['تلميح 1', 'تلميح 2', 'تلميح 3'],
  example: { title: 'مثال', body: 'نص المثال.' },
  criteria: ['معيار 1', 'معيار 2', 'معيار 3'],
  summary: ['نقطة 1', 'نقطة 2', 'نقطة 3'],
  skills: ['مهارة 1', 'مهارة 2'],
});
const valid = () => ({
  id: 'fictional-co', name: 'شركة خيالية', ar: 'وصف', category: 'ويب', industry: 'تجزئة',
  level: 'مبتدئ', duration: '30 دقيقة', tags: ['ويب'], description: 'وصف الحالة.',
  scope: ['نطاق 1'], learning: ['هدف 1'], intro: ['فقرة 1', 'فقرة 2'],
  glossary: [{ term: 'أ', def: 'ب' }, { term: 'ج', def: 'د' }, { term: 'هـ', def: 'و' }, { term: 'ز', def: 'ح' }],
  refs: [{ name: 'OWASP', url: 'https://owasp.org/' }, { name: 'CWE', url: 'https://cwe.mitre.org/' }],
  missions: [mission(1), mission(2), mission(3)],
});

test('a complete scenario has no problems', () => {
  assert.deepEqual(scenarioProblems(valid()), []);
});

test('missing top-level fields and wrong counts are reported', () => {
  const s = valid();
  delete s.name;
  s.missions = s.missions.slice(0, 2);
  s.refs = [{ name: 'x', url: 'http://insecure.example/' }, { name: 'y', url: 'https://ok.example/' }];
  const p = scenarioProblems(s);
  assert.ok(p.includes('name مفقود'));
  assert.ok(p.includes('missions يجب أن تكون 3 بالضبط'));
  assert.ok(p.includes('refs يجب أن تحوي 2-4 مراجع https'));
});

test('mission-level counts are checked', () => {
  const s = valid();
  s.missions[1].hints = ['واحد', 'اثنان'];
  s.missions[2].steps = ['فقط', 'اثنتان'];
  const p = scenarioProblems(s);
  assert.ok(p.includes('mission 2: hints يجب أن تحوي 3 تلميحات'));
  assert.ok(p.includes('mission 3: steps يجب أن تحوي 4-7 خطوات'));
});

test('parseScenarioList explains missing, invalid and non-list input without dropping entries', () => {
  assert.match(parseScenarioList(undefined).error, /غير مضبوط/);
  assert.match(parseScenarioList('{not json').error, /ليس JSON صالحاً/);
  assert.match(parseScenarioList('{"a":1}').error, /يجب أن يكون قائمة/);
  const broken = valid(); broken.missions = [];
  const ok = parseScenarioList(JSON.stringify([valid(), broken]));
  assert.equal(ok.error, null);
  assert.equal(ok.targets.length, 2, 'a broken scenario is reported, not removed');
  assert.equal(ok.problems.length, 1);
  assert.equal(ok.problems[0].index, 1);
});
