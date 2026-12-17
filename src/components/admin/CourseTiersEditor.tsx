import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { box, btn } from "@/components/admin/AdminShell";

type Tier = "free" | "paid" | "advanced";
const TIER_NAME: Record<Tier, string> = { free: "مجاني", paid: "مدفوع", advanced: "مدفوع متقدم" };

// Admin control of which course is free, paid or advanced. Server enforces it on every video request.
export default function CourseTiersEditor() {
  const [tiers, setTiers] = useState<Record<string, Tier> | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    api<{ tiers: Record<string, Tier> }>("GET", "/api/courses/tiers").then((r) => setTiers(r.tiers)).catch((e) => setMsg(errorMessage(e)));
  }, []);
  const save = async () => {
    if (!tiers) return;
    try {
      const r = await api<{ tiers: Record<string, Tier> }>("PUT", "/api/admin/course-tiers", { tiers });
      setTiers(r.tiers); setMsg("تم حفظ تصنيف الكورسات.");
    } catch (e) { setMsg(errorMessage(e)); }
  };
  if (!tiers) return <p className="text-muted-foreground">{msg || "جارٍ التحميل"}</p>;
  const ids = Object.keys(tiers).map(Number).sort((a, b) => a - b);
  return (
    <section className={`${box} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold">تصنيف الكورسات</h2>
          <p className="text-xs text-muted-foreground">المجاني متاح للجميع. المدفوع والمتقدم يتطلبان ميزة الباقة من جدول الحدود.</p>
        </div>
        <button className={btn} onClick={save}>حفظ التصنيف</button>
      </div>
      {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {ids.map((id) => (
          <label key={id} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm">
            <span>كورس {id}</span>
            <select className="rounded bg-background border px-2 py-1" value={tiers[String(id)]}
              onChange={(e) => setTiers((t) => t && { ...t, [String(id)]: e.target.value as Tier })}>
              {(Object.keys(TIER_NAME) as Tier[]).map((t) => <option key={t} value={t}>{TIER_NAME[t]}</option>)}
            </select>
          </label>
        ))}
      </div>
    </section>
  );
}
