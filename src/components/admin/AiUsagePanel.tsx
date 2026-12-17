import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { box, inp, btn, btn2 } from "@/components/admin/AdminShell";

// Counts for one period (today or this month) as the server reports them.
interface Totals { calls: number; ok: number; failed: number; usageUnknown: number; tokens: number; inputTokens: number; outputTokens: number }
interface ServiceRow extends Totals { service: string }
interface Period { total: Totals; byService: ServiceRow[] }
interface Stats {
  enabled: boolean; dailyTokens: number; capActive: boolean; reservedNow: number;
  today: Period; month: Period; usedToday: number; usedMonth: number;
}

const SERVICE_NAME: Record<string, string> = {
  assistant: "مساعد الموقع",
  support: "رد الدعم التلقائي",
  bounty_grader: "تصحيح Bounty",
  explain: "شرح الفحص الأمني",
  daily_report: "التقرير اليومي",
};
const n = (v: number) => v.toLocaleString("en-US");

// Admin panel for AI usage: today and this month, per service, failures and calls without usage data,
// and the daily token cap (on/off and the number). Saving the cap applies at the next AI call.
export default function AiUsagePanel() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [cap, setCap] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api<Stats>("GET", "/api/admin/ai-budget")
    .then((s) => { setStats(s); setCap(s.dailyTokens ? String(s.dailyTokens) : ""); })
    .catch((e) => setMsg(errorMessage(e)));
  useEffect(() => { load(); }, []);

  const save = async (patch: { enabled?: boolean; dailyTokens?: number }) => {
    setBusy(true); setMsg("");
    try {
      const s = await api<Stats>("PUT", "/api/admin/ai-budget", patch);
      setStats(s); setCap(s.dailyTokens ? String(s.dailyTokens) : "");
      setMsg("تم الحفظ");
    } catch (e) { setMsg(errorMessage(e)); }
    finally { setBusy(false); }
  };

  const saveCap = () => {
    const v = Number(cap);
    if (!Number.isInteger(v) || v < 0) { setMsg("أدخل عدداً صحيحاً (0 يعني بلا سقف)"); return; }
    save({ dailyTokens: v });
  };

  if (!stats) return <section className={box}><p className="text-sm text-muted-foreground">{msg || "جارٍ التحميل..."}</p></section>;

  const unknownShare = stats.today.total.calls ? Math.round((stats.today.total.usageUnknown / stats.today.total.calls) * 100) : 0;

  return (
    <section className={`${box} space-y-4`} aria-labelledby="ai-usage-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="ai-usage-title" className="text-lg font-bold">استهلاك الذكاء الاصطناعي</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stats.capActive ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-700"}`}>
          {stats.capActive ? `السقف مفعّل: ${n(stats.dailyTokens)} توكن يومياً` : "السقف غير مفعّل"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="توكنات اليوم" value={n(stats.usedToday)} />
        <Stat label="توكنات الشهر" value={n(stats.usedMonth)} />
        <Stat label="طلبات اليوم" value={n(stats.today.total.calls)} />
        <Stat label="طلبات فاشلة اليوم" value={n(stats.today.total.failed)} warn={stats.today.total.failed > 0} />
        <Stat label="بلا بيانات استخدام اليوم" value={`${n(stats.today.total.usageUnknown)} (${unknownShare}%)`} warn={stats.today.total.usageUnknown > 0} />
        <Stat label="محجوز الآن (تقدير)" value={n(stats.reservedNow)} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-right text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="py-2 font-medium">الخدمة</th>
              <th className="py-2 font-medium">طلبات اليوم</th>
              <th className="py-2 font-medium">ناجحة</th>
              <th className="py-2 font-medium">فاشلة</th>
              <th className="py-2 font-medium">بلا بيانات</th>
              <th className="py-2 font-medium">إدخال اليوم</th>
              <th className="py-2 font-medium">إخراج اليوم</th>
              <th className="py-2 font-medium">توكنات اليوم</th>
              <th className="py-2 font-medium">توكنات الشهر</th>
            </tr>
          </thead>
          <tbody>
            {stats.today.byService.length === 0 && (
              <tr><td colSpan={9} className="py-4 text-center text-muted-foreground">لا توجد طلبات اليوم</td></tr>
            )}
            {stats.today.byService.map((s) => {
              const m = stats.month.byService.find((x) => x.service === s.service);
              return (
                <tr key={s.service} className="border-b border-border/60">
                  <td className="py-2 font-medium">{SERVICE_NAME[s.service] || s.service}</td>
                  <td className="py-2 tabular-nums">{n(s.calls)}</td>
                  <td className="py-2 tabular-nums">{n(s.ok)}</td>
                  <td className="py-2 tabular-nums">{n(s.failed)}</td>
                  <td className="py-2 tabular-nums">{n(s.usageUnknown)}</td>
                  <td className="py-2 tabular-nums">{n(s.inputTokens)}</td>
                  <td className="py-2 tabular-nums">{n(s.outputTokens)}</td>
                  <td className="py-2 tabular-nums">{n(s.tokens)}</td>
                  <td className="py-2 tabular-nums">{n(m?.tokens ?? 0)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        الطلبات "بلا بيانات" لم يرجع فيها المزوّد حقل الاستخدام، وتُحتسب بتقدير الحجز. الفاشلة لا تُحتسب فيها توكنات.
      </p>

      <div className="space-y-2 border-t border-border pt-4">
        <label className="block text-sm font-medium" htmlFor="ai-cap">السقف اليومي للتوكنات (0 = بلا سقف)</label>
        <div className="flex flex-wrap gap-2">
          <input id="ai-cap" dir="ltr" inputMode="numeric" className={`${inp} max-w-xs`} value={cap} onChange={(e) => setCap(e.target.value.replace(/[^\d]/g, ""))} />
          <button className={btn} disabled={busy} onClick={saveCap}>حفظ السقف</button>
          {stats.capActive
            ? <button className={btn2} disabled={busy} onClick={() => save({ enabled: false })}>إيقاف السقف</button>
            : <button className={btn2} disabled={busy || !(Number(cap) > 0)} onClick={() => save({ enabled: true, dailyTokens: Number(cap) })}>تفعيل السقف</button>}
        </div>
        {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      </div>
    </section>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${warn ? "border-amber-500/50 bg-amber-500/5" : "border-border/70"}`}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-lg font-bold tabular-nums">{value}</div>
    </div>
  );
}
