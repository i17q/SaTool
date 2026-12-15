import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { Bell, CheckCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { timeAgoAr } from "@/lib/activity";

interface Item {
  id: number;
  kind: "success" | "info" | "warning" | "error" | string;
  title: string;
  body: string;
  link: string;
  read: boolean;
  timestamp: string;
}

const dot: Record<string, string> = {
  success: "bg-emerald-400",
  warning: "bg-amber-400",
  error: "bg-red-400",
  info: "bg-sky-400",
};

// Notifications come from the server, so every device and browser of the account shows the same list.
export default function Notifications() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const r = await api<{ items: Item[]; unread: number }>("GET", "/api/notifications");
      setItems(r.items);
      setUnread(r.unread);
    } catch { /* offline: keep what we have */ }
  }, [user?.id]);

  useEffect(() => {
    setItems([]); setUnread(0);
    if (!user) return;
    load();
    const t = setInterval(load, 20000);
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVisible); };
  }, [user?.id, load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const markRead = async (ids: number[]) => {
    setItems((prev) => prev.map((i) => (ids.includes(i.id) ? { ...i, read: true } : i)));
    setUnread((u) => Math.max(0, u - ids.length));
    try { await api("POST", "/api/notifications/read", { ids }); } catch { load(); }
  };

  const markAll = async () => {
    setItems((prev) => prev.map((i) => ({ ...i, read: true })));
    setUnread(0);
    try { await api("POST", "/api/notifications/read", { all: true }); } catch { load(); }
  };

  const openItem = (n: Item) => {
    if (!n.read) markRead([n.id]);
    if (n.link) { setOpen(false); setLocation(n.link); }
  };

  return (
    <div className="relative" ref={box}>
      <button
        onClick={() => { setOpen(!open); if (!open) load(); }}
        className="relative grid min-h-[44px] min-w-[44px] place-items-center rounded-lg transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="الإشعارات"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 max-h-[26rem] overflow-y-auto rounded-xl border border-border bg-card shadow-xl sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-[min(22rem,90vw)]">
          <div className="sticky top-0 bg-card px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="font-bold text-sm">الإشعارات</span>
            {unread > 0 && (
              <button onClick={markAll} className="text-xs text-primary flex items-center gap-1 hover:underline">
                <CheckCheck className="w-3.5 h-3.5" /> تحديد الكل كمقروء
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">لا توجد إشعارات بعد</div>
          ) : (
            items.map((n) => (
              <button
                key={n.id}
                onClick={() => openItem(n)}
                className={`w-full text-start px-4 py-3 border-b border-border/60 hover:bg-white/5 flex gap-3 ${n.read ? "" : "bg-primary/5"}`}
              >
                <span className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${n.read ? "bg-muted-foreground/30" : dot[n.kind] || dot.info}`} />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold">{n.title}</span>
                  {n.body && <span className="block text-xs text-muted-foreground mt-0.5 break-words">{n.body}</span>}
                  <span className="block text-[11px] text-muted-foreground mt-1">{timeAgoAr(new Date(n.timestamp).getTime())}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
