// Every Phase 4 code sample runs offline and prints its documented output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PHASE4_CODE_CHECKS } from '../content/phase4-ai.js';
import { AI_CAPSTONE_CHECKS } from '../content/capstone-ai.js';
import * as mc from '../content/mastery-curricula.js';
import * as ac from '../content/advanced-curriculum.js';
import * as dc from '../content/deepened-curricula.js';
import * as rc from '../content/remaining-curricula.js';
import * as st from '../content/specialty-tracks.js';
import { applyPractice } from '../content/phase3-practice-2.js';
import { cleanLesson, lessonProblems } from '../learn.js';

const AI_TRACK = /^(ai-basics|ml-track|data-analysis-track|data-science-track|deep-learning-track)/;
const aiLessons = (() => {
  const packs = applyPractice([...st.SPECIALTY_TRACKS, ...dc.DEEPENED_CURRICULA, ...rc.REMAINING_CURRICULA, ...ac.ADVANCED_CURRICULUM, ...(mc.MASTERY_CURRICULA || [])].filter(Boolean));
  const out = []; const seen = new Set();
  for (const p of packs) {
    const track = p.track?.id || p.id;
    if (!AI_TRACK.test(track)) continue;
    for (const l of p.lessons || []) { if (seen.has(l.id)) continue; seen.add(l.id); out.push({ track, lesson: cleanLesson(l, track) }); }
  }
  return out;
})();

test('phase 4 code samples print their documented output', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ai-code-'));
  const problems = [];
  try {
    for (const check of PHASE4_CODE_CHECKS) {
      const file = join(dir, `${check.key}.py`);
      writeFileSync(file, check.code, 'utf8');
      let out;
      try { out = execFileSync('python3', ['-I', file], { encoding: 'utf8' }).trimEnd(); } catch (e) { out = `ERROR ${e.message.split('\n')[0]}`; }
      if (out !== check.expect) problems.push(`${check.key}: expected ${JSON.stringify(check.expect)} got ${JSON.stringify(out)}`);
    }
    assert.deepEqual(problems, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('phase 4 capstone code samples print their documented output', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ai-cap-'));
  const problems = [];
  try {
    for (const check of AI_CAPSTONE_CHECKS) {
      const file = join(dir, `${check.key}.py`);
      writeFileSync(file, check.code, 'utf8');
      let out;
      try { out = execFileSync('python3', ['-I', file], { encoding: 'utf8' }).trimEnd(); } catch (e) { out = `ERROR ${e.message.split('\n')[0]}`; }
      if (out !== check.expect) problems.push(`${check.key}: expected ${JSON.stringify(check.expect)} got ${JSON.stringify(out)}`);
    }
    assert.deepEqual(problems, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every AI and data lesson and capstone passes the lesson rules', () => {
  const bad = aiLessons.map(({ lesson }) => [lesson.id, lessonProblems(lesson)]).filter(([, p]) => p.length);
  assert.deepEqual(bad, []);
});

test('every AI and data lesson has a gradable lab', () => {
  const problems = [];
  for (const { lesson } of aiLessons) {
    if (!lesson.lab) { problems.push(`${lesson.id}: no lab`); continue; }
    const { steps } = lesson.lab;
    if (steps.length < 2 || steps.length > 10) problems.push(`${lesson.id}: step count ${steps.length}`);
    steps.forEach((s, n) => {
      const where = `${lesson.id} step ${n}`;
      if (!['mcq', 'tf'].includes(s.type)) problems.push(`${where}: type ${s.type}`);
      if (!(Number.isInteger(s.answer) && s.answer >= 0 && s.answer < s.options.length)) problems.push(`${where}: answer index`);
      if (new Set(s.options.map((t) => t.trim())).size !== s.options.length) problems.push(`${where}: duplicate options`);
      if (!s.why || s.why.length < 10) problems.push(`${where}: missing explanation`);
    });
  }
  assert.deepEqual(problems, []);
});

