import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { codeAt } from '../totp.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1').replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT').replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return { async query(sql, params = []) { const q = tr(sql); const st = s.prepare(q); if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) }; st.run(...params); return { rows: [] }; } };
}


const mk = async () => {
  const db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000 });
  const srv = await new Promise((r) => { const x = app.listen(0, () => r(x)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const call = async (method, path, body, token) => { const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
  const boss = (await call('POST', '/api/auth/login', { username: 'boss', email: `${'boss'}@t.example`, password: 'Sup3rSecret!pw' })).body.token;
  const reg = async (u) => (await call('POST', '/api/auth/register', { username: u, email: `${u}@t.example`, password: 'Passw0rd!long' })).body;
  return { call, boss, reg, db, close: () => { srv.closeAllConnections?.(); srv.close(); } };
};


const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

test('private chats: only the two people, unread counter, read marker, staff cannot peek', async () => {
  const { call, boss, reg, close } = await mk();
  const a = await reg('alice_x'), b = await reg('bobby_y'), c = await reg('carol_z');
  const ch = (await call('GET', `/api/chat/dm-with/${b.user.id}`, null, a.token)).body.channel;
  assert.equal(ch, `dm:${a.user.id}-${b.user.id}`);
  assert.equal((await call('GET', `/api/chat/dm-with/${a.user.id}`, null, a.token)).status, 400);
  assert.equal((await call('POST', `/api/chat/${ch}`, { content: 'hi bobby' }, a.token)).status, 201);
  assert.equal((await call('POST', `/api/chat/${ch}`, { content: 'sneaky' }, c.token)).status, 404);
  assert.equal((await call('GET', `/api/chat/${ch}`, null, c.token)).status, 404);
  assert.equal((await call('GET', `/api/chat/${ch}`, null, boss)).status, 404);
  const list = (await call('GET', '/api/chat/dms', null, b.token)).body;
  assert.equal(list.items.length, 1); assert.equal(list.items[0].unread, 1); assert.equal(list.unread, 1);
  assert.equal(list.items[0].user.id, a.user.id);
  assert.equal((await call('GET', '/api/chat/dms', null, a.token)).body.unread, 0); // own message is not unread
  await call('POST', `/api/chat/read/${ch}`, {}, b.token);
  assert.equal((await call('GET', '/api/chat/dms', null, b.token)).body.unread, 0);
  assert.equal((await call('GET', '/api/chat/dms', null, c.token)).body.items.length, 0);
  const adminView = (await call('GET', '/api/admin/chat/messages', null, boss)).body.messages;
  assert.ok(!adminView.some((m) => m.channelId.startsWith('dm:')));
  close();
});

test('chat attachments: images and files, type limits, download only for people in the channel', async () => {
  const { call, boss, reg, close } = await mk();
  const a = await reg('alice_x'), b = await reg('bobby_y'), c = await reg('carol_z');
  const ch = `dm:${a.user.id}-${b.user.id}`;
  const sent = await call('POST', `/api/chat/${ch}`, { attachment: { name: 'p.png', mime: 'image/png', data: png.toString('base64') } }, a.token);
  assert.equal(sent.status, 201);
  assert.equal(sent.body.message.kind, 'image'); assert.equal(sent.body.message.attachment.mime, 'image/png');
  const f = await call('POST', '/api/chat/general', { content: 'notes', attachment: { name: 'n.txt', mime: 'text/plain', data: Buffer.from('hello').toString('base64') } }, a.token);
  assert.equal(f.body.message.kind, 'file');
  assert.equal((await call('POST', '/api/chat/general', { attachment: { name: 'run.exe', mime: 'x/y', data: 'AAAA' } }, a.token)).status, 400);
  assert.equal((await call('POST', '/api/chat/general', { attachment: { name: 'big.png', mime: 'image/png', data: Buffer.alloc(650 * 1024).toString('base64') } }, a.token)).status, 413);
  const dl = async (id, token) => { const r = await call('GET', `/api/chat/attachment/${id}`, null, token); return r.status; };
  assert.equal(await dl(sent.body.message.attachment.id, b.token), 200);
  assert.equal(await dl(sent.body.message.attachment.id, c.token), 404);
  assert.equal(await dl(sent.body.message.attachment.id, boss), 404);
  const images = (await call('GET', '/api/chat/general?type=image', null, a.token)).body.messages;
  assert.equal(images.length, 0);
  const files = (await call('GET', '/api/chat/general?type=file', null, a.token)).body.messages;
  assert.equal(files.length, 1); assert.equal(files[0].attachment.name, 'n.txt');
  close();
});

test('chat: pin, search, links tab, stats, edit only text, react needs access', async () => {
  const { call, boss, reg, close } = await mk();
  const a = await reg('alice_x'), b = await reg('bobby_y');
  const m1 = (await call('POST', '/api/chat/general', { content: 'Welcome to SaTool' }, boss)).body.message;
  await call('POST', '/api/chat/general', { content: 'docs at https://example.com/x' }, a.token);
  await call('POST', '/api/chat/general', { content: '100% sure_thing' }, a.token);
  assert.equal((await call('POST', `/api/chat/messages/${m1.id}/pin`, {}, a.token)).status, 403);
  assert.equal((await call('POST', `/api/chat/messages/${m1.id}/pin`, {}, boss)).body.pinned, true);
  const list = (await call('GET', '/api/chat/general', null, b.token)).body;
  assert.equal(list.pinned.length, 1); assert.equal(list.pinned[0].id, m1.id);
  assert.equal((await call('POST', `/api/chat/messages/${m1.id}/pin`, {}, boss)).body.pinned, false);
  assert.equal((await call('GET', '/api/chat/general?q=welcome', null, b.token)).body.messages.length, 1);
  assert.equal((await call('GET', '/api/chat/general?q=%25', null, b.token)).body.messages.length, 1); // literal %, not wildcard
  assert.equal((await call('GET', '/api/chat/general?type=link', null, b.token)).body.messages.length, 1);
  const st = (await call('GET', '/api/chat/stats', null, b.token)).body;
  assert.equal(st.messages, 3); assert.equal(st.members, 3); assert.ok(st.activeDays >= 1); assert.ok(st.online >= 1);
  const img = (await call('POST', '/api/chat/general', { attachment: { name: 'p.png', mime: 'image/png', data: png.toString('base64') } }, a.token)).body.message;
  assert.equal((await call('PATCH', `/api/chat/messages/${img.id}`, { content: 'x' }, a.token)).status, 400);
  assert.equal((await call('POST', '/api/chat/messages/' + m1.id + '/react', { emoji: '👍' }, b.token)).status, 200);
  close();
});
