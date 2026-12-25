import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runAllEngines, verdictOf } from '../security/scanners.js';

test('uninspected ZIP, RAR and 7z archives never receive an allowed verdict', () => {
  const archives = [
    ['sample.zip', [0x50, 0x4b, 0x03, 0x04, 0x00]],
    ['sample.rar', [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00]],
    ['sample.7z', [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c, 0x00]],
  ];
  for (const [name, bytes] of archives) {
    const results = runAllEngines(name, Buffer.from(bytes));
    const file = results.find((r) => r.engine === 'file');
    assert.equal(file.status, 'failed', name);
    assert.ok(file.findings.some((f) => f.rule === 'file.archive-uninspected'), name);
    assert.equal(verdictOf(results), 'review_required', name);
  }
});

test('plain Python source remains eligible for static scanning', () => {
  const results = runAllEngines('safe.py', Buffer.from('print("hello")\n'));
  assert.equal(verdictOf(results), 'passed');
});


test('JavaScript source receives code analysis instead of being treated as unsupported', () => {
  const unsafe = runAllEngines('tool.js', Buffer.from('const result = eval(input);'));
  const code = unsafe.find((r) => r.engine === 'code');
  assert.equal(code.status, 'failed');
  assert.ok(code.findings.some((finding) => finding.rule === 'js.eval'));
  assert.equal(verdictOf(unsafe), 'review_required');

  const safe = runAllEngines('tool.js', Buffer.from('const result = input.trim();'));
  assert.equal(safe.find((r) => r.engine === 'file').status, 'passed');
  assert.equal(safe.find((r) => r.engine === 'code').status, 'passed');
  assert.equal(verdictOf(safe), 'passed');
});

test('generic and alternate source types cannot bypass cross-language code checks', () => {
  for (const [name, source, rule] of [
    ['tool.txt', 'const f = new Function(userInput);', 'js.function-constructor'],
    ['tool.sh', 'eval "$UNTRUSTED_INPUT"', 'code.shell-eval'],
    ['tool.php', 'system($request);', 'code.process-execution'],
  ]) {
    const results = runAllEngines(name, Buffer.from(source));
    const code = results.find((r) => r.engine === 'code');
    assert.equal(code.status, 'failed', name);
    assert.ok(code.findings.some((finding) => finding.rule === rule), name);
    assert.equal(verdictOf(results), 'review_required', name);
  }

  const safe = runAllEngines('tool.txt', Buffer.from('A harmless tool description.\n'));
  assert.equal(safe.find((r) => r.engine === 'code').status, 'passed');
  assert.equal(verdictOf(safe), 'passed');
});
