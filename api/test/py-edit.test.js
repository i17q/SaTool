import test from 'node:test';
import assert from 'node:assert/strict';
import { onTab, onEnter, onBackspace } from '../../src/lib/py-edit.js';

test('Enter keeps indentation and adds a level after a colon', () => {
  const v = 'for i in range(3):'; assert.equal(onEnter(v, v.length, v.length).value, v + '\n    ');
  const w = 'def f():\n    x = 1'; const r = onEnter(w, w.length, w.length); assert.equal(r.value, w + '\n    '); assert.equal(r.start, w.length + 5);
  const c = 'if x:  # check'; assert.equal(onEnter(c, c.length, c.length).value, c + '\n    ');
  const n = '# note:'; assert.equal(onEnter(n, n.length, n.length).value, n + '\n', 'a comment ending with a colon does not indent');
  const mid = 'ab'; assert.equal(onEnter(mid, 1, 1).value, 'a\nb');
});
test('Tab inserts 4 spaces; with a selection it indents all selected lines; Shift+Tab dedents', () => {
  assert.equal(onTab('x', 1, 1, false).value, 'x    ');
  const v = 'a\nb\nc'; const r = onTab(v, 0, 3, false); assert.equal(r.value, '    a\n    b\nc');
  const back = onTab(r.value, r.start, r.end, true); assert.equal(back.value, v);
  assert.equal(onTab('  x', 3, 3, true).value, 'x', 'dedent removes fewer than 4 spaces when that is all there is');
  assert.equal(onTab('x', 1, 1, true).value, 'x');
  assert.equal(onTab('a\nb\n', 0, 4, false).value, '    a\n    b\n', 'trailing newline in the selection does not indent the next line');
});
test('Backspace in indentation removes one level only on multiples of 4', () => {
  assert.equal(onBackspace('    x', 4, 4).value, 'x');
  assert.equal(onBackspace('      ', 6, 6), null, '6 spaces: normal backspace');
  assert.equal(onBackspace('a    ', 5, 5), null, 'spaces after code: normal backspace');
  assert.equal(onBackspace('abc', 1, 3), null, 'selection: normal behaviour');
});
