// Imports purchases proven by server records into tool_purchases, once.
// Dry run by default. Pass --apply only after a reviewed Supabase backup.
//   node scripts/restore-verified-purchases.mjs --evidence <file.json>          (dry run)
//   node scripts/restore-verified-purchases.mjs --evidence <file.json> --apply  (writes)
// The evidence file is a JSON array of { userId, toolId, toolName?, price, evidence }, where
// "evidence" names the server record (for example a points_log or payment reference).
// DATABASE_URL must point at the target database; it is never printed.
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { planVerifiedPurchases, MIGRATION_ID } from '../api/tool-restore-migration.js';

const args = process.argv.slice(2);
const evidencePath = args[args.indexOf('--evidence') + 1];
const apply = args.includes('--apply');
if (!evidencePath || args.indexOf('--evidence') < 0) { console.error('usage: --evidence <file.json> [--apply]'); process.exit(2); }
const { DATABASE_URL } = process.env;
if (!DATABASE_URL) { console.error('DATABASE_URL is required'); process.exit(2); }

const entries = JSON.parse(readFileSync(evidencePath, 'utf8'));
const client = new pg.Client({ connectionString: DATABASE_URL, ssl: process.env.DATABASE_SSL === 'off' ? false : { rejectUnauthorized: true } });
await client.connect();
try {
  const marker = (await client.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['migrations', MIGRATION_ID])).rows[0];
  if (marker) { console.log(`already applied: ${MIGRATION_ID}`); process.exit(0); }
  const existing = (await client.query('SELECT user_id, tool_id FROM tool_purchases')).rows;
  const { toInsert, skipped } = planVerifiedPurchases(entries, existing);
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', toInsert: toInsert.length, skipped: skipped.length,
    skippedReasons: skipped.reduce((m, s) => ((m[s.reason] = (m[s.reason] || 0) + 1), m), {}) }));
  if (!apply) process.exit(0);
  const now = new Date().toISOString();
  await client.query('BEGIN');
  for (const p of toInsert) {
    await client.query(
      `INSERT INTO tool_purchases (user_id, tool_id, tool_name, price, source, created_at)
       SELECT $1,$2,$3,$4,$5,$6 WHERE NOT EXISTS (SELECT 1 FROM tool_purchases WHERE user_id = $1 AND tool_id = $2)`,
      [p.userId, p.toolId, p.toolName, p.price, 'verified-migration', now]);
  }
  await client.query(
    `INSERT INTO shared_items (key, item_id, owner_id, audience_id, data, updated_at) VALUES ('migrations', $1, 0, 0, $2, $3)`,
    [MIGRATION_ID, JSON.stringify({ appliedAt: now, inserted: toInsert.length, evidence: toInsert.map((p) => p.evidence) }), now]);
  await client.query('COMMIT');
  console.log(`applied: ${toInsert.length}`);
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('failed; rolled back:', e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
