import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// The loader runs at import time, so each case runs in a child process with its own environment.
const here = path.dirname(fileURLToPath(import.meta.url));
const loader = path.join(here, '..', 'content', 'bounty-lab.js');
const scenario = (id) => ({ id, name: id, ar: 'x', category: 'c', industry: 'i', level: 'مبتدئ', duration: '10', tags: [], description: 'd', scope: [], learning: [], intro: [], glossary: [], refs: [], missions: [] });

function load(env) {
  const out = execFileSync(process.execPath, ['--input-type=module', '-e',
    `const m = await import(${JSON.stringify(loader)}); console.log(JSON.stringify({ ids: m.BOUNTY_TARGETS.map(s => s.id), err: m.BOUNTY_LOAD_ERROR }));`],
    { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return JSON.parse(out.trim().split('\n').pop());
}

test('scenarios from the secret file are added after the environment ones, without duplicates', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bx-'));
  const file = path.join(dir, 'extra.json');
  fs.writeFileSync(file, JSON.stringify([scenario('alpha'), scenario('beta')]));
  const r = load({ BOUNTY_SCENARIOS_JSON: JSON.stringify([scenario('alpha')]), BOUNTY_EXTRA_SCENARIOS_FILE: file });
  assert.deepEqual(r.ids, ['alpha', 'beta']);
  assert.equal(r.err, null);
});

test('the secret file wins over an environment scenario with the same id', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bx-'));
  const file = path.join(dir, 'extra.json');
  fs.writeFileSync(file, JSON.stringify([{ ...scenario('alpha'), name: 'from-file' }]));
  const out = execFileSync(process.execPath, ['--input-type=module', '-e',
    `const m = await import(${JSON.stringify(loader)}); console.log(JSON.stringify(m.BOUNTY_TARGETS.map(s => s.name)));`],
    { env: { PATH: process.env.PATH, BOUNTY_SCENARIOS_JSON: JSON.stringify([{ ...scenario('alpha'), name: 'from-env' }]), BOUNTY_EXTRA_SCENARIOS_FILE: file }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  assert.deepEqual(JSON.parse(out.trim().split('\n').pop()), ['from-file']);
});

test('a missing secret file changes nothing', () => {
  const r = load({ BOUNTY_SCENARIOS_JSON: JSON.stringify([scenario('alpha')]), BOUNTY_EXTRA_SCENARIOS_FILE: '/nonexistent/x.json' });
  assert.deepEqual(r.ids, ['alpha']);
  assert.equal(r.err, null);
});

test('an invalid secret file is reported and does not break the environment scenarios', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bx-'));
  const file = path.join(dir, 'bad.json');
  fs.writeFileSync(file, '{not json');
  const r = load({ BOUNTY_SCENARIOS_JSON: JSON.stringify([scenario('alpha')]), BOUNTY_EXTRA_SCENARIOS_FILE: file });
  assert.deepEqual(r.ids, ['alpha']);
  assert.ok(r.err);
});
