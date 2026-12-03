// Maintenance status comes from the server (GET /api/maintenance). The server also refuses API calls
// from non-admins while it is active; what this file drives is only the page people see.
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";

export interface MaintenanceStatus {
  active: boolean;
  upcoming: boolean;
  bypass?: boolean;
  mode: "full" | "partial";
  affected: string[];
  sections: { id: string; label: string; routes: string[] }[];
  title: string;
  message: string;
  startAt: string | null;
  endAt: string | null;
  progress: number;
  updates: { text: string; done: boolean }[];
  links: Record<string, string>;
  updatedAt: string | null;
  serverTime: string;
}

type Listener = (s: MaintenanceStatus | null) => void;
let current: MaintenanceStatus | null = null;
let skew = 0; // server clock minus this device's clock, so the countdown matches for everyone
const listeners = new Set<Listener>();

export const serverNow = () => Date.now() + skew;

export async function refreshMaintenance(): Promise<void> {
  try {
    const s = await api<MaintenanceStatus>("GET", "/api/maintenance");
    skew = Date.parse(s.serverTime) - Date.now();
    current = s;
    listeners.forEach((l) => l(s));
  } catch { /* offline: keep what we know */ }
}

// which section does this address belong to
export function sectionOf(s: MaintenanceStatus, firstSegment: string) {
  return s.sections.find((x) => x.routes.includes(firstSegment));
}
export function affectsRoute(s: MaintenanceStatus, firstSegment: string): boolean {
  if (!s.active) return false;
  if (s.mode === "full") return true;
  const sec = sectionOf(s, firstSegment);
  return Boolean(sec && s.affected.includes(sec.id));
}

export function useMaintenance(userKey?: number | string | null) {
  const [status, setStatus] = useState<MaintenanceStatus | null>(current);
  useEffect(() => {
    listeners.add(setStatus);
    refreshMaintenance();
    const iv = setInterval(refreshMaintenance, 30000);
    const now = () => refreshMaintenance();
    window.addEventListener("satool-maintenance", now);
    window.addEventListener("focus", now);
    return () => { listeners.delete(setStatus); clearInterval(iv); window.removeEventListener("satool-maintenance", now); window.removeEventListener("focus", now); };
  }, []);
  // signing in or out can change whether this person is let through
  useEffect(() => { refreshMaintenance(); }, [userKey]);
  const refresh = useCallback(() => refreshMaintenance(), []);
  return { status, refresh };
}
