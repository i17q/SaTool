import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenize } from '../../src/lib/py-highlight.js';

test('tokenize: keeps the source intact and classifies the main token kinds', () => {
  const src = `def add(a, b):  # sum\n    s = "x#y" + f'{a}' + """t\n2"""\n    return a + 3.5e2 if True else None\nprint(len([1, 2]))\n`;
  const toks = tokenize(src);
  assert.equal(toks.map((t) => t.s).join(''), src, 'round-trips exactly');
  const kinds = (k) => toks.filter((t) => t.t === k).map((t) => t.s);
  assert.deepEqual(kinds('fn'), ['add']);
  assert.ok(kinds('kw').includes('def') && kinds('kw').includes('return') && kinds('kw').includes('True') && kinds('kw').includes('None'));
  assert.deepEqual(kinds('com'), ['# sum']);
  assert.ok(kinds('str').includes('"x#y"'), 'hash inside a string is not a comment');
  assert.ok(kinds('str').includes('"""t\n2"""'), 'triple-quoted string spans lines');
  assert.ok(kinds('num').includes('3.5e2'));
  assert.ok(kinds('bi').includes('print') && kinds('bi').includes('len'));
});
test('tokenize: never loses text on broken code', () => {
  for (const src of ['print("abc', "x = '''never closed\nmore", 'if x ==', '\\', '"a\\"b"', 'x = 1_000 + 0xFF', 'مرحبا = 1']) assert.equal(tokenize(src).map((t) => t.s).join(''), src);
});
