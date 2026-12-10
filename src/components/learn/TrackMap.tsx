import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { Award, CheckCircle2, Crown, FlaskConical, Flag, Lock, PlayCircle, Trophy } from "lucide-react";
import type { TrackDetail } from "@/lib/learn";

type Unit = TrackDetail["units"][number];
type Lesson = Unit["lessons"][number];

// Lesson states drive the node look: done, the next open lesson (current), open, or locked.
function lessonState(l: Lesson, current: string | undefined): "done" | "current" | "open" | "locked" {
  if (l.progress?.done) return "done";
  if (!l.unlocked) return "locked";
  return l.id === current ? "current" : "open";
}

const NODE: Record<ReturnType<typeof lessonState>, string> = {
  done: "bg-emerald-500/20 border-emerald-400 text-emerald-300",
  current: "bg-primary text-primary-foreground border-primary ring-4 ring-primary/25",
  open: "bg-card border-primary/70 text-primary",
  locked: "bg-card border-border text-muted-foreground",
};

export default function TrackMap({ d, onCertificate }: { d: TrackDetail; onCertificate: () => void }) {
  const t = d.track;
  const scrollRef = useRef<HTMLDivElement>(null);
  // Start at the path origin (unit 1, on the right) on desktop.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && window.matchMedia("(min-width: 768px)").matches) el.scrollLeft = el.scrollWidth;
  }, [d]);
  const all = d.units.flatMap((u) => u.lessons);
  const current = all.find((l) => l.unlocked && !l.progress?.done)?.id;
  const done = all.filter((l) => l.progress?.done).length;
  const labsDone = all.filter((l) => l.hasLab && !l.labLocked && l.progress?.lab).length;
  const labs = all.filter((l) => l.hasLab && !l.labLocked).length;
  const challengesPassed = d.units.filter((u) => u.exam?.passed).length;
  const challenges = d.units.filter((u) => u.lessons.length >= 2).length;
  const currentLesson = all.find((l) => l.id === current);
  // When every open lesson is finished, the next step is an unlocked unit challenge (or the final exam).
  const pendingChallenge = !current ? d.units.find((u) => u.state.examOpen && !u.exam?.passed) : undefined;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="دروس مكتملة" value={`${done}/${all.length}`} />
        <Stat label="مختبرات مكتملة" value={`${labsDone}/${labs}`} />
        <Stat label="تحديات الوحدات" value={`${challengesPassed}/${challenges}`} />
        <Stat label="الشهادة" value={d.final.passed ? "حصلت عليها" : d.final.open ? "الاختبار مفتوح" : "مقفلة"} />
      </div>

      {!currentLesson && pendingChallenge && (
        <Link href={`/roadmap/${t.id}/exam/unit:${t.id}:${pendingChallenge.id}`} className="flex items-center gap-4 rounded-2xl border border-amber-400/50 bg-gradient-to-l from-amber-500/15 via-card to-card p-4 hover:border-amber-400">
          <Trophy className="w-9 h-9 text-amber-300 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-xs text-amber-300 font-medium">التالي في مسارك</div>
            <div className="font-bold truncate">{pendingChallenge.title}: تحدي الوحدة</div>
          </div>
          <span className="rounded-xl bg-amber-400 text-background px-4 py-2 text-sm font-bold">ابدأ التحدي</span>
        </Link>
      )}
      {currentLesson && (
        <Link href={`/roadmap/${t.id}/${currentLesson.id}`} className="flex items-center gap-4 rounded-2xl border border-primary/50 bg-gradient-to-l from-primary/15 via-card to-card p-4 hover:border-primary">
          <PlayCircle className="w-9 h-9 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-xs text-primary font-medium">{done ? "التالي في مسارك" : "ابدأ من هنا"}</div>
            <div className="font-bold truncate">{currentLesson.title}</div>
          </div>
          <span className="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-bold">{done ? "تابع" : "ابدأ"}</span>
        </Link>
      )}

      {/* The path: units are stations joined by a rail. Horizontal on desktop, vertical on phones.
          Desktop lays the row out left-to-right (LTR) so horizontal scrolling reaches every station;
          the visual order is set with CSS `order`, so unit 1 sits on the right (path start) and the final
          station at the left end. The reading direction inside each station stays RTL. */}
      <div ref={scrollRef} className="relative md:overflow-x-auto md:pb-3" dir="ltr">
        <div className="relative flex flex-col gap-6 md:flex-row md:gap-4 md:w-max md:min-w-full">
          <span aria-hidden className="hidden md:block absolute top-[22px] left-10 right-10 h-0.5 bg-border" />
          <span aria-hidden className="md:hidden absolute top-6 bottom-6 right-[23px] w-0.5 bg-border" />
          {d.units.map((u, ui) => (
            <div key={u.id} className="md:[order:var(--o)]" style={{ ["--o" as string]: d.units.length - ui } as React.CSSProperties}>
              <UnitStation u={u} index={ui} trackId={t.id} current={current} />
            </div>
          ))}
          <div className="md:[order:var(--o)]" style={{ ["--o" as string]: 0 } as React.CSSProperties}>
            <FinalStation d={d} trackId={t.id} onCertificate={onCertificate} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <Legend cls={NODE.done} label="مكتملة" />
        <Legend cls={NODE.current} label="الحالية" />
        <Legend cls={NODE.open} label="متاحة" />
        <Legend cls={NODE.locked} label="مقفلة" />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card px-3 py-3 text-center">
      <div className="font-bold">{value}</div>
      <div className="text-[11px] text-muted-foreground mt-0.5">{label}</div>
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return <span className="inline-flex items-center gap-1.5"><span className={`w-3 h-3 rounded-full border-2 ${cls}`} />{label}</span>;
}

function UnitStation({ u, index, trackId, current }: { u: Unit; index: number; trackId: string; current?: string }) {
  const doneN = u.lessons.filter((l) => l.progress?.done).length;
  const pct = u.lessons.length ? Math.round((doneN / u.lessons.length) * 100) : 0;
  const complete = doneN === u.lessons.length && u.lessons.length > 0;
  const started = doneN > 0;
  const stationNode = complete
    ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
    : started ? "bg-primary/20 border-primary text-primary" : "bg-card border-border text-muted-foreground";

  return (
    <section dir="rtl" className="relative pr-10 md:pr-0 md:w-[270px] md:shrink-0 md:pt-14">
      {/* station node sits on the rail */}
      <span className={`absolute right-0 top-0 md:right-1/2 md:translate-x-1/2 z-10 w-11 h-11 rounded-full grid place-items-center border-2 font-bold text-sm bg-background ${stationNode}`}>
        {complete ? <CheckCircle2 className="w-5 h-5" /> : index + 1}
      </span>
      <div className="rounded-2xl border bg-card p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-6">{u.title}</h3>
          <span className="text-xs text-muted-foreground shrink-0">{pct}%</span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-secondary overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1 text-[11px] text-muted-foreground">{doneN}/{u.lessons.length} دروس</div>

        <ol className="mt-4 space-y-1">
          {u.lessons.map((l, li) => (
            <LessonRow key={l.id} l={l} trackId={trackId} state={lessonState(l, current)} last={li === u.lessons.length - 1 && !(u.lessons.length >= 2)} />
          ))}
        </ol>

        {u.lessons.length >= 2 && <ChallengeRow u={u} trackId={trackId} />}
      </div>
    </section>
  );
}

function LessonRow({ l, trackId, state, last }: { l: Lesson; trackId: string; state: ReturnType<typeof lessonState>; last: boolean }) {
  const inner = (
    <div className="flex items-center gap-3 min-w-0">
      <span className={`w-6 h-6 rounded-full border-2 grid place-items-center shrink-0 ${NODE[state]}`}>
        {state === "done" ? <CheckCircle2 className="w-3.5 h-3.5" /> : state === "locked" ? <Lock className="w-3 h-3" /> : <PlayCircle className="w-3.5 h-3.5" />}
      </span>
      <span className={`text-sm truncate flex-1 ${state === "locked" ? "text-muted-foreground" : ""}`}>{l.title}</span>
      <span className="text-[10px] text-muted-foreground shrink-0">{l.minutes}د</span>
    </div>
  );
  return (
    <li className="relative pr-0">
      {!last && <span aria-hidden className="absolute right-[11px] top-6 h-[calc(100%-4px)] w-0.5 bg-border" />}
      <div className={`rounded-xl px-2 py-2 ${state === "current" ? "bg-primary/10" : ""}`}>
        {l.unlocked
          ? <Link href={`/roadmap/${trackId}/${l.id}`} className="block hover:text-primary">{inner}</Link>
          : <div className="opacity-70">{inner}</div>}
        {l.hasLab && (
          <div className="mt-1.5 pr-9 flex flex-wrap gap-1.5 text-[11px]">
            {l.labLocked
              ? <Link href="/plans" className="rounded-full bg-amber-500/15 text-amber-300 px-2 py-0.5 inline-flex items-center gap-1"><Crown className="w-3 h-3" />مختبر اشتراك</Link>
              : l.unlocked
                ? <Link href={`/roadmap/${trackId}/${l.id}?stage=lab`} className={`rounded-full px-2 py-0.5 inline-flex items-center gap-1 ${l.progress?.lab ? "bg-emerald-500/15 text-emerald-300" : "bg-violet-500/15 text-violet-300"}`}><FlaskConical className="w-3 h-3" />{l.progress?.lab ? "المختبر مكتمل" : "المختبر"}</Link>
                : <span className="rounded-full bg-secondary px-2 py-0.5 inline-flex items-center gap-1 text-muted-foreground"><FlaskConical className="w-3 h-3" />المختبر</span>}
          </div>
        )}
      </div>
    </li>
  );
}

function ChallengeRow({ u, trackId }: { u: Unit; trackId: string }) {
  const passed = Boolean(u.exam?.passed);
  const body = (
    <div className="flex items-center gap-2 text-sm">
      {passed ? <Trophy className="w-4 h-4 text-emerald-400" /> : u.state.examOpen ? <Trophy className="w-4 h-4 text-amber-300" /> : <Lock className="w-4 h-4 text-muted-foreground" />}
      <span className="flex-1">تحدي الوحدة</span>
      <span className="text-[11px]">{passed ? "اجتزته" : u.state.examOpen ? (u.exam ? `${u.exam.best}%` : "ابدأ") : "مقفل"}</span>
    </div>
  );
  return (
    <div className="mt-3 border-t pt-3">
      {u.state.examOpen
        ? <Link href={`/roadmap/${trackId}/exam/unit:${trackId}:${u.id}`} className={`block rounded-xl px-2 py-2 hover:bg-amber-500/5 ${passed ? "text-emerald-300" : "text-amber-200"}`}>{body}</Link>
        : <div className="rounded-xl px-2 py-2 text-muted-foreground opacity-70">{body}</div>}
    </div>
  );
}

function FinalStation({ d, trackId, onCertificate }: { d: TrackDetail; trackId: string; onCertificate: () => void }) {
  const passed = d.final.passed;
  return (
    <section dir="rtl" className="relative pr-10 md:pr-0 md:w-[270px] md:shrink-0 md:pt-14">
      <span className={`absolute right-0 top-0 md:right-1/2 md:translate-x-1/2 z-10 w-11 h-11 rounded-full grid place-items-center border-2 bg-background ${passed ? "border-amber-400 text-amber-300" : d.final.open ? "border-amber-400/70 text-amber-300" : "border-border text-muted-foreground"}`}>
        {passed ? <Award className="w-5 h-5" /> : d.final.open ? <Flag className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
      </span>
      <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-b from-amber-500/10 to-card p-4 space-y-3">
        <h3 className="font-bold">الاختبار النهائي والشهادة</h3>
        <p className="text-xs text-muted-foreground leading-6">
          {passed ? `اجتزت الاختبار النهائي بنسبة ${d.final.best}%.` : d.final.open ? "20 سؤالاً من كل المسار. نجاحه يمنح الشهادة." : "يفتح بعد إكمال كل الدروس وتحديات الوحدات."}
        </p>
        {passed
          ? <button type="button" onClick={onCertificate} className="w-full rounded-xl border border-amber-500/50 text-amber-300 py-2 text-sm font-bold">عرض الشهادة</button>
          : d.final.open
            ? <Link href={`/roadmap/${trackId}/exam/final:${trackId}`} className="block w-full text-center rounded-xl bg-primary text-primary-foreground py-2 text-sm font-bold">ابدأ الاختبار</Link>
            : <div className="w-full text-center rounded-xl border border-dashed py-2 text-sm text-muted-foreground">مقفل</div>}
      </div>
    </section>
  );
}
