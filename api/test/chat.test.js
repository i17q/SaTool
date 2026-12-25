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
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', bcryptRounds: 4, registerLimitPerHour: 1000, authEnv: {}, geminiKey: null });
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
  // the other person gets one bell entry, updated while messages stay unread
  await call('POST', `/api/chat/${ch}`, { content: 'second' }, a.token);
  await call('POST', `/api/chat/${ch}`, { content: 'third' }, a.token);
  const bell = (await call('GET', '/api/notifications', null, b.token)).body.items.filter((n) => n.link === `/chat?dm=${a.user.id}`);
  assert.equal(bell.length, 1); assert.equal(bell[0].body, '3 رسائل جديدة');
  assert.equal((await call('GET', '/api/notifications', null, a.token)).body.items.filter((n) => n.link.startsWith('/chat?dm=')).length, 0);
  assert.equal((await call('POST', `/api/chat/${ch}`, { content: 'sneaky' }, c.token)).status, 404);
  assert.equal((await call('GET', `/api/chat/${ch}`, null, c.token)).status, 404);
  assert.equal((await call('GET', `/api/chat/${ch}`, null, boss)).status, 404);
  const list = (await call('GET', '/api/chat/dms', null, b.token)).body;
  assert.equal(list.items.length, 1); assert.equal(list.items[0].unread, 3); assert.equal(list.unread, 3);
  assert.equal(list.items[0].user.id, a.user.id);
  assert.equal((await call('GET', '/api/chat/dms', null, a.token)).body.unread, 0); // own message is not unread
  await Promise.all(Array.from({ length: 8 }, () => call('POST', `/api/chat/read/${ch}`, {}, b.token)));
  assert.equal((await call('GET', '/api/chat/dms', null, b.token)).body.unread, 0);
  assert.equal((await call('GET', '/api/chat/dms', null, c.token)).body.items.length, 0);
  const adminView = (await call('GET', '/api/admin/chat/messages', null, boss)).body.messages;
  assert.ok(!adminView.some((m) => m.channelId.startsWith('dm:')));
  close();
});

test('chat mentions notify Unicode usernames and @SaTool replies in the channel', async () => {
  const { call, reg, close } = await mk();
  try {
    const sender = await reg('mention_sender');
    const arabic = (await call('POST', '/api/auth/register', {
      username: 'طالب_عربي', email: 'arabic-mention@t.example', password: 'Passw0rd!long',
    })).body;
    const posted = await call('POST', '/api/chat/general', { content: '@طالب_عربي هل يمكنك المساعدة؟' }, sender.token);
    assert.equal(posted.status, 201);
    const notices = (await call('GET', '/api/notifications', null, arabic.token)).body.items;
    assert.ok(notices.some((n) => n.title === 'تم ذكرك في الدردشة'));
    const botPost = await call('POST', '/api/chat/general', { content: '@SaTool كيف أبدأ؟' }, sender.token);
    assert.equal(botPost.status, 201);
    const messages = (await call('GET', '/api/chat/general', null, sender.token)).body.messages;
    assert.ok(messages.some((m) => m.userName === 'مساعد SaTool' && m.replyTo));
  } finally { close(); }
});

test('mentions inside private DMs never notify or expose content to third parties', async () => {
  const { call, reg, close } = await mk();
  try {
    const a = await reg('dm_sender'), b = await reg('dm_receiver'), c = await reg('dm_outsider');
    const channel = 'dm:' + Math.min(a.user.id, b.user.id) + '-' + Math.max(a.user.id, b.user.id);
    assert.equal((await call('POST', '/api/chat/' + channel, { content: '@dm_outsider this is private' }, a.token)).status, 201);
    const outsiderNotices = (await call('GET', '/api/notifications', null, c.token)).body.items;
    assert.ok(!outsiderNotices.some((n) => n.title === 'تم ذكرك في الدردشة'));
    const recipientNotices = (await call('GET', '/api/notifications', null, b.token)).body.items;
    assert.ok(recipientNotices.some((n) => n.title.includes('رسالة من dm_sender')));
  } finally { close(); }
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

test('reports reach the admin queue; admin handles them; every admin change is logged', async () => {
  const { call, boss, reg, close } = await mk();
  const a = await reg('author_aa'), b = await reg('reader_bb');
  const bad = (await call('POST', '/api/chat/general', { content: 'something rude' }, a.token)).body.message;
  assert.equal((await call('POST', `/api/chat/messages/${bad.id}/report`, { reason: 'rude' })).status, 401);
  assert.equal((await call('POST', `/api/chat/messages/${bad.id}/report`, { reason: 'self' }, a.token)).status, 400);
  assert.equal((await call('POST', `/api/chat/messages/${bad.id}/report`, { reason: 'rude' }, b.token)).status, 201);
  assert.equal((await call('POST', `/api/chat/messages/${bad.id}/report`, { reason: 'again' }, b.token)).body.error, 'already_reported');
  assert.equal((await call('POST', '/api/admin/chat/reports/1', { action: 'delete' }, b.token)).status, 403);
  const q = (await call('GET', '/api/admin/chat/reports', null, boss)).body.items;
  assert.equal(q.length, 1); assert.equal(q[0].reportedName, 'author_aa'); assert.equal(q[0].snippet, 'something rude');
  assert.ok((await call('GET', '/api/notifications', null, boss)).body.items.some((n) => n.title.includes('بلاغ')));
  assert.equal((await call('POST', `/api/admin/chat/reports/${q[0].id}`, { action: 'nuke' }, boss)).status, 400);
  assert.equal((await call('POST', `/api/admin/chat/reports/${q[0].id}`, { action: 'mute' }, boss)).status, 200);
  assert.equal((await call('POST', '/api/chat/general', { content: 'hello' }, a.token)).status, 403); // muted
  assert.ok(!(await call('GET', '/api/chat/general', null, b.token)).body.messages.some((m) => m.id === bad.id)); // message removed
  assert.equal((await call('GET', '/api/admin/chat/reports', null, boss)).body.items.length, 0);
  assert.equal((await call('GET', '/api/admin/chat/reports?status=closed', null, boss)).body.items.length, 1);
  // the log has what the admin did, never secrets
  await call('PUT', '/api/admin/maintenance', { enabled: false, links: { discord: 'https://discord.com/x' } }, boss);
  assert.equal((await call('GET', '/api/admin/audit', null, b.token)).status, 403);
  await new Promise((r) => setTimeout(r, 100));
  const log = (await call('GET', '/api/admin/audit', null, boss)).body.items;
  assert.ok(log.some((l) => l.path === '/api/admin/chat/reports/1' || l.path.startsWith('/api/admin/chat/reports/')));
  assert.ok(log.some((l) => l.path === '/api/admin/maintenance' && l.method === 'PUT'));
  assert.ok(!log.some((l) => /Sup3rSecret/.test(l.detail)));
  assert.ok(!log.some((l) => l.method === 'GET'));
  close();
});


test('support tickets are private on the server; staff replies and status changes notify the owner', async () => {
  const { call, boss, reg, db, close } = await mk();
  // Support AI also posts automatic replies (isAi) when a ticket or owner reply is created; count only human replies here.
  const human = (items) => items.filter((r) => !r.isAi);
  const owner = await reg('ticket_owner');
  const other = await reg('ticket_other');
  const adminId = (await db.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1")).rows[0].id;
  const ticket = {
    id: 177001, subject: 'Cannot open lesson', message: 'The lesson page does not load.',
    status: 'open', userId: owner.user.id, username: owner.user.username,
    displayName: owner.user.displayName, createdAt: new Date().toISOString(),
  };

  assert.equal((await call('POST', '/api/shared/satool_tickets/ops', { add: [ticket] }, owner.token)).status, 200);
  assert.equal((await call('GET', '/api/shared/satool_tickets', null, owner.token)).body.items.length, 1);
  assert.equal((await call('GET', '/api/shared/satool_tickets', null, other.token)).body.items.length, 0);
  assert.equal((await call('GET', '/api/shared/satool_tickets', null, boss)).body.items.length, 1);

  const forgedReply = {
    id: 177002, ticketId: ticket.id, userId: other.user.id, username: other.user.username,
    displayName: other.user.displayName, content: 'I should not be able to reply here.',
    isAdmin: false, createdAt: new Date().toISOString(),
  };
  await call('POST', '/api/shared/satool_ticket_replies/ops', { add: [forgedReply] }, other.token);
  assert.equal(human((await call('GET', '/api/shared/satool_ticket_replies', null, other.token)).body.items).length, 0);

  const ownerReply = {
    id: 177003, ticketId: ticket.id, userId: owner.user.id, username: owner.user.username,
    displayName: owner.user.displayName, content: 'I have attached the error details.',
    isAdmin: false, createdAt: new Date().toISOString(),
  };
  assert.equal((await call('POST', '/api/shared/satool_ticket_replies/ops', { add: [ownerReply] }, owner.token)).status, 200);
  assert.equal(human((await call('GET', '/api/shared/satool_ticket_replies', null, owner.token)).body.items).length, 1);
  assert.equal(human((await call('GET', '/api/shared/satool_ticket_replies', null, other.token)).body.items).length, 0);

  // The automatic support reply already moved this ticket to in_progress, so use a different status to test the status-change notice.
  const changed = { ...ticket, status: 'closed' };
  assert.equal((await call('POST', '/api/shared/satool_tickets/ops', { update: [changed] }, boss)).status, 200);
  const staffReply = {
    id: 177004, ticketId: ticket.id, userId: adminId, username: 'boss',
    displayName: 'Support Team', content: 'We are checking this issue.',
    isAdmin: true, createdAt: new Date().toISOString(),
  };
  assert.equal((await call('POST', '/api/shared/satool_ticket_replies/ops', { add: [staffReply] }, boss)).status, 200);

  const ownerReplies = (await call('GET', '/api/shared/satool_ticket_replies', null, owner.token)).body.items;
  assert.equal(human(ownerReplies).length, 2);
  assert.ok(ownerReplies.some((r) => r.isAdmin && r.content === staffReply.content));
  assert.equal(human((await call('GET', '/api/shared/satool_ticket_replies', null, other.token)).body.items).length, 0);
  const notices = (await call('GET', '/api/notifications', null, owner.token)).body.items;
  assert.ok(notices.some((n) => n.link === `/support/${ticket.id}` && n.title.includes('تحديث')));
  assert.ok(notices.some((n) => n.link === `/support/${ticket.id}` && n.title.includes('رد')));
  close();
});


test('chat link filter blocks arbitrary TLDs, IP addresses and common obfuscation', async () => {
  const { call, reg, close } = await mk();
  try {
    const user = await reg('link_guard');
    for (const content of [
      'visit example.xyz',
      'open https://example.ai/path',
      'try www.short.link',
      'server 192.0.2.10:8080',
      'ftp://files.example.dev/data',
      'example [dot] xyz',
      'example[.]xyz',
      'hxxps://example.com/path',
      'example dot xyz',
      'مثال.شبكة',
    ]) {
      const result = await call('POST', '/api/chat/general', { content }, user.token);
      assert.equal(result.status, 400, content);
      assert.equal(result.body.error, 'links_not_allowed', content);
    }
    const plain = await call('POST', '/api/chat/general', { content: 'نتعلم البرمجة خطوة بخطوة' }, user.token);
    assert.equal(plain.status, 201);
    assert.equal((await call('PATCH', `/api/chat/messages/${plain.body.message.id}`, { content: 'example.xyz' }, user.token)).status, 400);
    assert.equal((await call('PATCH', `/api/chat/messages/${plain.body.message.id}`, { content: 'example dot xyz' }, user.token)).status, 400);
  } finally { close(); }
});
