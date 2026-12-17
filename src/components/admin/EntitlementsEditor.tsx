import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { box, inp, btn, btn2 } from "@/components/admin/AdminShell";

type Plan = "free" | "basic" | "pro" | "elite";
const PLANS: Plan[] = ["free", "basic", "pro", "elite"];
const PLAN_NAME: Record<Plan, string> = { free: "مجانية", basic: "الأساسية", pro: "الاحترافية", elite: "النخبة" };
const SECTION_NAME: Record<string, string> = {
  roadmap: "خارطة التعلم", labs: "المختبرات", learning_room: "غرفة التعلم", assessments: "الاختبارات والتقييمات",
  bounty: "Bounty Lab", marketplace: "متجر الأدوات", ai_tools: "أدوات الذكاء الاصطناعي", support: "الدعم الفني", uploads: "الملفات",
};
const PERIOD_NAME: Record<string, string> = { day: "يومياً", month: "شهرياً", total: "إجمالاً" };

interface Feature {
  id: string; section: string; label: string; kind: "bool" | "limit"; period: string | null;
  values: Record<Plan, boolean | number>; defaults: Record<Plan, boolean | number>;
}

// Admin editor for every plan limit. Only values that differ from the code defaults are saved as overrides.
export default function EntitlementsEditor() {
  const [features, setFeatures] = useState<Feature[] | null>(null);
  const [msg, setMsg] = useState("");
  const load = () => api<{ features: Feature[] }>("GET", "/api/admin/entitlements")
    .then((r) => setFeatures(r.features)).catch((e) => setMsg(errorMessage(e)));
  useEffect(() => { load(); }, []);

  const setValue = (id: string, plan: Plan, v: boolean | number) =>
    setFeatures((fs) => fs && fs.map((f) => (f.id === id ? { ...f, values: { ...f.values, [plan]: v } } : f)));

  const save = async () => {
    if (!features) return;
    const overrides: Record<string, Partial<Record<Plan, boolean | number>>> = {};
    for (const f of features) {
      for (const p of PLANS) {
        if (f.values[p] !== f.defaults[p]) (overrides[f.id] ??= {})[p] = f.values[p];
      }
    }
    try {
      const r = await api<{ features: Feature[] }>("PUT", "/api/admin/entitlements", { values: overrides });
      setFeatures(r.features);
      setMsg("تم الحفظ. تظهر الحدود الجديدة فوراً على السيرفر.");
    } catch (e) { setMsg(errorMessage(e)); }
  };

  if (!features) return <p className="text-muted-foreground">{msg || "جارٍ تحميل الحدود"}</p>;
  const sections = Array.from(new Set(features.map((f) => f.section)));

  return (
    <section className={`${box} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold">حدود كل باقة في كل قسم</h2>
          <p className="text-xs text-muted-foreground">تُطبّق على السيرفر في كل المسارات. القيمة 0 تعني مقفلاً.</p>
        </div>
        <button className={btn} onClick={save}>حفظ الحدود</button>
      </div>
      {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
      {sections.map((sec) => (
        <div key={sec} className="space-y-2">
          <h3 className="text-sm font-semibold">{SECTION_NAME[sec] || sec}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-right text-muted-foreground">
                  <th className="p-2 font-normal">الميزة</th>
                  {PLANS.map((p) => <th key={p} className="p-2 font-normal">{PLAN_NAME[p]}</th>)}
                </tr>
              </thead>
              <tbody>
                {features.filter((f) => f.section === sec).map((f) => (
                  <tr key={f.id} className="border-t border-border/40">
                    <td className="p-2">
                      {f.label}
                      {f.kind === "limit" && f.period && <span className="text-xs text-muted-foreground"> ({PERIOD_NAME[f.period]})</span>}
                    </td>
                    {PLANS.map((p) => (
                      <td key={p} className="p-2">
                        {f.kind === "bool" ? (
                          <input type="checkbox" checked={Boolean(f.values[p])} onChange={(e) => setValue(f.id, p, e.target.checked)} />
                        ) : (
                          <input type="number" min={0} step={1} className={`${inp} w-24`} value={Number(f.values[p])}
                            onChange={(e) => setValue(f.id, p, Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <div className="flex justify-end"><button className={btn2} onClick={load}>إعادة التحميل</button></div>
    </section>
  );
}
