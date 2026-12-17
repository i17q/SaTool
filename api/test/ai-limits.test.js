import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT').replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}

const mk = async (opts) => {
  const db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000, ...opts });
  const srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
  const token = (await call('POST', '/api/auth/register', { username: 'asker', email: `${'asker'}@t.example`, password: 'Passw0rd!long' })).body.token;
  return { call, token, srv, db };
};
import { ensureAdmin as ensureAdm } from '../app.js';
let calls = 0;
const usageReply = (content) => ({ ok: true, json: async () => ({ choices: [{ message: { content } }], usage: { prompt_tokens: 60, completion_tokens: 40, total_tokens: 100 } }) });

async function setup(extra = {}) {
  calls = 0;
  const built = await mk({
    geminiKey: null,
    authEnv: { FREEMODEL_API_KEY: 'k1', FREEMODEL_API_KEY_3: 'support-k3' },
    fetchImpl: async () => { calls += 1; return usageReply(JSON.stringify({ reply: 'جرّب إعادة تشغيل المتصفح.', escalate: false, reason: '' })); },
    ...extra,
  });
  await ensureAdm(built.db, { username: 'limboss', email: 'limboss@t.example', password: 'Sup3rSecret!pw' }, 4);
  built.admin = (await built.call('POST', '/api/auth/login', { username: 'limboss', email: 'limboss@t.example', password: 'Sup3rSecret!pw' })).body.token;
  return built;
}

test('support auto-replies stop at the free monthly allowance; the ticket stays open for the team', async () => {
  const { call, token, srv, db } = await setup();
  try {
    const replies = async (id) => (await db.query('SELECT data FROM shared_items WHERE key = $1', ['satool_ticket_replies'])).rows
      .map((r) => JSON.parse(r.data)).filter((r) => String(r.ticketId) === String(id) && r.isAi);
    const feats = (await call('GET', '/api/plans/entitlements', undefined, token)).body.features;
    const allowance = feats.find((f) => f.id === 'support.auto_replies');
    assert.equal(allowance.value, 3); // free plan, proposed value
    for (let i = 0; i < 4; i += 1) {
      await call('POST', '/api/shared/satool_tickets/ops', { add: [{ id: 91000 + i, subject: 'مشكلة', message: 'الصفحة لا تفتح', status: 'open', userId: 1, username: 'asker', displayName: 'Asker', createdAt: new Date().toISOString() }] }, token);
    }
    for (let i = 0; i < 100; i += 1) { if (calls >= 3) break; await new Promise((r) => setTimeout(r, 20)); }
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(calls, 3);
    assert.equal((await replies(91000)).length, 1);
    assert.equal((await replies(91003)).length, 0);
    const fourth = JSON.parse((await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_tickets', '91003'])).rows[0].data);
    assert.equal(fourth.status, 'open');
    assert.equal(fourth.aiEscalated, undefined);
    const after = (await call('GET', '/api/plans/entitlements', undefined, token)).body.features.find((f) => f.id === 'support.auto_replies');
    assert.equal(after.used, 3);
    assert.equal(after.remaining, 0);
  } finally { srv.close(); }
});

test('AI budget: the cap blocks calls only when enabled; usage is split by service; admin-only', async () => {
  const { call, token, admin, srv } = await setup();
  try {
    assert.equal((await call('PUT', '/api/admin/ai-budget', { enabled: true, dailyTokens: 1000000 }, token)).status, 403);
    assert.equal((await call('PUT', '/api/admin/ai-budget', { dailyTokens: -1 }, admin)).status, 400);
    assert.equal((await call('PUT', '/api/admin/ai-budget', { enabled: 'yes' }, admin)).status, 400);
    const on = await call('PUT', '/api/admin/ai-budget', { enabled: true, dailyTokens: 1000000 }, admin);
    assert.equal(on.status, 200);
    assert.equal(on.body.capActive, true);
    assert.equal((await call('POST', '/api/ai/ask', { question: 'ما هي الشهادات؟' }, token)).status, 200); // 100 tokens
    assert.equal((await call('POST', '/api/ai/ask', { question: 'وما الجديد؟' }, token)).status, 200);     // 100 tokens
    const st = (await call('GET', '/api/admin/ai-budget', undefined, admin)).body;
    assert.equal(st.usedToday, 200);
    assert.equal(st.today.total.ok, 2);
    assert.deepEqual(st.today.byService.map((s) => [s.service, s.calls, s.ok, s.tokens]), [['assistant', 2, 2, 200]]);
    // lower the cap below the reservation for the next call: it is refused before the provider is reached
    assert.equal((await call('PUT', '/api/admin/ai-budget', { dailyTokens: 1 }, admin)).status, 200);
    const blocked = await call('POST', '/api/ai/ask', { question: 'سؤال ثالث' }, token);
    assert.equal(blocked.status, 503);
    assert.equal(blocked.body.error, 'ai_budget_reached');
    assert.equal(calls, 2);
    // turning it off lets calls through again
    assert.equal((await call('PUT', '/api/admin/ai-budget', { enabled: false }, admin)).body.capActive, false);
    assert.equal((await call('POST', '/api/ai/ask', { question: 'رابع' }, token)).status, 200);
  } finally { srv.close(); }
});
