import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runAllEngines, verdictOf, codeEngine, configurationEngine, dependencyEngine, vulnerabilityEngine } from '../security/scanners.js';
import { securityAiConfig, testSecurityAi, explainFindings } from '../security/ai.js';

const get = (results, e) => results.find((r) => r.engine === e);

test('clean python tool passes the engines that apply and is not blocked', () => {
  const buf = Buffer.from('def add(a, b):\n    return a + b\n');
  const r = runAllEngines('tool.py', buf);
  assert.equal(get(r, 'file').status, 'passed');
  assert.equal(get(r, 'code').status, 'passed');
  assert.equal(verdictOf(r), 'passed');
});

test('shell=True and hardcoded secret are detected with line numbers', () => {
  const text = 'import subprocess\nsubprocess.run(cmd, shell=True)\npassword = "hunter22xx"\n';
  const v = vulnerabilityEngine('tool.py', text);
  assert.equal(v.status, 'failed');
  assert.ok(v.findings.some((f) => f.rule === 'vuln.shell-true' && f.line === 2));
  const c = configurationEngine('settings.env', text);
  assert.ok(c.findings.some((f) => f.rule === 'config.hardcoded-secret' && f.line === 3));
  assert.equal(verdictOf(runAllEngines('tool.py', Buffer.from(text))), 'blocked');
});

test('AWS key or private key is critical and blocks', () => {
  const text = 'key = "AKIAABCDEFGHIJKLMNOP"\n';
  assert.equal(configurationEngine('cfg.txt', text).status, 'failed');
  assert.equal(verdictOf(runAllEngines('cfg.txt', Buffer.from(text))), 'blocked');
});

test('engines that do not apply are not_applicable, never passed', () => {
  assert.equal(codeEngine('notes.txt', 'eval(x)').status, 'not_applicable');
  assert.equal(dependencyEngine('tool.py', 'x=1').status, 'not_applicable');
  const bin = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0, 0]);
  assert.equal(vulnerabilityEngine('pkg.zip', bin.toString('latin1')).status, 'not_applicable');
});

test('unpinned requirements warn and record that CVE lookup is unsupported', () => {
  const d = dependencyEngine('requirements.txt', 'requests\nflask==3.0.0\n');
  assert.equal(d.status, 'warning');
  assert.deepEqual(d.unsupported, ['cve_lookup']);
  assert.equal(d.findings.length, 1);
});

test('a file that does not match its extension fails the file engine', () => {
  const r = runAllEngines('tool.py', Buffer.from([0x00, 0x01, 0x02]));
  assert.equal(get(r, 'file').status, 'failed');
  assert.equal(verdictOf(r), 'review_required');
});

test('verdict is never passed when an engine errored', () => {
  const fake = [{ engine: 'code', status: 'error', findings: [] }, { engine: 'file', status: 'passed', findings: [] }];
  assert.equal(verdictOf(fake), 'review_required');
});

test('security AI uses only FREEMODEL_API_KEY4 and reports not_configured without it', async () => {
  assert.equal(securityAiConfig({ FREEMODEL_API_KEY: 'a', FREEMODEL_API_KEY2: 'b' }), null);
  const cfg = securityAiConfig({ FREEMODEL_API_KEY4: ' k4 ' });
  assert.equal(cfg.key, 'k4');
  const off = await testSecurityAi({}, async () => { throw new Error('must not call'); });
  assert.equal(off.configured, false);
});

test('connection test succeeds only with real content, and never echoes the key', async () => {
  const seen = [];
  const fetchOk = async (url, opts) => { seen.push(opts.headers.authorization); return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'OK' } }], usage: { total_tokens: 9 } }) }; };
  const r = await testSecurityAi({ FREEMODEL_API_KEY4: 'SECRET-K4' }, fetchOk);
  assert.equal(r.ok, true);
  assert.equal(seen[0], 'Bearer SECRET-K4');
  assert.ok(!JSON.stringify(r).includes('SECRET-K4'));
  const fetchEmpty = async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '' } }] }) });
  assert.equal((await testSecurityAi({ FREEMODEL_API_KEY4: 'x' }, fetchEmpty)).ok, false);
  const fetch401 = async () => ({ ok: false, status: 401, json: async () => ({}) });
  assert.equal((await testSecurityAi({ FREEMODEL_API_KEY4: 'x' }, fetch401)).error, 'upstream_401');
});

test('explanation sends findings only, not source code', async () => {
  let body = '';
  const f = async (u, o) => { body = o.body; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'شرح' } }] }) }; };
  const r = await explainFindings({ FREEMODEL_API_KEY4: 'k' }, [{ engine: 'vulnerability', rule: 'vuln.shell-true', severity: 'critical', file: 'a.py', line: 2, message: 'm', snippet: 'SECRET_CODE' }], f);
  assert.equal(r.ok, true);
  assert.ok(!body.includes('SECRET_CODE'));
});

test('publish gate: owner, same bytes as scanned, and the newest scan must be finished and clear', async () => {
  const { scanClear } = await import('../security/routes.js');
  const { createHash } = await import('node:crypto');
  const bytes = Buffer.from('print(1)\n');
  const sha = createHash('sha256').update(bytes).digest('hex');
  const make = ({ owner = 7, data = bytes, job = { id: 3, status: 'done', verdict: 'passed', file_sha256: sha } } = {}) => ({
    query: async (sql) => {
      if (sql.includes('FROM tool_files')) return { rows: [{ id: 9, owner_id: owner, data }] };
      if (sql.includes('FROM scan_jobs')) return { rows: job ? [job] : [] };
      return { rows: [] };
    },
  });
  assert.deepEqual(await scanClear(make({ job: null }), 9, 7), { ok: false, error: 'scan_required' });
  assert.equal((await scanClear(make(), 9, 7)).ok, true);
  assert.equal((await scanClear(make(), 9, 7)).scanJobId, 3);
  assert.equal((await scanClear(make({ job: { id: 3, status: 'done', verdict: 'warning', file_sha256: sha } }), 9, 7)).ok, true);
  assert.equal((await scanClear(make({ job: { id: 3, status: 'done', verdict: 'blocked', file_sha256: sha } }), 9, 7)).error, 'scan_blocked');
  assert.equal((await scanClear(make({ job: { id: 3, status: 'done', verdict: 'review_required', file_sha256: sha } }), 9, 7)).error, 'scan_blocked');
  // A scan still running does not count, even if an older scan passed.
  assert.equal((await scanClear(make({ job: { id: 4, status: 'scanning', verdict: null, file_sha256: sha } }), 9, 7)).error, 'scan_required');
  // Another user's file, or a stale scan of different bytes, is refused.
  assert.equal((await scanClear(make({ owner: 8 }), 9, 7)).error, 'file_not_owned');
  assert.equal((await scanClear(make({ data: Buffer.from('print(2)\n') }), 9, 7)).error, 'scan_outdated');
  assert.equal((await scanClear(make(), 'abc', 7)).error, 'file_not_owned');
});
