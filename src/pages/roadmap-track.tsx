import ProgressRing from "@/components/learn/ProgressRing";
import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { Award, CheckCircle2, ChevronLeft, FlaskConical, Code2, Lock, PlayCircle, Target, Trophy, Crown } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import LearnCertificate from "@/components/LearnCertificate";
import { LEVEL_COLOR, LEVEL_NAME, myCertificates, type StoredCert, type TrackDetail } from "@/lib/learn";

export default function RoadmapTrackPage() {
  const [, p] = useRoute("/roadmap/:trackId");
  const { user } = useAuth();
  const [d, setD] = useState<TrackDetail | null>(null);
  const [err, setErr] = useState("");
  const [cert, setCert] = useState<StoredCert | null>(null);
  useEffect(() => {
    if (!p?.trackId || !user) return;
    api<TrackDetail>("GET", `/api/learn/tracks/${p.trackId}`).then(setD).catch((e) => setErr(errorMessage(e)));
  }, [p?.trackId, user]);

  if (!user) return <div className="p-10 text-center"><Link href="/login" className="text-primary">سجّل الدخول</Link> لعرض المسار.</div>;
  if (err) return <div className="p-10 text-center text-rose-400">{err}</div>;
  if (!d) return <div className="p-10 text-center text-muted-foreground">جارٍ التحميل...</div>;

  const lessons = d.units.flatMap((u) => u.lessons);
  const done = lessons.filter((l) => l.progress?.done).length;
  const practiceDone = lessons.filter((l) => l.hasLab && !l.labLocked && l.progress?.lab).length;
  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const minutes = lessons.reduce((n, l) => n + l.minutes, 0);
  const labs = lessons.filter((l) => l.hasLab && !l.labLocked).length;
  const premiumLabs = lessons.filter((l) => l.labPremium).length;
  const next = lessons.find((l) => l.unlocked && !l.progress?.done);
  const t = d.track;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6" dir="rtl">
      <Link href="/roadmap" className="text-sm text-muted-foreground inline-flex items-center gap-1"><ChevronLeft className="w-4 h-4 rotate-180" />كل المسارات</Link>
      <header className="rounded-3xl border bg-gradient-to-br from-primary/20 via-card to-card p-6">
        <div className="flex items-start gap-4"><ProgressRing value={pct} size={64} stroke={6} label={t.title} /><div className="text-5xl">{t.icon}</div>
          <div className="min-w-0"><h1 className="text-2xl font-bold">{t.title}</h1>
            <span className={`inline-block mt-2 text-xs rounded-full border px-2.5 py-1 ${LEVEL_COLOR[t.level]}`}>{LEVEL_NAME[t.level]}</span></div></div>
        <p className="mt-4 text-sm text-muted-foreground">{t.description}</p>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-sm">
          {[[d.units.length, "وحدات"], [lessons.length, "دروس"], [Math.round(minutes / 6) / 10, "ساعة تقريباً"], [labs, "مختبرات"]].map(([v, l]) => (
            <div key={String(l)} className="rounded-xl bg-background/50 border py-3"><div className="text-xl font-bold">{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><div className="flex justify-between text-xs mb-1"><span>النظري (اختبارات الدروس، موثّق)</span><span>{done}/{lessons.length}</span></div>
            <div className="h-2.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div></div>
          <div><div className="flex justify-between text-xs mb-1"><span>المختبرات العملية (تحقق خادمي)</span><span>{practiceDone}/{labs}</span></div>
            <div className="h-2.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-violet-400 transition-all" style={{ width: `${labs ? Math.round((practiceDone / labs) * 100) : 0}%` }} /></div></div>
        </div>
        {premiumLabs > 0 && <p className="mt-3 text-xs text-amber-300 inline-flex items-center gap-1"><Crown className="w-3.5 h-3.5" />يتضمن المسار {premiumLabs} مختبرات متقدمة ضمن الاشتراك الأساسي أو أعلى.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {next && <Link href={`/roadmap/${t.id}/${next.id}`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold"><PlayCircle className="w-5 h-5" />{done ? "تابع التعلم" : "ابدأ المسار"}</Link>}
          {d.final.passed && <button onClick={() => myCertificates().then((l) => setCert(l.find((c) => c.trackId === t.id) || null))} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-amber-500/50 text-amber-400 font-bold"><Award className="w-5 h-5" />عرض الشهادة</button>}
        </div>
      </header>

      <section className="rounded-2xl border bg-card p-5 space-y-4">
        <div><h2 className="font-bold text-lg">خطة تنفيذ المسار خطوة بخطوة</h2><p className="text-sm text-muted-foreground mt-1 leading-7">تعامل مع كل وحدة كمجموعة مهارات مترابطة. اقرأ أهدافها أولاً، ثم نفّذ الدروس بترتيبها، ولا تعتبر مشاهدة الشرح بديلاً عن حل النشاط أو تفسير النتيجة.</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["قبل البدء","راجع المتطلبات السابقة، وجهّز بيئة التدريب المعتمدة، وافهم حدود المختبر وما هو مسموح داخله."],
            ["أثناء الدرس","دوّن التعريفات، واربط كل مفهوم بمثال، ثم أجب عن أسئلة المراجعة قبل فتح الحل أو التلميح."],
            ["في التطبيق","نفّذ المطلوب داخل المختبر المخصص فقط. احتفظ بملاحظات عن المدخلات والنتائج والأخطاء وطريقة تصحيحها."],
            ["بعد الوحدة","أكمل اختبار الوحدة، وراجع سبب صحة الإجابة وسبب خطأ البدائل، ثم انتقل إلى الوحدة التالية."]
          ].map(([title,body])=><div key={title} className="rounded-xl border bg-background p-4"><h3 className="font-semibold text-sm">{title}</h3><p className="text-xs leading-6 text-muted-foreground mt-2">{body}</p></div>)}
        </div>
        <div className="rounded-xl bg-primary/5 border border-primary/20 p-4"><h3 className="font-semibold text-sm">مخرجات تتأكد منها قبل التخرج</h3><ul className="list-disc pr-5 mt-2 space-y-1 text-xs leading-6 text-muted-foreground"><li>تشرح المفاهيم الأساسية دون الاعتماد على حفظ المصطلحات فقط.</li><li>تنجز التدريبات وتوثق قراراتك والنتائج التي وصلت إليها.</li><li>تستطيع تحديد الخطأ أو الفجوة وشرح أثرها واقتراح تحسين مناسب.</li><li>تجتاز اختبارات الوحدات والاختبار النهائي وفق نسبة النجاح المعروضة.</li></ul></div>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-3 flex items-center gap-2"><Target className="w-5 h-5 text-primary" />أهداف المسار</h2>
          <ul className="space-y-2 text-sm">{t.goals.map((g) => <li key={g} className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />{g}</li>)}</ul></div>
        <div className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-3">المهارات والمتطلبات</h2>
          <div className="flex flex-wrap gap-2">{t.skills.map((s) => <span key={s} className="text-xs rounded-full bg-primary/10 text-primary px-3 py-1">{s}</span>)}</div>
          {t.requirements && <p className="text-sm text-muted-foreground mt-3">المتطلب السابق: {t.requirements}</p>}
          <p className="text-sm text-muted-foreground mt-2">شرط النجاح في كل اختبار: {d.passPercent}%. الشهادة بعد إتمام كل الدروس والوحدات والاختبار النهائي.</p></div>
      </section>

      <section className="space-y-2">
        {d.units.map((u, ui) => {
          const doneN = u.lessons.filter((l) => l.progress?.done).length;
          const state = doneN === u.lessons.length ? "done" : doneN > 0 ? "active" : "idle";
          return (
            <div key={u.id} className="relative pr-9 sm:pr-12">
              {/* path rail: a node per unit joined by a line, like a room path */}
              <span aria-hidden className="absolute right-[15px] sm:right-[21px] top-8 bottom-[-8px] w-0.5 bg-border" />
              <span className={`absolute right-0 top-1 w-8 h-8 sm:w-11 sm:h-11 rounded-full grid place-items-center text-sm font-bold border-2 ${state === "done" ? "bg-emerald-500/20 border-emerald-400 text-emerald-300" : state === "active" ? "bg-primary/20 border-primary text-primary" : "bg-card border-border text-muted-foreground"}`}>
                {state === "done" ? <CheckCircle2 className="w-5 h-5" /> : ui + 1}
              </span>
              <div className="flex items-center justify-between gap-3 min-h-8 sm:min-h-11 mb-2">
                <h3 className="font-bold">{u.title}</h3>
                <span className="text-xs text-muted-foreground shrink-0">{doneN}/{u.lessons.length} غرف</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 pb-6">
                {u.lessons.map((l) => {
                  const done = Boolean(l.progress?.done);
                  const body = (
                    <>
                      <div className="flex items-start gap-3">
                        <span className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${done ? "bg-emerald-500/15 text-emerald-300" : l.unlocked ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"}`}>
                          {done ? <CheckCircle2 className="w-5 h-5" /> : l.unlocked ? <PlayCircle className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium leading-6">{l.title}</div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                            <span className={`rounded-full border px-2 py-0.5 ${LEVEL_COLOR[l.level]}`}>{LEVEL_NAME[l.level]}</span>
                            <span className="rounded-full bg-secondary px-2 py-0.5">{l.minutes} دقيقة</span>
                            <span className="rounded-full bg-secondary px-2 py-0.5">{l.quiz} أسئلة</span>
                            {l.contentPremium && <span className="rounded-full bg-amber-500/15 text-amber-300 px-2 py-0.5 inline-flex items-center gap-1"><Crown className="w-3 h-3" />شرح اشتراك</span>}
                            {l.hasLab && (l.labLocked ? <span className="rounded-full bg-amber-500/15 text-amber-300 px-2 py-0.5 inline-flex items-center gap-1"><Crown className="w-3 h-3" />مختبر اشتراك</span> : <span className="rounded-full bg-violet-500/15 text-violet-300 px-2 py-0.5 inline-flex items-center gap-1"><FlaskConical className="w-3 h-3" />تدريب عملي</span>)}
                            {l.hasExercises && <span className="rounded-full bg-sky-500/10 text-sky-300 px-2 py-0.5 inline-flex items-center gap-1"><Code2 className="w-3 h-3" />تمرين برمجي</span>}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className={done ? "text-emerald-300" : "text-muted-foreground"}>{done ? "مكتملة" : l.unlocked ? (l.progress?.best ? `أفضل نتيجة ${l.progress.best}%` : "لم تبدأ بعد") : "مقفلة. أكمل ما قبلها"}</span>
                        <span className={`rounded-full px-2 py-0.5 ${done ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>{done ? "أُنجزت" : "+15 نقطة"}</span>
                      </div>
                    </>
                  );
                  return l.unlocked
                    ? <Link key={l.id} href={`/roadmap/${t.id}/${l.id}`} className="rounded-2xl border bg-card p-4 hover:border-primary hover:-translate-y-0.5 transition">{body}</Link>
                    : <div key={l.id} className="rounded-2xl border bg-card/60 p-4 opacity-60">{body}</div>;
                })}
                {u.lessons.length >= 2 && (u.state.examOpen ? (
                  <Link href={`/roadmap/${t.id}/exam/unit:${t.id}:${u.id}`} className="sm:col-span-2 rounded-2xl border border-amber-400/40 bg-gradient-to-l from-amber-500/10 to-card p-4 flex items-center gap-3 hover:border-amber-400 transition">
                    {u.exam?.passed ? <CheckCircle2 className="w-6 h-6 text-emerald-400" /> : <Trophy className="w-6 h-6 text-amber-300" />}
                    <div className="flex-1"><div className="font-bold text-amber-200">تحدي الوحدة</div>
                      <div className="text-xs text-muted-foreground">{u.exam ? `أفضل نتيجة ${u.exam.best}%${u.exam.passed ? " (اجتزته)" : ""}` : "10 أسئلة عشوائية من دروس الوحدة. اجتزه لفتح الوحدة التالية"}</div></div>
                    <span className="text-xs rounded-full bg-amber-500/15 text-amber-300 px-2 py-0.5">{u.exam?.passed ? "أُنجز" : "ابدأ"}</span>
                  </Link>
                ) : (
                  <div className="sm:col-span-2 rounded-2xl border border-dashed p-4 flex items-center gap-3 opacity-60"><Lock className="w-5 h-5" /><span className="text-sm">تحدي الوحدة (يفتح بعد إكمال كل غرفها)</span></div>
                ))}
              </div>
            </div>
          );
        })}
        <div className="rounded-2xl border bg-card p-5 flex items-center gap-3">
          {d.final.open ? <Trophy className="w-6 h-6 text-amber-400" /> : <Lock className="w-6 h-6 text-muted-foreground" />}
          <div className="flex-1"><div className="font-bold">الاختبار النهائي والشهادة</div>
            <div className="text-xs text-muted-foreground">{d.final.passed ? `اجتزته بنسبة ${d.final.best}%` : d.final.open ? "20 سؤالاً من كل المسار" : "يفتح بعد إكمال كل الدروس واختبارات الوحدات"}</div></div>
          {d.final.open && <Link href={`/roadmap/${t.id}/exam/final:${t.id}`} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">{d.final.passed ? "إعادة" : "ابدأ"}</Link>}
        </div>
      </section>
      {cert && <LearnCertificate info={cert} onClose={() => setCert(null)} />}
    </div>
  );
}
