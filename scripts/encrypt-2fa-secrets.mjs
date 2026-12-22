// Seals plaintext two-factor secrets in user_2fa. Dry run by default; --apply writes, once, after a verified backup.
//   TWOFA_ENC_KEY=<64 hex> DATABASE_URL=<url> node scripts/encrypt-2fa-secrets.mjs            (dry run)
//   TWOFA_ENC_KEY=<64 hex> DATABASE_URL=<url> node scripts/encrypt-2fa-secrets.mjs --apply    (writes)
// Keys and secrets are never printed.
import pg from 'pg';
import { sealSecret, isSealed } from '../api/secret-box.js';

const apply = process.argv.includes('--apply');
const MARK = 'encrypt_2fa_v1';
const { DATABASE_URL, TWOFA_ENC_KEY } = process.env;
if (!DATABASE_URL) { console.error('DATABASE_URL is required'); process.exit(2); }
if (!/^[0-9a-fA-F]{64}$/.test(TWOFA_ENC_KEY || '')) { console.error('TWOFA_ENC_KEY must be 64 hex characters'); process.exit(2); }
const key = Buffer.from(TWOFA_ENC_KEY, 'hex');

const client = new pg.Client({ connectionString: DATABASE_URL, ssl: process.env.DATABASE_SSL === 'off' ? false : { rejectUnauthorized: true } });
await client.connect();
try {
  if ((await client.query('SELECT 1 FROM shared_items WHERE key = $1 AND item_id = $2', ['migrations', MARK])).rows[0]) {
    console.log(`already applied: ${MARK}`); process.exit(0);
  }
  const rows = (await client.query('SELECT user_id, secret FROM user_2fa')).rows;
  const plain = rows.filter((r) => !isSealed(r.secret));
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', total: rows.length, toSeal: plain.length }));
  if (!apply) process.exit(0);
  const now = new Date().toISOString();
  await client.query('BEGIN');
  for (const r of plain) {
    await client.query('UPDATE user_2fa SET secret = $1 WHERE user_id = $2 AND secret = $3', [sealSecret(r.secret, key), r.user_id, r.secret]);
  }
  await client.query("INSERT INTO shared_items (key, item_id, owner_id, audience_id, data, updated_at) VALUES ('migrations', $1, 0, 0, $2, $3)",
    [MARK, JSON.stringify({ appliedAt: now, sealed: plain.length }), now]);
  await client.query('COMMIT');
  console.log(`sealed: ${plain.length}`);
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('failed; rolled back:', e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
