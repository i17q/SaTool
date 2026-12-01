import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { Award, CheckCircle2, ChevronLeft, FlaskConical, Lock, PlayCircle, Target, Trophy } from "lucide-react";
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
  const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const minutes = lessons.reduce((n, l) => n + l.minutes, 0);
  const labs = lessons.filter((l) => l.hasLab).length;
  const next = lessons.find((l) => l.unlocked && !l.progress?.done);
  const t = d.track;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6" dir="rtl">
      <Link href="/roadmap" className="text-sm text-muted-foreground inline-flex items-center gap-1"><ChevronLeft className="w-4 h-4 rotate-180" />كل المسارات</Link>
      <header className="rounded-3xl border bg-gradient-to-br from-primary/20 via-card to-card p-6">
        <div className="flex items-start gap-4"><div className="text-5xl">{t.icon}</div>
          <div className="min-w-0"><h1 className="text-2xl font-bold">{t.title}</h1>
            <span className={`inline-block mt-2 text-xs rounded-full border px-2.5 py-1 ${LEVEL_COLOR[t.level]}`}>{LEVEL_NAME[t.level]}</span></div></div>
        <p className="mt-4 text-sm text-muted-foreground">{t.description}</p>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-sm">
          {[[d.units.length, "وحدات"], [lessons.length, "دروس"], [Math.round(minutes / 6) / 10, "ساعة تقريباً"], [labs, "مختبرات"]].map(([v, l]) => (
            <div key={String(l)} className="rounded-xl bg-background/50 border py-3"><div className="text-xl font-bold">{v}</div><div className="text-xs text-muted-foreground">{l}</div></div>))}
        </div>
        <div className="mt-4"><div className="flex justify-between text-xs mb-1"><span>تقدمك</span><span>{pct}%</span></div>
          <div className="h-2.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div></div>
        <div className="mt-4 flex flex-wrap gap-2">
          {next && <Link href={`/roadmap/${t.id}/${next.id}`} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold"><PlayCircle className="w-5 h-5" />{done ? "تابع التعلم" : "ابدأ المسار"}</Link>}
          {d.final.passed && <button onClick={() => myCertificates().then((l) => setCert(l.find((c) => c.trackId === t.id) || null))} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-amber-500/50 text-amber-400 font-bold"><Award className="w-5 h-5" />عرض الشهادة</button>}
        </div>
      </header>

      <section className="grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-3 flex items-center gap-2"><Target className="w-5 h-5 text-primary" />أهداف المسار</h2>
          <ul className="space-y-2 text-sm">{t.goals.map((g) => <li key={g} className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />{g}</li>)}</ul></div>
        <div className="rounded-2xl border bg-card p-5"><h2 className="font-bold mb-3">المهارات والمتطلبات</h2>
          <div className="flex flex-wrap gap-2">{t.skills.map((s) => <span key={s} className="text-xs rounded-full bg-primary/10 text-primary px-3 py-1">{s}</span>)}</div>
          {t.requirements && <p className="text-sm text-muted-foreground mt-3">المتطلب السابق: {t.requirements}</p>}
          <p className="text-sm text-muted-foreground mt-2">شرط النجاح في كل اختبار: {d.passPercent}%. الشهادة بعد إتمام كل الدروس والوحدات والاختبار النهائي.</p></div>
      </section>

      <section className="space-y-4">
        {d.units.map((u, ui) => (
          <div key={u.id} className="rounded-2xl border bg-card overflow-hidden">
            <div className="px-5 py-3 bg-secondary/40 font-bold flex items-center justify-between"><span>{u.title}</span>
              <span className="text-xs text-muted-foreground">{u.lessons.filter((l) => l.progress?.done).length}/{u.lessons.length}</span></div>
            <ul className="divide-y">
              {u.lessons.map((l) => (
                <li key={l.id}>
                  {l.unlocked ? (
                    <Link href={`/roadmap/${t.id}/${l.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/40">
                      {l.progress?.done ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" /> : <PlayCircle className="w-5 h-5 text-primary shrink-0" />}
                      <div className="flex-1 min-w-0"><div className="font-medium truncate">{l.title}</div>
                        <div className="text-xs text-muted-foreground">{l.minutes} دقيقة · {l.quiz} أسئلة{l.hasLab ? " · مختبر عملي" : ""}{l.progress?.best ? ` · أفضل نتيجة ${l.progress.best}%` : ""}</div></div>
                      {l.hasLab && <FlaskConical className="w-4 h-4 text-violet-400 shrink-0" />}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-5 py-3 opacity-50"><Lock className="w-5 h-5 shrink-0" /><div><div className="font-medium">{l.title}</div><div className="text-xs">أكمل الدرس السابق لفتحه</div></div></div>
                  )}
                </li>
              ))}
              {u.lessons.length >= 2 && (
                <li>{u.state.examOpen ? (
                  <Link href={`/roadmap/${t.id}/exam/unit:${t.id}:${u.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/40 text-amber-300">
                    {u.exam?.passed ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <Trophy className="w-5 h-5" />}<span className="font-medium">اختبار الوحدة</span>
                    <span className="text-xs text-muted-foreground">{u.exam ? `أفضل نتيجة ${u.exam.best}%` : "10 أسئلة عشوائية"}</span></Link>
                ) : (
                  <div className="flex items-center gap-3 px-5 py-3 opacity-50"><Lock className="w-5 h-5" /><span>اختبار الوحدة (يفتح بعد إكمال دروسها)</span></div>
                )}</li>
              )}
            </ul>
            {ui < d.units.length - 1 && !u.state.examPassed && u.lessons.length >= 2 && <div className="px-5 py-2 text-xs text-muted-foreground bg-secondary/20">اجتز اختبار هذه الوحدة لفتح الوحدة التالية</div>}
          </div>
        ))}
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
