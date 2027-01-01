// Tool catalog with admin-editable details: name, description, USD price and section (admin or ai).
// Built-in tools come from api/content/builtin-tools.json; admin edits are stored in tool_overrides.
// Code is never returned here, only metadata.
import { readFileSync } from 'node:fs';

export const TOOL_SECTIONS = ['admin', 'ai'];
const MAX_PRICE_CENTS = 100000; // $1,000.00
const BUILTIN = JSON.parse(readFileSync(new URL('./content/builtin-tools.json', import.meta.url), 'utf8')).tools;
const builtinByKey = new Map(BUILTIN.map((t) => [t.key, t]));

// Server-side only: includes the code, never send this to the browser.
export function builtinTool(key) {
  return builtinByKey.get(key) || null;
}

export function cleanOverride(input) {
  const out = {};
  if (input.name !== undefined) {
    const name = String(input.name).trim();
    if (name.length < 1 || name.length > 120) return { error: 'invalid_name' };
    out.name = name;
  }
  if (input.description !== undefined) {
    const description = String(input.description).trim();
    if (description.length > 500) return { error: 'invalid_description' };
    out.description = description;
  }
  if (input.priceCents !== undefined) {
    const n = Number(input.priceCents);
    if (!Number.isInteger(n) || n < 0 || n > MAX_PRICE_CENTS) return { error: 'invalid_price' };
    out.priceCents = n;
  }
  if (input.section !== undefined) {
    if (!TOOL_SECTIONS.includes(input.section)) return { error: 'invalid_section' };
    out.section = input.section;
  }
  return { value: out };
}

// Built-in tools merged with admin edits. Unknown keys are ignored.
export async function loadCatalog(db) {
  const rows = (await db.query('SELECT tool_key, name, description, price_cents, section FROM tool_overrides')).rows;
  const byKey = new Map(rows.map((r) => [r.tool_key, r]));
  return BUILTIN.map((t) => {
    const o = byKey.get(t.key);
    return {
      key: t.key,
      name: o?.name || t.name,
      description: o?.description ?? '',
      priceCents: o ? Number(o.price_cents) : 0,
      section: o?.section || 'admin',
      isPremium: Boolean(t.isPremium),
    };
  });
}

export function mountToolCatalog(app, { db, auth, adminOnly, wrap }) {
  // Public: names, descriptions, prices and sections only.
  app.get('/api/tools/catalog', wrap(async (req, res) => {
    const list = await loadCatalog(db);
    res.json({ tools: list.map(({ key, name, description, priceCents, section, isPremium }) => ({ key, name, description, priceCents, section, isPremium })) });
  }));

  app.get('/api/admin/tool-overrides', auth, adminOnly, wrap(async (req, res) => {
    res.json({ tools: await loadCatalog(db) });
  }));

  app.put('/api/admin/tool-overrides/:key', auth, adminOnly, wrap(async (req, res) => {
    const key = String(req.params.key || '');
    if (!builtinByKey.has(key)) return res.status(404).json({ error: 'not_found' });
    const parsed = cleanOverride(req.body || {});
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const current = (await db.query('SELECT name, description, price_cents, section FROM tool_overrides WHERE tool_key = $1', [key])).rows[0];
    const next = {
      name: parsed.value.name ?? current?.name ?? null,
      description: parsed.value.description ?? current?.description ?? '',
      price_cents: parsed.value.priceCents ?? Number(current?.price_cents ?? 0),
      section: parsed.value.section ?? current?.section ?? 'admin',
    };
    await db.query(
      `INSERT INTO tool_overrides (tool_key, name, description, price_cents, section, updated_at, updated_by)
       VALUES ($1,$2,$3,$4,$5, CURRENT_TIMESTAMP, $6)
       ON CONFLICT (tool_key) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
         price_cents = EXCLUDED.price_cents, section = EXCLUDED.section, updated_at = CURRENT_TIMESTAMP, updated_by = EXCLUDED.updated_by`,
      [key, next.name, next.description, next.price_cents, next.section, req.user.id]);
    const tool = (await loadCatalog(db)).find((t) => t.key === key);
    res.json({ ok: true, tool });
  }));
}
