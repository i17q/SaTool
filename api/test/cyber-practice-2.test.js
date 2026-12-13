// Second batch of practical sections: each sample runs offline and prints its documented output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PRACTICE2_CHECKS, PRACTICE2_BY_LESSON } from '../content/phase3-practice-2.js';

test('second-batch practice samples print their documented output', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cyber-practice2-'));
  try {
    for (const c of PRACTICE2_CHECKS) {
      const file = join(dir, `${c.key}.py`);
      writeFileSync(file, c.code, 'utf8');
      const out = execFileSync('python3', ['-I', file], { encoding: 'utf8' }).trimEnd();
      assert.equal(out, c.expect, `sample ${c.key}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every second-batch section has a title, body and code', () => {
  for (const [id, sec] of Object.entries(PRACTICE2_BY_LESSON)) {
    assert.ok(sec.title && sec.code && sec.body.length, id);
  }
});
