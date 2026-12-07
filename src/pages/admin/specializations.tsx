import { useCallback, useEffect, useState } from "react";
import { api, errorMessage, ApiError } from "@/lib/api";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

interface Ready { ok: boolean; block: string[]; warn: string[]; published: number; drafts: number }
interface Row { ready?: Ready; custom?: boolean; level?: string; hours?: number; desc?: string; goals?: string[]; skills?: string[]; prereqs?: string[]; maintenance: boolean; id: string; ar: string; icon: string; cat: string; published: boolean; trackIds: string[]; available: boolean; lessons: number; learners: number }
interface Res { categories: { id: string; name: string }[]; specs: Row[]; tracks: { id: string; title: string; published: boolean }[] }

export default function AdminSpecializations() {
  const [d, setD] = useState<Res | null>(null);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState<"all" | "open" | "maint" | "custom">("all");
  const [q, setQ] = useState("");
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
    catch (e) { setMsg(e instanceof ApiError && e.data?.message ? e.data.message : errorMessage(e)); }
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
      <div className="flex flex-wrap gap-2 mb-3">
        {([["all", "الكل"], ["open", "متاح"], ["maint", "صيانة"], ["custom", "مخصص"]] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full border px-3 py-1 text-xs ${tab === k ? "bg-primary/15 border-primary" : ""}`}>{l}</button>)}
        <input className="rounded-lg border bg-background px-3 py-1 text-xs flex-1 min-w-[160px]" placeholder="بحث بالاسم" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {d.specs.filter((r) => (tab === "all" || (tab === "open" && r.available) || (tab === "maint" && r.maintenance) || (tab === "custom" && r.custom)) && (!q || r.ar.includes(q) || r.id.includes(q.toLowerCase()))).map((r) => (
          <div key={r.id} className={`${box} space-y-3`}>
            <div className="flex items-start justify-between gap-2">
              <div><div className="font-bold">{r.icon} {r.ar}</div><code className="text-xs text-muted-foreground">{r.id}</code></div>
              <span className={`rounded-full px-2.5 py-1 text-xs ${r.available ? "bg-green-500/15 text-green-400" : r.maintenance ? "bg-amber-500/15 text-amber-400" : "bg-secondary"}`}>{r.available ? "متاح للمتعلمين" : r.maintenance ? "تحت الصيانة" : r.published ? "منشور بلا محتوى" : "مخفي"}</span>
            </div>
            <div className="text-xs text-muted-foreground">{r.ready?.published ?? 0} درس منشور · {r.ready?.drafts ?? 0} مسودة · {r.learners} متعلم</div>
            <div>
              <div className="text-xs mb-1">المسارات المرتبطة</div>
              <div className="flex flex-wrap gap-2">{d.tracks.map((t) => (
                <label key={t.id} className="flex items-center gap-1 text-xs rounded border px-2 py-1 cursor-pointer"><input type="checkbox" checked={r.trackIds.includes(t.id)} onChange={(e) => save(r, { trackIds: e.target.checked ? [...r.trackIds, t.id] : r.trackIds.filter((x) => x !== t.id) })} />{t.title}{!t.published && <span className="text-amber-400"> (مخفي)</span>}</label>))}</div>
            </div>
            {r.ready && (r.ready.block.length > 0 || r.ready.warn.length > 0) && (
              <ul className="text-xs space-y-0.5">{r.ready.block.map((x) => <li key={x} className="text-rose-400">يمنع الفتح: {x}</li>)}{r.ready.warn.map((x) => <li key={x} className="text-amber-400">تنبيه: {x}</li>)}</ul>)}
            {r.ready?.ok && r.ready.warn.length === 0 && <div className="text-xs text-green-400">جاهز: لا ملاحظات.</div>}
            <div className="flex flex-wrap gap-2">
              {!r.available
                ? <button onClick={() => save(r, { published: true, maintenance: false })} disabled={!r.ready?.ok} title={r.ready?.ok ? "" : r.ready?.block.join("، ")} className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs disabled:opacity-40">نشر وفتح للمتعلمين</button>
                : <button onClick={() => save(r, { maintenance: true })} className={btn2}>وضع الصيانة</button>}
              <button onClick={() => save(r, { published: !r.published })} className={btn2}>{r.published ? "إخفاء" : "إظهار"}</button>
              <a href={`/specialization/${r.id}`} target="_blank" rel="noreferrer" className={btn2}>معاينة</a>
              {r.custom && <><button onClick={() => edit(r)} className={btn2}>تعديل البيانات</button><button onClick={() => delSpec(r)} className={`${btn2} text-rose-400`}>حذف</button></>}
            </div>
          </div>))}
      </div>
    </AdminShell>
  );
}
