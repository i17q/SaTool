import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import web from '../content/web-dev.js';
import { cleanLesson, cleanQuestion } from '../learn.js';

test('web track: structure is consistent', () => {
  const ids = web.lessons.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(web.track.units.flatMap((u) => u.lessons).sort(), [...ids].sort());
  for (const l of web.lessons) {
    const c = cleanLesson(l, web.track.id);
    assert.ok(c.quiz.length >= 6 && c.quiz.length === l.quiz.length, `${l.id}: quiz`);
    assert.ok(c.sections.length >= 3 || l.id === 'web-layout', `${l.id}: sections`);
    assert.ok(c.terms.length >= 3 && c.cards.length >= 3 && c.summary.length >= 3 && c.activity, `${l.id}: material`);
    if (l.lab) assert.ok(c.lab && c.lab.steps.length === l.lab.steps.length, `${l.id}: lab`);
    for (const q of l.quiz) assert.ok(cleanQuestion(q), `${l.id}: ${q.q}`);
  }
});

test('web track: the plain JavaScript samples run and print what the lesson says', () => {
  const js = web.lessons.find((l) => l.id === 'web-js');
  const run = (code) => spawnSync('node', ['-e', code], { encoding: 'utf8' });
  const a = run(js.sections[0].code); assert.equal(a.stdout.trim(), 'مرحباً Saeed\n15\nfalse');
  const b = run(js.sections[1].code); assert.equal(b.stdout.trim(), '[ 2, 4, 6, 8, 10 ]\n[ 2, 4 ]\n5');
});

import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CHECKER } from '../../src/lib/webcheck.js';
import { EXERCISES } from '../content/web-dev.js';

const hasChromium = spawnSync('python3', ['-c', 'import playwright']).status === 0;

test('web track: exercise solutions pass every check in real Chromium and starters do not', { skip: !hasChromium && 'python playwright missing' }, () => {
  const jobs = [];
  for (const [lesson, list] of Object.entries(EXERCISES)) for (const e of list) {
    jobs.push({ id: `${lesson} / ${e.title}`, checks: e.checks, solution: e.solution, starter: e.starter });
    assert.ok(e.checks.length >= 1 && e.checks.every((c) => c.sel && c.msg), `${lesson}: checks`);
  }
  const dir = mkdtempSync(join(tmpdir(), 'webchk-'));
  writeFileSync(join(dir, 'jobs.json'), JSON.stringify({ checker: CHECKER, jobs }));
  const script = `
import json, sys
from playwright.sync_api import sync_playwright
d = json.load(open(sys.argv[1]))
out = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    for j in d['jobs']:
        r = {}
        for k in ('solution', 'starter'):
            pg.set_content(j[k]); pg.wait_for_timeout(30)
            r[k] = pg.evaluate(d['checker'], j['checks'])
        out.append({'id': j['id'], **r})
    b.close()
print(json.dumps(out))`;
  writeFileSync(join(dir, 'run.py'), script);
  const r = spawnSync('python3', ['-I', join(dir, 'run.py'), join(dir, 'jobs.json')], { encoding: 'utf8', timeout: 120000 });
  assert.equal(r.status, 0, r.stderr);
  for (const o of JSON.parse(r.stdout)) {
    assert.ok(o.solution.every(Boolean), `${o.id}: solution fails ${JSON.stringify(o.solution)}`);
    assert.ok(!o.starter.every(Boolean), `${o.id}: starter already passes`);
  }
});
