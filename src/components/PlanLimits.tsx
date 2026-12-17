import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Plan = "free" | "basic" | "pro" | "elite";
interface Feature {
  id: string; section: string; label: string; kind: "bool" | "limit"; period: string | null;
  plan: Plan; allowed: boolean; value: number | boolean; used?: number; remaining?: number;
}
interface Me { plan: Plan; expiresAt: string | null; features: Feature[] }

const PLAN_NAME: Record<Plan, string> = { free: "مجانية", basic: "الأساسية", pro: "الاحترافية", elite: "النخبة" };
const PERIOD_NAME: Record<string, string> = { day: "اليوم", month: "هذا الشهر", total: "الإجمالي" };

// "Your plan limits" panel: what the signed-in user can use, with usage and remaining counts.
// Data comes from the server; the browser only displays it.
export default function PlanLimits() {
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    api<Me>("GET", "/api/plans/entitlements").then(setMe).catch(() => setErr(true));
  }, []);
  if (err) return null;
  if (!me) return null;
  return (
    <section className="relative z-10 mx-auto my-8 max-w-4xl rounded-2xl border border-white/10 bg-black/40 p-5 text-white backdrop-blur">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">حدود باقتك: {PLAN_NAME[me.plan]}</h2>
        {me.expiresAt && <span className="text-xs text-white/60">ينتهي: {new Date(me.expiresAt).toLocaleDateString("ar")}</span>}
        {me.plan !== "elite" && <a href="/plans" className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm hover:bg-blue-500">ترقية الاشتراك</a>}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {me.features.map((f) => (
          <div key={f.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
            <span>{f.label}</span>
            {f.kind === "bool" ? (
              <span className={f.allowed ? "text-emerald-400" : "text-amber-400"}>{f.allowed ? "مفتوح" : "مقفل"}</span>
            ) : (
              <span className={f.allowed ? "text-white/80" : "text-amber-400"}>
                {f.used ?? 0} / {String(f.value)}{f.period ? ` (${PERIOD_NAME[f.period]})` : ""}
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-white/50">النقاط المشتراة منفصلة عن نقاط الاشتراك، ولا تُحذف عند انتهاء الاشتراك.</p>
    </section>
  );
}
