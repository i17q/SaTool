import { useCallback, useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { ArrowRight, CheckCircle2, ChevronDown, ClipboardCheck, Clock, FlaskConical, Code2, Layers, Target, Wrench } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { LEVEL_COLOR, LEVEL_NAME, type SpecDetail } from "@/lib/learn";

const Pending = ({ what }: { what: string }) => <p className="text-sm text-muted-foreground">{what} قيد التجهيز، وسيظهر هنا فور اعتماده.</p>;

export default function SpecializationPage() {
  const [, p] = useRoute("/specialization/:id");
  const { user } = useAuth();
  const [d, setD] = useState<SpecDetail | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => { if (p?.id && user) api<SpecDetail>("GET", `/api/learn/specs/${p.id}`).then(setD).catch((e) => setErr(errorMessage(e))); }, [p?.id, user]);
  useEffect(load, [load]);

  if (!user) return <div className="p-10 text-center"><Link href="/login" className="text-primary">سجّل الدخول</Link> لعرض التخصص.</div>;
  if (err) return <div className="p-10 text-center text-rose-400">{err}</div>;
  if (!d) return <div className="p-10 text-center text-muted-foreground">جارٍ التحميل...</div>;
  const { spec: s, stats: st } = d;
  if (s.maintenance) return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4" dir="rtl">
      <div className="text-5xl">{s.icon}</div><h1 className="text-xl font-bold">{s.ar}</h1>
      <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 text-amber-400 px-4 py-1.5 text-sm"><Wrench className="w-4 h-4" />هذا التخصص تحت الصيانة</div>
      <p className="text-sm text-muted-foreground">نعمل على تجهيز محتواه، وسيُفتح فور اكتماله.</p>
      <Link href="/roadmap" className="inline-block rounded-lg border px-5 py-2 text-sm hover:bg-secondary/40">العودة إلى خريطة التعلم</Link>
    </div>
  );
  const toggle = async () => {
    setMsg("");
    try { d.inPlan ? await api("DELETE", `/api/learn/plan/${s.id}`) : await api("POST", "/api/learn/plan", { specId: s.id }); load(); }
    catch (e) { setMsg(errorMessage(e)); }
  };
  const hours = st.minutes ? Math.max(1, Math.round(st.minutes / 60)) : s.hours;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5" dir="rtl">
      <Link href="/roadmap" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="w-4 h-4" />كل التخصصات</Link>

      <header className="rounded-3xl border bg-gradient-to-br from-primary/15 via-card to-card p-6 flex flex-wrap gap-4 items-start">
        <div className="text-5xl">{s.icon}</div>
        <div className="flex-1 min-w-[240px]">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold">{s.ar}</h1><span className={`text-xs rounded-full border px-2.5 py-1 ${LEVEL_COLOR[s.level]}`}>{LEVEL_NAME[s.level]}</span>{d.core && <span className="text-xs rounded-full bg-primary/15 text-primary px-2 py-0.5">أساسي إلزامي</span>}</div>
          <div className="text-sm text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{s.en}</div>
          <p className="mt-3 text-sm">{s.desc}</p>
        </div>
        <div className="w-full sm:w-auto sm:min-w-[220px] space-y-2">
          {d.core ? <div className="rounded-xl bg-primary/10 text-primary text-sm px-4 py-2.5 text-center">ضمن خطة كل المستخدمين</div>
            : s.available ? (
              <button onClick={toggle} disabled={!d.inPlan && d.planFull} className={`w-full rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-50 ${d.inPlan ? "border hover:bg-secondary/40" : "bg-primary text-primary-foreground"}`}>
                {d.inPlan ? "إزالة من خطتي" : "أضف إلى خطتي"}
              </button>
            ) : <div className="rounded-xl bg-secondary text-sm px-4 py-2.5 text-center">المحتوى قيد التجهيز</div>}
          {!d.inPlan && d.planFull && s.available && <p className="text-xs text-amber-400">خطتك ممتلئة (تخصصان إضافيان). أزل أحدهما أولاً.</p>}
          {msg && <p className="text-xs text-rose-400">{msg}</p>}
        </div>
      </header>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        {[[Layers, `${st.units}`, "وحدات"], [ClipboardCheck, `${st.lessons}`, "دروس"], [FlaskConical, `${st.labs}`, "مختبرات"], [Clock, `≈ ${hours}`, "ساعة"]].map(([I, n, l]: any) => (
          <div key={l} className="rounded-2xl border bg-card p-4 text-center"><I className="w-5 h-5 mx-auto text-primary" /><div className="text-xl font-bold mt-1">{n}</div><div className="text-xs text-muted-foreground">{l}</div></div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border bg-card p-5 space-y-2"><h2 className="font-bold flex items-center gap-2"><Target className="w-4 h-4 text-primary" />أهداف التعلم</h2>
          <ul className="space-y-1.5 text-sm">{s.goals.map((g) => <li key={g} className="flex gap-2"><CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />{g}</li>)}</ul></section>
        <section className="rounded-2xl border bg-card p-5 space-y-2"><h2 className="font-bold flex items-center gap-2"><Wrench className="w-4 h-4 text-primary" />المهارات</h2>
          <div className="flex flex-wrap gap-2">{s.skills.map((k) => <span key={k} className="rounded-full border px-3 py-1 text-xs">{k}</span>)}</div>
          <h3 className="font-bold text-sm pt-3">المتطلبات السابقة</h3>
          {s.prereqs.length ? <div className="flex flex-wrap gap-2">{s.prereqs.map((r) => <Link key={r.id} href={`/specialization/${r.id}`} className="rounded-full bg-secondary px-3 py-1 text-xs hover:bg-secondary/70">{r.ar}</Link>)}</div> : <p className="text-sm text-muted-foreground">لا يوجد.</p>}
        </section>
      </div>

      <section className="rounded-2xl border bg-card p-5 space-y-4">
        <div><h2 className="font-bold text-lg">كيف تبني مهارة حقيقية في هذا التخصص؟</h2><p className="text-sm text-muted-foreground mt-1 leading-7">ابدأ من أهداف التخصص، ثم اربط كل درس بمهمة قابلة للملاحظة. الهدف ليس إنهاء عدد كبير من الصفحات، بل تكوين فهم تستطيع استخدامه وشرحه في موقف عملي.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["افهم الأساس","راجع المصطلحات والمتطلبات السابقة، وحدد ما تعرفه وما تحتاج إلى تعلمه."],
            ["حلّل المثال","اقرأ المثال أو الحالة، وحدد المدخلات والنتيجة والسبب الذي يفسرها."],
            ["نفّذ التدريب","أكمل النشاط أو المختبر المرتبط بالدرس، واكتب خطواتك وملاحظاتك بنفسك."],
            ["راجع الدليل","استخدم الاختبار والملخص لقياس فهمك، ثم أعد مراجعة الأجزاء التي أخطأت فيها."]
          ].map(([title,body])=><div key={title} className="rounded-xl border p-4"><h3 className="font-semibold text-sm">{title}</h3><p className="text-xs text-muted-foreground leading-6 mt-2">{body}</p></div>)}
        </div>
        <p className="text-xs text-muted-foreground">احتفظ بسجل تعلم بسيط: اسم الدرس، ما تعلمته، النشاط الذي نفذته، النتيجة، وما تريد تحسينه في المحاولة التالية.</p>
      </section>

      <section className="rounded-2xl border bg-card p-5 space-y-3">
        <h2 className="font-bold">المنهج الدراسي</h2>
        {d.curriculum.length === 0 ? <Pending what="المنهج الكامل" /> : d.curriculum.map((c) => (
          <div key={c.id} className={c.visual?.layout === "grid" ? "grid gap-2 md:grid-cols-2" : c.visual?.layout === "timeline" ? "space-y-2 border-r-2 pr-3" : "space-y-2"}>
            <div className={`flex items-center justify-between rounded-xl border p-3 ${c.visual?.theme === "blueprint" ? "bg-slate-950/80 text-sky-100" : c.visual?.theme === "minimal" ? "bg-background" : "bg-cyan-950/30"} ${c.visual?.accent === "blue" ? "border-blue-400/40" : c.visual?.accent === "violet" ? "border-violet-400/40" : c.visual?.accent === "amber" ? "border-amber-400/40" : "border-cyan-400/40"}`}><h3 className="font-medium">{c.title}</h3><Link href={`/roadmap/${c.id}`} className="text-sm text-primary">{st.done ? "تابع المسار" : "ابدأ المسار"}</Link></div>
            {c.units.map((u) => (
              <div key={u.id} className={`rounded-xl border ${c.visual?.theme === "blueprint" ? "bg-slate-950/60" : c.visual?.theme === "minimal" ? "bg-background" : "bg-card"} ${c.visual?.accent === "blue" ? "border-blue-400/30" : c.visual?.accent === "violet" ? "border-violet-400/30" : c.visual?.accent === "amber" ? "border-amber-400/30" : "border-cyan-400/30"}`}>
                <button onClick={() => setOpen(open === u.id ? null : u.id)} className="w-full flex items-center justify-between px-4 py-3 text-start"><span className="text-sm font-medium">{u.title}</span><span className="flex items-center gap-2 text-xs text-muted-foreground">{u.lessons.filter((l) => l.done).length}/{u.lessons.length}<ChevronDown className={`w-4 h-4 transition ${open === u.id ? "rotate-180" : ""}`} /></span></button>
                {open === u.id && <ul className="border-t divide-y">{u.lessons.map((l) => (
                  <li key={l.id}><Link href={`/roadmap/${c.id}/${l.id}`} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-secondary/30">
                    {l.done ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <span className="w-4 h-4 rounded-full border" />}<span className="flex-1">{l.title}</span>
                    {l.hasLab && <FlaskConical className="w-3.5 h-3.5 text-primary" />}{l.hasExercises && <Code2 className="w-3.5 h-3.5 text-sky-400" />}<span className="text-xs text-muted-foreground">{l.minutes} د</span></Link></li>))}</ul>}
              </div>
            ))}
          </div>
        ))}
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-2">التدريبات والمشاريع</h2>{st.labs ? <p className="text-sm">{st.labs} مختبراً تفاعلياً ضمن الدروس.</p> : <Pending what="التدريبات والمشاريع التطبيقية" />}</section>
        <section className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-2">الاختبارات</h2>{st.exams ? <p className="text-sm">{st.quizzes} سؤال في اختبارات الدروس، واختبار نهائي لكل مسار.</p> : <Pending what="الاختبارات والتقييمات" />}</section>
        <section className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-2">تقدمك</h2>{st.lessons ? <><div className="h-2 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary" style={{ width: `${(st.done / st.lessons) * 100}%` }} /></div><p className="text-xs text-muted-foreground mt-1">{st.done} من {st.lessons} دروس</p></> : <p className="text-sm text-muted-foreground">يبدأ التتبع عند فتح التخصص.</p>}</section>
      </div>
    </div>
  );
}
