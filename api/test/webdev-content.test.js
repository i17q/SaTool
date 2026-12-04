import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import web from '../content/web-dev.js';
import { cleanLesson, cleanQuestion } from '../learn.js';

test('web track: structure is consistent', () => {
  const ids = web.lessons.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(web.track.units.flatMap((u) => u.lessons).sort(), [...ids].sort());
  for (const l of web.lessons) {
    const c = cleanLesson(l, web.track.id);
    assert.ok(c.quiz.length >= 6 && c.quiz.length === l.quiz.length, `${l.id}: quiz`);
    assert.ok(c.sections.length >= 3 || l.id === 'web-layout', `${l.id}: sections`);
    assert.ok(c.terms.length >= 3 && c.cards.length >= 3 && c.summary.length >= 3 && c.activity, `${l.id}: material`);
    if (l.lab) assert.ok(c.lab && c.lab.steps.length === l.lab.steps.length, `${l.id}: lab`);
    for (const q of l.quiz) assert.ok(cleanQuestion(q), `${l.id}: ${q.q}`);
  }
});

test('web track: the plain JavaScript samples run and print what the lesson says', () => {
  const js = web.lessons.find((l) => l.id === 'web-js');
  const run = (code) => spawnSync('node', ['-e', code], { encoding: 'utf8' });
  const a = run(js.sections[0].code); assert.equal(a.stdout.trim(), 'مرحباً Saeed\n15\nfalse');
  const b = run(js.sections[1].code); assert.equal(b.stdout.trim(), '[ 2, 4, 6, 8, 10 ]\n[ 2, 4 ]\n5');
});
