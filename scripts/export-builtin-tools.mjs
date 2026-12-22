// Regenerates api/content/builtin-tools.json from the frontend's built-in tool data.
// Run after editing src/data/legacy-tools.ts or src/data/tools-catalog.ts: node scripts/export-builtin-tools.mjs
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
// esbuild ships inside Vite's dependencies, so resolve it from there.
const { build } = createRequire(join(new URL('..', import.meta.url).pathname, 'node_modules/vite/package.json'))('esbuild');
const SOURCES = ['src/data/legacy-tools.ts', 'src/data/tools-catalog.ts'];
const sha = (f) => createHash('sha256').update(readFileSync(join(root, f))).digest('hex');

const dir = mkdtempSync(join(tmpdir(), 'builtin-'));
const entry = join(dir, 'entry.ts');
writeFileSync(entry, `export { defaultTools } from ${JSON.stringify(join(root, 'src/data/legacy-tools.ts'))};\nexport { catalogTools } from ${JSON.stringify(join(root, 'src/data/tools-catalog.ts'))};\n`);
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' });
const mod = await import(out + '?v=' + Date.now());
rmSync(dir, { recursive: true, force: true });

// Paid tools keep their code on the server only: the frontend source is emptied for them, and their code
// lives in api/content/paid-tools/<slug>.py. Free tools keep their code in the frontend source as before.
const codeOf = (t) => {
  const paid = (Number(t.pointsCost) || 0) > 0 || !!t.isPremium;
  if (!paid) return String(t.code || '');
  if (!t.slug) throw new Error(`paid built-in tool ${t.id} has no slug`);
  return readFileSync(join(root, 'api/content/paid-tools', `${t.slug}.py`), 'utf8');
};
const tools = [...mod.defaultTools, ...mod.catalogTools].map((t) => ({
  key: `builtin:${t.slug || t.id}`,
  id: t.id,
  name: t.name,
  pointsCost: Math.max(0, Math.floor(Number(t.pointsCost) || 0)),
  isPremium: !!t.isPremium || (Number(t.pointsCost) || 0) > 0,
  code: codeOf(t),
}));
const keys = tools.map((t) => t.key);
if (new Set(keys).size !== keys.length) throw new Error('duplicate built-in tool keys');
writeFileSync(join(root, 'api/content/builtin-tools.json'), JSON.stringify({ sources: Object.fromEntries(SOURCES.map((f) => [f, sha(f)])), tools }, null, 2) + '\n');
console.log(`wrote ${tools.length} built-in tools`);
