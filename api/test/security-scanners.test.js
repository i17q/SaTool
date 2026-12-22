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
