import ProgressRing from "@/components/learn/ProgressRing";
import type { TrackDetail } from "@/lib/learn";
import { Link } from "wouter";
import {
  BookOpen, CheckCircle2, ChevronLeft, Clock3, Code2, FlaskConical,
  Lock, PlayCircle, Trophy
} from "lucide-react";

type RoadmapMapProps = {
  detail: TrackDetail;
};

export default function RoadmapConnectedMap({ detail }: RoadmapMapProps) {
  const lessons = detail.units.flatMap((unit) => unit.lessons);
  const completed = lessons.filter((lesson) => lesson.progress?.done).length;
  const availableLabs = lessons.filter((lesson) => lesson.hasLab && !lesson.labLocked).length;
  const completedLabs = lessons.filter(
    (lesson) => lesson.hasLab && !lesson.labLocked && lesson.progress?.lab
  ).length;
  const progress = lessons.length ? Math.round((completed / lessons.length) * 100) : 0;
  const nextLesson = lessons.find((lesson) => lesson.unlocked && !lesson.progress?.done);

  return (
    <section className="rounded-3xl border bg-card p-4 sm:p-6 space-y-6" aria-label="خريطة تقدم المسار">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <ProgressRing value={progress} size={68} stroke={7} label="إنجاز المسار" />
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">رحلتك التعليمية</div>
            <h2 className="text-xl font-bold mt-1">خريطة المسار</h2>
            <p className="text-sm text-muted-foreground mt-1">{completed} من {lessons.length} درس مكتمل</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:w-64">
          <div className="rounded-xl border bg-background p-3">
            <div className="text-lg font-bold tabular-nums">{detail.units.length}</div>
            <div className="text-xs text-muted-foreground">وحدة تعليمية</div>
          </div>
          <div className="rounded-xl border bg-background p-3">
            <div className="text-lg font-bold tabular-nums">{completedLabs}/{availableLabs}</div>
            <div className="text-xs text-muted-foreground">مختبر مكتمل</div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border bg-background/70 p-4">
        <div className="flex items-center justify-between gap-3 text-xs mb-2">
          <span className="font-medium">التقدم النظري</span>
          <span className="text-muted-foreground tabular-nums">{progress}%</span>
        </div>
        <div
          className="h-2.5 rounded-full bg-secondary overflow-hidden"
          role="progressbar"
          aria-label="نسبة إكمال الدروس"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        {nextLesson && (
          <Link
            href={`/roadmap/${detail.track.id}/${nextLesson.id}`}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground hover:opacity-90 transition"
          >
            <PlayCircle className="w-4 h-4" />
            {completed ? "تابع من حيث توقفت" : "ابدأ أول درس"}
            <ChevronLeft className="w-4 h-4" />
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> مكتمل</span>
        <span className="inline-flex items-center gap-1.5"><PlayCircle className="w-3.5 h-3.5 text-primary" /> متاح</span>
        <span className="inline-flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" /> مقفل</span>
        <span className="inline-flex items-center gap-1.5"><FlaskConical className="w-3.5 h-3.5 text-violet-400" /> تطبيق عملي</span>
      </div>

      <div className="space-y-7">
        {detail.units.map((unit, unitIndex) => {
          const unitDone = unit.lessons.filter((lesson) => lesson.progress?.done).length;
          const unitPercent = unit.lessons.length ? Math.round((unitDone / unit.lessons.length) * 100) : 0;

          return (
            <section key={unit.id} className="rounded-2xl border bg-background/50 p-3 sm:p-5 space-y-4">
              <header className="flex items-center gap-3">
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border font-bold ${unitPercent === 100 ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400" : "border-primary/30 bg-primary/10 text-primary"}`}>
                  {unitPercent === 100 ? <CheckCircle2 className="w-5 h-5" /> : unitIndex + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold">{unit.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{unitDone} من {unit.lessons.length} درس مكتمل</p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-muted-foreground">{unitPercent}%</span>
              </header>
              <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${unitPercent}%` }} />
              </div>

              <div className="relative space-y-3">
                <div aria-hidden="true" className="absolute right-[13px] top-5 bottom-5 w-px bg-gradient-to-b from-primary/50 via-border to-border md:right-1/2 md:translate-x-1/2" />
                {unit.lessons.map((lesson, lessonIndex) => {
                  const isDone = Boolean(lesson.progress?.done);
                  const isUnlocked = lesson.unlocked;
                  const lessonCard = (
                    <div className={`relative z-10 rounded-xl border p-3 sm:p-4 transition ${isDone ? "border-emerald-500/30 bg-emerald-500/[.04]" : isUnlocked ? "border-primary/30 bg-card hover:border-primary" : "border-border bg-card/60 opacity-70"}`}>
                      <div className="flex items-start gap-3">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${isDone ? "bg-emerald-500/10 text-emerald-400" : isUnlocked ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>
                          {isDone ? <CheckCircle2 className="w-5 h-5" /> : isUnlocked ? <BookOpen className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-sm leading-6">{lesson.title}</div>
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-1"><Clock3 className="w-3 h-3" />{lesson.minutes} دقيقة</span>
                            <span className="rounded-full bg-secondary px-2 py-1">{lesson.quiz} أسئلة</span>
                            {lesson.hasLab && (
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${lesson.labLocked ? "bg-amber-500/10 text-amber-400" : "bg-violet-500/10 text-violet-400"}`}>
                                <FlaskConical className="w-3 h-3" />{lesson.labLocked ? "مختبر مقفل" : lesson.progress?.lab ? "مختبر مكتمل" : "مختبر عملي"}
                              </span>
                            )}
                            {lesson.hasExercises && <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2 py-1 text-sky-400"><Code2 className="w-3 h-3" />تمرين برمجي</span>}
                          </div>
                          <div className="mt-2 text-[11px] text-muted-foreground">
                            {isDone ? `مكتمل · أفضل نتيجة ${lesson.progress?.best ?? 0}%` : isUnlocked ? "جاهز للبدء" : "أكمل الدروس السابقة لفتح هذا الدرس"}
                          </div>
                        </div>
                      </div>
                    </div>
                  );

                  return (
                    <div key={lesson.id} className="relative grid grid-cols-[28px_minmax(0,1fr)] items-center gap-3 md:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)] md:gap-0">
                      <div className="relative z-20 col-start-1 row-start-1 grid h-7 w-7 place-items-center rounded-full border-2 border-background bg-card md:col-start-2 md:mx-auto">
                        <span className={`h-2.5 w-2.5 rounded-full ${isDone ? "bg-emerald-400" : isUnlocked ? "bg-primary" : "bg-muted-foreground/50"}`} />
                      </div>
                      <div className={`col-start-2 row-start-1 min-w-0 ${lessonIndex % 2 === 0 ? "md:col-start-1" : "md:col-start-3"}`}>
                        {isUnlocked ? (
                          <Link href={`/roadmap/${detail.track.id}/${lesson.id}`} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                            {lessonCard}
                          </Link>
                        ) : lessonCard}
                      </div>
                    </div>
                  );
                })}
              </div>

              {unit.lessons.length >= 2 && (
                unit.state.examOpen ? (
                  <Link
                    href={`/roadmap/${detail.track.id}/exam/unit:${detail.track.id}:${unit.id}`}
                    className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-500/[.06] p-3 hover:border-amber-400/60 transition"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-400"><Trophy className="w-5 h-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">تحدي الوحدة</span>
                      <span className="block text-xs text-muted-foreground mt-1">{unit.exam ? `أفضل نتيجة ${unit.exam.best}% · ${unit.exam.passed ? "اجتزت التحدي" : "حاول مرة أخرى"}` : "اختبر فهمك وافتح الوحدة التالية"}</span>
                    </span>
                    <span className="text-xs font-semibold text-amber-400">{unit.exam?.passed ? "مكتمل" : "ابدأ"}</span>
                  </Link>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-dashed p-3 text-muted-foreground">
                    <Lock className="w-5 h-5 shrink-0" />
                    <div><div className="text-sm font-semibold">تحدي الوحدة</div><div className="text-xs mt-1">يفتح بعد إكمال جميع دروس الوحدة</div></div>
                  </div>
                )
              )}
            </section>
          );
        })}
      </div>

      <div className={`rounded-2xl border p-4 sm:p-5 ${detail.final.passed ? "border-emerald-500/30 bg-emerald-500/[.04]" : detail.final.open ? "border-amber-400/30 bg-amber-500/[.05]" : "bg-background/50"}`}>
        <div className="flex items-center gap-3">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${detail.final.passed ? "bg-emerald-500/10 text-emerald-400" : detail.final.open ? "bg-amber-500/10 text-amber-400" : "bg-secondary text-muted-foreground"}`}>
            {detail.final.passed ? <CheckCircle2 className="w-6 h-6" /> : detail.final.open ? <Trophy className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-bold">الاختبار النهائي والشهادة</div>
            <div className="text-xs text-muted-foreground mt-1">
              {detail.final.passed ? `اجتزت الاختبار بنسبة ${detail.final.best ?? 0}%` : detail.final.open ? "أكمل الاختبار النهائي لإثبات إتقانك للمسار" : "يفتح بعد إكمال الدروس وتحديات الوحدات"}
            </div>
          </div>
          {detail.final.open && (
            <Link href={`/roadmap/${detail.track.id}/exam/final:${detail.track.id}`} className="shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
              {detail.final.passed ? "إعادة الاختبار" : "ابدأ الاختبار"}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
