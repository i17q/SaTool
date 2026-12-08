import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../app.js';
import { SCHEMA } from '../schema.js';

function sqliteDb() {
  const s = new DatabaseSync(':memory:');
  s.exec('PRAGMA foreign_keys = ON');
  const tr = (sql) => sql
    .replace(/\$(\d+)/g, '?$1')
    .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/GREATEST\(/g, 'MAX(')
    .replace(/TIMESTAMPTZ NOT NULL DEFAULT now\(\)/g, 'TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP');
  return {
    async query(sql, params = []) {
      const q = tr(sql);
      const st = s.prepare(q);
      if (/^\s*select/i.test(q) || /returning/i.test(q)) return { rows: st.all(...params) };
      st.run(...params);
      return { rows: [] };
    },
  };
}

test('OAuth state is browser-bound and OAuth sign-in creates a revocable session', async () => {
  const db = sqliteDb();
  for (const stmt of SCHEMA) await db.query(stmt);

  const fetchImpl = async (url) => {
    if (String(url).includes('/login/oauth/access_token')) {
      return new Response(JSON.stringify({ access_token: 'test-provider-token' }), { status: 200 });
    }
    if (String(url) === 'https://api.github.com/user') {
      return new Response(JSON.stringify({ login: 'oauth_member', name: 'OAuth Member' }), { status: 200 });
    }
    if (String(url).endsWith('/user/emails')) {
      return new Response(JSON.stringify([{ email: 'oauth-member@example.test', primary: true, verified: true }]), { status: 200 });
    }
    throw new Error('Unexpected OAuth request');
  };

  const app = createApp({
    db,
    jwtSecret: 'test-secret-test-secret',
    bcryptRounds: 4,
    fetchImpl,
    authEnv: {
      APP_URL: 'https://satool.test',
      API_URL: 'https://satool-api.test',
      GITHUB_CLIENT_ID: 'test-client-id',
      GITHUB_CLIENT_SECRET: 'test-client-secret',
    },
  });
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const start = await fetch(`${base}/api/auth/oauth/github/start`, { redirect: 'manual' });
    assert.equal(start.status, 302);
    const providerUrl = new URL(start.headers.get('location'));
    const state = providerUrl.searchParams.get('state');
    const setCookie = start.headers.get('set-cookie') || '';
    assert.ok(state);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /Secure/i);
    assert.match(setCookie, /SameSite=Lax/i);
    const cookie = setCookie.split(';', 1)[0];

    const forged = await fetch(`${base}/api/auth/oauth/github/callback?code=github-code&state=${encodeURIComponent(state)}`, { redirect: 'manual' });
    assert.equal(forged.status, 302);
    assert.match(forged.headers.get('location'), /oauth_error=bad_state/);

    const callback = await fetch(`${base}/api/auth/oauth/github/callback?code=github-code&state=${encodeURIComponent(state)}`, {
      redirect: 'manual',
      headers: { Cookie: cookie },
    });
    assert.equal(callback.status, 302);
    const fragment = new URL(callback.headers.get('location')).hash;
    const token = new URLSearchParams(fragment.slice(1)).get('token');
    assert.ok(token);

    const me = await fetch(`${base}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(me.status, 200);
    const userId = (await me.json()).user.id;
    const sessions = await db.query('SELECT id FROM user_sessions WHERE user_id = $1', [userId]);
    assert.equal(sessions.rows.length, 1);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
