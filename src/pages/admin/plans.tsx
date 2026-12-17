import CourseTiersEditor from "@/components/admin/CourseTiersEditor";
import EntitlementsEditor from "@/components/admin/EntitlementsEditor";
import AiUsagePanel from "@/components/admin/AiUsagePanel";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, inp, btn, btn2 } from "@/components/admin/AdminShell";

type Id = "basic" | "pro" | "elite";
interface Plan { days: number; points: number; usd: number; defaults: { days: number; points: number; usd: number } }
const NAME: Record<Id, string> = { basic: "الأساسية", pro: "الاحترافية", elite: "النخبة" };

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<Record<Id, Plan> | null>(null);
  const [wa, setWa] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => api<{ plans: Record<Id, Plan>; whatsapp: string }>("GET", "/api/admin/economy").then((r) => { setPlans(r.plans); setWa(r.whatsapp); }).catch((e) => setMsg(errorMessage(e)));
  useEffect(() => { load(); }, []);
  const set = (id: Id, k: "days" | "points" | "usd", v: number) => setPlans((p) => p && { ...p, [id]: { ...p[id], [k]: v } });
  const save = async () => {
    if (!plans) return;
    try {
      const body = Object.fromEntries((Object.keys(NAME) as Id[]).map((id) => [id, { days: plans[id].days, points: plans[id].points, usd: plans[id].usd }]));
      await api("PUT", "/api/admin/economy", { plans: body, whatsapp: wa.replace(/\D/g, "") });
      setMsg("تم الحفظ. الأسعار الجديدة تظهر للجميع فوراً، والاشتراكات الحالية لا تتغير."); load();
    } catch (e) { setMsg(errorMessage(e)); }
  };
  return (
    <AdminShell title="الخطط والأسعار" subtitle="الخطة المجانية دائمة وثابتة. الأسعار تُطبّق على السيرفر عند الشراء بالنقاط، والدفع بالدولار يتم يدوياً عبر واتساب." msg={msg}>
      {!plans ? <p className="text-muted-foreground">جارٍ التحميل</p> : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {(Object.keys(NAME) as Id[]).map((id) => (
              <section key={id} className={`${box} space-y-3`}>
                <h2 className="font-bold">{NAME[id]}</h2>
                <label className="block text-sm">المدة (أيام)<input type="number" min={1} value={plans[id].days} onChange={(e) => set(id, "days", Number(e.target.value))} className={inp} /></label>
                <label className="block text-sm">السعر بالنقاط<input type="number" min={1} value={plans[id].points} onChange={(e) => set(id, "points", Number(e.target.value))} className={inp} /></label>
                <label className="block text-sm">السعر بالدولار<input type="number" min={0.01} step="0.01" value={plans[id].usd} onChange={(e) => set(id, "usd", Number(e.target.value))} className={inp} /></label>
                <button className="text-xs text-muted-foreground underline" onClick={() => setPlans({ ...plans, [id]: { ...plans[id], ...plans[id].defaults } })}>استرجاع الافتراضي ({plans[id].defaults.points} نقطة / ${plans[id].defaults.usd})</button>
              </section>
            ))}
          </div>
          <section className={`${box} space-y-2`}>
            <label className="block text-sm">رقم واتساب لاستلام طلبات الدفع (بالصيغة الدولية بدون + أو مسافات)<input dir="ltr" value={wa} onChange={(e) => setWa(e.target.value)} className={`${inp} max-w-xs`} /></label>
            <div className="flex gap-2"><button className={btn} onClick={save}>حفظ الكل</button><button className={btn2} onClick={load}>تراجع</button></div>
          </section>
        </>
      )}
      <AiUsagePanel />
      <EntitlementsEditor />
      <CourseTiersEditor />
    </AdminShell>
  );
}
