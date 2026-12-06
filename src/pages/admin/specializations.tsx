import { useCallback, useEffect, useState } from "react";
import { api, errorMessage, ApiError } from "@/lib/api";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

interface Row { custom?: boolean; level?: string; hours?: number; desc?: string; goals?: string[]; skills?: string[]; prereqs?: string[]; maintenance: boolean; id: string; ar: string; icon: string; cat: string; published: boolean; trackIds: string[]; available: boolean; lessons: number; learners: number }
interface Res { categories: { id: string; name: string }[]; specs: Row[]; tracks: { id: string; title: string; published: boolean }[] }

export default function AdminSpecializations() {
  const [d, setD] = useState<Res | null>(null);
  const [msg, setMsg] = useState("");
  const [f, setF] = useState<null | { id: string; isNew: boolean; ar: string; en: string; icon: string; cat: string; level: string; hours: number; desc: string; goals: string; skills: string }>(null);
  const inp = "w-full rounded-lg border bg-background px-3 py-2 text-sm";
  const blank = () => setF({ id: "", isNew: true, ar: "", en: "", icon: "📘", cat: "dev", level: "beginner", hours: 10, desc: "", goals: "", skills: "" });
  const edit = (r: Row) => setF({ id: r.id, isNew: false, ar: r.ar, en: "", icon: r.icon, cat: r.cat, level: r.level || "beginner", hours: r.hours || 10, desc: r.desc || "", goals: (r.goals || []).join("\n"), skills: (r.skills || []).join("\n") });
  const saveSpec = async () => {
    if (!f) return;
    try { await api("PUT", `/api/admin/learn/spec-catalog/${f.id}`, { spec: { ar: f.ar, en: f.en, icon: f.icon, cat: f.cat, level: f.level, hours: f.hours, desc: f.desc, goals: f.goals, skills: f.skills } }); setMsg(f.isNew ? "تم إنشاء التخصص. هو مخفي وفي الصيانة حتى تربطه بمسار منشور وتفتحه." : "تم حفظ التخصص"); setF(null); load(); }
    catch (e) { setMsg(e instanceof ApiError && e.data?.message ? e.data.message : errorMessage(e)); }
  };
  const delSpec = async (r: Row) => {
    if (!confirm(`حذف التخصص «${r.ar}»؟`)) return;
    try { await api("DELETE", `/api/admin/learn/spec-catalog/${r.id}`); setMsg("تم الحذف"); load(); } catch (e) { setMsg(e instanceof ApiError && e.data?.message ? e.data.message : errorMessage(e)); }
  };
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
      <div className="flex justify-end mb-3"><button onClick={blank} className={btn2}>+ تخصص جديد</button></div>
      {f && (
        <div className={`${box} space-y-3 mb-3`}>
          <h2 className="font-bold">{f.isNew ? "تخصص جديد" : `تعديل: ${f.ar}`}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input className={inp} dir="ltr" placeholder="المعرّف بالإنجليزية، مثل data-science" value={f.id} disabled={!f.isNew} onChange={(e) => setF({ ...f, id: e.target.value.toLowerCase() })} />
            <input className={inp} placeholder="الاسم بالعربية" value={f.ar} onChange={(e) => setF({ ...f, ar: e.target.value })} />
            <input className={inp} dir="ltr" placeholder="الاسم بالإنجليزية (اختياري)" value={f.en} onChange={(e) => setF({ ...f, en: e.target.value })} />
            <input className={inp} placeholder="أيقونة (إيموجي)" value={f.icon} onChange={(e) => setF({ ...f, icon: e.target.value })} />
            <select className={inp} value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>{d.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select className={inp} value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}><option value="beginner">مبتدئ</option><option value="intermediate">متوسط</option><option value="advanced">متقدم</option></select>
            <input className={inp} type="number" min={1} placeholder="الساعات التقديرية" value={f.hours} onChange={(e) => setF({ ...f, hours: Number(e.target.value) })} />
          </div>
          <textarea className={inp} rows={2} placeholder="وصف التخصص" value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} />
          <div className="grid sm:grid-cols-2 gap-3">
            <textarea className={inp} rows={3} placeholder="ما سيتعلمه الطالب، سطر لكل نقطة" value={f.goals} onChange={(e) => setF({ ...f, goals: e.target.value })} />
            <textarea className={inp} rows={3} placeholder="المهارات، سطر لكل مهارة" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} />
          </div>
          <div className="flex gap-2"><button onClick={saveSpec} className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm">حفظ</button><button onClick={() => setF(null)} className={btn2}>إلغاء</button></div>
        </div>)}
      <div className={`${box} p-0 overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-muted-foreground"><th className="p-3 text-start">التخصص</th><th className="p-3 text-start">المسارات المرتبطة</th><th className="p-3">الدروس</th><th className="p-3">المتعلمون</th><th className="p-3">الحالة</th><th className="p-3">نشر</th><th className="p-3">الصيانة</th></tr></thead>
          <tbody>{d.specs.map((r) => (
            <tr key={r.id} className="border-b border-border last:border-0 align-top">
              <td className="p-3">{r.icon} {r.ar} <code className="text-xs text-muted-foreground">{r.id}</code>{r.custom && <div className="flex gap-2 mt-1"><button onClick={() => edit(r)} className="text-xs text-primary underline">تعديل</button><button onClick={() => delSpec(r)} className="text-xs text-rose-400 underline">حذف</button></div>}</td>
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
