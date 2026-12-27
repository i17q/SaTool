import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpLeft, Coins, History, RefreshCw } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api, errorMessage } from "@/lib/api";

interface PointMovement {
  delta: number;
  reason: string;
  at: string;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("ar-AE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function PointsSystem() {
  const { user, refreshUser } = useAuth();
  const [items, setItems] = useState<PointMovement[] | null>(null);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const result = await api<{ items: PointMovement[] }>("GET", "/api/points/log");
      setItems(Array.isArray(result.items) ? result.items : []);
      await refreshUser();
    } catch (e) {
      setError(errorMessage(e));
      setItems([]);
    }
  };

  useEffect(() => {
    let alive = true;
    api<{ items: PointMovement[] }>("GET", "/api/points/log")
      .then((result) => { if (alive) setItems(Array.isArray(result.items) ? result.items : []); })
      .catch((e) => { if (alive) { setError(errorMessage(e)); setItems([]); } });
    return () => { alive = false; };
  }, [user?.id]);

  const balance = Math.max(0, Number(user?.points) || 0);

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-[1.2fr_1fr]">
        <div className="rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-card p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Coins className="h-4 w-4 text-cyan-600 dark:text-cyan-300" />
            رصيد النقاط الحالي
          </div>
          <div className="mt-3 flex items-end gap-2">
            <span className="text-4xl font-black tabular-nums tracking-tight text-foreground">{balance.toLocaleString("ar-AE")}</span>
            <span className="pb-1 text-sm text-muted-foreground">نقطة</span>
          </div>
          <div className="mt-5 flex items-center justify-between text-xs text-muted-foreground">
            <span>التقدم للمستوى التالي</span>
            <span className="tabular-nums">{progress}/100</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-cyan-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="flex flex-col justify-center rounded-3xl border border-border bg-card p-6">
          <p className="text-sm font-semibold text-foreground">رصيدك المعتمد</p>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">يُعرض هنا الرصيد المسجل في حسابك مباشرة من الخادم، وتظهر تفاصيل الإضافة والخصم في سجل الحركات بالأسفل.</p>
          <p className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300"><Coins className="h-4 w-4" /> رصيد موثوق ومحدّث من SaTool</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-border bg-card">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold">سجل حركات النقاط</h2>
              <p className="mt-1 text-xs text-muted-foreground">آخر 60 حركة مسجلة في الخادم</p>
            </div>
          </div>
          <button type="button" onClick={load} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold transition-colors hover:border-cyan-500/40 hover:bg-cyan-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500">
            <RefreshCw className="h-4 w-4" />
            تحديث
          </button>
        </header>

        <div className="p-4 sm:p-6">
          {error && <p role="alert" className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          {items === null ? (
            <p className="py-10 text-center text-sm text-muted-foreground">جارٍ تحميل سجل النقاط…</p>
          ) : items.length === 0 ? (
            <div className="py-10 text-center">
              <History className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-3 font-semibold">لا توجد حركات نقاط حتى الآن</p>
              <p className="mt-1 text-sm text-muted-foreground">ستظهر هنا النقاط التي تكسبها أو تستخدمها.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item, index) => {
                const positive = Number(item.delta) > 0;
                return (
                  <article key={`${item.at}-${index}`} className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background/60 p-3 sm:p-4">
                    <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${positive ? "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" : "bg-orange-500/10 text-orange-700 dark:text-orange-300"}`}>
                      {positive ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpLeft className="h-5 w-5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.reason || (positive ? "إضافة نقاط" : "استخدام نقاط")}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{formatDate(item.at)}</p>
                    </div>
                    <p className={`shrink-0 text-sm font-black tabular-nums ${positive ? "text-cyan-700 dark:text-cyan-300" : "text-orange-700 dark:text-orange-300"}`} dir="ltr">
                      {positive ? "+" : ""}{Number(item.delta).toLocaleString("en-US")}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
