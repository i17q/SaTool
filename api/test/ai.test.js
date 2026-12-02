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
  const token = (await call('POST', '/api/auth/register', { username: 'asker', password: 'Passw0rd!long' })).body.token;
  return { call, token, srv };
};

test('no provider: site questions are answered from built-in knowledge', async () => {
  const { call, token, srv } = await mk({ geminiKey: null, authEnv: {} });
  assert.equal((await call('GET', '/api/ai/status', null, token)).body.enabled, false);
  const r = await call('POST', '/api/ai/ask', { question: 'كم سعر شحن النقاط؟' }, token);
  assert.equal(r.status, 200); assert.match(r.body.answer, /6\.99/);
  assert.match((await call('POST', '/api/ai/ask', { question: 'ما الخطط؟' }, token)).body.answer, /نقطة/);
  srv.closeAllConnections?.(); srv.close();
});

test('anthropic provider gets site facts, history and the user question', async () => {
  const seen = [];
  const { call, token, srv } = await mk({ geminiKey: null, authEnv: { ANTHROPIC_API_KEY: 'k' }, fetchImpl: async (u, o) => { seen.push([u, JSON.parse(o.body), o.headers]); return { ok: true, json: async () => ({ content: [{ text: 'ok' }] }) }; } });
  const r = await call('POST', '/api/ai/ask', { question: 'وماذا عن الأخرى؟', history: [{ role: 'assistant', content: 'x' }, { role: 'user', content: 'ما الخطط؟' }, { role: 'assistant', content: 'الخطط كذا' }] }, token);
  assert.equal(r.body.answer, 'ok'); assert.equal(r.body.provider, 'anthropic');
  const [url, body, headers] = seen[0];
  assert.match(url, /anthropic/); assert.equal(headers['x-api-key'], 'k');
  assert.deepEqual(body.messages.map((m) => m.role), ['user', 'assistant', 'user']); // leading assistant turn dropped
  assert.match(body.system, /عجلة الحظ/);
  srv.closeAllConnections?.(); srv.close();
});
