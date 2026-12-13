// Practical sections added to cybersecurity specialty lessons run offline and print their documented output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PRACTICE_CHECKS, PRACTICE_BY_LESSON } from '../content/phase3-practice.js';

test('practice samples print their documented output', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cyber-practice-'));
  try {
    for (const c of PRACTICE_CHECKS) {
      const file = join(dir, `${c.key}.py`);
      writeFileSync(file, c.code, 'utf8');
      const out = execFileSync('python3', ['-I', file], { encoding: 'utf8' }).trimEnd();
      assert.equal(out, c.expect, `sample ${c.key}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every practice section has a title and code', () => {
  for (const [lessonId, sec] of Object.entries(PRACTICE_BY_LESSON)) {
    assert.ok(sec.title && sec.code && sec.body.length, lessonId);
  }
});
