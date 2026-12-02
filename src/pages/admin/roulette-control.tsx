import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, inp, btn } from "@/components/admin/AdminShell";

interface R { enabled: boolean; prizes: number[]; playedToday: number; players: number; paidTotal: number }

export default function AdminRouletteControlPage() {
  const [r, setR] = useState<R | null>(null);
  const [prizes, setPrizes] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [msg, setMsg] = useState("");
  const load = () => api<R>("GET", "/api/admin/roulette").then((x) => { setR(x); setPrizes(x.prizes.join(", ")); setEnabled(x.enabled); }).catch((e) => setMsg(errorMessage(e)));
  useEffect(() => { load(); }, []);
  const parsed = prizes.split(/[,،\s]+/).filter(Boolean).map(Number);
  const valid = parsed.length >= 4 && parsed.length <= 16 && parsed.every((p) => Number.isInteger(p) && p >= 0 && p <= 500);
  const save = async () => { try { await api("PUT", "/api/admin/roulette", { enabled, prizes: parsed }); setMsg("تم الحفظ، التغيير يسري فوراً"); load(); } catch (e) { setMsg(errorMessage(e)); } };
  const avg = valid ? (parsed.reduce((a, b) => a + b, 0) / parsed.length).toFixed(1) : "-";

  return (
    <AdminShell title="التحكم بالروليت" subtitle="لكل عضو دورة واحدة يومياً بتوقيت دبي، والسحب يتم على السيرفر." msg={msg}>
      {r && (
        <div className="grid grid-cols-3 gap-3">
          {([["لعبوا اليوم", r.playedToday], ["لاعبون إجمالاً", r.players], ["نقاط موزّعة", r.paidTotal]] as const).map(([l, v]) => <div key={l} className={`${box} text-center`}><div className="text-2xl font-bold">{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>)}
        </div>
      )}
      <section className={`${box} space-y-3`}>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />العجلة مفعّلة</label>
        <label className="block text-sm">قيم الجوائز (من 4 إلى 16 قيمة، كل قيمة من 0 إلى 500، مفصولة بفاصلة). كل قيمة لها نفس احتمال الأخرى، وتكرارها يرفع احتمالها.
          <input dir="ltr" value={prizes} onChange={(e) => setPrizes(e.target.value)} className={`${inp} mt-1`} /></label>
        <p className="text-xs text-muted-foreground">متوسط الجائزة للدورة الواحدة: {avg} نقطة{!valid && <span className="text-red-400"> · القيم غير صالحة</span>}</p>
        <button className={btn} disabled={!valid} onClick={save}>حفظ</button>
      </section>
    </AdminShell>
  );
}
