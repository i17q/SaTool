// One-time import of purchases that are proven by server-side records (never by browser storage).
// An entry is imported only when it names a user, a tool, a price and the evidence reference.
// Entries already in tool_purchases are skipped, so running the import again changes nothing.
export const MIGRATION_ID = 'verified_tool_purchases_v1';

export function planVerifiedPurchases(entries, existing) {
  const have = new Set(existing.map((r) => `${r.user_id}:${r.tool_id}`));
  const seen = new Set();
  const toInsert = [];
  const skipped = [];
  for (const e of Array.isArray(entries) ? entries : []) {
    const userId = Number(e?.userId);
    const toolId = String(e?.toolId || '');
    const evidence = String(e?.evidence || '').trim();
    const price = Number(e?.price);
    if (!Number.isInteger(userId) || userId <= 0 || !toolId || !evidence || !Number.isInteger(price) || price < 0) {
      skipped.push({ entry: e, reason: 'invalid_or_no_evidence' });
      continue;
    }
    const k = `${userId}:${toolId}`;
    if (have.has(k) || seen.has(k)) { skipped.push({ entry: e, reason: 'already_recorded' }); continue; }
    seen.add(k);
    toInsert.push({ userId, toolId, toolName: String(e.toolName || toolId).slice(0, 120), price, evidence });
  }
  return { toInsert, skipped };
}
