// The interactive shell runs the REPL helper defined in public/py-worker.js inside Pyodide. Here the very same helper text is
// executed by the real CPython, so the shell's semantics (kept variables, echo of expressions, errors) are checked against real Python.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const hasPython = spawnSync('python3', ['--version']).status === 0;
const src = fs.readFileSync(new URL('../../public/py-worker.js', import.meta.url), 'utf8');
const helper = /const REPL_HELPER = `([\s\S]*?)`;/.exec(src)?.[1];

// run each command in one persistent namespace, return [{out, err}]
function session(cmds) {
  const script = `import ast, io, json, sys, traceback, contextlib\n${helper}\nG = {}\nres = []\nfor c in json.loads(sys.argv[1]):\n    buf = io.StringIO(); err = ''\n    with contextlib.redirect_stdout(buf):\n        try: __satool_repl(c, G)\n        except BaseException as e: err = type(e).__name__ + ': ' + str(e)\n    res.append({'out': buf.getvalue(), 'err': err})\nprint(json.dumps(res))`;
  const r = spawnSync('python3', ['-I', '-c', script, JSON.stringify(cmds)], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

test('REPL helper is present in the worker', () => { assert.ok(helper && helper.includes('__satool_repl')); });

test('shell behaves like a real >>> prompt', { skip: !hasPython && 'python3 not installed' }, () => {
  const cmds = ['print(1+2)', 'x = 5', 'print(x*2)', 'x', '2**10', 'len("abc")', 'name = "Ali"', 'print(f"hi {name}")', 'type(3.5)', 'nums = [3, 1, 2]', 'sorted(nums)', 'nums[0]',
    'for i in range(3): print(i)', 'def f(a): return a * 2', 'f(21)', 'import math', 'math.sqrt(16)', '"abc".upper()', 'bool(0)', 'None', '_',
    'int("abc")', 'undefined_name', '10 / 0', 'print("مرحبا")', 'x = 7 if True else 1', 'x'];
  const r = session(cmds);
  const expect = ['3\n', '', '10\n', '5\n', '1024\n', '3\n', '', 'hi Ali\n', "<class 'float'>\n", '', '[1, 2, 3]\n', '3\n', '0\n1\n2\n', '', '42\n', '', '4.0\n', "'ABC'\n", 'False\n', '', 'False\n'];
  expect.forEach((o, i) => { assert.equal(r[i].out, o, `${cmds[i]} -> ${JSON.stringify(r[i].out)}`); assert.equal(r[i].err, '', cmds[i]); });
  assert.match(r[21].err, /^ValueError: invalid literal for int\(\)/);
  assert.match(r[22].err, /^NameError: name 'undefined_name' is not defined/);
  assert.match(r[23].err, /^ZeroDivisionError/);
  assert.equal(r[24].out, 'مرحبا\n');
  assert.equal(r[26].out, '7\n', 'variables set by a conditional expression persist');
});
test('an error does not destroy earlier variables', { skip: !hasPython && 'python3 not installed' }, () => {
  const r = session(['a = 1', '1/0', 'a + 1']);
  assert.match(r[1].err, /ZeroDivisionError/); assert.equal(r[2].out, '2\n');
});
