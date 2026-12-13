// Every cybersecurity lab must be gradable: enough steps, distinct options, a valid answer key and an explanation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import cyberBasics from '../content/cyber-basics.js';
import { SPECIALTY_TRACKS } from '../content/specialty-tracks.js';
import { DEEPENED_CURRICULA } from '../content/deepened-curricula.js';
import { ADVANCED_CURRICULUM } from '../content/advanced-curriculum.js';
import { MASTERY_CURRICULA } from '../content/mastery-curricula.js';
import { applyPractice } from '../content/phase3-practice-2.js';
import { cleanLesson } from '../learn.js';

const CYBER = /^(cyber-basics|ethical-hacking|network-security|web-security|blue-team|forensics|incident-response|cryptography|red-team|malware-analysis|cloud-security)/;

const packs = applyPractice([cyberBasics, ...SPECIALTY_TRACKS, ...DEEPENED_CURRICULA, ...ADVANCED_CURRICULUM, ...(MASTERY_CURRICULA || [])].filter(Boolean));
const lessons = [];
const seen = new Set();
for (const p of packs) {
  const track = p.track?.id || p.id;
  if (!CYBER.test(track)) continue;
  for (const l of p.lessons || []) {
    if (seen.has(l.id)) continue;
    seen.add(l.id);
    lessons.push({ track, lesson: cleanLesson(l, track) });
  }
}

test('every cybersecurity lesson has a lab', () => {
  const missing = lessons.filter(({ lesson }) => !lesson.lab).map(({ lesson }) => lesson.id);
  assert.deepEqual(missing, []);
});

test('cybersecurity lab steps are gradable', () => {
  const problems = [];
  for (const { lesson } of lessons) {
    if (!lesson.lab) continue;
    const { steps } = lesson.lab;
    if (steps.length < 2 || steps.length > 10) problems.push(`${lesson.id}: step count ${steps.length}`);
    steps.forEach((s, n) => {
      const where = `${lesson.id} step ${n}`;
      if (!['mcq', 'tf'].includes(s.type)) problems.push(`${where}: type ${s.type}`);
      if (!(Number.isInteger(s.answer) && s.answer >= 0 && s.answer < s.options.length)) problems.push(`${where}: answer index`);
      const texts = s.options.map((t) => t.trim());
      if (new Set(texts).size !== texts.length) problems.push(`${where}: duplicate options`);
      if (!s.why || s.why.length < 10) problems.push(`${where}: missing explanation`);
    });
  }
  assert.deepEqual(problems, []);
});
