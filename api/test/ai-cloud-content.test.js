import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import ai from '../content/ai-basics.js';
import cloud from '../content/cloud-basics.js';
import { cleanLesson, cleanQuestion } from '../learn.js';

for (const [name, pack] of [['ai', ai], ['cloud', cloud]]) {
  test(`${name} track: structure is consistent`, () => {
    const ids = pack.lessons.map((l) => l.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(pack.track.units.flatMap((u) => u.lessons).sort(), [...ids].sort());
    for (const l of pack.lessons) {
      const c = cleanLesson(l, pack.track.id);
      assert.ok(c.quiz.length >= 6 && c.quiz.length === l.quiz.length, `${l.id}: quiz`);
      assert.ok(c.sections.length >= 3 && c.terms.length >= 3 && c.cards.length >= 3 && c.summary.length >= 3 && c.activity, `${l.id}: material`);
      if (l.lab) assert.ok(c.lab && c.lab.steps.length === l.lab.steps.length, `${l.id}: lab`);
      for (const q of l.quiz) assert.ok(cleanQuestion(q), `${l.id}: ${q.q}`);
    }
  });
}

test('ai track: python sample prints what the lesson says', () => {
  const code = ai.lessons.find((l) => l.id === 'ai-ml').sections.find((s) => s.code).code;
  const r = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '0.75\n6 من 8');
});
