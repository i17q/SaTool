// Tool catalog with admin-editable details: name, description, USD price and section (admin or ai).
// Built-in tools come from api/content/builtin-tools.json; admin-uploaded tools come from the site config
// (shared_items: key 'config', item 'satool_uploaded_tools'; their key is upload:<id>).
// Admin edits are stored in tool_overrides. Code is never returned by the public catalog.
import { readFileSync } from 'node:fs';

export const TOOL_SECTIONS = ['admin', 'ai'];
const MAX_PRICE_CENTS = 100000; // $1,000.00
const BUILTIN = JSON.parse(readFileSync(new URL('./content/builtin-tools.json', import.meta.url), 'utf8')).tools;
const builtinByKey = new Map(BUILTIN.map((t) => [t.key, t]));

const parseList = (raw) => {
  const v = typeof raw === 'string' ? (() => { try { return JSON.parse(raw); } catch { return null; } })() : raw;
  return Array.isArray(v) ? v : [];
};

// Uploaded tools from the site config. Read-only here.
async function uploadedTools(db) {
  const row = (await db.query("SELECT data FROM shared_items WHERE key = 'config' AND item_id = 'satool_uploaded_tools'")).rows[0];
  return parseList(row?.data);
}

// Server-side resolution of a tool key to its name and code. Used for scans and grants; code never leaves the server here.
export async function resolveTool(db, key) {
  if (builtinByKey.has(key)) {
    const t = builtinByKey.get(key);
    return { key, name: String(t.name || key), code: String(t.code || '') };
  }
  if (!key.startsWith('upload:')) return null;
  const t = (await uploadedTools(db)).find((x) => `upload:${String(x?.id)}` === key);
  if (!t) return null;
  return { key, name: String(t.name || t.title || key), code: String(t.code || '') };
}

// Server-side only: built-in tool with its code (tests and the legacy synchronous lookup).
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

// Built-in and uploaded tools merged with admin edits.
export async function loadCatalog(db) {
  const rows = (await db.query('SELECT tool_key, name, description, price_cents, section FROM tool_overrides')).rows;
  const byKey = new Map(rows.map((r) => [r.tool_key, r]));
  const fromBuiltin = BUILTIN.map((t) => {
    const o = byKey.get(t.key);
    return {
      key: t.key,
      name: o?.name || t.name,
      description: o?.description ?? '',
      priceCents: o ? Number(o.price_cents) : 0,
      section: o?.section || 'admin',
      isPremium: Boolean(t.isPremium),
      source: 'builtin',
    };
  });
  const fromUploads = (await uploadedTools(db)).filter((t) => t && t.id !== undefined && t.id !== null).map((t) => {
    const key = `upload:${String(t.id)}`;
    const o = byKey.get(key);
    return {
      key,
      name: o?.name || String(t.name || t.title || key),
      description: o?.description ?? String(t.description || ''),
      priceCents: o ? Number(o.price_cents) : 0,
      section: o?.section || 'admin',
      isPremium: false,
      source: 'upload',
    };
  });
  return [...fromBuiltin, ...fromUploads];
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
    if (!(await resolveTool(db, key))) return res.status(404).json({ error: 'not_found' });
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
