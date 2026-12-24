import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeEntitlements } from '../entitlements.js';

// A database whose queries take real time (as Postgres does), so parallel requests interleave.
function slowDb() {
  const kv = new Map();
  const wait = () => new Promise((r) => setTimeout(r, 5));
  return {
    kv,
    async query(sql, params = []) {
      await wait();
      if (/^\s*SELECT value FROM user_kv/i.test(sql)) {
        const v = kv.get(`${params[0]}|${params[1]}`);
        return { rows: v === undefined ? [] : [{ value: v }] };
      }
      if (/^\s*INSERT INTO user_kv/i.test(sql)) {
        kv.set(`${params[0]}|${params[1]}`, params[2]);
        return { rows: [] };
      }
      throw new Error(`unexpected sql in race test: ${sql.slice(0, 60)}`);
    },
  };
}

const fakeReq = (userId) => ({ user: { id: userId } });
function fakeRes() {
  const listeners = {};
  return {
    statusCode: 200,
    body: null,
    on(ev, fn) { listeners[ev] = fn; },
    finish() { listeners.finish?.(); },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

test('gate: parallel requests cannot all pass a limit check (only the remaining uses pass)', async () => {
  const db = slowDb();
  const pconfig = { get: async () => ({}) };
  const ent = makeEntitlements({ db, pconfig, getPlanOf: () => async () => ({ plan: 'free', expiresAt: null }) });
  // free plan allows 15 AI questions per day; 20 requests arrive together
  const outcomes = await Promise.all(Array.from({ length: 20 }, async () => {
    const res = fakeRes();
    let passed = false;
    await ent.gate('learning_room.ai_questions')(fakeReq('race-user'), res, () => { passed = true; });
    return { passed, status: res.statusCode };
  }));
  const passed = outcomes.filter((o) => o.passed).length;
  assert.equal(passed, 15, 'exactly the daily limit may pass');
  assert.equal(outcomes.filter((o) => o.status === 403).length, 5);
});
