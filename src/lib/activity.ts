// Per-user activity log. Only real, completed actions are recorded (the dashboard shows exactly this).
// Stored under user_activity_<id>; the generic store sync mirrors it to the server like other user data.
import { readJSON } from "./safe-storage";

export type ActivityKind = "course" | "cert" | "tool" | "game" | "daily" | "quiz" | "ai" | "points" | "gift" | "other";
export interface ActivityItem { id: string; kind: ActivityKind; text: string; ts: number }

const MAX_ITEMS = 100;
const key = (userId: number | string) => `user_activity_${userId}`;
let currentUser: number | null = null;
export const setActivityUser = (id: number | null) => { currentUser = id; };

export function readActivity(userId: number | string): ActivityItem[] {
  const list = readJSON<ActivityItem[]>(key(userId), []);
  return Array.isArray(list) ? list.filter((a) => a && typeof a.text === "string" && typeof a.ts === "number") : [];
}

export function logActivity(userId: number | string | null | undefined, kind: ActivityKind, text: string) {
  const id = userId ?? currentUser;
  if (id === null || id === undefined) return;
  try {
    const list = readActivity(id);
    const last = list[0];
    if (last && last.text === text && Date.now() - last.ts < 30_000) return; // ignore double fires
    list.unshift({ id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, kind, text, ts: Date.now() });
    localStorage.setItem(key(id), JSON.stringify(list.slice(0, MAX_ITEMS)));
    window.dispatchEvent(new Event("satool-activity"));
  } catch { /* storage unavailable */ }
}

const dayKey = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

/** Distinct calendar days with at least one recorded action, and the current consecutive-day streak. */
export function activityDays(items: ActivityItem[]): { days: number; streak: number } {
  const set = new Set(items.map((a) => dayKey(a.ts)));
  let streak = 0;
  const d = new Date();
  if (!set.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1); // today may not have started yet
  while (set.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate() - 1); }
  return { days: set.size, streak };
}

export function timeAgoAr(ts: number): string {
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return "الآن";
  const m = Math.floor(s / 60); if (m < 60) return `منذ ${m} دقيقة`;
  const h = Math.floor(m / 60); if (h < 24) return `منذ ${h} ساعة`;
  const d = Math.floor(h / 24); if (d < 30) return `منذ ${d} يوم`;
  return new Date(ts).toLocaleDateString("ar");
}
