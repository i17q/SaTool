// Server-side settings that only the API reads (chat filter, roulette, price overrides). Stored in shared_items under key 'private_config'.
export const DEFAULT_PRIZES = [5, 10, 15, 20, 0, 30, 5, 50, 0, 75, 100];
export function makeConfig(db) {
  let siteCache = null, siteAt = 0;
  const parse = (t, fb) => { try { return JSON.parse(t); } catch { return fb; } };
  return {
    async get(name, fallback = null) {
      const r = (await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['private_config', name])).rows[0];
      return r ? parse(r.data, fallback) : fallback;
    },
    async set(name, value, ownerId = 0) {
      const data = JSON.stringify(value);
      const ex = (await db.query('SELECT seq FROM shared_items WHERE key = $1 AND item_id = $2', ['private_config', name])).rows[0];
      if (ex) await db.query('UPDATE shared_items SET data = $1, updated_at = CURRENT_TIMESTAMP WHERE key = $2 AND item_id = $3', [data, 'private_config', name]);
      else await db.query('INSERT INTO shared_items (key, item_id, owner_id, audience_id, data) VALUES ($1,$2,$3,$3,$4)', ['private_config', name, ownerId, data]);
    },
    // public site settings written by the admin settings page
    // cached for a few seconds because every request may ask; invalidate() after a save
    async site() {
      if (siteCache && Date.now() - siteAt < 4000) return siteCache;
      const r = (await db.query('SELECT data FROM shared_items WHERE key = $1 AND item_id = $2', ['config', 'site_settings'])).rows[0];
      siteCache = r ? parse(r.data, {}) : {}; siteAt = Date.now();
      return siteCache;
    },
    invalidate() { siteCache = null; },
  };
}
