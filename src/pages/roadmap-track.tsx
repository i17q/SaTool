import ProgressRing from "@/components/learn/ProgressRing";
import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { Award, CheckCircle2, ChevronLeft, Lock, PlayCircle, Target, Crown } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import LearnCertificate from "@/components/LearnCertificate";
import TrackMap from "@/components/learn/TrackMap";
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
    <div className="max-w-none mx-auto px-4 md:px-8 py-6 space-y-6" dir="rtl">
      <Link href="/roadmap" className="text-sm text-muted-foreground inline-flex items-center gap-1"><ChevronLeft className="w-4 h-4 rotate-180" />كل المسارات</Link>
      <header className="rounded-3xl border bg-gradient-to-br from-primary/20 via-card to-card p-6">
        <div className="flex items-start gap-4"><div className="shrink-0"><ProgressRing value={pct} size={64} stroke={6} label={t.title} /></div><div className="shrink-0 text-4xl sm:text-5xl" aria-hidden="true">{t.icon}</div>
          <div className="min-w-0 flex-1"><h1 className="text-xl font-bold sm:text-2xl">{t.title}</h1>
            <span className={`inline-block mt-2 text-xs rounded-full border px-2.5 py-1 ${LEVEL_COLOR[t.level]}`}>{LEVEL_NAME[t.level]}</span></div></div>
        <p className="mt-4 text-sm text-muted-foreground">{t.description}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-center text-sm">
          {[[d.units.length, "وحدات"], [Math.round(minutes / 6) / 10, "ساعة تقريباً"]].map(([v, l]) => (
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

      <details className="rounded-2xl border bg-card p-5 group">
        <summary className="cursor-pointer font-bold list-none flex items-center justify-between">تفاصيل المسار وأهدافه وخطة التنفيذ<span className="text-xs text-muted-foreground group-open:hidden">عرض</span><span className="text-xs text-muted-foreground hidden group-open:inline">إخفاء</span></summary>
        <div className="mt-5 space-y-6">
        <section className="space-y-4">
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
        </div>
      </details>

      <section className="rounded-2xl border border-primary/25 bg-card p-5 md:p-6 space-y-4">
        <div><h2 className="text-lg font-bold">سُلّم التطبيق العملي</h2><p className="mt-1 text-sm leading-7 text-muted-foreground">لا تكتفِ بقراءة الشرح. انتقل من المثال الموجّه إلى مهمة مستقلة، ثم اختبر فهمك بمشروع صغير داخل بيئة التدريب المخصصة.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["١. تطبيق موجّه","أعد تنفيذ المثال كما هو، ثم غيّر قيمة أو خطوة واحدة ولاحظ كيف تتغير النتيجة."],
            ["٢. حل مستقل","نفّذ مهمة مشابهة دون نسخ الحل. حدّد المدخلات والمخرجات والخطوات قبل البدء."],
            ["٣. اختبار وتصحيح","جرّب أكثر من حالة، وقارن النتيجة المتوقعة بالفعلية، ثم فسّر سبب أي اختلاف."],
            ["٤. مشروع مصغّر","اجمع مهارتين أو أكثر في تطبيق صغير، واكتب ملخصاً يشرح قراراتك وحدود الحل."]
          ].map(([title,body],i)=><article key={title} className="rounded-xl border bg-background p-4"><div className="mb-2 grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-sm font-black text-primary">{i+1}</div><h3 className="font-bold text-sm">{title}</h3><p className="mt-2 text-xs leading-6 text-muted-foreground">{body}</p></article>)}
        </div>
        <p className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-3 text-xs leading-6 text-muted-foreground">في مسارات الأمن السيبراني، نفّذ الاختبارات على بيانات وبيئات تدريب مصرح بها فقط، وركّز على الفهم والتحقق والتوثيق والمعالجة الدفاعية.</p>
      </section>

      <section>
        <TrackMap d={d} onCertificate={() => myCertificates().then((l) => setCert(l.find((c) => c.trackId === t.id) || null))} />
      </section>
      {cert && <LearnCertificate info={cert} onClose={() => setCert(null)} />}
    </div>
  );
}
