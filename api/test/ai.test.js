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

test('no provider: site questions are answered from built-in knowledge', async () => {
  const { call, token, srv } = await mk({ geminiKey: null, authEnv: {} });
  assert.equal((await call('GET', '/api/ai/status', null, token)).body.enabled, false);
  const r = await call('POST', '/api/ai/ask', { question: 'كم سعر شحن النقاط؟' }, token);
  assert.equal(r.status, 200); assert.match(r.body.answer, /1\.99/);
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

test('FreeModel provider uses the OpenAI-compatible endpoint and server-side key', async () => {
  const seen = [];
  const { call, token, srv } = await mk({ geminiKey: null, authEnv: { FREEMODEL_API_KEY: 'test-free-model-key' }, fetchImpl: async (u, o) => {
    seen.push([u, JSON.parse(o.body), o.headers]);
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'ok' } }] }) };
  } });
  const r = await call('POST', '/api/ai/ask', { question: 'مرحبا' }, token);
  assert.equal(r.body.answer, 'ok'); assert.equal(r.body.provider, 'freemodel');
  const [url, body, headers] = seen[0];
  assert.equal(url, 'https://freemodel.in/v1/chat/completions');
  assert.equal(headers.authorization, 'Bearer test-free-model-key');
  assert.equal(body.model, 'deepseek-v4.1-flash-1017');
  assert.equal(body.messages[0].role, 'system');
  assert.equal(body.max_tokens, 220);
   assert.match(body.messages[0].content, /لا تتجاوز 80 كلمة/);
  assert.match(body.messages[0].content, /لا تكرر السؤال أو النص الطويل/);
  assert.match(body.messages[0].content, /لا تنسب النص لنفسك/);
  srv.closeAllConnections?.(); srv.close();
});


test('FreeModel rotates to the next configured key after quota or rate-limit response', async () => {
  const authHeaders = [];
  const { call, token, srv } = await mk({ geminiKey: null, authEnv: {
    FREEMODEL_API_KEY: 'test-key-one',
    FREEMODEL_API_KEY_2: 'test-key-two',
    FREEMODEL_API_KEY_3: 'test-key-three',
  }, fetchImpl: async (_u, o) => {
    authHeaders.push(o.headers.authorization);
    if (authHeaders.length === 1) return { ok: false, status: 429 };
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'rotated ok' } }] }) };
  } });
  const r = await call('POST', '/api/ai/ask', { question: 'مرحبا' }, token);
  assert.equal(r.status, 200);
  assert.equal(r.body.answer, 'rotated ok');
  // The round-robin cursor is module-level, so the first key depends on earlier tests.
  // What matters: the first request uses a configured key and the retry moves to the next one.
  const keys = ['Bearer test-key-one', 'Bearer test-key-two', 'Bearer test-key-three'];
  const first = keys.indexOf(authHeaders[0]);
  assert.notEqual(first, -1);
  assert.deepEqual(authHeaders, [keys[first], keys[(first + 1) % keys.length]]);
  srv.closeAllConnections?.(); srv.close();
});

test('support AI uses only FreeModel key three, replies in ticket, and escalates to admins when unsure', async () => {
  let modelCalls = 0;
  const { call, token, srv, db } = await mk({
    geminiKey: null,
    authEnv: { FREEMODEL_API_KEY: 'not-for-support-one', FREEMODEL_API_KEY_2: 'not-for-support-two', FREEMODEL_API_KEY_3: 'support-key-three' },
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://freemodel.in/v1/chat/completions');
      assert.equal(options.headers.authorization, 'Bearer support-key-three');
      modelCalls += 1;
      const content = modelCalls === 1
        ? JSON.stringify({ reply: 'جرّب تحديث الصفحة ثم سجّل الدخول مجدداً.', escalate: false, reason: '' })
        : JSON.stringify({ reply: 'سأحوّل المشكلة إلى الإدارة.', escalate: true, reason: 'needs_staff_review' });
      return { ok: true, json: async () => ({ choices: [{ message: { content } }] }) };
    },
  });
  try {
    await ensureAdmin(db, { username: 'supportboss', email: 'supportboss@t.example', password: 'Sup3rSecret!pw' }, 4);
    const adminToken = (await call('POST', '/api/auth/login', { username: 'supportboss', email: 'supportboss@t.example', password: 'Sup3rSecret!pw' })).body.token;
    const createTicket = async (id, message) => call('POST', '/api/shared/satool_tickets/ops', { add: [{
      id, subject: 'مشكلة تقنية', message, status: 'open', userId: 1, username: 'asker',
      displayName: 'Asker', createdAt: new Date().toISOString(),
    }] }, token);
    // Support AI runs automatically when a ticket is created (fire-and-forget), so wait for it to settle.
    const settle = async (check) => { for (let i = 0; i < 100; i += 1) { if (await check()) return; await new Promise((r) => setTimeout(r, 20)); } assert.fail('support AI did not settle'); };
    const ticketRow = async (id) => (await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_tickets', String(id)])).rows[0];
    const repliesFor = async (id) => (await db.query('SELECT data FROM shared_items WHERE key = $1', ['satool_ticket_replies'])).rows
      .map((r) => JSON.parse(r.data)).filter((r) => String(r.ticketId) === String(id));

    assert.equal((await createTicket(88101, 'الصفحة لا تفتح')).status, 200);
    await settle(async () => (await repliesFor(88101)).some((r) => r.isAi));
    const normal = await call('POST', '/api/support/tickets/88101/assistant', {}, token);
    assert.equal(normal.status, 200);
    assert.equal(normal.body.escalated, false);
    assert.equal(normal.body.reply.isAi, true);
    assert.match(normal.body.reply.content, /تحديث الصفحة/);
    assert.equal(JSON.parse((await ticketRow(88101)).data).aiEscalated, undefined);

    assert.equal((await createTicket(88102, 'لا أستطيع الوصول إلى حسابي')).status, 200);
    await settle(async () => JSON.parse((await ticketRow(88102)).data).aiEscalated === true);
    const stored = JSON.parse((await ticketRow(88102)).data);
    assert.equal(stored.status, 'in_progress');
    assert.equal(stored.aiEscalationReason, 'needs_staff_review');
    // A later manual call on an already-escalated ticket is a no-op, not a second model call.
    const again = await call('POST', '/api/support/tickets/88102/assistant', {}, token);
    assert.equal(again.status, 200);
    assert.equal(again.body.skipped, true);
    assert.equal(modelCalls, 2);
    const adminNotices = (await call('GET', '/api/notifications', null, adminToken)).body.items;
    assert.ok(adminNotices.some((n) => n.link === '/support/88102' && n.title.includes('تحتاج تدخّل الإدارة')));
  } finally {
    srv.closeAllConnections?.(); srv.close();
  }
});

test('files: private per user, validated, quota by plan', async () => {
  const { call, token, srv } = await mk({ geminiKey: null, authEnv: {} });
  const other = (await call('POST', '/api/auth/register', { username: 'other1', email: `${'other1'}@t.example`, password: 'Passw0rd!long' })).body.token;
  const c = await call('POST', '/api/files', { name: 'a/b:c.txt', type: 'weird', content: 'hi' }, token);
  assert.equal(c.status, 201); assert.equal(c.body.file.name, 'a_b_c.txt'); assert.equal(c.body.file.type, 'text');
  const id = c.body.file.id;
  assert.equal((await call('GET', `/api/files/${id}`, null, other)).status, 404);
  assert.equal((await call('PUT', `/api/files/${id}`, { name: 'x', content: 'hack' }, other)).status, 404);
  await call('DELETE', `/api/files/${id}`, null, other);
  assert.equal((await call('GET', `/api/files/${id}`, null, token)).body.file.content, 'hi');
  assert.equal((await call('POST', '/api/files', { name: 'big', content: 'x'.repeat(200001) }, token)).status, 400);
  assert.equal((await call('POST', '/api/files', { name: '', content: '' }, token)).status, 400);
  for (let i = 0; i < 14; i++) await call('POST', '/api/files', { name: `f${i}`, content: '' }, token);
  assert.equal((await call('POST', '/api/files', { name: 'over', content: '' }, token)).status, 403); // free plan: 15
  const l = await call('GET', '/api/files', null, token);
  assert.equal(l.body.files.length, 15); assert.equal(l.body.files[0].content, undefined);
  srv.closeAllConnections?.(); srv.close();
});

test('AI site knowledge refreshes published lessons, public cases and public tools without exposing private tools', async () => {
  let system = '';
  const { call, token, srv, db } = await mk({
    geminiKey: null,
    authEnv: { ANTHROPIC_API_KEY: 'knowledge-test-key' },
    fetchImpl: async (_url, options) => {
      system = JSON.parse(options.body).system;
      return { ok: true, json: async () => ({ content: [{ text: 'تم' }] }) };
    },
  });
  try {
    await db.query('INSERT INTO learn_tracks (id, sort, published, data) VALUES ($1, $2, $3, $4)', ['ai-test-track', 1, 1, JSON.stringify({ title: 'مسار الذكاء الاصطناعي', category: 'ذكاء اصطناعي', level: 'beginner', description: 'مسار تعليمي تجريبي', goals: ['فهم المفاهيم الأساسية'] })]);
    await db.query('INSERT INTO learn_lessons (id, track_id, published, data) VALUES ($1, $2, $3, $4)', ['ai-test-lesson', 'ai-test-track', 1, JSON.stringify({ title: 'مقدمة اختبارية في تعلم الآلة', intro: 'شرح تمهيدي مختصر لمفاهيم تعلم الآلة واستخداماتها التعليمية.', goals: ['التعرف على المفاهيم'] , summary: ['تعلم الآلة يستخلص الأنماط من البيانات'] })]);
    await db.query("INSERT INTO bounty_cases (id, kind, level, difficulty, tier, status, title, summary) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
      ['ai-test-case', 'story', 'مبتدئ', 1, 'free', 'published', 'حالة اختبارية آمنة', 'ملخص عام فقط']);
    await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$4,$5)',
      ['satool_user_tools', 'ai-public-tool', 1, 1, JSON.stringify({ name: 'أداة عامة اختبارية', category: 'تعليمي', price: 5, isPublic: true })]);
    await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$4,$5)',
      ['satool_user_tools', 'ai-private-tool', 1, 1, JSON.stringify({ name: 'أداة خاصة سرية', category: 'خاص', price: 1, isPublic: false })]);
    const response = await call('POST', '/api/ai/ask', { question: 'ما المحتوى المتاح؟' }, token);
    assert.equal(response.status, 200);
    assert.match(system, /مقدمة اختبارية في تعلم الآلة/);
    assert.match(system, /مسار تعليمي تجريبي/);
    assert.match(system, /شرح تمهيدي مختصر/);
    assert.match(system, /تعلم الآلة يستخلص الأنماط/);
    assert.match(system, /حالة اختبارية آمنة/);
    assert.match(system, /أداة عامة اختبارية/);
    assert.doesNotMatch(system, /أداة خاصة سرية/);
    assert.match(system, /لا تكشف مفاتيح إجابات الحالات/);
  } finally {
    srv.closeAllConnections?.(); srv.close();
  }
});

test('AI uploads are private, persistent in the account store, and owner-deletable', async () => {
  const { call, token, srv } = await mk({ geminiKey: null, authEnv: {} });
  try {
    const other = (await call('POST', '/api/auth/register', { username: 'otheruser', email: 'otheruser@t.example', password: 'Passw0rd!long' })).body.token;
    const imageData = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const image = await call('POST', '/api/ai/uploads', { name: 'screen.png', mime: 'image/png', data: imageData, kind: 'image' }, token);
    assert.equal(image.status, 201);
    assert.equal(image.body.upload.kind, 'image');
    const list = await call('GET', '/api/ai/uploads', null, token);
    assert.equal(list.body.uploads.length, 1);
    assert.equal(list.body.uploads[0].name, 'screen.png');
    assert.equal((await call('GET', '/api/ai/uploads', null, other)).body.uploads.length, 0);
    assert.equal((await call('POST', '/api/ai/ask', { question: 'اشرح الصورة', attachmentId: image.body.upload.id }, other)).status, 404);
    const source = await call('POST', '/api/ai/uploads', { name: 'audit.py', mime: 'text/x-python', data: Buffer.from('print("hello")').toString('base64'), kind: 'tool' }, token);
    assert.equal(source.status, 201);
    assert.equal(source.body.upload.kind, 'tool');
    assert.equal((await call('POST', '/api/ai/ask', { question: 'راجع الكود', attachmentId: source.body.upload.id }, token)).status, 503);
    await call('DELETE', '/api/ai/uploads/' + image.body.upload.id, null, token);
    assert.equal((await call('GET', '/api/ai/uploads', null, token)).body.uploads.length, 1);
    await call('DELETE', '/api/ai/uploads/' + source.body.upload.id, null, token);
    assert.equal((await call('GET', '/api/ai/uploads', null, token)).body.uploads.length, 0);
    assert.equal((await call('POST', '/api/ai/uploads', { name: 'fake.png', mime: 'image/png', data: Buffer.from('not an image').toString('base64'), kind: 'image' }, token)).status, 415);
  } finally {
    srv.closeAllConnections?.(); srv.close();
  }
});

test('staff AI questions use a separate 500-per-Dubai-day allowance', async () => {
  const { call, srv, db } = await mk({ geminiKey: null, authEnv: {} });
  try {
    await ensureAdmin(db, { username: 'staffboss', email: 'staffboss@t.example', password: 'Sup3rSecret!pw' }, 4);
    const adminToken = (await call('POST', '/api/auth/login', { username: 'staffboss', password: 'Sup3rSecret!pw' })).body.token;
    const day = new Date(Date.now() + 4 * 3600_000).toISOString().slice(0, 10);
    await db.query('INSERT INTO user_kv (user_id, key, value, updated_at) SELECT id, $1, $2, $3 FROM users WHERE username_lower = $4', ['ai_staff_questions:' + day, '500', new Date().toISOString(), 'staffboss']);
    assert.equal((await call('PUT', '/api/data/ai_staff_questions:' + day, { value: '0' }, adminToken)).status, 400);
    assert.equal((await call('DELETE', '/api/data/ai_staff_questions:' + day, null, adminToken)).status, 400);
    const blocked = await call('POST', '/api/ai/ask', { question: 'مرحبا' }, adminToken);
    assert.equal(blocked.status, 403);
    assert.equal(blocked.body.error, 'limit_reached');
    assert.equal(blocked.body.limit, 500);
    assert.equal((await call('POST', '/api/staff/assistant', { question: 'رتب مهامي' }, adminToken)).status, 403);
  } finally {
    srv.closeAllConnections?.(); srv.close();
  }
});

test('Gemini uses a current model fallback and reads saved images and PDF files', async () => {
  const seen = [];
  const { call, token, srv } = await mk({
    geminiKey: null,
    authEnv: { AI_PROVIDER: 'gemini', AI_MODEL: 'gemini-unavailable-test', GEMINI_API_KEY: 'test-gemini-key' },
    fetchImpl: async (url, options) => {
      const body = JSON.parse(options.body);
      seen.push({ url, body });
      if (url.includes('gemini-unavailable-test')) return { ok: false, status: 404 };
      return { ok: true, json: async () => ({
        candidates: [{ content: { parts: [{ text: 'I can read the attachment.' }] } }],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 8 },
      }) };
    },
  });
  try {
    const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
    const pdfUpload = await call('POST', '/api/ai/uploads', {
      name: 'notes.pdf', mime: 'application/pdf', data: pdfBytes.toString('base64'), kind: 'file',
    }, token);
    assert.equal(pdfUpload.status, 201);
    assert.equal(pdfUpload.body.upload.mime, 'application/pdf');
    const pdfAnswer = await call('POST', '/api/ai/ask', {
      question: 'Summarize this PDF in English.', attachmentId: pdfUpload.body.upload.id,
    }, token);
    assert.equal(pdfAnswer.status, 200);
    assert.equal(pdfAnswer.body.answer, 'I can read the attachment.');
    const pdfRequest = seen.find((x) => x.url.includes('gemini-3.8-flash'));
    assert.ok(pdfRequest);
    assert.equal(pdfRequest.body.contents[0].parts[1].inlineData.mimeType, 'application/pdf');
    assert.match(pdfRequest.body.contents[0].parts[0].text, /Summarize this PDF/);
    assert.match(pdfRequest.body.systemInstruction.parts[0].text, /أجب باللغة نفسها/);

    const imageData = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const imageUpload = await call('POST', '/api/ai/uploads', {
      name: 'screen.png', mime: 'image/png', data: imageData, kind: 'image',
    }, token);
    assert.equal(imageUpload.status, 201);
    const imageAnswer = await call('POST', '/api/ai/ask', {
      question: 'Describe this image.', attachmentId: imageUpload.body.upload.id,
    }, token);
    assert.equal(imageAnswer.status, 200);
    const imageRequest = seen.filter((x) => x.url.includes('gemini-3.8-flash')).at(-1);
    assert.equal(imageRequest.body.contents[0].parts[1].inlineData.mimeType, 'image/png');
  } finally {
    srv.closeAllConnections?.(); srv.close();
  }
});


test('FreeModel receives uploaded images through its native vision input without switching providers', async () => {
  const seen = [];
  const { call, token, srv } = await mk({
    authEnv: { AI_PROVIDER: 'freemodel', FREEMODEL_API_KEY: 'fm_test_key' },
    fetchImpl: async (url, options) => {
      const body = JSON.parse(options.body);
      seen.push({ url, body });
      return { ok: true, json: async () => ({
        choices: [{ message: { content: 'The image shows a software logo and name.' } }],
        usage: { prompt_tokens: 20, completion_tokens: 12 },
      }) };
    },
  });
  try {
    const imageData = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const upload = await call('POST', '/api/ai/uploads', {
      name: 'software-logo.png', mime: 'image/png', data: imageData, kind: 'image',
    }, token);
    assert.equal(upload.status, 201);
    const answer = await call('POST', '/api/ai/ask', {
      question: 'Describe this logo.', attachmentId: upload.body.upload.id,
    }, token);
    assert.equal(answer.status, 200);
    assert.equal(answer.body.provider, 'freemodel');
    assert.equal(answer.body.answer, 'The image shows a software logo and name.');
    assert.equal(seen.length, 1);
    assert.equal(seen[0].url, 'https://freemodel.in/v1/chat/completions');
    const parts = seen[0].body.messages.at(-1).content;
    assert.equal(parts[1].type, 'image_url');
    assert.match(parts[1].image_url.url, /^data:image\/png;base64,/);
  } finally {
    srv.closeAllConnections?.(); srv.close();
  }
});
