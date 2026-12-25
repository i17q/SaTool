import { useCallback, useEffect, useState } from "react";
import { api, errorMessage, ApiError } from "@/lib/api";
import LessonForm, { type LessonDoc } from "@/components/admin/LessonForm";
import { useAuth } from "@/lib/auth";

interface TrackRow { id: string; ownerId?: number | null; visual?: {layout:string;theme:string;accent:string}; title: string; description: string; icon: string; level: string; category: string; goals: string[]; skills: string[]; requirements: string; points: number; sort: number; published: boolean; units: { id: string; title: string; lessons: string[] }[] }
interface LessonRow { id: string; trackId: string; published: boolean; title?: string; quality?: { sections:number; chars:number; quiz:number; exercises:number; terms:number; hasLab:boolean }; problems?: string[] }

const LESSON_TEMPLATE = (trackId: string) => ({
  trackId, title: "", minutes: 15, level: "beginner", intro: "", goals: ["", ""], prereqs: [],
  sections: [{ title: "", body: [""], example: "", note: "", table: { head: ["", ""], rows: [["", ""]] } }, { title: "", body: [""] }],
  terms: [{ term: "", def: "" }], summary: ["", ""], cards: [{ front: "", back: "" }],
  activity: { type: "match", title: "", pairs: [{ left: "", right: "" }, { left: "", right: "" }, { left: "", right: "" }] },
  quiz: Array.from({ length: 8 }, () => ({ type: "mcq", q: "", options: ["", "", "", ""], answer: 0, why: "" })),
  exercises: Array.from({ length: 3 }, (_, i) => ({ kind: "py", title: "تدريب عملي " + (i + 1), task: "", hint: "", hints: ["", "", ""], starter: "# اكتب حلك هنا\n", expected: "", solution: "" })),
  published: false,
});
interface Stats { learners: number; lessonsCompleted: number; attempts: number; passRate: number; certificates: number; perLesson: { lessonId: string; done: number }[] }
interface Cert { no: string; user: string; username: string; title: string; score: number | null; at: string }
const normalize = (l: any): LessonDoc => ({ ...l, title: l.title || "", minutes: l.minutes || 15, level: l.level || "beginner", intro: l.intro || "", goals: l.goals || [], sections: l.sections || [], terms: l.terms || [], summary: l.summary || [], quiz: l.quiz || [], exercises: l.exercises || [] });
const ID_OK = /^[a-z0-9][a-z0-9_-]{1,60}$/;

function UnitBoard({ value, onChange, lessons }: { value: string; onChange: (next: string) => void; lessons: {id:string;title?:string;published:boolean}[] }) {
  const [draggedUnit, setDraggedUnit] = useState<number | null>(null);
  const [draggedLesson, setDraggedLesson] = useState<string | null>(null);
  const parse = () => value.split(String.fromCharCode(10)).map((line) => line.split("|").map((s) => s.trim())).filter((p) => p[0] && p[1]).map((p) => ({ id:p[0], title:p[1], lessons:(p[2]||"").split(",").map((s)=>s.trim()).filter(Boolean) }));
  const units = parse();
  const write = (next: {id:string;title:string;lessons:string[]}[]) => onChange(next.map((u)=>`${u.id} | ${u.title} | ${u.lessons.join(",")}`).join(String.fromCharCode(10)));
  const edit = (index:number,key:"id"|"title",raw:string) => write(units.map((u,i)=>i===index?{...u,[key]:raw}:u));
  const move = (from:number,to:number) => { if(to<0||to>=units.length||from===to)return; const next=[...units]; const [item]=next.splice(from,1); next.splice(to,0,item); write(next); };
  const attach = (unitIndex:number, lessonId:string) => {
    if(!lessonId)return;
    write(units.map((u,i)=>({...u,lessons:i===unitIndex?[...u.lessons.filter(x=>x!==lessonId),lessonId]:u.lessons.filter(x=>x!==lessonId)})));
  };
  const moveLesson = (unitIndex:number, lessonIndex:number, delta:number) => {
    const target = lessonIndex + delta;
    if (target < 0 || target >= units[unitIndex].lessons.length) return;
    write(units.map((u,i) => {
      if (i !== unitIndex) return u;
      const next = [...u.lessons];
      [next[lessonIndex], next[target]] = [next[target], next[lessonIndex]];
      return { ...u, lessons: next };
    }));
  };
  const used = new Set(units.flatMap(u=>u.lessons));
  const available = lessons.filter(l=>!used.has(l.id));
  const label = (id:string) => lessons.find(l=>l.id===id)?.title || id;
  return <div className="rounded-2xl border border-cyan-300/20 bg-background/40 p-3 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><b className="text-sm">لوحة بناء المسار</b><p className="text-xs text-muted-foreground">اسحب الوحدات لتغيير ترتيبها، واسحب الدروس بين الوحدات أو أضفها من القائمة. كل تغيير يُحفظ مع المسار.</p></div>
      <button type="button" onClick={()=>write([...units,{id:"unit-"+Date.now(),title:"وحدة جديدة",lessons:[]}])} className="rounded-lg border border-primary/40 px-3 py-2 text-xs text-primary">+ إضافة وحدة</button>
    </div>
    {units.length===0&&<div className="rounded-xl border border-dashed border-cyan-300/30 p-10 text-center"><div className="text-3xl mb-2">▦</div><b className="text-sm">لوحتك فارغة</b><p className="text-xs text-muted-foreground mt-1">أضف أول وحدة، ثم اسحب الدروس إليها ورتّبها كما تريد.</p></div>}
    <div className="grid gap-3 lg:grid-cols-2">
      {units.map((u,i)=><article key={u.id+"-"+i} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(draggedLesson){attach(i,draggedLesson);setDraggedLesson(null);}else if(draggedUnit!==null){move(draggedUnit,i);setDraggedUnit(null);}}} className={`min-w-0 rounded-xl border p-3 space-y-3 ${draggedUnit===i?"border-primary bg-primary/10":"border-border bg-card"}`}>
        <div className="flex items-center justify-between gap-2">
          <div draggable onDragStart={()=>setDraggedUnit(i)} onDragEnd={()=>setDraggedUnit(null)} className="min-w-0 flex-1 cursor-grab">
            <span className="text-xs font-bold text-cyan-300">⠿ الوحدة {i+1}</span>
            <input className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm" value={u.title} placeholder="اسم الوحدة" onChange={e=>edit(i,"title",e.target.value)}/>
          </div>
          <div className="flex gap-1">
            <button type="button" disabled={i===0} onClick={()=>move(i,i-1)} className="rounded border px-2 py-1 text-xs disabled:opacity-30" aria-label="تحريك للأعلى">↑</button>
            <button type="button" disabled={i===units.length-1} onClick={()=>move(i,i+1)} className="rounded border px-2 py-1 text-xs disabled:opacity-30" aria-label="تحريك للأسفل">↓</button>
            <button type="button" onClick={()=>write(units.filter((_,j)=>j!==i))} className="rounded border border-rose-500/30 px-2 py-1 text-xs text-rose-400">حذف</button>
          </div>
        </div>
        <div className="min-h-28 rounded-xl border border-dashed border-cyan-300/25 bg-background/45 p-2 space-y-2">
          <div className="text-[11px] text-muted-foreground">الدروس داخل الوحدة · {u.lessons.length}</div>
          {u.lessons.length===0&&<p className="py-5 text-center text-xs text-muted-foreground">اسحب درساً إلى هنا أو اختره من القائمة.</p>}
          {u.lessons.map((id,n)=><div key={id} draggable onDragStart={e=>{e.stopPropagation();setDraggedLesson(id);}} onDragEnd={()=>setDraggedLesson(null)} className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 cursor-grab">
            <span className="text-cyan-300">⠿</span><span className="min-w-0 flex-1 truncate text-sm">{n+1}. {label(id)}</span><code className="hidden sm:block text-[10px] text-muted-foreground">{id}</code>
            <button type="button" disabled={n===0} onClick={()=>moveLesson(i,n,-1)} className="rounded border px-1.5 py-1 text-xs disabled:opacity-30" aria-label="رفع الدرس">↑</button>
            <button type="button" disabled={n===u.lessons.length-1} onClick={()=>moveLesson(i,n,1)} className="rounded border px-1.5 py-1 text-xs disabled:opacity-30" aria-label="خفض الدرس">↓</button>
            <button type="button" onClick={()=>write(units.map((x,j)=>j===i?{...x,lessons:x.lessons.filter(v=>v!==id)}:x))} className="text-xs text-rose-400" aria-label="إزالة الدرس">إزالة</button>
          </div>)}
        </div>
        <select className="w-full rounded-lg border bg-background px-3 py-2 text-xs" value="" onChange={e=>attach(i,e.target.value)}>
          <option value="">+ إضافة درس موجود إلى هذه الوحدة</option>
          {available.map(l=><option key={l.id} value={l.id}>{l.title || l.id}{l.published?"":" · مسودة"}</option>)}
        </select>
      </article>)}
    </div>
    {lessons.length===0&&<p className="text-xs text-muted-foreground">أنشئ الدروس من قسم «الدروس» أسفل اللوحة، ثم ستظهر هنا لإضافتها إلى الوحدات.</p>}
  </div>;
}
const box = "rounded-2xl border bg-card p-4";
const inp = "w-full rounded-lg border bg-background px-3 py-2 text-sm";

export default function AdminLearnPage() {
  const [tracks, setTracks] = useState<TrackRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [t, setT] = useState<TrackRow | null>(null);
  const [unitsText, setUnitsText] = useState("");
  const [lid, setLid] = useState("");
  const [json, setJson] = useState("");
  const [mode, setMode] = useState<"form" | "json">("form");
  const [doc, setDoc] = useState<LessonDoc | null>(null);
  const [imp, setImp] = useState("");
  const [impRes, setImpRes] = useState<any>(null);
  const [newId, setNewId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [certs, setCerts] = useState<Cert[] | null>(null);
  const [staff, setStaff] = useState<{id:number;username:string;displayName:string;role:string}[]>([]);
  // trainers manage their own tracks and lessons; these controls are admin-only (the server refuses them too)
  const { user } = useAuth();
  const canEdit = ["admin", "supervisor", "trainer"].includes(user?.role || "");
  const canManage = user?.role === "admin" || user?.role === "supervisor";

  const load = useCallback(() => api<{ tracks: TrackRow[]; lessons: LessonRow[] }>("GET", "/api/admin/learn").then((r) => { setTracks(r.tracks); setLessons(r.lessons); }).catch((e) => setMsg(errorMessage(e))), []);
  useEffect(() => { load(); if (canManage) { api<Stats>("GET", "/api/admin/learn/stats").then(setStats).catch(() => {}); api<{team:{id:number;username:string;displayName:string;role:string}[]}>("GET", "/api/staff/team").then((r) => setStaff(r.team)).catch(() => {}); } }, [load, canManage]);
  const loadCerts = () => api<{ certificates: Cert[] }>("GET", "/api/admin/learn/certificates").then((r) => setCerts(r.certificates)).catch((e) => setMsg(errorMessage(e)));
  const revoke = async (no: string) => { if (!confirm(`إلغاء الشهادة ${no}؟ لن يعمل رمز QR الخاص بها بعدها.`)) return; await api("DELETE", `/api/admin/learn/certificates/${no}`); loadCerts(); };

  const pick = (x: TrackRow) => { setT(x); setUnitsText(x.units.map((u) => `${u.id} | ${u.title} | ${u.lessons.join(",")}`).join("\n")); setLid(""); setJson(""); setMsg(""); };
  const newTrack = () => pick({ id: "", ownerId: null, visual: {layout:"board",theme:"cyber",accent:"cyan"}, title: "", description: "", icon: "📘", level: "beginner", category: "basics", goals: [], skills: [], requirements: "", points: 150, sort: tracks.length + 1, published: false, units: [] });
  const saveTrack = async () => {
    if (!t) return;
    if (!/^[a-z0-9][a-z0-9_-]{1,60}$/.test(t.id)) { setMsg("معرّف المسار مطلوب: حروف إنجليزية صغيرة وأرقام وشرطة (مثل web-security)"); return; }
    if (!t.title.trim()) { setMsg("عنوان المسار مطلوب"); return; }
    const units = unitsText.split("\n").map((l) => l.split("|").map((s) => s.trim())).filter((p) => p[0] && p[1]).map((p) => ({ id: p[0], title: p[1], lessons: (p[2] || "").split(",").map((s) => s.trim()).filter(Boolean) }));
    try { const r = await api<{ warnings: string[] }>("PUT", `/api/admin/learn/tracks/${t.id}`, { track: { ...t, units } }); const w: string[] = (r && r.warnings) || []; setMsg(w.length ? `تم حفظ المسار. تنبيهات: ${w.join("؛ ")}` : "تم حفظ المسار"); load(); } catch (e) { setMsg(errorMessage(e)); }
  };
  const delTrack = async () => { if (t && confirm("حذف المسار وكل دروسه؟")) { await api("DELETE", `/api/admin/learn/tracks/${t.id}`); setT(null); load(); } };
  const openLesson = async (id: string) => {
    setLid(id); setMsg("");
    const r = await api<{ lesson: any }>("GET", `/api/admin/learn/lessons/${id}`);
    setJson(JSON.stringify(r.lesson, null, 2)); setDoc(normalize(r.lesson));
  };
  const startLesson = () => {
    if (!t || newId === null) return;
    const id = newId.trim();
    if (!ID_OK.test(id)) { setMsg("المعرّف: حروف إنجليزية صغيرة وأرقام وشرطة فقط، من حرفين إلى 60، مثل cb-firewalls"); return; }
    if (lessons.some((l) => l.id === id)) { setMsg("هذا المعرّف مستخدم. اختر معرّفاً آخر أو افتح الدرس الموجود."); return; }
    const tpl = LESSON_TEMPLATE(t.id); setLid(id); setJson(JSON.stringify(tpl, null, 2)); setDoc(normalize({ ...tpl, goals: ["", ""], summary: ["", ""] })); setNewId(null); setMsg("");
  };
  const saveLesson = async () => {
    if (!t || !t.id || !tracks.some((x) => x.id === t.id)) { setMsg("احفظ المسار أولاً ثم أضف الدروس."); return; }
    try {
      const lesson = mode === "form" && doc ? doc : JSON.parse(json);
      const r = await api<{ problems: string[]; attachedTo: string | null }>("PUT", `/api/admin/learn/lessons/${lid}`, { lesson: { ...lesson, trackId: t.id } });
      const where = r.attachedTo ? ` وأُضيف تلقائياً إلى وحدة «${r.attachedTo}».` : "";
      setMsg((lesson.published ? "تم الحفظ والنشر." : r.problems.length ? `تم الحفظ كمسودة. ناقص للنشر: ${r.problems.join("، ")}.` : "تم الحفظ كمسودة وهو جاهز للنشر، فعّل خيار النشر.") + where);
      load(); openLessonQuiet(lid);
    } catch (e: any) {
      if (e instanceof SyntaxError) setMsg(`خطأ في صيغة JSON: ${e.message}`);
      else if (e instanceof ApiError && e.code === "incomplete_lesson") setMsg(`لا يمكن النشر. ناقص: ${(e.data?.problems || []).join("، ")}. احفظه كمسودة بإلغاء خيار النشر.`);
      else if (e instanceof ApiError && e.data?.message) setMsg(e.data.message);
      else setMsg(errorMessage(e));
    }
  };
  const openLessonQuiet = async (id: string) => { try { const r = await api<{ lesson: any }>("GET", `/api/admin/learn/lessons/${id}`); setJson(JSON.stringify(r.lesson, null, 2)); setDoc(normalize(r.lesson)); } catch { /* keep editing state */ } };
  const switchMode = (m: "form" | "json") => {
    if (m === "json" && doc) setJson(JSON.stringify(doc, null, 2));
    if (m === "form") { try { setDoc(normalize(JSON.parse(json))); } catch (e: any) { setMsg(`لا يمكن فتح النموذج: JSON غير صالح (${e.message})`); return; } }
    setMode(m);
  };
  const runImport = async (dry: boolean) => {
    try {
      const body = JSON.parse(imp);
      const r = await api<any>("POST", "/api/admin/learn/import", { ...body, trackId: body.trackId || t?.id, dryRun: dry });
      setImpRes(r); if (!dry) { setMsg("تم الاستيراد"); load(); }
    } catch (e: any) { setMsg(e instanceof SyntaxError ? `JSON غير صالح: ${e.message}` : e instanceof ApiError && e.data?.message ? e.data.message : errorMessage(e)); }
  };
  const exportTrack = async () => {
    if (!t) return; const r = await api<any>("GET", `/api/admin/learn/export/${t.id}`);
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" })); a.download = `${t.id}.json`; a.click();
  };
  const delLesson = async () => { if (lid && confirm("حذف الدرس؟")) { await api("DELETE", `/api/admin/learn/lessons/${lid}`); setLid(""); setJson(""); load(); } };
  const mine = t ? lessons.filter((l) => l.trackId === t.id) : [];
  const set = (k: keyof TrackRow, v: any) => t && setT({ ...t, [k]: v });

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-4" dir="rtl">
      <h1 className="text-2xl font-bold">إدارة محتوى التعلم</h1>
      <p className="text-sm text-muted-foreground">المسارات والوحدات والدروس محفوظة في قاعدة البيانات. لا يُنشر أي درس إلا إذا احتوى على شرح فعلي واختبار لا يقل عن 4 أسئلة.</p>
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {([["متعلمون", stats.learners], ["دروس مكتملة", stats.lessonsCompleted], ["محاولات اختبار", stats.attempts], ["نسبة النجاح", `${stats.passRate}%`], ["شهادات صادرة", stats.certificates]] as const).map(([l, v]) => <div key={l} className={`${box} text-center`}><div className="text-2xl font-bold">{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>)}
        </div>
      )}
      {msg && <div className="rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm">{msg}</div>}
      <div className="grid lg:grid-cols-[260px_1fr] gap-4">
        <aside className={box}>
          <button hidden={!canEdit} onClick={newTrack} className="w-full mb-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm">+ مسار جديد</button>
          <ul className="space-y-1">{tracks.map((x) => <li key={x.id}><button onClick={() => pick(x)} className={`w-full text-start rounded-lg px-3 py-2 text-sm ${t?.id === x.id ? "bg-primary/15" : "hover:bg-accent"}`}>{x.icon} {x.title}{!x.published && <span className="text-xs text-amber-400"> (مخفي)</span>}</button></li>)}</ul>
        </aside>
        {t && (
          <fieldset disabled={!canEdit} className="contents"><div className="space-y-4">
            <section className={`${box} space-y-3`}>
              <h2 className="font-bold">بيانات المسار</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input className={inp} placeholder="المعرّف (إنجليزي) مثل web-security" value={t.id} disabled={tracks.some((x) => x.id === t.id)} onChange={(e) => set("id", e.target.value.toLowerCase())} />
                <input className={inp} placeholder="العنوان" value={t.title} onChange={(e) => set("title", e.target.value)} />
                <input className={inp} placeholder="أيقونة (إيموجي)" value={t.icon} onChange={(e) => set("icon", e.target.value)} />
                <select className={inp} value={t.level} onChange={(e) => set("level", e.target.value)}><option value="beginner">مبتدئ</option><option value="intermediate">متوسط</option><option value="advanced">متقدم</option><option value="expert">خبير</option><option value="specialist">متخصص</option><option value="master">احترافي</option></select>
                <input className={inp} type="number" placeholder="نقاط الإكمال" value={t.points} onChange={(e) => set("points", Number(e.target.value))} />
                <input className={inp} type="number" placeholder="الترتيب" value={t.sort} onChange={(e) => set("sort", Number(e.target.value))} />
                <select className={inp} value={t.visual?.layout || "board"} onChange={(e) => set("visual", {...(t.visual||{}),layout:e.target.value})}><option value="board">لوحة حرة</option><option value="grid">شبكة</option><option value="timeline">مسار زمني</option></select>
                <select className={inp} value={t.visual?.theme || "cyber"} onChange={(e) => set("visual", {...(t.visual||{}),theme:e.target.value})}><option value="cyber">Cyber</option><option value="blueprint">Blueprint</option><option value="minimal">Minimal</option></select>
                <select className={inp} value={t.visual?.accent || "cyan"} onChange={(e) => set("visual", {...(t.visual||{}),accent:e.target.value})}><option value="cyan">سماوي</option><option value="blue">أزرق</option><option value="violet">بنفسجي</option><option value="amber">ذهبي</option></select>
                {canManage && <select className={inp} value={t.ownerId ?? ""} onChange={(e) => set("ownerId", e.target.value ? Number(e.target.value) : null)}><option value="">بدون مدرب مسؤول</option>{staff.filter((m) => m.role === "trainer").map((m) => <option key={m.id} value={m.id}>{m.displayName || m.username}</option>)}</select>}
              </div>
              <textarea className={inp} rows={2} placeholder="الوصف" value={t.description} onChange={(e) => set("description", e.target.value)} />
              <textarea className={inp} rows={3} placeholder="أهداف المسار (سطر لكل هدف)" value={t.goals.join("\n")} onChange={(e) => set("goals", e.target.value.split("\n"))} />
              <textarea className={inp} rows={2} placeholder="المهارات (سطر لكل مهارة)" value={t.skills.join("\n")} onChange={(e) => set("skills", e.target.value.split("\n"))} />
              <input className={inp} placeholder="المتطلبات السابقة" value={t.requirements} onChange={(e) => set("requirements", e.target.value)} />
              <div><div className="text-xs text-muted-foreground mb-1">الوحدات، سطر لكل وحدة بالشكل: معرّف الوحدة | العنوان | معرّفات الدروس مفصولة بفاصلة</div>
                <UnitBoard value={unitsText} onChange={setUnitsText} lessons={mine} /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={t.published} onChange={(e) => set("published", e.target.checked)} />منشور للمتعلمين</label>
              <div className="flex gap-2"><button onClick={saveTrack} className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm">حفظ المسار</button>{tracks.some((x) => x.id === t.id) && <button hidden={!canManage} onClick={delTrack} className="px-5 py-2 rounded-lg border border-rose-500/50 text-rose-400 text-sm">حذف</button>}</div>
            </section>
            {tracks.some((x) => x.id === t.id) && (
              <section className={`${box} space-y-3`}>
                <div className="flex items-center justify-between"><h2 className="font-bold">الدروس</h2><button onClick={() => setNewId("")} className="px-4 py-1.5 rounded-lg border text-sm">+ درس جديد</button></div>
                <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/[0.035] p-3"><div className="mb-3"><h3 className="text-sm font-bold">مراجعة جودة الدروس</h3><p className="mt-1 text-xs leading-6 text-muted-foreground">كل بطاقة تعرض عمق الشرح والأسئلة والتطبيق العملي. افتح الدرس الذي يحتاج تطويراً وأكمل المعايير قبل نشره.</p></div><div className="grid gap-2 sm:grid-cols-2">{mine.map((l) => { const q=l.quality || {chars:0,quiz:0,exercises:0}; const pct=Math.round((Math.min(1,q.chars/4000)+Math.min(1,q.quiz/8)+Math.min(1,q.exercises/3))/3*100); const ready=!(l.problems?.length); return <button key={l.id} type="button" onClick={() => openLesson(l.id)} className={`rounded-xl border p-3 text-start transition ${lid===l.id?"border-primary bg-primary/10":"border-border bg-card hover:border-primary/40"}`}><div className="flex items-center justify-between gap-2"><b className="min-w-0 truncate text-sm">{l.title || l.id}</b><span className="shrink-0 text-[10px] text-muted-foreground">{l.published?"منشور":"مسودة"}</span></div><div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground"><span>شرح {q.chars.toLocaleString("ar")}/4000</span><span>أسئلة {q.quiz}/8</span><span>تطبيق {q.exercises}/3</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{width:pct+"%"}}/></div><div className={`mt-2 text-[11px] font-semibold ${ready?"text-emerald-500":"text-amber-500"}`}>{ready?"مستوفي شروط النشر":"يحتاج تطوير · "+(l.problems?.length || 0)+" نواقص"}</div></button>; })}</div></div>
                {newId !== null && (<div className="flex gap-2"><input autoFocus dir="ltr" className={inp} placeholder="معرّف الدرس بالإنجليزية، مثل cb-firewalls" value={newId} onChange={(e) => setNewId(e.target.value.toLowerCase())} onKeyDown={(e) => e.key === "Enter" && startLesson()} /><button onClick={startLesson} className="px-4 rounded-lg bg-primary text-primary-foreground text-sm">ابدأ</button><button onClick={() => setNewId(null)} className="px-4 rounded-lg border text-sm">إلغاء</button></div>)}
                {lid && (<>
                  <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">الدرس: <code>{lid}</code></span>
                    <button onClick={() => switchMode("form")} className={`rounded-full border px-3 py-1 text-xs ${mode === "form" ? "bg-primary/15 border-primary" : ""}`}>نموذج</button>
                    <button onClick={() => switchMode("json")} className={`rounded-full border px-3 py-1 text-xs ${mode === "json" ? "bg-primary/15 border-primary" : ""}`}>JSON (متقدم: بطاقات، نشاط، تمارين برمجية)</button></div>
                  {mode === "form" && doc ? <LessonForm value={doc} onChange={setDoc} /> : (<>
                    <div className="text-xs text-muted-foreground">محتوى الدرس بصيغة JSON. أنواع الأسئلة: mcq وtf وorder (في order تُكتب الخيارات بالترتيب الصحيح).</div>
                    <textarea className={`${inp} font-mono text-xs`} dir="ltr" rows={22} value={json} onChange={(e) => setJson(e.target.value)} /></>)}
                  <div className="flex gap-2"><button onClick={saveLesson} className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm">حفظ الدرس</button><button hidden={!canManage} onClick={delLesson} className="px-5 py-2 rounded-lg border border-rose-500/40 text-rose-400 text-sm">حذف الدرس</button></div>
                </>)}
                <details className="rounded-xl border p-3"><summary className="cursor-pointer text-sm font-bold">استيراد دروس من JSON وتصدير المسار</summary>
                  <div className="space-y-2 mt-3">
                    <p className="text-xs text-muted-foreground">الصيغة: {"{ \"lessons\": [ { \"id\": \"my-lesson\", \"title\": \"...\", ... } ], \"publish\": true, \"overwrite\": false }"}. يمكن إضافة \"track\" لإنشاء مسار جديد. اضغط «فحص» أولاً: لا يُحفظ شيء حتى تضغط «استيراد».</p>
                    <textarea hidden={!canEdit} className={`${inp} font-mono text-xs`} dir="ltr" rows={8} value={imp} onChange={(e) => { setImp(e.target.value); setImpRes(null); }} />
                    <div className="flex gap-2 flex-wrap"><button hidden={!canEdit} onClick={() => runImport(true)} className="px-4 py-1.5 rounded-lg border text-sm">فحص</button>
                      <button hidden={!canEdit} onClick={() => runImport(false)} disabled={!impRes?.dryRun} className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm disabled:opacity-40">استيراد</button>
                      <button onClick={exportTrack} className="px-4 py-1.5 rounded-lg border text-sm">تصدير المسار الحالي</button></div>
                    {impRes && <ul className="text-xs space-y-1">{impRes.results.map((r: any, i: number) => <li key={i} className="rounded border p-2"><code>{r.id}</code> — {({ create: "سيُنشأ", update: "سيُحدَّث", skip_exists: "موجود، يُتخطى (فعّل overwrite للتحديث)", skip_other_track: `معرّف مستخدم في مسار آخر (${r.track})`, invalid_id: "معرّف غير صالح", too_large: "حجم كبير" } as any)[r.action] || r.action}{r.problems?.length ? ` · ناقص للنشر: ${r.problems.join("، ")}` : r.problems ? " · جاهز للنشر" : ""}</li>)}</ul>}
                  </div></details>
              </section>)}
          </div></fieldset>)}
      </div>
      <section className={`${box} space-y-3`} hidden={!canManage}>
        <div className="flex items-center justify-between"><h2 className="font-bold">الشهادات الصادرة</h2><button onClick={loadCerts} className="px-4 py-1.5 rounded-lg border text-sm">{certs ? "تحديث" : "عرض القائمة"}</button></div>
        {certs && (certs.length === 0 ? <p className="text-sm text-muted-foreground">لم تصدر شهادات بعد.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-start text-muted-foreground"><th className="py-1 text-start">الرقم</th><th className="text-start">المتعلم</th><th className="text-start">المسار</th><th className="text-start">الدرجة</th><th className="text-start">التاريخ</th><th /></tr></thead>
            <tbody>{certs.map((c) => <tr key={c.no} className="border-t"><td className="py-1.5 font-mono text-xs"><a className="text-primary underline" href={`/verify/${c.no}`} target="_blank" rel="noreferrer">{c.no}</a></td><td>{c.user} <span className="text-xs text-muted-foreground">@{c.username}</span></td><td>{c.title}</td><td>{c.score ?? "-"}</td><td>{c.at ? new Date(c.at).toLocaleDateString("ar") : ""}</td><td><button onClick={() => revoke(c.no)} className="text-xs text-rose-400">إلغاء</button></td></tr>)}</tbody></table></div>
        ))}
      </section>
    </div>
  );
}
