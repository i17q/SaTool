import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useRoute, useLocation } from "wouter";
import { ChevronLeft, Lightbulb, LockKeyhole, Crown, CheckCircle2, NotebookPen, Eye, EyeOff } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import Quiz from "@/components/learn/Quiz";
import CodeExercises from "@/components/learn/CodeExercises";
import WebExercises from "@/components/learn/WebExercises";
import { ActivityView, FlipCards, LabView } from "@/components/learn/Activities";
import type { GradeResult, Lesson, Question } from "@/lib/learn";

interface Payload { sessionId: string; labSessionId?: string | null; labBlocked?: string | null; retryAfter?: number; lesson: Lesson; questions: Question[]; next: string | null; trackTitle: string; passPercent: number }

export default function RoadmapLessonPage() {
  const [, p] = useRoute("/roadmap/:trackId/:lessonId");
  const [, nav] = useLocation();
  const { user, refreshUser } = useAuth() as any;
  const [d, setD] = useState<Payload | null>(null);
  const [err, setErr] = useState("");
  const [stage, setStage] = useState(0);
  const [passed, setPassed] = useState(false);
  const [reviewedSections, setReviewedSections] = useState<number[]>([]);
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const started = useRef(Date.now());

  useEffect(() => {
    if (!p?.lessonId || !user) return;
    setD(null); setErr(""); setStage(0); setPassed(false); started.current = Date.now(); window.scrollTo(0, 0);
    api<Payload>("GET", `/api/learn/lessons/${p.lessonId}`).then(setD).catch((e) => setErr(errorMessage(e) === "locked" ? "هذا الدرس مقفل. أكمل الدروس السابقة أولاً." : errorMessage(e) === "plan_required" ? "هذا المختبر يحتاج إلى اشتراك أساسي أو أعلى." : errorMessage(e)));
  }, [p?.lessonId, user?.id]);

  useEffect(() => {
    if (!p?.lessonId || !user?.id) return;
    const key = `satool:lesson-room:${user.id}:${p.lessonId}`;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      setReviewedSections(Array.isArray(saved.reviewed) ? saved.reviewed.filter((n: unknown) => Number.isInteger(n)) : []);
      setNotes(typeof saved.notes === "string" ? saved.notes : "");
    } catch { setReviewedSections([]); setNotes(""); }
  }, [p?.lessonId, user?.id]);

  const toggleReviewed = (index: number) => setReviewedSections((old) => {
    const updated = old.includes(index) ? old.filter((n) => n !== index) : [...old, index];
    if (p?.lessonId && user?.id) {
      try { localStorage.setItem(`satool:lesson-room:${user.id}:${p.lessonId}`, JSON.stringify({ reviewed: updated, notes })); } catch {}
    }
    return updated;
  });

  const stages = useMemo(() => {
    if (!d) return [];
    const l = d.lesson;
    const s = ["التهيئة", "الشرح"];
    if (l.cards.length || l.activity) s.push("التفاعل");
    if (l.lab || l.labLocked) s.push("التطبيق");
    if (l.exercises?.length) s.push("التدريب");
    if (l.resources?.length) s.push("المصادر والتدريب الخارجي");
    s.push("الاختبار");
    return s;
  }, [d]);

  // Deep link from the roadmap map: /roadmap/:track/:lesson?stage=lab opens the lab step directly.
  useEffect(() => {
    if (!d) return;
    if (new URLSearchParams(window.location.search).get("stage") === "lab") {
      const i = stages.indexOf("التطبيق");
      if (i >= 0) setStage(i);
    }
  }, [d, stages]);

  if (!user) return <div className="p-10 text-center"><Link href="/login" className="text-primary">سجّل الدخول</Link> لعرض الدرس.</div>;
  if (err) return <div className="p-10 text-center"><p className="text-rose-400 mb-3">{err}</p><Link href={`/roadmap/${p?.trackId}`} className="text-primary">العودة للمسار</Link></div>;
  if (!d) return <div className="p-10 text-center text-muted-foreground">جارٍ التحميل...</div>;
  const l = d.lesson;
  const name = stages[stage];
  const go = (n: number) => { setStage(n); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const submit = async (answers: Record<string, number | number[]>): Promise<GradeResult> => {
    const r = await api<GradeResult>("POST", `/api/learn/lessons/${l.id}/submit`, { sessionId: d!.sessionId, answers });
    if (r.passed) { setPassed(true); refreshUser?.(); }
    return r;
  };
  const submitLab = async (answers: Record<string, number>) => {
    if (!d?.labSessionId) throw new Error("جلسة المختبر غير متاحة. أعد تحميل الدرس.");
    try {
      const r = await api<{ score: number; passed: boolean; detail: { q: string; ok: boolean; why: string }[] }>("POST", `/api/learn/lessons/${l.id}/lab/submit`, { sessionId: d.labSessionId, answers });
      if (r.passed) refreshUser?.();
      return r;
    } catch (e) {
      throw new Error(errorMessage(e));
    }
  };
  const reload = () => api<Payload>("GET", `/api/learn/lessons/${l.id}`).then(setD).catch(() => {});

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-background pb-24" dir="rtl">
      <div className="border-b border-border bg-card/70 px-4 md:px-7 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/roadmap/${l.trackId}`} className="text-sm text-muted-foreground inline-flex items-center gap-2 hover:text-foreground"><ChevronLeft className="w-4 h-4 rotate-180" />{d.trackTitle}</Link>
        <div className="text-xs text-muted-foreground">أساسيات التعلّم <span className="mx-2">·</span> {stage + 1} من {stages.length} <span className="mx-2">·</span> {l.minutes} دقيقة</div>
      </div>
      <div className="w-full max-w-none grid lg:grid-cols-[250px_minmax(0,1fr)] gap-0">
        <aside className="lg:sticky lg:top-4 lg:h-[calc(100vh-9rem)] border-b lg:border-b-0 lg:border-l border-border bg-card/40 p-4 md:p-5 overflow-y-auto">
          <div className="flex items-center justify-between mb-4"><h2 className="font-bold">محتوى الدرس</h2><span className="text-xs text-muted-foreground">{stage} من {stages.length}</span></div>
          <nav className="flex lg:flex-col gap-2 overflow-x-auto" aria-label="مراحل الدرس">
            {stages.map((s, i) => (
              <button key={s} onClick={() => go(i)} className={`w-[150px] shrink-0 lg:w-full lg:min-w-0 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-right border transition ${i===stage?"border-primary/50 bg-primary/10 text-primary":i<stage?"border-emerald-500/20 text-emerald-400 hover:bg-secondary/50":"border-transparent hover:border-border hover:bg-secondary/40 text-muted-foreground"}`}>
                <span className="w-7 h-7 rounded-full border grid place-items-center text-xs shrink-0">{i<stage?"✓":String(i+1).padStart(2,"0")}</span><span className="flex-1">{s}</span>
              </button>))}
          </nav>
        </aside>
        <main className="min-w-0 px-3 md:px-5 xl:px-7 py-5 md:py-7">
          <div className="w-full max-w-none mx-auto">
            <header className="mb-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 font-bold text-primary">{d.trackTitle}</span>
                <span className="rounded-full border px-2.5 py-1">{l.minutes} دقيقة</span>
                <span className="rounded-full border px-2.5 py-1">المرحلة {stage + 1} من {stages.length}: {name}</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">{l.title}</h1>
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }} role="progressbar" aria-valuemin={1} aria-valuemax={stages.length} aria-valuenow={stage + 1} aria-label="تقدم الدرس">
                {stages.map((s, i) => <span key={s} className={`h-1.5 rounded-full transition-colors ${i <= stage ? "bg-primary" : "bg-secondary"}`} />)}
              </div>
            </header>



                {name === "المصادر والتدريب الخارجي" && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">مصادر وتدريبات إضافية</h2>
          <p className="text-sm text-muted-foreground">هذه روابط خارجية اختارها المدرب لدعم التطبيق العملي. تأكد من نطاق الموقع قبل إدخال أي بيانات.</p>
          {(l.resources || []).map((r, i) => <a key={i} href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-card p-4 transition hover:border-primary/60">
            <div className="min-w-0"><b className="block">{r.title}</b><p className="mt-1 text-sm text-muted-foreground">{r.description || (r.kind === "practice" ? "تدريب عملي خارجي" : r.kind === "video" ? "فيديو تعليمي" : "مرجع إضافي")}</p><span dir="ltr" className="mt-1 block truncate text-xs text-cyan-300">{r.url}</span></div><span className="shrink-0 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary">فتح الموقع ↗</span>
          </a>)}
        </section>
      )}

      {name === "التهيئة" && (
        <div className="space-y-4">
          <p className="leading-8">{l.intro}</p>
          <div className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-2">ماذا ستتعلم؟</h2><ul className="list-disc pr-5 space-y-1 text-sm">{l.goals.map((g) => <li key={g}>{g}</li>)}</ul></div>
          {l.prereqs.length > 0 && <div className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-2">المتطلبات السابقة</h2><ul className="list-disc pr-5 space-y-1 text-sm">{l.prereqs.map((g) => <li key={g}>{g}</li>)}</ul></div>}
        </div>
      )}

      <div className={name === "الشرح" ? "grid grid-cols-1 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-4 xl:gap-5 items-start" : "contents"} dir="ltr">
      {name === "الشرح" && (
        <div dir="rtl" className="min-w-0 space-y-5">
          {l.contentLocked ? (
            <section className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-500/10 to-card p-6 text-center space-y-3">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/15 grid place-items-center"><Crown className="w-7 h-7 text-amber-300" /></div>
              <h2 className="text-lg font-bold">الشرح المتقدم ضمن الاشتراك</h2>
              <p className="text-sm text-muted-foreground">هذا الدرس يحتوي على شرح تفصيلي ومحتوى متقدم للمشتركين. يمكنك متابعة أهداف الدرس والاختبار النظري، أو الاطلاع على الخطط لفتح الشرح الكامل.</p>
              <Link href="/plans" className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-2.5 font-bold"><LockKeyhole className="w-4 h-4" />عرض الخطط</Link>
            </section>
          ) : (
            <>
          <section className="rounded-2xl border border-primary/30 bg-primary/5 p-4 space-y-2">
            <div className="flex items-center justify-between gap-3"><b className="text-sm">تقدمك في فهم الشرح</b><span className="text-xs text-muted-foreground">{reviewedSections.length}/{l.sections.length} أقسام تمت مراجعتها</span></div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${l.sections.length ? Math.min(100, reviewedSections.length / l.sections.length * 100) : 0}%` }} /></div>
            <p className="text-xs text-muted-foreground">اقرأ الفكرة، راجع المثال، ثم علّم القسم كمفهوم. يمكنك حفظ ملاحظاتك والعودة لها لاحقاً.</p>
          </section>
          {l.sections.map((s, i) => (
            <section key={i} className="rounded-2xl border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-3"><div className="min-w-0"><div className="text-xs text-primary font-bold mb-1">المفهوم {i + 1} من {l.sections.length}</div><h2 className="text-lg font-bold">{s.title}</h2></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${reviewedSections.includes(i) ? "bg-emerald-500/15 text-emerald-400" : "bg-secondary text-muted-foreground"}`}>{reviewedSections.includes(i) ? "تمت المراجعة" : "قيد التعلم"}</span></div>
              {s.body.map((b, j) => j === 0 ? <div key={j} className="rounded-xl bg-primary/5 border-r-2 border-primary p-4 leading-8 text-[15px]"><span className="block text-[11px] font-bold text-primary mb-1">الفكرة الأساسية</span>{b}</div> : <p key={j} className="leading-8 text-[15px]">{b}</p>)}
              {s.image && <figure><img src={s.image} alt={s.imageCaption || s.title} loading="lazy" className="rounded-xl max-w-full" />{s.imageCaption && <figcaption className="text-xs text-muted-foreground mt-1">{s.imageCaption}</figcaption>}</figure>}
              {s.video && <div className="aspect-video"><iframe src={s.video} title={s.title} className="w-full h-full rounded-xl" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" /></div>}
              {s.table && (
                <div className="overflow-x-auto"><table className="w-full text-sm border-collapse">
                  <thead><tr>{s.table.head.map((h) => <th key={h} className="border-b p-2 text-start bg-secondary/40">{h}</th>)}</tr></thead>
                  <tbody>{s.table.rows.map((r, i2) => <tr key={i2}>{r.map((c, k) => <td key={k} className="border-b p-2 align-top">{c}</td>)}</tr>)}</tbody></table></div>)}
              {s.code && <pre dir="ltr" className="rounded-xl bg-black/60 p-3 text-xs overflow-x-auto">{s.code}</pre>}
              {s.example && <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-sm"><b>مثال: </b>{s.example}</div>}
              {s.note && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm flex gap-2"><Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" /><span>{s.note}</span></div>}
              <button type="button" onClick={() => toggleReviewed(i)} className={`w-full rounded-xl border px-4 py-3 flex items-center justify-center gap-2 text-sm font-semibold transition ${reviewedSections.includes(i) ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400" : "hover:border-primary hover:bg-primary/5"}`}>
                <CheckCircle2 className="w-4 h-4" />{reviewedSections.includes(i) ? "إلغاء علامة تمت المراجعة" : "فهمت هذا المفهوم — تمّت المراجعة"}
              </button>
            </section>))}
          {l.terms.length > 0 && <section className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-3">المصطلحات الأساسية</h2><dl className="space-y-2 text-sm">{l.terms.map((t) => <div key={t.term}><dt className="font-semibold inline">{t.term}: </dt><dd className="inline text-muted-foreground">{t.def}</dd></div>)}</dl></section>}
          <section className="rounded-2xl border border-primary/40 bg-primary/10 p-5"><h2 className="font-bold mb-2">ملخص سريع للمراجعة</h2><ul className="list-disc pr-5 space-y-1 text-sm">{l.summary.map((s) => <li key={s}>{s}</li>)}</ul></section>
          <section className="rounded-2xl border bg-card p-5 space-y-3">
            <button type="button" onClick={() => setShowNotes((v) => !v)} className="w-full flex items-center justify-between gap-3 text-right"><span className="flex items-center gap-2 font-bold"><NotebookPen className="w-5 h-5 text-primary" />دفتر ملاحظات الغرفة</span><span className="flex items-center gap-2 text-xs text-muted-foreground">{showNotes ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}{showNotes ? "إخفاء" : "فتح الملاحظات"}</span></button>
            {showNotes && <><textarea value={notes} onChange={(e) => { const value = e.target.value; setNotes(value); if (p?.lessonId && user?.id) { try { localStorage.setItem(`satool:lesson-room:${user.id}:${p.lessonId}`, JSON.stringify({ reviewed: reviewedSections, notes: value })); } catch {} } }} maxLength={5000} rows={5} placeholder="اكتب شرحك للفكرة، مثالاً من عندك، أو سؤالاً تريد مراجعته..." className="w-full rounded-xl border bg-background p-3 text-sm leading-7 outline-none focus:ring-2 focus:ring-primary" /><p className="text-xs text-muted-foreground">تُحفظ ملاحظاتك على هذا الجهاز تلقائياً. {notes.length}/5000</p></>}
          </section>
            </>
          )}
        </div>
      )}

      {name === "الشرح" && (
        <aside dir="rtl" className="min-w-0 rounded-2xl border border-violet-400/30 bg-gradient-to-b from-violet-500/[0.09] via-card to-card p-4 md:p-5 space-y-4 xl:sticky xl:top-5 shadow-[0_18px_55px_-35px_rgba(139,92,246,0.55)]">
          <div className="flex items-start justify-between gap-3">
            <div><div className="text-xs font-bold tracking-wide text-violet-400">القسم الثاني · التطبيق</div><h2 className="mt-1 text-xl font-extrabold">المختبر والتدريب العملي</h2><p className="mt-1 text-xs leading-6 text-muted-foreground">طبّق ما تتعلمه هنا مباشرة، دون مغادرة الشرح.</p></div>
            <span className="rounded-xl bg-violet-500/15 p-3 text-violet-300"><Lightbulb className="w-5 h-5"/></span>
          </div>
          {l.lab && d.labSessionId && <section className="rounded-xl border bg-background/70 p-3 space-y-3"><div><div className="text-[11px] text-violet-400 font-bold">مختبر الدرس</div><h3 className="font-bold mt-1">{l.lab.title}</h3></div><LabView key={d.labSessionId} lab={l.lab} onSubmit={submitLab} onRetry={reload}/></section>}
          {l.lab && !d.labSessionId && !l.labLocked && <section className="rounded-xl border border-amber-400/30 bg-amber-500/5 p-4 space-y-2"><h3 className="font-bold">جلسة المختبر غير جاهزة</h3><p className="text-xs leading-6 text-muted-foreground">تعذر تجهيز جلسة آمنة لهذا المختبر. أعد المحاولة لإنشاء جلسة جديدة.</p><button type="button" onClick={reload} className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-bold">إعادة تجهيز المختبر</button></section>}
          {l.labLocked && <section className="rounded-xl border border-amber-400/30 bg-amber-500/5 p-4 space-y-2"><div className="flex items-center gap-2 font-bold"><LockKeyhole className="w-4 h-4 text-amber-400"/>مختبر متقدم</div><p className="text-xs leading-6 text-muted-foreground">هذا المختبر متاح لباقة Elite فقط.</p><Link href="/plans" className="inline-flex rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm font-bold">عرض الخطط</Link></section>}
          {l.exercises?.length ? <section className="rounded-xl border bg-background/70 p-3 space-y-3"><div><div className="text-[11px] text-violet-400 font-bold">تدريبات إضافية</div><h3 className="font-bold mt-1">جرّب بنفسك</h3></div>{l.exercises[0]?.kind === "web" ? <WebExercises items={l.exercises} onAllDone={() => {}}/> : <CodeExercises saveKey={l.id} items={l.exercises} onAllDone={() => {}}/>}</section> : null}
          {!l.lab && !l.labLocked && !l.exercises?.length && <div className="rounded-xl border border-dashed p-5 text-center"><p className="font-semibold">لا يوجد مختبر مرفق بهذا الدرس حتى الآن</p><p className="text-xs text-muted-foreground mt-2">يمكنك إكمال الشرح والانتقال إلى الدرس التالي.</p></div>}
        </aside>
      )}
      </div>

      {name === "التفاعل" && (
        <div className="space-y-6">
          {l.cards.length > 0 && <section><h2 className="font-bold mb-3">بطاقات المراجعة</h2><FlipCards cards={l.cards} /></section>}
          {l.activity && <section className="rounded-2xl border bg-card p-5"><ActivityView a={l.activity} /></section>}
        </div>
      )}

      {name === "التطبيق" && l.lab && d.labSessionId && (
        <section className="space-y-3"><h2 className="text-lg font-bold">{l.lab.title}</h2><LabView key={d.labSessionId} lab={l.lab} onSubmit={submitLab} onRetry={reload} /></section>
      )}
      {name === "التطبيق" && l.lab && !d.labSessionId && !l.labLocked && (
        <section className="rounded-2xl border border-amber-400/30 bg-amber-500/5 p-5 space-y-3">
          <h2 className="font-bold">جلسة المختبر غير جاهزة</h2>
          <p className="text-sm text-muted-foreground">{d.labBlocked === "concurrency_limit" ? "وصلت إلى الحد الأقصى من المختبرات المفتوحة في وقت واحد حسب باقتك. أنهِ مختبراً مفتوحاً أو رقِّ باقتك." : "لم يتم إنشاء جلسة التدريب لهذا الدرس. أعد تجهيزها قبل البدء حتى تُحفظ إجاباتك وتُقيّم من الخادم."}</p>
          <button type="button" onClick={reload} className="rounded-xl bg-primary text-primary-foreground px-5 py-2.5 font-bold">إعادة تجهيز المختبر</button>
        </section>
      )}
      {name === "التطبيق" && l.labLocked && (
        <section className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-500/10 to-card p-6 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/15 grid place-items-center"><Crown className="w-7 h-7 text-amber-300" /></div>
          <h2 className="text-lg font-bold">مختبر عملي ضمن الاشتراك</h2>
          <p className="text-sm text-muted-foreground">هذا المختبر المتقدم متاح لباقة Elite فقط. الشرح والاختبار النظري لهذا الدرس متاحان حسب باقتك.</p>
          <Link href="/plans" className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-2.5 font-bold"><LockKeyhole className="w-4 h-4" />عرض الخطط</Link>
        </section>
      )}

      {name === "التدريب" && l.exercises && (
        <section className="space-y-3"><h2 className="text-lg font-bold">تدريب عملي</h2>{l.exercises[0]?.kind === "web" ? <WebExercises items={l.exercises} onAllDone={() => {}} /> : <CodeExercises lessonId={l.id} saveKey={l.id} items={l.exercises} onAllDone={() => {}} />}</section>
      )}

      {name === "الاختبار" && (
        <section className="space-y-4">
          <div className="text-sm text-muted-foreground">{d.questions.length} أسئلة. شرط النجاح {d.passPercent}% لإكمال الدرس وفتح التالي.</div>
          <Quiz questions={d.questions} onSubmit={submit} onRetry={reload} />
          {passed && (
            <div className="flex flex-wrap gap-2">
              {d.next ? <button onClick={() => nav(`/roadmap/${l.trackId}/${d.next}`)} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold">الدرس التالي</button> : null}
              <Link href={`/roadmap/${l.trackId}`} className="px-5 py-2.5 rounded-xl border">العودة للمسار</Link>
            </div>)}
        </section>
      )}

      {name !== "الاختبار" && (
        <div className="flex justify-between gap-3 pt-8 mt-8 border-t border-border">
          <button disabled={stage === 0} onClick={() => go(stage - 1)} className="px-6 py-3 rounded-xl border disabled:opacity-30">السابق</button>
          <button onClick={() => go(stage + 1)} className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-bold">{stages[stage + 1] === "الاختبار" ? "ابدأ الاختبار" : "التالي"}</button>
        </div>)}
          </div>
        </main>
      </div>
    </div>
  );
}
