// The Arabic error explanations are driven by real Python tracebacks, so this test runs real code and checks the explanation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { explainError, lineLabel } from '../../src/lib/py-explain.js';

const hasPython = spawnSync('python3', ['--version']).status === 0;
// run code the way the lab does (compile + exec as "<exec>") and return the traceback text
const trace = (code) => spawnSync('python3', ['-I', '-c', `import traceback,sys\ntry:\n    exec(compile(${JSON.stringify(code)}, "<exec>", "exec"), {})\nexcept BaseException:\n    traceback.print_exc()`], { encoding: 'utf8' }).stderr;

const cases = [
  ['print(undefined_name)', 'NameError', 1, /undefined_name/],
  ['x = 1\nprint(x + "a")', 'TypeError', 2, /str\(\)/],
  ['int("abc")', 'ValueError', 1, /int/],
  ['a = [1]\nprint(a[5])', 'IndexError', 2, /0/],
  ['d = {}\nprint(d["k"])', 'KeyError', 2, /'k'/],
  ['print(1/0)', 'ZeroDivisionError', 1, /صفر/],
  ['print("abc)', 'SyntaxError', 1, /اقتباس/],
  ['if True\n    print(1)', 'SyntaxError', 1, /النقطتان/],
  ['print((1, 2)', 'SyntaxError', 1, /قوساً/],
  ['if True:\nprint(1)', 'IndentationError', 2, /المسافات/],
  ['import nothing_here', 'ModuleNotFoundError', 1, /nothing_here/],
  ['def f():\n    return f()\nf()', 'RecursionError', null, /استدعت/],
];
test('explainError: reads type, line and gives an Arabic explanation for real tracebacks', { skip: !hasPython && 'python3 not installed' }, () => {
  for (const [code, type, line, rx] of cases) {
    const e = explainError(trace(code), 'ar');
    assert.ok(e, code);
    assert.equal(e.type, type, code);
    if (line) assert.equal(e.line, line, code);
    assert.match(e.title + e.tip, rx, code);
    assert.ok(/[؀-ۿ]/.test(e.title) && /[؀-ۿ]/.test(e.tip), `Arabic text for ${type}`);
  }
});
test('explainError: English output, empty input and unknown errors', () => {
  const e = explainError('Traceback (most recent call last):\n  File "<exec>", line 3, in <module>\nZeroDivisionError: division by zero', 'en');
  assert.equal(e.line, 3); assert.match(e.title, /zero/i); assert.equal(lineLabel(3, 'en'), 'at line 3');
  assert.equal(explainError(''), null);
  const u = explainError('Traceback (most recent call last):\n  File "<exec>", line 1, in <module>\nWeirdError: nope', 'ar');
  assert.equal(u.type, 'WeirdError'); assert.ok(u.title.length > 5);
  assert.equal(explainError('Something odd without a type', 'ar').type, '');
});
