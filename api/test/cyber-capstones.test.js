// Every code sample in the cybersecurity capstones runs offline and prints the expected output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CYBER_CODE_CHECKS, CYBER_CAPSTONES } from '../content/capstone-cyber.js';
import { cleanLesson, lessonProblems } from '../learn.js';

test('cyber capstone code samples print their documented output', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cyber-cap-'));
  try {
    for (const check of CYBER_CODE_CHECKS) {
      const file = join(dir, `${check.key}.py`);
      writeFileSync(file, check.code, 'utf8');
      const out = execFileSync('python3', ['-I', file], { encoding: 'utf8' }).trimEnd();
      assert.equal(out, check.expect, `sample ${check.key}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('cyber capstones are publishable and not generic template text', () => {
  for (const [spec, levels] of Object.entries(CYBER_CAPSTONES)) {
    for (const level of ['specialist', 'master']) {
      const v = levels[level];
      const lesson = cleanLesson({
        id: `${spec}-${level}`, title: 'x', intro: 'مشروع تطبيقي في الأمن السيبراني مع معايير قبول واضحة.',
        goals: ['a', 'b'], sections: v.sections, summary: ['a', 'b'], quiz: v.quiz, lab: v.lab,
      }, `${spec}-track`);
      assert.deepEqual(lessonProblems(lesson), [], `${spec} ${level}`);
      assert.ok(!v.sections.some((s) => s.title.includes('المفاهيم والأساس النظري')), `${spec} ${level} template text`);
    }
  }
});
