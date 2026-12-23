import { staffModerate } from './roles.js';
import { verdictGate, toolContent, runScan, SCAN_FRESH_MS, sha256 } from './security/engine.js';
import { readFileSync } from 'node:fs';
import { mountInvoices, issueInvoice } from './invoices.js';
// Plans (time-limited), point packs, community-tool purchases with the 90/5/5 fee split, and the publish limit.
export const PLANS = {
  free:  { rank: 0, days: 0,  points: 0,     usd: 0 },
  basic: { rank: 1, days: 30, points: 5000,  usd: 4.99 },
  pro:   { rank: 2, days: 30, points: 15000, usd: 9.99 },
  elite: { rank: 3, days: 60, points: 25000, usd: 19.99 },
};
const BASE_USD_PER_POINT = 1.99 / 1000; // the 1000-point pack sets the undiscounted rate
export const PACKS = [
  { id: 'p1000', points: 1000, usd: 1.99 },
  { id: 'p5500', points: 5500, usd: 6.75 },
  { id: 'p11500', points: 11500, usd: 12 },
  { id: 'p25000', points: 25000, usd: 20.99 },
].map((p) => ({ ...p, discountPercent: Math.max(0, Math.round((1 - p.usd / (p.points * BASE_USD_PER_POINT)) * 100)) }));
export const AUTHOR_PERCENT = 90; // the rest: 5% admin, 5% treasury
export const FREE_PUBLISH_DAYS = 3;
const DAY = 86_400_000;

export function mountEconomy(app, { db, auth, adminOnly, wrap, credit, safeJson, entitlements }) {
  const planOf = async (userId) => {
    const row = (await db.query('SELECT plan, expires_at FROM user_plans WHERE user_id = $1', [userId])).rows[0];
    if (!row || !PLANS[row.plan] || (row.expires_at && new Date(row.expires_at).getTime() < Date.now())) return { plan: 'free', expiresAt: null };
    return { plan: row.plan, expiresAt: row.expires_at };
  };
  // buying the same plan extends it; a different plan starts now
  const grantPlan = async (userId, plan) => {
    const cur = await planOf(userId);
    const base = cur.plan === plan && cur.expiresAt ? Math.max(Date.now(), new Date(cur.expiresAt).getTime()) : Date.now();
    const expiresAt = new Date(base + PLANS[plan].days * DAY).toISOString();
    await db.query(
      `INSERT INTO user_plans (user_id, plan, expires_at) VALUES ($1,$2,$3)
       ON CONFLICT (user_id) DO UPDATE SET plan = EXCLUDED.plan, expires_at = EXCLUDED.expires_at`, [userId, plan, expiresAt]);
    return expiresAt;
  };

  app.get('/api/economy/config', wrap(async (_req, res) => {
    res.json({
      plans: Object.entries(PLANS).map(([id, p]) => ({ id, days: p.days, points: p.points, usd: p.usd })),
      packs: PACKS, authorPercent: AUTHOR_PERCENT, whatsapp: app.locals.whatsapp || process.env.WHATSAPP_NUMBER || '584262704288',
    });
  }));
  app.get('/api/plans/me', auth, wrap(async (req, res) => res.json(await planOf(req.user.id))));

  app.post('/api/plans/buy', auth, wrap(async (req, res) => {
    const plan = String(req.body?.plan);
    if (!PLANS[plan] || plan === 'free') return res.status(400).json({ error: 'invalid_plan' });
    const points = await credit(req.user.id, -PLANS[plan].points, `plan ${plan}`);
    if (points === undefined) return res.status(400).json({ error: 'insufficient_points' });
    const expiresAt = await grantPlan(req.user.id, plan);
    res.json({ plan, expiresAt, points });
  }));

  // plan gift: the server decides the price and applies the plan to the recipient immediately
  app.post('/api/plans/gift', auth, wrap(async (req, res) => {
    const plan = String(req.body?.plan);
    const name = String(req.body?.toUsername || '').toLowerCase();
    if (!PLANS[plan] || plan === 'free' || !name) return res.status(400).json({ error: 'invalid_request' });
    const target = (await db.query('SELECT id FROM users WHERE username_lower = $1', [name])).rows[0];
    if (!target) return res.status(404).json({ error: 'not_found' });
    if (target.id === req.user.id) return res.status(400).json({ error: 'self_transfer' });
    const points = await credit(req.user.id, -PLANS[plan].points, `gift plan ${plan} to #${target.id}`);
    if (points === undefined) return res.status(400).json({ error: 'insufficient_points' });
    await grantPlan(target.id, plan);
    res.json({ points });
  }));

  // Community tool purchase, step 2: charge and grant only with a fresh, matching, passed-or-warning scan of this buyer.
  // Points are never taken before the scan is accepted. Concurrent requests for the same tool are serialized.
  app.post('/api/tools/purchase', auth, wrap(async (req, res) => {
    const toolId = String(req.body?.toolId || '');
    const result = await serialPurchase(`${req.user.id}:${toolId}`, () => completePurchase(req, res, toolId));
    return result;
  }));
  const locks = new Map();
  const serialPurchase = (key, fn) => {
    const run = (locks.get(key) || Promise.resolve()).then(fn, fn);
    locks.set(key, run.catch(() => {}));
    return run;
  };
  // All-or-nothing purchase: the debit, seller and fee credits, the purchase row and the invoice share one transaction.
  // A failure at any step rolls the charge back, so a retry cannot charge twice.
  const runTx = (work) => (db.transaction ? db.transaction(work) : work(db));
  const debitTx = async (tx, userId, amount, reason) => {
    const r = await tx.query('UPDATE users SET points = points - $1 WHERE id = $2 AND points >= $1 RETURNING points', [amount, userId]);
    if (!r.rows[0]) return undefined;
    await tx.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [userId, -amount, String(reason).slice(0, 120), userId]);
    return r.rows[0].points;
  };
  const creditTx = async (tx, userId, amount, reason, actorId) => {
    const r = await tx.query('UPDATE users SET points = points + $1 WHERE id = $2 RETURNING points', [amount, userId]);
    await tx.query('INSERT INTO points_log (user_id, delta, reason, actor_id) VALUES ($1,$2,$3,$4)', [userId, amount, String(reason).slice(0, 120), actorId ?? userId]);
    return r.rows[0]?.points;
  };
  async function completePurchase(req, res, toolId) {
    const row = (await db.query('SELECT owner_id, data FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_user_tools', toolId])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    const tool = safeJson(row.data, {});
    if (tool.isPublic === false && row.owner_id !== req.user.id && !['admin', 'super_admin'].includes(req.user.role)) return res.status(404).json({ error: 'not_found' });
    const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [req.user.id, toolId])).rows[0];
    if (owned) return res.json({ ok: true, already: true, points: req.user.points });
    if (row.owner_id === req.user.id) return res.status(409).json({ error: 'own_tool' });
    const price = Math.max(0, Math.floor(Number(tool.price ?? tool.pointsCost ?? tool.points ?? 0)) || 0);

    // Scan gate: the job must be this buyer's purchase scan of this tool, finished recently, of the bytes stored now.
    const scanJobId = Number(req.body?.scanJobId);
    if (!Number.isInteger(scanJobId) || scanJobId <= 0) return res.status(409).json({ error: 'scan_required' });
    const job = (await db.query(
      `SELECT j.id, j.owner_id, j.status, j.verdict, j.file_sha256, j.finished_at, t.source, t.tool_id
         FROM scan_jobs j LEFT JOIN tool_scans t ON t.job_id = j.id WHERE j.id = $1`, [scanJobId])).rows[0];
    if (!job || Number(job.owner_id) !== req.user.id || job.source !== 'purchase' || String(job.tool_id) !== toolId) return res.status(409).json({ error: 'scan_required' });
    if (job.status !== 'done') return res.status(409).json({ error: 'scan_required' });
    if (!job.finished_at || Date.now() - Date.parse(job.finished_at) > SCAN_FRESH_MS) return res.status(409).json({ error: 'scan_expired' });
    const c = await toolContent(db, tool, row.owner_id);
    if (c.error) return res.status(409).json({ error: c.error });
    if (job.file_sha256 !== sha256(c.buf)) return res.status(409).json({ error: 'scan_outdated' });
    const gate = verdictGate(job);
    if (!gate.ok) return res.status(409).json({ error: gate.error, verdict: gate.verdict || null, scanJobId });

    const createdAt = new Date().toISOString();
    const toolName = String(tool.name || tool.title || toolId).slice(0, 120);
    const outcome = await runTx(async (tx) => {
      let points = req.user.points; let author = 0; let admin = 0; let treasury = 0;
      if (price > 0) {
        points = await debitTx(tx, req.user.id, price, `tool ${toolId}`);
        if (points === undefined) return { error: 'insufficient_points' };
        author = Math.floor((price * AUTHOR_PERCENT) / 100);
        admin = Math.floor(price * 0.05);
        treasury = price - author - admin;
        if (row.owner_id !== req.user.id) await creditTx(tx, row.owner_id, author, `tool sale ${toolId}`, req.user.id);
        else treasury += author; // buying your own tool: the author share is not paid out
        const boss = (await tx.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1")).rows[0];
        if (boss) await creditTx(tx, boss.id, admin, `tool fee ${toolId}`, req.user.id); else treasury += admin;
        await tx.query('UPDATE treasury SET balance = balance + $1 WHERE id = 1', [treasury]);
      }
      await tx.query('INSERT INTO tool_purchases (user_id, tool_id, tool_name, price, source, created_at) VALUES ($1,$2,$3,$4,$5,$6)',
        [req.user.id, toolId, toolName, price, 'community', createdAt]);
      if (price > 0) await issueInvoice(tx, { userId: req.user.id, toolId, toolName, toolType: 'uploaded', price, createdAt });
      return { points, split: { author, admin, treasury } };
    });
    if (outcome.error) return res.status(400).json({ error: outcome.error });
    const { points, split } = outcome;
    res.json({ ok: true, points, split, verdict: gate.verdict, scanJobId });
  }

  // ---- Built-in tools on /tools: same gate as community tools. The catalog is read from the generated file,
  // so price and code come from the server, never from the browser.
  const BUILTIN = JSON.parse(readFileSync(new URL('./content/builtin-tools.json', import.meta.url), 'utf8')).tools;
  const builtinByKey = new Map(BUILTIN.map((t) => [t.key, t]));
  const uploadedPrice = (t) => Math.max(0, Math.floor(Number(t?.price ?? t?.pointsCost ?? 0)) || 0);
  // admin-uploaded tools live in the site config; their key is upload:<id>
  async function resolveTool(key) {
    if (builtinByKey.has(key)) return builtinByKey.get(key);
    if (!key.startsWith('upload:')) return null;
    const row = (await db.query("SELECT data FROM shared_items WHERE key = 'config' AND item_id = 'satool_uploaded_tools'")).rows[0];
    const list = Array.isArray(safeJson(row?.data, [])) ? safeJson(row?.data, []) : [];
    const t = list.find((x) => `upload:${String(x?.id)}` === key);
    if (!t) return null;
    return { key, name: String(t.name || t.title || key), pointsCost: uploadedPrice(t), code: String(t.code || ''), isPremium: false };
  }
  // Paid built-in tools: the code is returned only to users who own the tool (admins may inspect any tool).
  app.get('/api/builtin/code/:key', auth, wrap(async (req, res) => {
    const key = String(req.params.key || '');
    const tool = await resolveTool(key);
    if (!tool) return res.status(404).json({ error: 'not_found' });
    const paid = (Number(tool.pointsCost) || 0) > 0 || !!tool.isPremium;
    if (paid && !['admin', 'super_admin'].includes(req.user.role)) {
      const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [req.user.id, key])).rows[0];
      if (!owned) return res.status(403).json({ error: 'not_purchased' });
    }
    res.json({ code: String(tool.code || '') });
  }));
  app.post('/api/builtin/purchase/scan', auth, wrap(async (req, res) => {
    const key = String(req.body?.key || '');
    const tool = await resolveTool(key);
    if (!tool) return res.status(404).json({ error: 'not_found' });
    const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [req.user.id, key])).rows[0];
    if (owned) return res.json({ already: true });
    if (await restorePending(req.user.id, key)) return res.status(409).json({ error: 'restore_pending' });
    const r = await runScan(db, { ownerId: req.user.id, name: `${key.replace(/^(builtin|upload):/, '')}.py`, buf: Buffer.from(tool.code, 'utf8'), toolId: key, source: 'purchase' });
    const findings = (await db.query('SELECT engine, rule, severity, file, line, message FROM security_findings WHERE job_id = $1 ORDER BY id', [r.id])).rows;
    res.status(201).json({ scanJobId: r.id, verdict: r.verdict, allowed: r.verdict === 'passed' || r.verdict === 'warning', fileSha256: r.fileSha256, engines: r.engines, findings, price: tool.pointsCost });
  }));
  app.post('/api/builtin/purchase', auth, wrap(async (req, res) => {
    const key = String(req.body?.key || '');
    const tool = await resolveTool(key);
    if (!tool) return res.status(404).json({ error: 'not_found' });
    const result = await serialPurchase(`${req.user.id}:${key}`, async () => {
      const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [req.user.id, key])).rows[0];
      if (owned) return { status: 200, body: { ok: true, already: true, points: req.user.points } };
      // a documented earlier purchase is under admin review: no second charge while it is pending
      if (await restorePending(req.user.id, key)) return { status: 409, body: { error: 'restore_pending' } };
      const scanJobId = Number(req.body?.scanJobId);
      if (!Number.isInteger(scanJobId) || scanJobId <= 0) return { status: 409, body: { error: 'scan_required' } };
      const job = (await db.query(
        `SELECT j.id, j.owner_id, j.status, j.verdict, j.file_sha256, j.finished_at, t.source, t.tool_id
           FROM scan_jobs j LEFT JOIN tool_scans t ON t.job_id = j.id WHERE j.id = $1`, [scanJobId])).rows[0];
      if (!job || Number(job.owner_id) !== req.user.id || job.source !== 'purchase' || String(job.tool_id) !== key || job.status !== 'done') return { status: 409, body: { error: 'scan_required' } };
      if (!job.finished_at || Date.now() - Date.parse(job.finished_at) > SCAN_FRESH_MS) return { status: 409, body: { error: 'scan_expired' } };
      if (job.file_sha256 !== sha256(Buffer.from(tool.code, 'utf8'))) return { status: 409, body: { error: 'scan_outdated' } };
      const gate = verdictGate(job);
      if (!gate.ok) return { status: 409, body: { error: gate.error, verdict: gate.verdict || null, scanJobId } };
      const price = tool.pointsCost;
      const createdAt = new Date().toISOString();
      const outcome = await runTx(async (tx) => {
        let points = req.user.points;
        if (price > 0) {
          points = await debitTx(tx, req.user.id, price, `builtin ${key}`);
          if (points === undefined) return { error: 'insufficient_points' };
          await tx.query('UPDATE treasury SET balance = balance + $1 WHERE id = 1', [price]); // first-party tools: the whole price goes to the treasury
        }
        await tx.query('INSERT INTO tool_purchases (user_id, tool_id, tool_name, price, source, created_at) VALUES ($1,$2,$3,$4,$5,$6)',
          [req.user.id, key, String(tool.name).slice(0, 120), price, key.startsWith('upload:') ? 'upload' : 'builtin', createdAt]);
        if (price > 0) await issueInvoice(tx, { userId: req.user.id, toolId: key, toolName: tool.name, toolType: key.startsWith('upload:') ? 'uploaded' : 'builtin', price, createdAt });
        return { points };
      });
      if (outcome.error) return { status: 400, body: { error: outcome.error } };
      const points = outcome.points;
      return { status: 200, body: { ok: true, points, verdict: gate.verdict, scanJobId } };
    });
    res.status(result.status).json(result.body);
  }));

  // ---- Restore requests. A buyer who paid before but has no server record asks here; nothing is granted automatically.
  // The admin checks the evidence and grants or denies. A grant writes tool_purchases once (source 'restore', price 0).
  const RESTORE_KEY = 'tool_restore';
  const restoreItem = (userId, key) => `${userId}:${key}`;
  async function getRestore(userId, key) {
    const row = (await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', [RESTORE_KEY, restoreItem(userId, key)])).rows[0];
    return row ? safeJson(row.data, null) : null;
  }
  async function putRestore(userId, key, rec) {
    await db.query(
      `INSERT INTO shared_items (key, item_id, owner_id, audience_id, data, updated_at) VALUES ($1,$2,$3,0,$4,$5)
       ON CONFLICT (key, item_id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`,
      [RESTORE_KEY, restoreItem(userId, key), userId, JSON.stringify(rec), new Date().toISOString()]);
  }
  async function restorePending(userId, key) {
    return (await getRestore(userId, key))?.status === 'pending';
  }
  const isPaidTool = (tool) => (Number(tool.pointsCost) || 0) > 0 || !!tool.isPremium;

  app.post('/api/tools/restore-request', auth, wrap(async (req, res) => {
    const key = String(req.body?.key || '');
    const note = String(req.body?.note || '').trim().slice(0, 500);
    const tool = await resolveTool(key);
    if (!tool) return res.status(404).json({ error: 'not_found' });
    if (!isPaidTool(tool)) return res.status(400).json({ error: 'not_paid' });
    const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [req.user.id, key])).rows[0];
    if (owned) return res.status(409).json({ error: 'already_owned' });
    const cur = await getRestore(req.user.id, key);
    if (cur?.status === 'pending') return res.json({ status: 'pending' });
    await putRestore(req.user.id, key, {
      userId: req.user.id, username: req.user.username ?? null, key, toolName: String(tool.name).slice(0, 120),
      status: 'pending', note, requestedAt: new Date().toISOString(),
    });
    res.status(201).json({ status: 'pending' });
  }));

  app.get('/api/admin/tool-restores', auth, adminOnly, wrap(async (_req, res) => {
    const { rows } = await db.query('SELECT data FROM shared_items WHERE key = $1 ORDER BY updated_at DESC LIMIT 500', [RESTORE_KEY]);
    res.json({ requests: rows.map((r) => safeJson(r.data, null)).filter(Boolean) });
  }));

  app.post('/api/admin/tool-restores/decide', auth, adminOnly, wrap(async (req, res) => {
    const userId = Number(req.body?.userId);
    const key = String(req.body?.key || '');
    const decision = String(req.body?.decision || '');
    const reason = String(req.body?.reason || '').trim().slice(0, 300);
    if (!Number.isInteger(userId) || userId <= 0 || !key || !['grant', 'deny'].includes(decision)) return res.status(400).json({ error: 'invalid_request' });
    const result = await serialPurchase(`${userId}:${key}`, async () => {
      const cur = await getRestore(userId, key);
      if (!cur) return { status: 404, body: { error: 'not_found' } };
      const now = new Date().toISOString();
      const decided = { ...cur, decidedBy: req.user.id, decidedAt: now, reason };
      if (decision === 'deny') {
        if (cur.status === 'granted') return { status: 409, body: { error: 'already_granted' } };
        await putRestore(userId, key, { ...decided, status: 'denied' });
        return { status: 200, body: { ok: true, status: 'denied' } };
      }
      if (cur.status === 'granted') return { status: 200, body: { ok: true, status: 'granted', already: true } };
      const tool = await resolveTool(key);
      if (!tool) return { status: 404, body: { error: 'not_found' } };
      const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [userId, key])).rows[0];
      if (!owned) {
        await db.query('INSERT INTO tool_purchases (user_id, tool_id, tool_name, price, source, created_at) VALUES ($1,$2,$3,$4,$5,$6)',
          [userId, key, String(tool.name).slice(0, 120), 0, 'restore', now]);
      }
      await putRestore(userId, key, { ...decided, status: 'granted' });
      return { status: 200, body: { ok: true, status: 'granted' } };
    });
    res.status(result.status).json(result.body);
  }));

  app.get('/api/tools/code/:id', auth, wrap(async (req, res) => {
    const row = (await db.query('SELECT owner_id, data FROM shared_items WHERE key = $1 AND item_id = $2', ['satool_user_tools', req.params.id])).rows[0];
    if (!row) return res.status(404).json({ error: 'not_found' });
    const tool = safeJson(row.data, {});
    if (tool.isPublic === false && row.owner_id !== req.user.id && !['admin', 'super_admin'].includes(req.user.role)) return res.status(404).json({ error: 'not_found' });
    const price = Math.max(0, Math.floor(Number(tool.price ?? tool.pointsCost ?? tool.points ?? 0)) || 0);
    const owned = (await db.query('SELECT 1 AS x FROM tool_purchases WHERE user_id = $1 AND tool_id = $2', [req.user.id, req.params.id])).rows[0];
    if (!owned && row.owner_id !== req.user.id && !['admin', 'super_admin'].includes(req.user.role)) return res.status(403).json({ error: 'not_purchased' });
    res.json({ code: String(tool.code || '') });
  }));
  app.get('/api/economy/publish-status', auth, wrap(async (req, res) => {
    const allowed = await api_publishAllowed(req.user.id);
    const last = (await db.query('SELECT at FROM publish_log WHERE user_id = $1 ORDER BY at DESC LIMIT 1', [req.user.id])).rows[0];
    res.json({ allowed, nextAt: allowed || !last ? null : new Date(new Date(last.at).getTime() + FREE_PUBLISH_DAYS * DAY).toISOString() });
  }));
  app.get('/api/tools/purchases', auth, wrap(async (req, res) => {
    const { rows } = await db.query('SELECT tool_id, tool_name, price, source, created_at FROM tool_purchases WHERE user_id = $1 ORDER BY created_at DESC LIMIT 500', [req.user.id]);
    const mine = await db.query('SELECT data FROM shared_items WHERE key = $1 AND owner_id = $2', [RESTORE_KEY, req.user.id]);
    const restores = mine.rows.map((r) => safeJson(r.data, null)).filter(Boolean).map((r) => ({ key: r.key, status: r.status }));
    res.json({ purchases: rows, restores });
  }));

  const api_publishAllowed = (id) => publishAllowed(id);
  async function publishAllowed(userId) {
    if (entitlements) { if ((await entitlements.state(userId, 'marketplace.unlimited_publish')).allowed) return true; }
    else if ((PLANS[(await planOf(userId)).plan]?.rank || 0) >= PLANS.pro.rank) return true;
    const last = (await db.query('SELECT at FROM publish_log WHERE user_id = $1 ORDER BY at DESC LIMIT 1', [userId])).rows[0];
    return !last || Date.now() - new Date(last.at).getTime() >= FREE_PUBLISH_DAYS * DAY;
  }
  // admin: who holds which plan, and manual grant/revoke (used for WhatsApp/USD payments)
  app.get('/api/admin/plans', auth, staffModerate, wrap(async (_req, res) => {
    const { rows } = await db.query('SELECT user_id, plan, expires_at FROM user_plans');
    const now = Date.now();
    res.json({ plans: rows.filter((r) => PLANS[r.plan] && r.plan !== 'free' && (!r.expires_at || new Date(r.expires_at).getTime() > now)).map((r) => ({ userId: r.user_id, plan: r.plan, expiresAt: r.expires_at })) });
  }));
  app.post('/api/admin/users/:id/plan', auth, staffModerate, wrap(async (req, res) => {
    const id = Number(req.params.id); const { plan } = req.body || {};
    if (id === Number(req.user.id)) return res.status(403).json({ error: 'self_grant_forbidden' });
    const days = req.body?.days === undefined ? undefined : Number(req.body.days);
    if (!Number.isInteger(id) || !PLANS[plan] || (days !== undefined && (!Number.isInteger(days) || days < 1 || days > 3650))) return res.status(400).json({ error: 'invalid_request' });
    const target = (await db.query('SELECT role FROM users WHERE id = $1', [id])).rows[0];
    if (!target) return res.status(404).json({ error: 'not_found' });
    if (['admin', 'super_admin'].includes(target.role) && !['admin', 'super_admin'].includes(req.user.role)) return res.status(403).json({ error: 'admin_only' });
    if (plan === 'free') { await db.query('DELETE FROM user_plans WHERE user_id = $1', [id]); return res.json({ plan: 'free', expiresAt: null }); }
    let expiresAt = await grantPlan(id, plan);
    if (days !== undefined) { expiresAt = new Date(Date.now() + days * DAY).toISOString(); await db.query('UPDATE user_plans SET expires_at = $1 WHERE user_id = $2', [expiresAt, id]); }
    res.json({ plan, expiresAt });
  }));

  mountInvoices(app, { db, auth, adminOnly, wrap });

  return {
    grantPlan,
    planOf,
    publishAllowed,
    // free and basic users may publish one community tool every 3 days; pro and above are unlimited
    async recordPublish(userId) { await db.query('INSERT INTO publish_log (user_id, at) VALUES ($1,$2)', [userId, new Date().toISOString()]); },
  };
}
