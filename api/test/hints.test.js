// The hint ladder needs the solution as a separate field, and a "hint" must never be the solution itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLesson } from '../learn.js';
import py from '../content/python-core.js';

test('python exercises: solution is kept separately and hint is never the full solution', () => {
  let n = 0, noHint = 0;
  for (const l of py.lessons) for (const e of cleanLesson(l, 'python-core').exercises) {
    n++;
    assert.ok(e.solution && e.solution.length > 3, `${l.id}: ${e.title} has a solution`);
    assert.notEqual(e.hint.trim(), e.solution.trim(), `${l.id}: ${e.title} hint must not equal the solution`);
    assert.ok(Array.isArray(e.hints));
    if (!e.hint) noHint++;
  }
  assert.ok(n >= 90, `expected the full exercise set, got ${n}`);
  assert.ok(noHint > 0, 'exercises whose hint was the solution now fall back to the generic ladder');
});
test('web exercises do not get a solution field', () => {
  const e = cleanLesson({ id: 'x', title: 't', exercises: [{ kind: 'web', title: 'a', task: 'b', starter: '<p>', hint: 'h', checks: [{ sel: 'p', msg: 'need p' }] }] }, 't').exercises[0];
  assert.equal(e.solution, undefined);
});
