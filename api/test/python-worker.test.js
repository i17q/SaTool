import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const worker = fs.readFileSync(new URL('../../public/py-worker.js', import.meta.url), 'utf8');
const engine = fs.readFileSync(new URL('../../src/lib/py-engine.ts', import.meta.url), 'utf8');
const runner = fs.readFileSync(new URL('../../src/components/PythonRunner.tsx', import.meta.url), 'utf8');

test('Python worker has independent CDN fallbacks', () => {
  assert.match(worker, /cdn\.jsdelivr\.net\/pyodide/);
  assert.match(worker, /unpkg\.com\/pyodide/);
  assert.match(worker, /cdn\.jsdelivr\.net\/npm\/pyodide/);
  assert.match(worker, /for \(const base of CDNS\)/);
});

test('Python loader reports the actual initialization failure', () => {
  assert.match(worker, /All Python runtime mirrors failed/);
  assert.match(worker, /التفاصيل: /);
  assert.match(worker, /fatal: true/);
});

test('interactive shell discards a failed worker so the next run can retry', () => {
  assert.match(engine, /e\.data\.fatal/);
  assert.match(engine, /worker = null/);
  assert.match(engine, /warm = false/);
});

test('lesson runner discards a failed worker so the next run can retry', () => {
  assert.match(runner, /e\.data\.fatal/);
  assert.match(runner, /worker\.current = null/);
  assert.match(runner, /warm\.current = false/);
});
