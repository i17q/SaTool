// Bank-transfer payments for plans: the user creates a request, uploads a receipt, and an admin
// approves or rejects it. A plan is granted only by an approval, and only once per request.
import { randomBytes } from 'node:crypto';

export const PAYMENT_SETTINGS_KEY = 'payment';
export const RECEIPT_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'application/pdf': 'pdf' };
export const MAX_RECEIPT_BYTES = 1_000_000;
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
const TEXT_LIMITS = { bankName: 80, accountName: 120, accountNumber: 40, iban: 40, swift: 20, note: 300 };

const magicOk = (mime, bytes) => {
  if (mime === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === 'image/webp') return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  return bytes.toString('ascii', 0, 5) === '%PDF-';
};

// settings are cleaned on write; only these fields ever leave the server
export function cleanBankSettings(input) {
  const out = {};
  for (const [key, max] of Object.entries(TEXT_LIMITS)) {
    const v = typeof input?.[key] === 'string' ? input[key].trim() : '';
    if (v.length > max) return null;
    out[key] = v;
  }
  if (!out.bankName || !out.accountName || (!out.accountNumber && !out.iban)) return null;
  return out;
}

const summary = (r) => ({
  id: Number(r.id), kind: r.kind || 'plan', plan: r.plan, packId: r.pack_id || null, points: r.points == null ? null : Number(r.points),
  amountUsd: Number(r.amount_usd), status: r.status, reference: r.reference,
  hasReceipt: !!r.receipt_size, rejectReason: r.reject_reason || null, createdAt: r.created_at, reviewedAt: r.reviewed_at || null,
  ...(r.username !== undefined ? { userId: Number(r.user_id), username: r.username, receiptMime: r.receipt_mime || null, receiptSize: r.receipt_size || 0 } : {}),
});

export function mountPayments(app, { db, auth, adminOnly, wrap, pconfig, PLANS, PACKS, credit, grantPlan }) {
  const bank = async () => {
    const s = await pconfig.get(PAYMENT_SETTINGS_KEY, null);
    return s && cleanBankSettings(s) ? cleanBankSettings(s) : null;
  };
  const paidPlan = (plan) => typeof plan === 'string' && PLANS[plan] && plan !== 'free';
  const idParam = (v) => (/^\d{1,9}$/.test(String(v)) ? Number(v) : null);

  // ---- user side ----
  app.get('/api/payments/bank', auth, wrap(async (_req, res) => {
    res.json({ bank: await bank(), currency: 'USD' });
  }));

  app.post('/api/payments/requests', auth, wrap(async (req, res) => {
    // exactly one item: a plan ({plan}) or a points pack ({pack}); prices and points come from the server
    const hasPlan = req.body?.plan !== undefined, hasPack = req.body?.pack !== undefined;
    if (hasPlan === hasPack) return res.status(400).json({ error: 'invalid_request' });
    let item;
    if (hasPlan) {
      if (!paidPlan(req.body.plan)) return res.status(400).json({ error: 'invalid_plan' });
      item = { kind: 'plan', plan: req.body.plan, usd: PLANS[req.body.plan].usd, points: null, packId: null };
    } else {
      const pack = PACKS.find((p) => p.id === req.body.pack);
      if (!pack) return res.status(400).json({ error: 'invalid_pack' });
      item = { kind: 'points', plan: 'points', usd: pack.usd, points: pack.points, packId: pack.id };
    }
    if (!(await bank())) return res.status(503).json({ error: 'bank_unavailable' });
    const open = (await db.query("SELECT * FROM payment_requests WHERE user_id = $1 AND status = 'pending' ORDER BY id DESC LIMIT 1", [req.user.id])).rows[0];
    if (open) return res.status(409).json({ error: 'open_request_exists', request: summary(open) });
    const reference = `SAT-${randomBytes(4).toString('hex').toUpperCase()}`;
    try {
      await db.query(
        'INSERT INTO payment_requests (user_id, kind, plan, pack_id, points, amount_usd, method, status, reference, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
        [req.user.id, item.kind, item.plan, item.packId, item.points, item.usd, 'bank_transfer', 'pending', reference, new Date().toISOString()]);
    } catch (e) {
      if (/unique|duplicate/i.test(String(e.message))) return res.status(409).json({ error: 'open_request_exists' });
      throw e;
    }
    const created = (await db.query('SELECT * FROM payment_requests WHERE reference = $1', [reference])).rows[0];
    res.status(201).json({ request: summary(created) });
  }));

  app.get('/api/payments/requests', auth, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT * FROM payment_requests WHERE user_id = $1 ORDER BY id DESC LIMIT 20', [req.user.id]);
    res.json({ requests: rows.map(summary) });
  }));

  app.post('/api/payments/requests/:id/receipt', auth, wrap(async (req, res) => {
    const id = idParam(req.params.id);
    if (id === null) return res.status(400).json({ error: 'invalid_id' });
    const mime = typeof req.body?.mime === 'string' ? req.body.mime.toLowerCase() : '';
    const data = typeof req.body?.data === 'string' ? req.body.data : '';
    if (!RECEIPT_TYPES[mime]) return res.status(415).json({ error: 'unsupported_type' });
    if (!B64.test(data) || data.length % 4 !== 0) return res.status(400).json({ error: 'invalid_receipt' });
    const bytes = Buffer.from(data, 'base64');
    if (bytes.length > MAX_RECEIPT_BYTES) return res.status(413).json({ error: 'receipt_too_large' });
    if (!bytes.length || !magicOk(mime, bytes)) return res.status(415).json({ error: 'invalid_receipt' });
    const { rowCount } = await db.query(
      "UPDATE payment_requests SET receipt_mime = $1, receipt_data = $2, receipt_size = $3, receipt_at = $4 WHERE id = $5 AND user_id = $6 AND status = 'pending'",
      [mime, data, bytes.length, new Date().toISOString(), id, req.user.id]);
    if (!rowCount) return res.status(404).json({ error: 'not_found_or_closed' });
    const r = (await db.query('SELECT * FROM payment_requests WHERE id = $1', [id])).rows[0];
    res.json({ request: summary(r) });
  }));

  // ---- admin side (adminOnly; the audit middleware logs every successful POST/PUT) ----
  app.get('/api/admin/payment-settings', auth, adminOnly, wrap(async (_req, res) => {
    res.json({ settings: (await pconfig.get(PAYMENT_SETTINGS_KEY, null)) || null });
  }));
  app.put('/api/admin/payment-settings', auth, adminOnly, wrap(async (req, res) => {
    const s = cleanBankSettings(req.body);
    if (!s) return res.status(400).json({ error: 'invalid_request' });
    await pconfig.set(PAYMENT_SETTINGS_KEY, s, req.user.id);
    res.json({ ok: true });
  }));

  app.get('/api/admin/payments', auth, adminOnly, wrap(async (req, res) => {
    const status = ['pending', 'approved', 'rejected', 'all'].includes(req.query.status) ? req.query.status : 'pending';
    const params = [];
    let where = '';
    if (status !== 'all') { params.push(status); where = 'WHERE p.status = $1'; }
    const { rows } = await db.query(
      `SELECT p.*, u.username FROM payment_requests p JOIN users u ON u.id = p.user_id ${where} ORDER BY p.id DESC LIMIT 200`, params);
    res.json({ requests: rows.map(summary) });
  }));

  app.get('/api/admin/payments/stats', auth, adminOnly, wrap(async (_req, res) => {
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const byStatus = (await db.query('SELECT status, COUNT(*) AS n FROM payment_requests GROUP BY status')).rows;
    const byPlan = (await db.query("SELECT plan, COUNT(*) AS n, SUM(amount_usd) AS total FROM payment_requests WHERE status = 'approved' AND reviewed_at >= $1 GROUP BY plan", [since])).rows;
    res.json({
      byStatus: Object.fromEntries(byStatus.map((r) => [r.status, Number(r.n)])),
      last30Days: byPlan.map((r) => ({ plan: r.plan, approved: Number(r.n), totalUsd: Math.round(Number(r.total) * 100) / 100 })),
    });
  }));

  app.get('/api/admin/payments/:id/receipt', auth, adminOnly, wrap(async (req, res) => {
    const id = idParam(req.params.id);
    if (id === null) return res.status(400).json({ error: 'invalid_id' });
    const r = (await db.query('SELECT receipt_mime, receipt_data FROM payment_requests WHERE id = $1', [id])).rows[0];
    if (!r?.receipt_data) return res.status(404).json({ error: 'not_found' });
    await db.query('INSERT INTO admin_audit (actor_id, method, path, status, detail) VALUES ($1,$2,$3,$4,$5)',
      [req.user.id, 'GET', `/api/admin/payments/${id}/receipt`, 200, '']).catch(() => {});
    res.set({ 'Content-Type': r.receipt_mime, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' });
    res.send(Buffer.from(r.receipt_data, 'base64'));
  }));

  app.post('/api/admin/payments/:id/approve', auth, adminOnly, wrap(async (req, res) => {
    const id = idParam(req.params.id);
    if (id === null) return res.status(400).json({ error: 'invalid_id' });
    // claim the request first: only one approval can move it out of 'pending'
    // approval needs a receipt on file: a transfer nobody has shown cannot grant a plan
    const current = (await db.query('SELECT status, receipt_size FROM payment_requests WHERE id = $1', [id])).rows[0];
    if (!current) return res.status(404).json({ error: 'not_found' });
    if (current.status === 'pending' && !current.receipt_size) return res.status(409).json({ error: 'no_receipt' });
    const claimed = (await db.query(
      "UPDATE payment_requests SET status = 'approved', reviewed_by = $1, reviewed_at = $2 WHERE id = $3 AND status = 'pending' AND receipt_size IS NOT NULL RETURNING user_id, kind, plan, points, reference",
      [req.user.id, new Date().toISOString(), id])).rows[0];
    if (!claimed) return res.status(409).json({ error: 'not_pending' });
    const release = () => db.query("UPDATE payment_requests SET status = 'pending', reviewed_by = NULL, reviewed_at = NULL WHERE id = $1", [id]);
    try {
      if (claimed.kind === 'points') {
        const balance = await credit(claimed.user_id, Number(claimed.points), `bank transfer ${claimed.reference}`, req.user.id);
        return res.json({ ok: true, kind: 'points', points: Number(claimed.points), balance });
      }
      const expiresAt = await grantPlan(claimed.user_id, claimed.plan);
      res.json({ ok: true, kind: 'plan', plan: claimed.plan, expiresAt });
    } catch (e) {
      // nothing was granted: release the request so it can be approved again
      await release();
      throw e;
    }
  }));

  app.post('/api/admin/payments/:id/reject', auth, adminOnly, wrap(async (req, res) => {
    const id = idParam(req.params.id);
    if (id === null) return res.status(400).json({ error: 'invalid_id' });
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (reason.length < 2 || reason.length > 300) return res.status(400).json({ error: 'invalid_reason' });
    const { rowCount } = await db.query(
      "UPDATE payment_requests SET status = 'rejected', reject_reason = $1, reviewed_by = $2, reviewed_at = $3 WHERE id = $4 AND status = 'pending'",
      [reason, req.user.id, new Date().toISOString(), id]);
    if (!rowCount) return res.status(409).json({ error: 'not_pending' });
    res.json({ ok: true });
  }));
}
