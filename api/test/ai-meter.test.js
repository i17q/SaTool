import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA } from '../schema.js';
import { makeConfig } from '../pconfig.js';
import { makeAiMeter, estimateTokens } from '../ai-meter.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { s, async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}
async function setup() {
  const db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  const pconfig = makeConfig(db);
  return { db, pconfig, meter: makeAiMeter({ db, pconfig }) };
}
const rows = async (db) => JSON.parse(JSON.stringify((await db.query('SELECT purpose, status, tokens, input_tokens, output_tokens FROM ai_usage_logs ORDER BY id')).rows));

test('a call with usage is recorded as ok with its total tokens', async () => {
  const { db, meter } = await setup();
  const v = await meter.run({ purpose: 'assistant', model: 'm', estimate: 900, fn: async () => ({ value: 'hi', usage: { prompt_tokens: 60, completion_tokens: 40 } }) });
  assert.equal(v, 'hi');
  assert.deepEqual(await rows(db), [{ purpose: 'assistant', status: 'ok', tokens: 100, input_tokens: 60, output_tokens: 40 }]);
  const st = await meter.stats();
  assert.deepEqual([st.today.total.inputTokens, st.today.total.outputTokens], [60, 40]);
});

test('a call without usage is recorded as usage_unknown and charged its estimate', async () => {
  const { db, meter } = await setup();
  await meter.run({ purpose: 'support', model: 'm', estimate: 900, fn: async () => ({ value: 'x', usage: null }) });
  await meter.run({ purpose: 'support', model: 'm', estimate: 900, fn: async () => ({ value: 'y', usage: { total_tokens: 0 } }) });
  assert.deepEqual(await rows(db), [{ purpose: 'support', status: 'usage_unknown', tokens: 900, input_tokens: null, output_tokens: null }, { purpose: 'support', status: 'usage_unknown', tokens: 900, input_tokens: null, output_tokens: null }]);
});

test('a failed call is recorded as failed with zero tokens and the error is rethrown', async () => {
  const { db, meter } = await setup();
  await assert.rejects(meter.run({ purpose: 'explain', model: 'm', estimate: 500, fn: async () => { throw Object.assign(new Error('x'), { code: 'upstream_500' }); } }), (e) => e.code === 'upstream_500');
  assert.deepEqual(await rows(db), [{ purpose: 'explain', status: 'failed', tokens: 0, input_tokens: null, output_tokens: null }]);
});

test('with the cap on, parallel calls cannot all pass one check: only what fits is reserved', async () => {
  const { db, pconfig, meter } = await setup();
  await meter.setSettings({ enabled: true, dailyTokens: 1500 });
  assert.equal((await pconfig.get('ai_budget', {})).dailyTokens, 1500);
  let release;
  const gate = new Promise((r) => { release = r; });
  const attempt = () => meter.run({ purpose: 'assistant', model: 'm', estimate: 1000, fn: async () => { await gate; return { value: 'ok', usage: { total_tokens: 100 } }; } })
    .then(() => 'ok', (e) => e.code);
  const first = attempt();
  const others = await Promise.all([attempt(), attempt(), attempt(), attempt()]); // blocked ones settle while the first call is still running
  release();
  const results = [await first, ...others];
  assert.equal(results.filter((r) => r === 'ok').length, 1);
  assert.equal(results.filter((r) => r === 'ai_budget_reached').length, 4);
  assert.equal((await rows(db)).length, 1);
});

test('cap disabled or zero never blocks, but usage is still recorded', async () => {
  const { db, meter } = await setup();
  await meter.setSettings({ enabled: false, dailyTokens: 1 });
  await meter.run({ purpose: 'assistant', model: 'm', estimate: 5000, fn: async () => ({ value: 1, usage: { total_tokens: 3000 } }) });
  await meter.setSettings({ enabled: true, dailyTokens: 0 });
  await meter.run({ purpose: 'assistant', model: 'm', estimate: 5000, fn: async () => ({ value: 1, usage: { total_tokens: 3000 } }) });
  assert.equal((await meter.stats()).usedToday, 6000);
  assert.equal((await meter.stats()).capActive, false);
});

test('stats split by service and count failed and unknown-usage calls separately', async () => {
  const { meter } = await setup();
  await meter.run({ purpose: 'assistant', model: 'm', estimate: 100, fn: async () => ({ value: 1, usage: { total_tokens: 50 } }) });
  await meter.run({ purpose: 'assistant', model: 'm', estimate: 100, fn: async () => ({ value: 1, usage: null }) });
  await meter.run({ purpose: 'support', model: 'm', estimate: 100, fn: async () => ({ value: 1, usage: { total_tokens: 70 } }) }).catch(() => {});
  await meter.run({ purpose: 'support', model: 'm', estimate: 100, fn: async () => { throw new Error('boom'); } }).catch(() => {});
  const st = await meter.stats();
  assert.equal(st.today.total.calls, 4);
  assert.equal(st.today.total.failed, 1);
  assert.equal(st.today.total.usageUnknown, 1);
  assert.equal(st.usedToday, 50 + 100 + 70);
  const asst = st.today.byService.find((s) => s.service === 'assistant');
  assert.deepEqual([asst.calls, asst.ok, asst.usageUnknown, asst.tokens], [2, 1, 1, 150]);
});

test('estimate is conservative: about two characters per token plus the output cap', () => {
  assert.equal(estimateTokens(600, 1000), 1300);
});
