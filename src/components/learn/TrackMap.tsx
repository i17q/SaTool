import type { ReactNode } from "react";
import { Link } from "wouter";
import { Award, CheckCircle2, Crown, FlaskConical, Flag, Lock, PlayCircle, Trophy } from "lucide-react";
import type { TrackDetail } from "@/lib/learn";

type Unit = TrackDetail["units"][number];
type Lesson = Unit["lessons"][number];
type LessonState = "done" | "current" | "open" | "locked";

// Lesson states drive the node look: done, the next open lesson (current), open, or locked.
function lessonState(l: Lesson, current: string | undefined): LessonState {
  if (l.progress?.done) return "done";
  if (!l.unlocked) return "locked";
  return l.id === current ? "current" : "open";
}

const NODE: Record<LessonState, string> = {
  done: "bg-emerald-500/20 border-emerald-400 text-emerald-300",
  current: "bg-primary text-primary-foreground border-primary ring-[6px] ring-primary/20 shadow-[0_0_28px_-4px] shadow-primary/60",
  open: "bg-card border-primary/70 text-primary",
  locked: "bg-card border-border text-muted-foreground",
};

// Map geometry. Every step sits on a zigzag route; a unit banner spans the full width between steps.
const STEP_H = 132; // one lesson, lab, challenge or the final node
const BANNER_H = 84; // a unit banner row
const TOP_PAD = 16;
const X_LEFT = 24; // % from the left edge
const X_RIGHT = 76;

type Item =
  | { kind: "unit"; unit: Unit; index: number }
  | { kind: "lesson"; lesson: Lesson; unit: Unit; state: LessonState }
  | { kind: "lab"; lesson: Lesson; state: LessonState }
  | { kind: "exam"; unit: Unit }
  | { kind: "final" };

export default function TrackMap({ d, onCertificate }: { d: TrackDetail; onCertificate: () => void }) {
  const t = d.track;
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

  // Build the route: unit banner, then each lesson with its lab, then the unit challenge.
  const items: Item[] = [];
  d.units.forEach((u, ui) => {
    items.push({ kind: "unit", unit: u, index: ui });
    u.lessons.forEach((l) => {
      const state = lessonState(l, current);
      items.push({ kind: "lesson", lesson: l, unit: u, state });
      if (l.hasLab) items.push({ kind: "lab", lesson: l, state });
    });
    if (u.lessons.length >= 2) items.push({ kind: "exam", unit: u });
  });
  items.push({ kind: "final" });

  // Vertical positions (px) for each item, and the zigzag x position (%) for each step.
  let y = TOP_PAD;
  const layout = items.map((it, i) => {
    const h = it.kind === "unit" ? BANNER_H : STEP_H;
    const top = y;
    y += h + (it.kind === "unit" ? 22 : 0); // room for the "أنت هنا" pill above the next node
    const stepIndex = items.slice(0, i).filter((x) => x.kind !== "unit").length;
    const x = it.kind === "unit" ? 50 : stepIndex % 2 === 0 ? X_LEFT : X_RIGHT;
    return { it, top, x, center: top + (it.kind === "unit" ? BANNER_H / 2 : 28) };
  });
  const height = y + 24;

  // Path segments: done stretch is solid, the rest is dashed.
  const stepPoints = layout.filter((p) => p.it.kind !== "unit");
  const lastDone = stepPoints.reduce((acc, p, idx) => (isDone(p.it) ? idx : acc), -1);
  const seg = (a: { x: number; center: number }, b: { x: number; center: number }) => {
    const m = (a.center + b.center) / 2;
    return `C ${a.x} ${m}, ${b.x} ${m}, ${b.x} ${b.center}`;
  };
  const fullPath = stepPoints.length
    ? `M ${stepPoints[0].x} ${stepPoints[0].center} ` + stepPoints.slice(1).map((p, i) => seg(stepPoints[i], p)).join(" ")
    : "";
  const donePath = lastDone > 0
    ? `M ${stepPoints[0].x} ${stepPoints[0].center} ` + stepPoints.slice(1, lastDone + 1).map((p, i) => seg(stepPoints[i], p)).join(" ")
    : "";

  return (
    <div className={`space-y-5 roadmap-theme-${(t as any).theme || "cyber"}`}>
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

      <div className="trk-map relative mx-auto w-full max-w-2xl" style={{ height }} dir="rtl">
        <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
          <path d={fullPath} fill="none" className="stroke-border" strokeWidth={3} strokeDasharray="6 10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {donePath && <path d={donePath} fill="none" className="stroke-emerald-400" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        </svg>

        {layout.map((p, i) =>
          p.it.kind === "unit" ? (
            <UnitBanner key={`u-${p.it.unit.id}`} u={p.it.unit} index={p.it.index} top={p.top} />
          ) : (
            <div key={`${p.it.kind}-${i}`} className="absolute w-44 -translate-x-1/2 text-center" style={{ left: `${p.x}%`, top: p.top }}>
              <StepNode item={p.it} trackId={t.id} onCertificate={onCertificate} d={d} />
            </div>
          ),
        )}
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <Legend cls={NODE.done} label="مكتملة" />
        <Legend cls={NODE.current} label="الحالية" />
        <Legend cls={NODE.open} label="متاحة" />
        <Legend cls={NODE.locked} label="مقفلة" />
        <Legend cls="bg-card border-amber-400 rounded-md" label="تحدي الوحدة" />
        <Legend cls="bg-card border-primary rotate-45 rounded-[3px]" label="مختبر" />
      </div>
    </div>
  );
}

function isDone(it: Item): boolean {
  if (it.kind === "lesson") return Boolean(it.lesson.progress?.done);
  if (it.kind === "lab") return Boolean(it.lesson.progress?.lab);
  if (it.kind === "exam") return Boolean(it.unit.exam?.passed);
  return false;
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

function UnitBanner({ u, index, top }: { u: Unit; index: number; top: number }) {
  const doneN = u.lessons.filter((l) => l.progress?.done).length;
  const pct = u.lessons.length ? Math.round((doneN / u.lessons.length) * 100) : 0;
  const complete = doneN === u.lessons.length && u.lessons.length > 0;
  return (
    <div className="absolute inset-x-0 flex justify-center" style={{ top, height: BANNER_H }}>
      <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border bg-card/90 px-4 py-2.5 backdrop-blur">
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-sm font-bold ${complete ? "border-emerald-400 bg-emerald-500/20 text-emerald-300" : "border-primary/60 text-primary"}`}>
          {complete ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{u.title}</div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-secondary">
            <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <span className="shrink-0 text-xs text-muted-foreground">{doneN}/{u.lessons.length}</span>
      </div>
    </div>
  );
}

function StepNode({ item, trackId, onCertificate, d }: { item: Item; trackId: string; onCertificate: () => void; d: TrackDetail }) {
  if (item.kind === "lesson") {
    const { lesson: l, state } = item;
    // advanced lessons outside the plan are shown locked and never open the lesson
    if (l.contentLocked) {
      return (
        <NodeFrame label={l.title} meta="🔒 يتطلب باقة Basic أو أعلى" muted href="/plans">
          <span className="relative mx-auto grid h-12 w-12 place-items-center rounded-full border-2 border-amber-400/50 bg-card text-amber-300">
            <Crown className="h-4 w-4" />
          </span>
        </NodeFrame>
      );
    }
    const body = (
      <span className={`relative mx-auto grid h-12 w-12 place-items-center rounded-full border-2 transition ${NODE[state]}`}>
        {state === "done" ? <CheckCircle2 className="h-5 w-5" /> : state === "locked" ? <Lock className="h-4 w-4" /> : <PlayCircle className="h-5 w-5" />}
        {state === "current" && <span className="absolute -top-7 whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">أنت هنا</span>}
      </span>
    );
    return (
      <NodeFrame label={l.title} meta={`درس · ${l.minutes} د`} muted={state === "locked"} href={l.unlocked ? `/roadmap/${trackId}/${l.id}` : undefined}>
        {body}
      </NodeFrame>
    );
  }

  if (item.kind === "lab") {
    const { lesson: l, state } = item;
    const passed = Boolean(l.progress?.lab);
    const href = l.labLocked ? "/plans" : l.unlocked ? `/roadmap/${trackId}/${l.id}?stage=lab` : undefined;
    const cls = passed ? "border-emerald-400 bg-emerald-500/20 text-emerald-300" : l.labLocked ? "border-amber-400/60 bg-card text-amber-300" : state === "locked" ? "border-border bg-card text-muted-foreground" : "border-primary bg-card text-primary";
    return (
      <NodeFrame label={`مختبر: ${l.title}`} meta={l.labLocked ? "مختبر اشتراك" : `مختبر · ${passed ? "مكتمل" : "متاح"}`} muted={!href} href={href}>
        <span className={`mx-auto grid h-10 w-10 rotate-45 place-items-center rounded-[10px] border-2 ${cls}`}>
          <span className="-rotate-45">{l.labLocked ? <Crown className="h-4 w-4" /> : passed ? <CheckCircle2 className="h-4 w-4" /> : state === "locked" ? <Lock className="h-3.5 w-3.5" /> : <FlaskConical className="h-4 w-4" />}</span>
        </span>
      </NodeFrame>
    );
  }

  if (item.kind === "exam") {
    const { unit: u } = item;
    const passed = Boolean(u.exam?.passed);
    const href = u.state.examOpen ? `/roadmap/${trackId}/exam/unit:${trackId}:${u.id}` : undefined;
    const cls = passed ? "border-emerald-400 bg-emerald-500/20 text-emerald-300" : u.state.examOpen ? "border-amber-400 bg-amber-500/10 text-amber-300" : "border-border bg-card text-muted-foreground";
    return (
      <NodeFrame label={`تحدي ${u.title}`} meta={passed ? "اجتزته" : u.state.examOpen ? (u.exam ? `أفضل نتيجة ${u.exam.best}%` : "متاح الآن") : "مقفل"} muted={!href} href={href}>
        <span className={`mx-auto grid h-12 w-12 place-items-center rounded-xl border-2 ${cls}`}>
          {passed ? <CheckCircle2 className="h-5 w-5" /> : u.state.examOpen ? <Trophy className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
        </span>
      </NodeFrame>
    );
  }

  // final node
  const passed = d.final.passed;
  const body = (
    <span className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl border-2 bg-background ${passed ? "border-amber-400 text-amber-300" : d.final.open ? "border-amber-400/70 text-amber-300" : "border-border text-muted-foreground"}`}>
      {passed ? <Award className="h-5 w-5" /> : d.final.open ? <Flag className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
    </span>
  );
  const label = "الاختبار النهائي والشهادة";
  const meta = passed ? `اجتزته بنسبة ${d.final.best}%` : d.final.open ? "20 سؤالاً من كل المسار" : "يفتح بعد اجتياز كل التحديات";
  if (passed) {
    return (
      <NodeFrame label={label} meta={meta}>
        <button type="button" onClick={onCertificate} className="block w-full">{body}</button>
      </NodeFrame>
    );
  }
  return (
    <NodeFrame label={label} meta={meta} muted={!d.final.open} href={d.final.open ? `/roadmap/${trackId}/exam/final:${trackId}` : undefined}>
      {body}
    </NodeFrame>
  );
}

function NodeFrame({ label, meta, muted, href, children }: { label: string; meta: string; muted?: boolean; href?: string; children: ReactNode }) {
  const inner = (
    <>
      {children}
      <div className={`mt-2 text-sm font-semibold leading-5 ${muted ? "text-muted-foreground" : ""}`}>{label}</div>
      <div className="text-[11px] text-muted-foreground">{meta}</div>
    </>
  );
  if (href) return <Link href={href} className="block rounded-xl p-1 transition hover:bg-primary/5 hover:text-primary">{inner}</Link>;
  return <div className={`p-1 ${muted ? "opacity-70" : ""}`}>{inner}</div>;
}
