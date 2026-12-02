import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";

interface TrackRow { id: string; title: string; description: string; icon: string; level: string; category: string; goals: string[]; skills: string[]; requirements: string; points: number; sort: number; published: boolean; units: { id: string; title: string; lessons: string[] }[] }
interface LessonRow { id: string; trackId: string; published: boolean }

const LESSON_TEMPLATE = (trackId: string) => ({
  trackId, title: "", minutes: 15, level: "beginner", intro: "", goals: ["", ""], prereqs: [],
  sections: [{ title: "", body: [""], example: "", note: "", table: { head: ["", ""], rows: [["", ""]] } }, { title: "", body: [""] }],
  terms: [{ term: "", def: "" }], summary: ["", ""], cards: [{ front: "", back: "" }],
  activity: { type: "match", title: "", pairs: [{ left: "", right: "" }, { left: "", right: "" }, { left: "", right: "" }] },
  quiz: [{ type: "mcq", q: "", options: ["", "", "", ""], answer: 0, why: "" }, { type: "tf", q: "", options: ["صح", "خطأ"], answer: 0, why: "" }, { type: "order", q: "", options: ["الخطوة الأولى", "الثانية", "الثالثة"], why: "" }, { type: "mcq", q: "", options: ["", ""], answer: 0, why: "" }],
  published: false,
});
interface Stats { learners: number; lessonsCompleted: number; attempts: number; passRate: number; certificates: number; perLesson: { lessonId: string; done: number }[] }
interface Cert { no: string; user: string; username: string; title: string; score: number | null; at: string }
const box = "rounded-2xl border bg-card p-4";
const inp = "w-full rounded-lg border bg-background px-3 py-2 text-sm";

export default function AdminLearnPage() {
  const [tracks, setTracks] = useState<TrackRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [t, setT] = useState<TrackRow | null>(null);
  const [unitsText, setUnitsText] = useState("");
  const [lid, setLid] = useState("");
  const [json, setJson] = useState("");
  const [msg, setMsg] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [certs, setCerts] = useState<Cert[] | null>(null);

  const load = useCallback(() => api<{ tracks: TrackRow[]; lessons: LessonRow[] }>("GET", "/api/admin/learn").then((r) => { setTracks(r.tracks); setLessons(r.lessons); }).catch((e) => setMsg(errorMessage(e))), []);
  useEffect(() => { load(); api<Stats>("GET", "/api/admin/learn/stats").then(setStats).catch(() => {}); }, [load]);
  const loadCerts = () => api<{ certificates: Cert[] }>("GET", "/api/admin/learn/certificates").then((r) => setCerts(r.certificates)).catch((e) => setMsg(errorMessage(e)));
  const revoke = async (no: string) => { if (!confirm(`إلغاء الشهادة ${no}؟ لن يعمل رمز QR الخاص بها بعدها.`)) return; await api("DELETE", `/api/admin/learn/certificates/${no}`); loadCerts(); };

  const pick = (x: TrackRow) => { setT(x); setUnitsText(x.units.map((u) => `${u.id} | ${u.title} | ${u.lessons.join(",")}`).join("\n")); setLid(""); setJson(""); setMsg(""); };
  const newTrack = () => pick({ id: "", title: "", description: "", icon: "📘", level: "beginner", category: "basics", goals: [], skills: [], requirements: "", points: 150, sort: tracks.length + 1, published: false, units: [] });
  const saveTrack = async () => {
    if (!t) return;
    const units = unitsText.split("\n").map((l) => l.split("|").map((s) => s.trim())).filter((p) => p[0] && p[1]).map((p) => ({ id: p[0], title: p[1], lessons: (p[2] || "").split(",").map((s) => s.trim()).filter(Boolean) }));
    try { await api("PUT", `/api/admin/learn/tracks/${t.id}`, { track: { ...t, units } }); setMsg("تم حفظ المسار"); load(); } catch (e) { setMsg(errorMessage(e)); }
  };
  const delTrack = async () => { if (t && confirm("حذف المسار وكل دروسه؟")) { await api("DELETE", `/api/admin/learn/tracks/${t.id}`); setT(null); load(); } };
  const openLesson = async (id: string) => {
    setLid(id); setMsg("");
    const r = await api<{ lesson: any }>("GET", `/api/admin/learn/lessons/${id}`);
    setJson(JSON.stringify(r.lesson, null, 2));
  };
  const newLesson = () => { if (!t) return; const id = prompt("معرّف الدرس (إنجليزي صغير، مثل cb-firewalls)"); if (!id) return; setLid(id); setJson(JSON.stringify(LESSON_TEMPLATE(t.id), null, 2)); };
  const saveLesson = async () => {
    try {
      const lesson = JSON.parse(json);
      const r = await api<{ problems: string[] }>("PUT", `/api/admin/learn/lessons/${lid}`, { lesson: { ...lesson, trackId: t?.id } });
      setMsg(lesson.published ? "تم الحفظ والنشر" : r.problems.length ? `تم الحفظ كمسودة. ناقص للنشر: ${r.problems.join("، ")}` : "تم الحفظ كمسودة وهو جاهز للنشر (غيّر published إلى true)"); load();
    } catch (e: any) { setMsg(e instanceof SyntaxError ? `خطأ في صيغة JSON: ${e.message}` : (e.code === "incomplete_lesson" || e.message === "incomplete_lesson") ? "لا يمكن نشر درس ناقص. أكمل: مقدمة، هدفين، قسمين شرح بمحتوى كافٍ، ملخص، و4 أسئلة على الأقل." : errorMessage(e)); }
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
          <button onClick={newTrack} className="w-full mb-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm">+ مسار جديد</button>
          <ul className="space-y-1">{tracks.map((x) => <li key={x.id}><button onClick={() => pick(x)} className={`w-full text-start rounded-lg px-3 py-2 text-sm ${t?.id === x.id ? "bg-primary/15" : "hover:bg-accent"}`}>{x.icon} {x.title}{!x.published && <span className="text-xs text-amber-400"> (مخفي)</span>}</button></li>)}</ul>
        </aside>
        {t && (
          <div className="space-y-4">
            <section className={`${box} space-y-3`}>
              <h2 className="font-bold">بيانات المسار</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input className={inp} placeholder="المعرّف (إنجليزي) مثل web-security" value={t.id} disabled={tracks.some((x) => x.id === t.id)} onChange={(e) => set("id", e.target.value.toLowerCase())} />
                <input className={inp} placeholder="العنوان" value={t.title} onChange={(e) => set("title", e.target.value)} />
                <input className={inp} placeholder="أيقونة (إيموجي)" value={t.icon} onChange={(e) => set("icon", e.target.value)} />
                <select className={inp} value={t.level} onChange={(e) => set("level", e.target.value)}><option value="beginner">مبتدئ</option><option value="intermediate">متوسط</option><option value="advanced">متقدم</option><option value="expert">خبير</option></select>
                <input className={inp} type="number" placeholder="نقاط الإكمال" value={t.points} onChange={(e) => set("points", Number(e.target.value))} />
                <input className={inp} type="number" placeholder="الترتيب" value={t.sort} onChange={(e) => set("sort", Number(e.target.value))} />
              </div>
              <textarea className={inp} rows={2} placeholder="الوصف" value={t.description} onChange={(e) => set("description", e.target.value)} />
              <textarea className={inp} rows={3} placeholder="أهداف المسار (سطر لكل هدف)" value={t.goals.join("\n")} onChange={(e) => set("goals", e.target.value.split("\n"))} />
              <textarea className={inp} rows={2} placeholder="المهارات (سطر لكل مهارة)" value={t.skills.join("\n")} onChange={(e) => set("skills", e.target.value.split("\n"))} />
              <input className={inp} placeholder="المتطلبات السابقة" value={t.requirements} onChange={(e) => set("requirements", e.target.value)} />
              <div><div className="text-xs text-muted-foreground mb-1">الوحدات، سطر لكل وحدة بالشكل: معرّف الوحدة | العنوان | معرّفات الدروس مفصولة بفاصلة</div>
                <textarea className={`${inp} font-mono`} dir="ltr" rows={4} value={unitsText} onChange={(e) => setUnitsText(e.target.value)} /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={t.published} onChange={(e) => set("published", e.target.checked)} />منشور للمتعلمين</label>
              <div className="flex gap-2"><button onClick={saveTrack} className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm">حفظ المسار</button>{tracks.some((x) => x.id === t.id) && <button onClick={delTrack} className="px-5 py-2 rounded-lg border border-rose-500/50 text-rose-400 text-sm">حذف</button>}</div>
            </section>
            {tracks.some((x) => x.id === t.id) && (
              <section className={`${box} space-y-3`}>
                <div className="flex items-center justify-between"><h2 className="font-bold">الدروس</h2><button onClick={newLesson} className="px-4 py-1.5 rounded-lg border text-sm">+ درس جديد</button></div>
                <div className="flex flex-wrap gap-2">{mine.map((l) => <button key={l.id} onClick={() => openLesson(l.id)} className={`rounded-full border px-3 py-1 text-xs ${lid === l.id ? "border-primary bg-primary/15" : ""}`}>{l.id}{l.published ? "" : " (مسودة)"}</button>)}</div>
                {lid && (<>
                  <div className="text-xs text-muted-foreground">محتوى الدرس بصيغة JSON. غيّر published إلى true للنشر. أنواع الأسئلة: mcq وtf وorder (في order تُكتب الخيارات بالترتيب الصحيح). الصور والفيديو برابط https.</div>
                  <textarea className={`${inp} font-mono text-xs`} dir="ltr" rows={22} value={json} onChange={(e) => setJson(e.target.value)} />
                  <div className="flex gap-2"><button onClick={saveLesson} className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm">حفظ الدرس</button><button onClick={delLesson} className="px-5 py-2 rounded-lg border border-rose-500/50 text-rose-400 text-sm">حذف</button></div>
                </>)}
              </section>)}
          </div>)}
      </div>
      <section className={`${box} space-y-3`}>
        <div className="flex items-center justify-between"><h2 className="font-bold">الشهادات الصادرة</h2><button onClick={loadCerts} className="px-4 py-1.5 rounded-lg border text-sm">{certs ? "تحديث" : "عرض القائمة"}</button></div>
        {certs && (certs.length === 0 ? <p className="text-sm text-muted-foreground">لم تصدر شهادات بعد.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-start text-muted-foreground"><th className="py-1 text-start">الرقم</th><th className="text-start">المتعلم</th><th className="text-start">المسار</th><th className="text-start">الدرجة</th><th className="text-start">التاريخ</th><th /></tr></thead>
            <tbody>{certs.map((c) => <tr key={c.no} className="border-t"><td className="py-1.5 font-mono text-xs"><a className="text-primary underline" href={`/verify/${c.no}`} target="_blank" rel="noreferrer">{c.no}</a></td><td>{c.user} <span className="text-xs text-muted-foreground">@{c.username}</span></td><td>{c.title}</td><td>{c.score ?? "-"}</td><td>{c.at ? new Date(c.at).toLocaleDateString("ar") : ""}</td><td><button onClick={() => revoke(c.no)} className="text-xs text-rose-400">إلغاء</button></td></tr>)}</tbody></table></div>
        ))}
      </section>
    </div>
  );
}
