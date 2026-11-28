import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp, ensureAdmin } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql.replace(/\$(\d+)/g, '?$1')
    .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return {
    async query(sql, params = []) {
      const q = tr(sql); const st = s.prepare(q);
      if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) };
      st.run(...params); return { rows: [] };
    },
  };
}

let base, server, db, boss, a, b;
before(async () => {
  db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);
  await ensureAdmin(db, { username: 'boss', password: 'Sup3rSecret!pw' }, 4);
  const app = createApp({ db, jwtSecret: 'test-secret-test-secret', allowedOrigins: [], bcryptRounds: 4 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
  boss = (await call('POST', '/api/auth/login', { username: 'boss', password: 'Sup3rSecret!pw' })).body;
  a = (await call('POST', '/api/auth/register', { username: 'amal', password: 'longenough1' })).body;
  b = (await call('POST', '/api/auth/register', { username: 'basil', password: 'longenough2' })).body;
});
test.after(() => server.close());

async function call(method, path, body, token) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
const me = async (t) => (await call('GET', '/api/auth/me', null, t.token)).body.user.points;

test('daily reward: once per day, streak grows, server picks the amount', async () => {
  const r1 = await call('POST', '/api/claims/daily', { reward: 99999 }, a.token);
  assert.equal(r1.body.reward, 50);
  assert.equal(r1.body.points, 150);
  assert.equal((await call('POST', '/api/claims/daily', {}, a.token)).status, 409);
  // pretend the last claim was yesterday with a 3-day streak
  const y = new Date(Date.now() + 4 * 3600_000 - 86_400_000).toISOString().slice(0, 10);
  await db.query('UPDATE claims SET day = $1, streak = 3 WHERE user_id = $2 AND kind = $3', [y, a.user.id, 'daily']);
  const r2 = await call('POST', '/api/claims/daily', {}, a.token);
  assert.equal(r2.body.reward, 80);
  assert.equal(r2.body.streak, 4);
  // a broken streak restarts
  await db.query('UPDATE claims SET day = $1 WHERE user_id = $2 AND kind = $3', ['2020-01-01', a.user.id, 'daily']);
  assert.equal((await call('POST', '/api/claims/daily', {}, a.token)).body.reward, 50);
  const c = await call('GET', '/api/claims', null, a.token);
  assert.equal(c.body.claims.daily.claimedToday, true);
});

test('quiz reward: once per day and capped', async () => {
  assert.equal((await call('POST', '/api/claims/quiz', { score: -5 }, b.token)).status, 400);
  const r = await call('POST', '/api/claims/quiz', { score: 5000 }, b.token);
  assert.equal(r.body.reward, 100);
  assert.equal((await call('POST', '/api/claims/quiz', { score: 10 }, b.token)).status, 409);
});

test('roulette: server draws once per day', async () => {
  const before = await me(b);
  const r = await call('POST', '/api/games/roulette', { prize: 1000 }, b.token);
  assert.equal(r.status, 200);
  assert.ok([0, 5, 10, 20, 30, 50, 100, 200, 500, 1000].includes(r.body.prize));
  assert.equal(await me(b), before + r.body.prize);
  assert.equal((await call('POST', '/api/games/roulette', {}, b.token)).status, 409);
});

test('guess game: secret stays on the server, one win per day', async () => {
  assert.equal((await call('POST', '/api/games/guess', { number: 5 }, a.token)).status, 400); // no game yet
  assert.equal((await call('POST', '/api/games/guess/start', {}, a.token)).status, 200);
  let lo = 1, hi = 100, res;
  for (let i = 0; i < 10; i++) {
    const mid = Math.floor((lo + hi) / 2);
    res = await call('POST', '/api/games/guess', { number: mid }, a.token);
    if (res.body.result === 'won') break;
    if (res.body.result === 'higher') lo = mid + 1; else if (res.body.result === 'lower') hi = mid - 1; else break;
  }
  assert.equal(res.body.result, 'won');
  assert.equal(res.body.reward, Math.max(100 - res.body.attempts * 2, 10));
  assert.equal((await call('POST', '/api/games/guess/start', {}, a.token)).status, 409);
});

test('transfer: 20% fee to treasury, checks balance, no self transfer', async () => {
  const sBefore = await me(a), rBefore = await me(b);
  assert.equal((await call('POST', '/api/points/transfer', { toUserId: a.user.id, amount: 10 }, a.token)).status, 400);
  assert.equal((await call('POST', '/api/points/transfer', { toUserId: b.user.id, amount: 10_000_000 }, a.token)).status, 400);
  assert.equal((await call('POST', '/api/points/transfer', { toUserId: 9999, amount: 10 }, a.token)).status, 404);
  const r = await call('POST', '/api/points/transfer', { toUserId: b.user.id, amount: 50 }, a.token);
  assert.deepEqual([r.body.received, r.body.fee], [40, 10]);
  assert.equal(await me(a), sBefore - 50);
  assert.equal(await me(b), rBefore + 40);
  assert.equal((await call('GET', '/api/admin/treasury', null, boss.token)).body.balance, 10);
  assert.equal((await call('GET', '/api/admin/treasury', null, a.token)).status, 403);
  assert.equal((await call('POST', '/api/points/transfer', { toUserId: b.user.id, amount: 1e6 }, a.token)).status, 400); // insufficient
});

test('plan gifts: sender pays, recipient receives once', async () => {
  const before = await me(a);
  assert.equal((await call('POST', '/api/gifts', { toUsername: 'basil', kind: 'plan', value: 'pro', cost: 1e8 }, a.token)).status, 400);
  const g = await call('POST', '/api/gifts', { toUsername: 'Basil', kind: 'plan', value: 'pro', cost: 20 }, a.token);
  assert.equal(g.status, 200);
  assert.equal(await me(a), before - 20);
  const inbox = await call('GET', '/api/gifts/inbox', null, b.token);
  assert.deepEqual(inbox.body.gifts.map((x) => [x.kind, x.value]), [['plan', 'pro']]);
  assert.equal((await call('GET', '/api/gifts/inbox', null, a.token)).body.gifts.length, 0);
  await call('POST', `/api/gifts/${inbox.body.gifts[0].id}/ack`, {}, a.token); // wrong user: no effect
  assert.equal((await call('GET', '/api/gifts/inbox', null, b.token)).body.gifts.length, 1);
  await call('POST', `/api/gifts/${inbox.body.gifts[0].id}/ack`, {}, b.token);
  assert.equal((await call('GET', '/api/gifts/inbox', null, b.token)).body.gifts.length, 0);
});

test('recharge codes: admin creates, users redeem once, expired and unknown fail', async () => {
  assert.equal((await call('POST', '/api/admin/codes', { code: 'FREE1', points: 500, expiresInHours: 1 }, a.token)).status, 403);
  assert.equal((await call('POST', '/api/admin/codes', { code: 'WELCOME500', points: 500, expiresInHours: 24 }, boss.token)).status, 201);
  assert.equal((await call('POST', '/api/admin/codes', { code: 'welcome500', points: 1, expiresInHours: 24 }, boss.token)).status, 409);
  const before = await me(b);
  const r = await call('POST', '/api/recharge/redeem', { code: ' welcome500 ' }, b.token);
  assert.equal(r.body.added, 500);
  assert.equal(await me(b), before + 500);
  assert.equal((await call('POST', '/api/recharge/redeem', { code: 'WELCOME500' }, a.token)).status, 400);
  assert.equal((await call('POST', '/api/recharge/redeem', { code: 'NOPE123' }, a.token)).status, 400);
  await db.query(`INSERT INTO recharge_codes (code, points, expires_at, created_at) VALUES ('OLD1', 100, '2020-01-01T00:00:00.000Z', '2020-01-01T00:00:00.000Z')`);
  assert.equal((await call('POST', '/api/recharge/redeem', { code: 'OLD1' }, a.token)).status, 400);
  const list = await call('GET', '/api/admin/codes', null, boss.token);
  assert.equal(list.body.codes.find((c) => c.code === 'WELCOME500').used, true);
  assert.equal((await call('DELETE', '/api/admin/codes/welcome500', null, boss.token)).status, 200);
});

test('treasury: admin deposit and withdraw respect balances', async () => {
  await call('POST', '/api/admin/users/' + boss.user.id + '/points', { delta: 100 }, boss.token);
  const d = await call('POST', '/api/admin/treasury', { delta: 60 }, boss.token);
  assert.equal(d.body.balance, 70);
  assert.equal((await call('POST', '/api/admin/treasury', { delta: 1e6 }, boss.token)).status, 400);
  assert.equal((await call('POST', '/api/admin/treasury', { delta: -1000 }, boss.token)).status, 400);
  const w = await call('POST', '/api/admin/treasury', { delta: -70 }, boss.token);
  assert.equal(w.body.balance, 0);
  assert.equal(w.body.points, 110);
});

test('protected keys cannot be forged through the data store', async () => {
  for (const k of ['daily_reward_1', 'satool_roulette_last', 'satool_guess_last', 'satool_quiz_last']) {
    assert.equal((await call('PUT', `/api/data/${k}`, { value: 'x' }, a.token)).status, 400, k);
  }
});

test('one-time rewards pay once per ref and are capped', async () => {
  const before = await me(a);
  assert.equal((await call('POST', '/api/rewards/once', { ref: 'course:1', amount: 501 }, a.token)).status, 400);
  assert.equal((await call('POST', '/api/rewards/once', { ref: 'course:1', amount: 50 }, a.token)).body.points, before + 50);
  assert.equal((await call('POST', '/api/rewards/once', { ref: 'course:1', amount: 50 }, a.token)).status, 409);
  assert.equal((await call('POST', '/api/rewards/once', { ref: 'course:1', amount: 50 }, b.token)).status, 200);
  assert.equal((await call('POST', '/api/gifts/abc/ack', {}, a.token)).status, 400);
});

test('shared lists: chat is public, tickets are private to owner and admin, replies follow the ticket', async () => {
  const ops = (key, body, tok) => call('POST', `/api/shared/${key}/ops`, body, tok);
  assert.equal((await call('GET', '/api/shared/unknown_key', null, a.token)).status, 404);
  // chat: anyone can read; you can only post as yourself; others' messages can't be edited
  await ops('chat_messages', { add: [{ id: 1, userId: a.user.id, text: 'hi' }, { id: 2, userId: b.user.id, text: 'forged' }, { id: 3, userId: 0, text: 'bot' }] }, a.token);
  let chat = (await call('GET', '/api/shared/chat_messages', null, b.token)).body.items;
  assert.deepEqual(chat.map((m) => m.id), [1]);
  await ops('chat_messages', { update: [{ id: 1, userId: b.user.id, text: 'hacked' }], remove: [1] }, b.token);
  chat = (await call('GET', '/api/shared/chat_messages', null, a.token)).body.items;
  assert.equal(chat[0].text, 'hi');
  await ops('chat_messages', { update: [{ id: 1, userId: 999, text: 'edited' }] }, a.token);
  chat = (await call('GET', '/api/shared/chat_messages', null, b.token)).body.items;
  assert.deepEqual([chat[0].text, chat[0].userId], ['edited', a.user.id]);
  // tickets
  await ops('satool_tickets', { add: [{ id: 'T1', userId: a.user.id, title: 'help', status: 'open' }] }, a.token);
  await ops('satool_tickets', { add: [{ id: 'T2', userId: b.user.id, title: 'other', status: 'open' }] }, b.token);
  assert.deepEqual((await call('GET', '/api/shared/satool_tickets', null, a.token)).body.items.map((x) => x.id), ['T1']);
  assert.deepEqual((await call('GET', '/api/shared/satool_tickets', null, boss.token)).body.items.map((x) => x.id), ['T1', 'T2']);
  // users can't change ticket status, admins can
  await ops('satool_tickets', { update: [{ id: 'T1', userId: a.user.id, title: 'help', status: 'closed' }] }, a.token);
  assert.equal((await call('GET', '/api/shared/satool_tickets', null, a.token)).body.items[0].status, 'open');
  await ops('satool_tickets', { update: [{ id: 'T1', title: 'help', status: 'in_progress' }] }, boss.token);
  assert.equal((await call('GET', '/api/shared/satool_tickets', null, a.token)).body.items[0].status, 'in_progress');
  // replies: owner and admin may reply; outsiders may not; owner sees admin replies
  await ops('satool_ticket_replies', { add: [{ id: 11, ticketId: 'T1', userId: boss.user.id, content: 'looking', isAdmin: true }] }, boss.token);
  await ops('satool_ticket_replies', { add: [{ id: 12, ticketId: 'T1', userId: b.user.id, content: 'intruder' }] }, b.token);
  await ops('satool_ticket_replies', { add: [{ id: 13, ticketId: 'T1', userId: a.user.id, content: 'thanks' }] }, a.token);
  assert.deepEqual((await call('GET', '/api/shared/satool_ticket_replies', null, a.token)).body.items.map((x) => x.id), [11, 13]);
  assert.deepEqual((await call('GET', '/api/shared/satool_ticket_replies', null, b.token)).body.items, []);
});
