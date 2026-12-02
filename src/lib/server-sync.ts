// Keeps the browser's localStorage in step with the server for the logged-in user.
// Existing pages keep calling localStorage; writes are mirrored to /api/data in the background.
// Identity and the points balance are server-owned and never written through the generic store.
import { api, getToken } from "./api";

const SHARED_KEYS: Record<string, number> = { satool_tickets: 15000, satool_ticket_replies: 15000, satool_user_tools: 20000, event_submissions: 20000, help_requests: 15000 }; // poll interval (ms)
const CONFIG_KEYS = ["maintenance_settings", "site_settings", "satool_uploaded_tools", "satool_plans", "satool_categories", "season_tasks"]; // site-wide, admin-written, public-read
const LOCAL_ONLY = /^(user_plan_|satool_user_plan_|maintenance_settings$|site_settings$|satool_uploaded_tools$|satool_plans$|satool_categories$|season_tasks$|season_players$|team_scores$|user_team$|has_joined_team$|team_chat_messages$|satool_user_tools$|event_submissions$|help_requests$|satool_token|app_user|app_users|user_points$|theme|language|satool_theme|satool_language|chat_messages$|satool_tickets$|satool_ticket_replies$)/;
const POINTS_KEY = /^user_points_(\d+)$/;
const KEY_OK = /^[A-Za-z0-9_.:-]{1,100}$/;
const MAX_VALUE = 256 * 1024;

const raw = {
  set: Storage.prototype.setItem,
  remove: Storage.prototype.removeItem,
  clear: Storage.prototype.clear,
};

let installed = false;
let enabled = false;
let currentUserId: number | null = null;
const pending = new Map<string, string | null>();
let timer: ReturnType<typeof setTimeout> | null = null;
let pointsChain: Promise<unknown> = Promise.resolve();
let onPoints: ((points: number) => void) | null = null;

const isLS = (s: Storage) => { try { return s === window.localStorage; } catch { return false; } };

function flush(keepalive = false) {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!enabled || !getToken()) { pending.clear(); return; }
  const batch = [...pending.entries()];
  pending.clear();
  for (const [key, value] of batch) {
    const p = value === null
      ? api("DELETE", `/api/data/${encodeURIComponent(key)}`, undefined, { keepalive })
      : api("PUT", `/api/data/${encodeURIComponent(key)}`, { value }, { keepalive });
    p.catch(() => { /* best effort; next write retries */ });
  }
}

const parseList = (v: string | null): any[] => { try { const x = JSON.parse(v || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };
const sameItem = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b);

function sendSharedOps(key: string, oldValue: string | null, newValue: string | null) {
  const before = new Map(parseList(oldValue).map((i) => [String(i?.id), i]));
  const after = new Map(parseList(newValue).map((i) => [String(i?.id), i]));
  const add: any[] = [], update: any[] = [], remove: any[] = [];
  for (const [id, item] of after) {
    if (!before.has(id)) add.push(item);
    else if (!sameItem(before.get(id), item)) update.push(item);
  }
  for (const [id, item] of before) if (!after.has(id)) remove.push(item.id);
  if (!add.length && !update.length && !remove.length) return;
  api<{ items: any[] }>("POST", `/api/shared/${key}/ops`, { add, update, remove })
    .then((r) => applySharedItems(key, r.items))
    .catch(() => { /* next poll restores the authoritative list */ });
}

function applySharedItems(key: string, items: any[]) {
  const ls = window.localStorage;
  let merged = items;
  if (key === "chat_messages") {
    // Bot/system messages (no real userId) live only in this browser; keep them next to the shared ones.
    const seen = new Set(items.map((i) => String(i?.id)));
    const local = parseList(ls.getItem(key)).filter((i) => !i?.userId && !seen.has(String(i?.id)));
    merged = [...items, ...local].sort((a, b) => Number(a.id) - Number(b.id));
  }
  const next = JSON.stringify(merged);
  if (ls.getItem(key) === next) return;
  raw.set.call(ls, key, next);
  try { window.dispatchEvent(new StorageEvent("storage", { key, newValue: next })); } catch { /* ignore */ }
}

const pollers = new Map<string, ReturnType<typeof setInterval>>();
const migrated = new Set<string>();
async function pullShared(key: string) {
  if (!enabled || !getToken()) return;
  try {
    const { items } = await api<{ items: any[] }>("GET", `/api/shared/${key}`);
    // One-time upload of this user's own items that only exist in this browser (data from before server sharing).
    if (!migrated.has(key) && currentUserId != null) {
      migrated.add(key);
      const onServer = new Set(items.map((i) => String(i?.id)));
      const mine = parseList(window.localStorage.getItem(key)).filter((i) => i && Number(i.userId) === currentUserId && !onServer.has(String(i.id)));
      if (mine.length) {
        const r = await api<{ items: any[] }>("POST", `/api/shared/${key}/ops`, { add: mine.slice(0, 200), update: [], remove: [] });
        applySharedItems(key, r.items);
        return;
      }
    }
    applySharedItems(key, items);
  } catch { /* offline */ }
}
function startSharedSync() {
  for (const [key, every] of Object.entries(SHARED_KEYS)) {
    pullShared(key);
    pollers.set(key, setInterval(() => pullShared(key), every));
  }
}
function stopSharedSync() {
  pollers.forEach((t) => clearInterval(t));
  pollers.clear();
}

function queue(key: string, value: string | null) {
  if (!enabled || LOCAL_ONLY.test(key) || !KEY_OK.test(key)) return;
  if (value !== null && value.length > MAX_VALUE) return;
  pending.set(key, value);
  if (!timer) timer = setTimeout(() => flush(), 600);
}

// ---- site-wide config: visible to everyone (even logged out), written only by admins ----
const isAdminNow = () => { try { return JSON.parse(window.localStorage.getItem("app_user") || "null")?.role === "admin"; } catch { return false; } };
function pushConfig(key: string, value: string) {
  if (!isAdminNow() || !getToken()) return;
  try { api("PUT", `/api/admin/config/${key}`, { value: JSON.parse(value) }).catch(() => {}); } catch { /* not JSON */ }
}
async function pullConfig() {
  try {
    const { config } = await api<{ config: Record<string, unknown> }>("GET", "/api/config");
    for (const key of CONFIG_KEYS) {
      const next = config[key] == null ? null : JSON.stringify(config[key]);
      const cur = window.localStorage.getItem(key);
      if (next === null) {
        // First run after this feature: an admin's existing local value becomes the site-wide one.
        if (cur && isAdminNow()) pushConfig(key, cur);
        continue;
      }
      if (next === cur) continue;
      raw.set.call(window.localStorage, key, next);
      try { window.dispatchEvent(new StorageEvent("storage", { key, newValue: next })); } catch { /* ignore */ }
    }
  } catch { /* offline */ }
}
let configTimer: ReturnType<typeof setInterval> | null = null;
export function startConfigSync() {
  install();
  if (configTimer) return;
  pullConfig();
  configTimer = setInterval(pullConfig, 30000);
}

function sendPointsDelta(delta: number) {
  pointsChain = pointsChain.then(async () => {
    try {
      const r = await api<{ points: number }>("POST", "/api/points/delta", { delta, reason: "client" });
      setBalance(r.points);
    } catch {
      // Server refused (limit / insufficient): snap back to the real balance.
      try { const me = await api<{ user: { points: number } }>("GET", "/api/auth/me"); setBalance(me.user.points); } catch { /* offline */ }
    }
  });
}

export function setBalance(points: number) {
  if (currentUserId == null) return;
  raw.set.call(window.localStorage, `user_points_${currentUserId}`, String(points));
  try {
    const u = JSON.parse(window.localStorage.getItem("app_user") || "null");
    if (u) { u.points = points; raw.set.call(window.localStorage, "app_user", JSON.stringify(u)); }
  } catch { /* ignore */ }
  onPoints?.(points);
}

function install() {
  if (installed) return;
  installed = true;
  Storage.prototype.setItem = function (key: string, value: string) {
    const k = String(key);
    if (enabled && isLS(this)) {
      const m = POINTS_KEY.exec(k);
      if (m && Number(m[1]) === currentUserId) {
        const old = parseInt(this.getItem(k) || "0", 10) || 0;
        const next = parseInt(String(value), 10);
        raw.set.call(this, k, String(value));
        if (Number.isFinite(next) && next !== old) sendPointsDelta(next - old);
        return;
      }
      if (CONFIG_KEYS.includes(k)) {
        raw.set.call(this, k, String(value));
        pushConfig(k, String(value));
        return;
      }
      if (k in SHARED_KEYS) {
        const old = this.getItem(k);
        raw.set.call(this, k, String(value));
        sendSharedOps(k, old, String(value));
        return;
      }
      queue(k, String(value));
    }
    raw.set.call(this, k, String(value));
  };
  Storage.prototype.removeItem = function (key: string) {
    if (enabled && isLS(this)) {
      if (String(key) in SHARED_KEYS) { sendSharedOps(String(key), this.getItem(String(key)), null); }
      else queue(String(key), null);
    }
    raw.remove.call(this, key);
  };
  window.addEventListener("beforeunload", () => flush(true));
}

// Replace all synced local data with what the server holds for this user.
export async function hydrate(userId: number, onPointsChange?: (p: number) => void) {
  install();
  onPoints = onPointsChange ?? null;
  enabled = false;
  currentUserId = userId;
  const { data } = await api<{ data: Record<string, string> }>("GET", "/api/data");
  const ls = window.localStorage;
  for (const k of Object.keys(ls)) if (!LOCAL_ONLY.test(k)) raw.remove.call(ls, k);
  for (const [k, v] of Object.entries(data)) raw.set.call(ls, k, v);
  enabled = true;
  startSharedSync();
}

// Public user directory is mirrored into `app_users` (read-only) for pages that list users.
export async function refreshDirectory() {
  try {
    const { users } = await api<{ users: unknown[] }>("GET", "/api/users");
    raw.set.call(window.localStorage, "app_users", JSON.stringify(users));
  } catch { /* offline */ }
}

export function stopSync() {
  stopSharedSync();
  flush();
  enabled = false;
  currentUserId = null;
  onPoints = null;
  const ls = window.localStorage;
  for (const k of Object.keys(ls)) if (!/^(theme|language|satool_theme|satool_language|maintenance_settings$|site_settings$)/.test(k)) raw.remove.call(ls, k);
}

// Plan gifts sent by other users are delivered through the server inbox.
export async function applyGifts(userId: number) {
  try {
    const { gifts } = await api<{ gifts: { id: number; kind: string; value: string }[] }>("GET", "/api/gifts/inbox");
    for (const g of gifts) {
      await api("POST", `/api/gifts/${g.id}/ack`);
    }
    if (gifts.length) { const { syncPlan } = await import("./economy"); await syncPlan(userId); }
    return gifts.length;
  } catch {
    return 0;
  }
}
