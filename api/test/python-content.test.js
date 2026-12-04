// Runs every code sample and exercise solution of the Python track in real Python, so the lessons cannot teach wrong output.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import py from '../content/python-core.js';
import { cleanLesson, cleanQuestion } from '../learn.js';

const run = (code) => spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8', timeout: 10000 });
const norm = (s) => s.replace(/\r/g, '').trim().split('\n').map((l) => l.trimEnd()).join('\n');
const hasPython = spawnSync('python3', ['--version']).status === 0;

test('python track: structure is consistent', () => {
  const ids = py.lessons.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(py.track.units.flatMap((u) => u.lessons).sort(), [...ids].sort());
  for (const l of py.lessons) {
    const c = cleanLesson(l, py.track.id);
    assert.ok(c.quiz.length >= 6, `${l.id}: quiz`);
    assert.equal(c.quiz.length, l.quiz.length, `${l.id}: every question valid`);
    assert.ok(c.exercises.length >= 3, `${l.id}: exercises`);
    assert.equal(c.exercises.length, l.exercises.length, `${l.id}: every exercise valid`);
    assert.ok(c.sections.length >= 3 && c.terms.length >= 3 && c.cards.length >= 3 && c.summary.length >= 3 && c.activity, `${l.id}: material`);
    assert.ok(l.sections.filter((s) => s.code).length >= 2, `${l.id}: has code samples`);
  }
});

test('python track: every exercise solution prints exactly the expected output', { skip: !hasPython && 'python3 not installed' }, () => {
  for (const l of py.lessons) for (const e of l.exercises) {
    const r = run(e.solution);
    assert.equal(r.status, 0, `${l.id} / ${e.title}: ${r.stderr}`);
    assert.equal(norm(r.stdout), norm(e.expected), `${l.id} / ${e.title}`);
    // the starter code alone must not already satisfy the task
    const s = run(e.starter || '');
    assert.notEqual(s.status === 0 && norm(s.stdout) === norm(e.expected), true, `${l.id} / ${e.title}: starter already passes`);
  }
});

test('python track: every code sample in the explanations runs without error', { skip: !hasPython && 'python3 not installed' }, () => {
  for (const l of py.lessons) for (const s of l.sections) if (s.code) {
    const r = run(s.code);
    assert.equal(r.status, 0, `${l.id} / ${s.title}: ${r.stderr}`);
  }
});

test('python track: quiz answers are valid', () => {
  for (const l of py.lessons) for (const q of l.quiz) assert.ok(cleanQuestion(q), `${l.id}: ${q.q}`);
});
