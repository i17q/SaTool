import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

interface Row { maintenance: boolean; id: string; ar: string; icon: string; cat: string; published: boolean; trackIds: string[]; available: boolean; lessons: number; learners: number }
interface Res { specs: Row[]; tracks: { id: string; title: string; published: boolean }[] }

export default function AdminSpecializations() {
  const [d, setD] = useState<Res | null>(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api<Res>("GET", "/api/admin/learn/specs").then(setD).catch((e) => setMsg(errorMessage(e))), []);
  useEffect(() => { load(); }, [load]);

  const save = async (r: Row, patch: Partial<Row>) => {
    const n = { ...r, ...patch };
    try { await api("PUT", `/api/admin/learn/specs/${r.id}`, { published: n.published, trackIds: n.trackIds, maintenance: n.maintenance }); setMsg("تم الحفظ"); load(); }
    catch (e) { setMsg(errorMessage(e)); }
  };
  if (!d) return <AdminShell title="التخصصات" msg={msg}><div className={box}>جارٍ التحميل...</div></AdminShell>;
  return (
    <AdminShell title="التخصصات" subtitle="يظهر التخصص للمستخدمين كـ«متاح» فقط إذا كان منشوراً وفيه مسار واحد على الأقل منشور وله دروس" msg={msg}>
      <div className={`${box} p-0 overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-muted-foreground"><th className="p-3 text-start">التخصص</th><th className="p-3 text-start">المسارات المرتبطة</th><th className="p-3">الدروس</th><th className="p-3">المتعلمون</th><th className="p-3">الحالة</th><th className="p-3">نشر</th><th className="p-3">الصيانة</th></tr></thead>
          <tbody>{d.specs.map((r) => (
            <tr key={r.id} className="border-b border-border last:border-0 align-top">
              <td className="p-3">{r.icon} {r.ar} <code className="text-xs text-muted-foreground">{r.id}</code></td>
              <td className="p-3"><div className="flex flex-wrap gap-2">{d.tracks.map((t) => (
                <label key={t.id} className="flex items-center gap-1 text-xs rounded border px-2 py-1 cursor-pointer"><input type="checkbox" checked={r.trackIds.includes(t.id)} onChange={(e) => save(r, { trackIds: e.target.checked ? [...r.trackIds, t.id] : r.trackIds.filter((x) => x !== t.id) })} />{t.title}{!t.published && " (مخفي)"}</label>))}</div></td>
              <td className="p-3 text-center">{r.lessons}</td><td className="p-3 text-center">{r.learners}</td>
              <td className="p-3 text-center"><span className={`rounded-full px-2.5 py-1 text-xs ${r.available ? "bg-green-500/15 text-green-400" : "bg-secondary"}`}>{r.maintenance ? "تحت الصيانة" : r.available ? "متاح" : r.published ? "منشور بلا محتوى" : "قيد التجهيز"}</span></td>
              <td className="p-3 text-center"><button onClick={() => save(r, { published: !r.published })} className={btn2}>{r.published ? "إخفاء" : "نشر"}</button></td>
              <td className="p-3 text-center"><button onClick={() => save(r, { maintenance: !r.maintenance })} className={btn2}>{r.maintenance ? "فتح التخصص" : "وضع الصيانة"}</button></td>
            </tr>))}</tbody>
        </table>
      </div>
    </AdminShell>
  );
}
