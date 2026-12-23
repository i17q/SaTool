// Invoices for paid tool purchases. An invoice is issued only from a recorded tool_purchases row with price > 0
// (community, builtin or upload source). Restores and migrations never issue invoices.
// Amounts come from the purchase row, which the server wrote; no browser value is used.
export const INVOICE_START = '2026-12-22T00:00:00.000Z'; // purchases before this date are not invoiced
const INVOICE_SOURCES = ['community', 'builtin', 'upload'];
const TYPE_OF_SOURCE = { builtin: 'builtin', upload: 'uploaded', community: 'uploaded' };
const pad = (n) => String(n).padStart(6, '0');

export const purchaseRef = (userId, toolId, createdAt) => `${userId}|${toolId}|${createdAt}`;

// Idempotent: the same purchase returns the same invoice number. Numbers come from an atomic per-year counter,
// so concurrent purchases cannot receive the same number; the UNIQUE constraints are the last guard.
export async function issueInvoice(db, { userId, toolId, toolName, toolType, price, createdAt }) {
  const ref = purchaseRef(userId, toolId, createdAt);
  const existing = (await db.query('SELECT invoice_number FROM tool_invoices WHERE purchase_ref = $1', [ref])).rows[0];
  if (existing) return existing.invoice_number;
  const year = new Date(createdAt).getUTCFullYear();
  const c = (await db.query(
    `INSERT INTO invoice_counters (year, n) VALUES ($1, 1)
     ON CONFLICT (year) DO UPDATE SET n = invoice_counters.n + 1 RETURNING n`, [year])).rows[0];
  const number = `SAT-${year}-${pad(Number(c.n))}`;
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO tool_invoices (invoice_number, purchase_ref, user_id, tool_id, tool_name_snapshot, tool_type, amount, currency, payment_status, paid_at, issued_at, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'POINTS','paid',$8,$9,$9) ON CONFLICT (purchase_ref) DO NOTHING`,
    [number, ref, userId, toolId, String(toolName || toolId).slice(0, 120), toolType, Number(price), createdAt, now]);
  const saved = (await db.query('SELECT invoice_number FROM tool_invoices WHERE purchase_ref = $1', [ref])).rows[0];
  return saved?.invoice_number ?? null;
}

// Issues invoices for recorded paid purchases that have none (for example after a failed write following a charge).
export async function reconcileInvoices(db, userId = null) {
  const params = [INVOICE_START];
  let where = `price > 0 AND created_at >= $1 AND source IN ('community','builtin','upload')`;
  if (userId !== null) { params.push(userId); where += ` AND user_id = $${params.length}`; }
  const rows = (await db.query(`SELECT user_id, tool_id, tool_name, price, source, created_at FROM tool_purchases WHERE ${where}`, params)).rows;
  for (const r of rows) {
    await issueInvoice(db, { userId: r.user_id, toolId: r.tool_id, toolName: r.tool_name, toolType: TYPE_OF_SOURCE[r.source], price: r.price, createdAt: r.created_at });
  }
}

const SELECT_INVOICE = `SELECT i.invoice_number, i.purchase_ref, i.user_id, i.tool_id, i.tool_name_snapshot, i.tool_type, i.amount, i.currency,
  i.payment_status, i.paid_at, i.issued_at, u.username, u.email
  FROM tool_invoices i LEFT JOIN users u ON u.id = i.user_id`;
const shapeForBuyer = (r) => ({ invoiceNumber: r.invoice_number, purchaseRef: r.purchase_ref, toolId: r.tool_id, toolName: r.tool_name_snapshot,
  toolType: r.tool_type, amount: r.amount, currency: r.currency, paymentStatus: r.payment_status, paidAt: r.paid_at, issuedAt: r.issued_at,
  buyer: { username: r.username, email: r.email } });
const shapeForAdmin = (r) => ({ ...shapeForBuyer(r), userId: r.user_id });

export function mountInvoices(app, { db, auth, adminOnly, wrap }) {
  app.get('/api/invoices', auth, wrap(async (req, res) => {
    await reconcileInvoices(db, req.user.id);
    const { rows } = await db.query(`${SELECT_INVOICE} WHERE i.user_id = $1 ORDER BY i.issued_at DESC LIMIT 500`, [req.user.id]);
    res.json({ invoices: rows.map(shapeForBuyer) });
  }));

  // a buyer sees only their own invoice; an admin may open any invoice
  app.get('/api/invoices/:number', auth, wrap(async (req, res) => {
    const r = (await db.query(`${SELECT_INVOICE} WHERE i.invoice_number = $1`, [String(req.params.number)])).rows[0];
    if (!r || (r.user_id !== req.user.id && !['admin', 'super_admin'].includes(req.user.role))) return res.status(404).json({ error: 'not_found' });
    res.json({ invoice: ['admin', 'super_admin'].includes(req.user.role) ? shapeForAdmin(r) : shapeForBuyer(r) });
  }));

  // admin list with search and filters; filtering runs on the server-side result set (limited to 2000 rows)
  app.get('/api/admin/invoices', auth, adminOnly, wrap(async (req, res) => {
    await reconcileInvoices(db);
    const { rows } = await db.query(`${SELECT_INVOICE} ORDER BY i.issued_at DESC LIMIT 2000`);
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || '');
    const from = String(req.query.from || '');
    const to = String(req.query.to || '');
    const out = rows.map(shapeForAdmin).filter((x) => {
      if (q && ![x.invoiceNumber, x.buyer.username, x.buyer.email, x.toolName].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      if (status && x.paymentStatus !== status) return false;
      if (from && x.issuedAt < from) return false;
      if (to && x.issuedAt > to + 'T23:59:59.999Z') return false;
      return true;
    });
    res.json({ invoices: out });
  }));
}
