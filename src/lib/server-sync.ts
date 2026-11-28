// Keeps the browser's localStorage in step with the server for the logged-in user.
// Existing pages keep calling localStorage; writes are mirrored to /api/data in the background.
// Identity and the points balance are server-owned and never written through the generic store.
import { api, getToken } from "./api";

const LOCAL_ONLY = /^(satool_token|app_user|app_users|user_points$|theme|language|satool_theme|satool_language)/;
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

function queue(key: string, value: string | null) {
  if (!enabled || LOCAL_ONLY.test(key) || !KEY_OK.test(key)) return;
  if (value !== null && value.length > MAX_VALUE) return;
  pending.set(key, value);
  if (!timer) timer = setTimeout(() => flush(), 600);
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
      queue(k, String(value));
    }
    raw.set.call(this, k, String(value));
  };
  Storage.prototype.removeItem = function (key: string) {
    if (enabled && isLS(this)) queue(String(key), null);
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
}

// Public user directory is mirrored into `app_users` (read-only) for pages that list users.
export async function refreshDirectory() {
  try {
    const { users } = await api<{ users: unknown[] }>("GET", "/api/users");
    raw.set.call(window.localStorage, "app_users", JSON.stringify(users));
  } catch { /* offline */ }
}

export function stopSync() {
  flush();
  enabled = false;
  currentUserId = null;
  onPoints = null;
  const ls = window.localStorage;
  for (const k of Object.keys(ls)) if (!/^(theme|language|satool_theme|satool_language)/.test(k)) raw.remove.call(ls, k);
}

// Plan gifts sent by other users are delivered through the server inbox.
export async function applyGifts(userId: number) {
  try {
    const { gifts } = await api<{ gifts: { id: number; kind: string; value: string }[] }>("GET", "/api/gifts/inbox");
    for (const g of gifts) {
      if (g.kind === "plan") window.localStorage.setItem(`user_plan_${userId}`, g.value);
      await api("POST", `/api/gifts/${g.id}/ack`);
    }
    return gifts.length;
  } catch {
    return 0;
  }
}
