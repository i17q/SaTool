import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeProblems, formatProblem, summarizeSources } from '../content/bounty-diagnostics.js';

const targets = [{ id: 'a', name: 'Alpha', intro: 'SECRET BODY TEXT' }, { id: 'b', name: 'Beta' }];
const problems = [{ index: 1, id: 'b', problems: ['intro يجب أن يحوي 2-4 فقرات'] }];

test('each problem is tagged with the source it came from', () => {
  const env = describeProblems('environment', targets, problems);
  const file = describeProblems('file', targets, []);
  assert.equal(env[0].source, 'environment');
  assert.equal(env[0].id, 'b');
  assert.equal(env[0].name, 'Beta');
  assert.equal(file.length, 0);
  assert.match(formatProblem(env[0]), /^\[bounty-lab\] source=environment scenario=b name=Beta problems=1:/);
});

test('diagnostic lines never contain scenario content', () => {
  const line = formatProblem(describeProblems('file', targets, [{ index: 0, id: 'a', problems: ['intro يجب أن يحوي 2-4 فقرات'] }])[0]);
  assert.ok(!line.includes('SECRET BODY TEXT'));
});

test('summary counts which environment entries the file overrides', () => {
  const s = summarizeSources({
    envTargets: [{ id: 'a' }, { id: 'x' }],
    fileTargets: [{ id: 'a' }, { id: 'b' }],
    activeTargets: [{ id: 'a' }, { id: 'b' }, { id: 'x' }],
  });
  assert.deepEqual(s, { envCount: 2, fileCount: 2, overriddenByFile: 1, envOnly: 1, activeTotal: 3, activeFromFile: 2 });
});
