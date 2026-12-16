// Investigation room: one case at a time. Every rule (access, order, grading, points) is enforced by the API;
// this screen only displays the server's state and sends the player's choices.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useRoute } from "wouter";
import {
  ArrowRight, Award, BookOpen, CheckCircle2, ChevronDown, ChevronUp, Clock, FileText, FolderOpen, GitCompare,
  Lightbulb, Link2, ListOrdered, Lock, LockKeyhole, NotebookPen, Plus, Send, Shield, Target, Trash2, Users, XCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import {
  completeCase, getCase, getHint, labStatus, myCertificates, openEvidence, saveProgress, startCase, startLab, stopLab, submitTask,
  type LabState,
  type CaseDetail, type Character, type EvidenceItem, type HypothesisItem, type LinkItem, type NoteItem,
  type Progress, type TaskItem, type TimelineItem,
} from "@/lib/investigation";

type Section = "overview" | "characters" | "evidence" | "timeline" | "links" | "notes" | "tasks" | "conclusion" | "results";

const SECTIONS: { id: Section; label: string; icon: typeof Shield }[] = [
  { id: "overview", label: "لوحة القضية", icon: Shield },
  { id: "characters", label: "ملفات الأشخاص", icon: Users },
  { id: "evidence", label: "الأدلة الرقمية", icon: FolderOpen },
  { id: "timeline", label: "الخط الزمني", icon: Clock },
  { id: "links", label: "لوحة الربط", icon: Link2 },
  { id: "notes", label: "الدفتر والفرضيات", icon: NotebookPen },
  { id: "tasks", label: "المهام والتلميحات", icon: Target },
  { id: "conclusion", label: "الاستنتاج", icon: Send },
  { id: "results", label: "التقرير والنتيجة", icon: Award },
];

const ERRORS: Record<string, string> = {
  not_started: "ابدأ القضية أولاً.",
  locked: "هذا الدليل مغلق. افتح الأدلة التي يعتمد عليها أولاً.",
  not_found: "العنصر غير موجود.",
  subscription_required: "هذه القضية تتطلب اشتراكاً فعالاً.",
  unauthorized: "سجّل الدخول للمتابعة.",
  hint_out_of_order: "التلميحات تُفتح بالترتيب.",
  no_more_hints: "لا توجد تلميحات إضافية لهذه المهمة.",
  already_solved: "أجبت على هذه المهمة بالفعل.",
  attempts_exhausted: "استنفدت محاولات هذه المهمة.",
  invalid_answer: "الإجابة غير مكتملة أو غير صالحة.",
  invalid_progress: "تعذّر حفظ التغيير. تحقّق من البيانات.",
  incomplete: "أنهِ كل المهام قبل إغلاق القضية.",
  network_error: "تعذّر الاتصال بالخادم. حاول مرة أخرى.",
  read_case_first: "اقرأ كل الأدلة قبل إرسال الاستنتاج.",
  grader_unavailable: "التصحيح غير متاح الآن، ولم تُحتسب محاولة. حاول بعد قليل.",
};
const errorText = (e: unknown) => (e instanceof ApiError ? ERRORS[e.code] || "حدث خطأ، حاول مرة أخرى." : "حدث خطأ، حاول مرة أخرى.");

const KIND_LABEL: Record<string, string> = { log: "سجل", message: "رسالة", record: "سجل بيانات", statement: "إفادة", network: "سجل شبكة", file: "ملف", note: "ملاحظة" };
const ROLE_LABEL: Record<string, string> = { staff: "موظف", witness: "شاهد", suspect: "مشتبه به", victim: "متضرر", analyst: "محلل" };

export default function InvestigationRoomPage() {
  const [match, params] = useRoute("/investigations/:id");
  const caseId = match ? params?.id || "" : "";
  const { user } = useAuth();
  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedEvidence, setSelectedEvidence] = useState<string | null>(null);

  const reload = async () => {
    try {
      const d = await getCase(caseId);
      setDetail(d);
      setError(null);
      return d;
    } catch (e) {
      setError(errorText(e));
      return null;
    }
  };

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId, user?.username]);

  // Runs a server action, shows its error text, and refreshes the case from the server afterwards.
  const act = async <T,>(fn: () => Promise<T>, okText?: string): Promise<T | null> => {
    setBusy(true);
    setNotice(null);
    try {
      const r = await fn();
      if (okText) setNotice(okText);
      await reload();
      return r;
    } catch (e) {
      setNotice(errorText(e));
      await reload();
      return null;
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Shell><p className="p-10 text-center text-muted-foreground">جارٍ تحميل القضية…</p></Shell>;
  if (error || !detail) return <Shell><div className="p-10 text-center"><p className="text-muted-foreground">{error || "القضية غير متاحة."}</p><Link href="/investigations" className="mt-4 inline-block font-bold text-primary">العودة إلى القضايا</Link></div></Shell>;

  if (detail.locked) {
    return (
      <Shell>
        <Header detail={detail} />
        <div className="mx-3 md:mx-6 mt-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-6 text-amber-200">
          <div className="flex items-center gap-2 font-bold"><LockKeyhole className="h-5 w-5" /> هذه القضية للمشتركين</div>
          <p className="mt-2 leading-7 text-sm">{user ? "حسابك لا يملك اشتراكاً فعالاً حالياً. يمكنك الاطلاع على الباقات ثم العودة." : "سجّل الدخول للاطلاع على تفاصيل القضية، ثم اشترك إن لزم."}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {user ? <Link href="/plans" className="rounded-xl bg-amber-600 px-4 py-2 font-bold text-primary-foreground">عرض الباقات</Link>
              : <Link href="/login" className="rounded-xl bg-amber-600 px-4 py-2 font-bold text-primary-foreground">تسجيل الدخول</Link>}
            <Link href="/investigations" className="rounded-xl border border-amber-500/40 px-4 py-2 font-bold">كل القضايا</Link>
          </div>
        </div>
      </Shell>
    );
  }

  const progress = detail.progress;
  const started = Boolean(progress);
  const tasks = detail.tasks || [];
  const evidence = detail.evidence || [];
  const openedIds = progress?.opened || [];
  const openedEvidence = evidence.filter((e) => e.opened);
  const conclusionTask = tasks.find((t) => t.kind === "conclusion");
  const otherTasks = tasks.filter((t) => t.kind !== "conclusion");
  const solvedCount = tasks.filter((t) => t.solved).length;
  const counterFor = (id: string) => `#${(evidence.findIndex((e) => e.id === id) + 1) || "?"}`;

  const ctx = { detail, progress, act, busy, caseId, openedEvidence, evidence, counterFor, setSection, setSelectedEvidence, selectedEvidence };

  return (
    <Shell>
      <Header detail={detail} />
      {notice && <div role="status" className="mx-3 md:mx-6 mt-4 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm text-foreground">{notice}</div>}

      {!started ? (
        <div className="mx-3 md:mx-6 mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-black text-muted-foreground">ابدأ التحقيق</h2>
          <p className="mt-2 text-muted-foreground leading-7">ستُفتح الأدلة بالترتيب، وتُحفظ ملاحظاتك وخطك الزمني وروابطك. الإجابات تُصحَّح على الخادم، والنقاط تُمنح مرة واحدة لكل مهمة.</p>
          <button disabled={busy} onClick={() => act(() => startCase(caseId), "بدأت القضية.")} className="mt-4 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-60">بدء التحقيق</button>
        </div>
      ) : (
        <div className="mx-3 md:mx-6 mt-4 grid gap-4 lg:grid-cols-[230px_1fr]">
          <nav aria-label="أقسام القضية" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const active = section === s.id;
              return (
                <button key={s.id} onClick={() => setSection(s.id)} aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition ${active ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground border border-border hover:bg-secondary"}`}>
                  <Icon className="h-4 w-4" /> {s.label}
                </button>
              );
            })}
            <div className="hidden lg:block mt-3 rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">
              <div>المهام المحلولة: <b className="text-muted-foreground">{solvedCount}/{tasks.length}</b></div>
              <div>الأدلة المفتوحة: <b className="text-muted-foreground">{openedIds.length}/{evidence.length}</b></div>
              <div>النقاط: <b className="text-muted-foreground">{progress?.score ?? 0}</b></div>
            </div>
          </nav>

          <section className="min-w-0 rounded-2xl border border-border bg-card p-4 md:p-6 shadow-sm">
            {section === "overview" && <OverviewSection detail={detail} solvedCount={solvedCount} />}
            {section === "characters" && <CharactersSection characters={detail.characters || []} />}
            {section === "evidence" && <EvidenceSection {...ctx} />}
            {section === "timeline" && <TimelineSection {...ctx} />}
            {section === "links" && <LinksSection {...ctx} />}
            {section === "notes" && <NotesSection {...ctx} />}
            {section === "tasks" && <TasksSection {...ctx} tasks={otherTasks} />}
            {section === "conclusion" && <ConclusionSection {...ctx} task={conclusionTask} />}
            {section === "results" && <ResultsSection detail={detail} tasks={tasks} />}
          </section>
        </div>
      )}
    </Shell>
  );
}

// ---------- shell and header ----------

function Shell({ children }: { children: ReactNode }) {
  return <div dir="rtl" className="min-h-screen bg-background pb-16 text-muted-foreground">{children}</div>;
}

function Header({ detail }: { detail: CaseDetail }) {
  return (
    <header className="mx-3 md:mx-6 mt-4 rounded-[24px] border border-border bg-gradient-to-l from-card via-card to-card p-5 text-foreground shadow-xl md:p-7">
      <Link href="/investigations" className="inline-flex items-center gap-1 text-sm text-primary hover:text-foreground"><ArrowRight className="h-4 w-4" /> كل القضايا</Link>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-primary">{detail.level}</span>
        <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">{detail.tier === "paid" ? "للمشتركين" : "مجانية"}</span>
        <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">{detail.pointsTotal} نقطة</span>
      </div>
      <h1 className="mt-3 text-2xl font-black md:text-3xl">{detail.title}</h1>
      <p className="mt-2 max-w-3xl leading-7 text-muted-foreground">{detail.summary}</p>
    </header>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-background p-4 text-sm text-muted-foreground">{children}</p>;
}

// ---------- overview ----------

function OverviewSection({ detail, solvedCount }: { detail: CaseDetail; solvedCount: number }) {
  const tasks = detail.tasks || [];
  const pct = tasks.length ? Math.round((solvedCount / tasks.length) * 100) : 0;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="التقدم" value={`${pct}%`} />
        <Stat label="النتيجة" value={String(detail.progress?.score ?? 0)} />
        <Stat label="الدقة" value={`${detail.progress?.accuracy ?? 0}%`} />
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-emerald-500/100 transition-all" style={{ width: `${pct}%` }} /></div>
      <LabCard caseId={detail.id} started={!!detail.progress} />
      {detail.background && <Block title="الخلفية">{detail.background}</Block>}
      {!!detail.goals?.length && <Block title="الأهداف"><ul className="list-disc space-y-1 pr-5">{detail.goals.map((g) => <li key={g}>{g}</li>)}</ul></Block>}
      {!!detail.scope?.length && <Block title="النطاق"><ul className="list-disc space-y-1 pr-5">{detail.scope.map((g) => <li key={g}>{g}</li>)}</ul></Block>}
    </div>
  );
}

// Per-case lab link: a simulated target open for two hours after start. Enforced by the API.
function LabCard({ caseId, started }: { caseId: string; started: boolean }) {
  const [lab, setLab] = useState<LabState | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!started) return;
    labStatus(caseId).then((s) => { setLab(s); setRemaining(s.remainingSeconds); }).catch(() => setLab(null));
  }, [caseId, started]);
  useEffect(() => {
    if (!lab?.active) return;
    const t = window.setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => window.clearInterval(t);
  }, [lab?.active]);
  useEffect(() => {
    if (lab?.active && remaining <= 0) setLab((cur) => (cur ? { ...cur, active: false } : cur));
  }, [remaining, lab?.active]);

  const act = async (fn: () => Promise<LabState>) => {
    setBusy(true); setErr("");
    try { const s = await fn(); setLab(s); setRemaining(s.remainingSeconds); }
    catch (e) { setErr(errorText(e)); }
    finally { setBusy(false); }
  };
  const fmt = (x: number) => [Math.floor(x / 3600), Math.floor((x % 3600) / 60), x % 60].map((n) => String(n).padStart(2, "0")).join(":");

  return (
    <div className="rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-black">موقع الهدف التدريبي</h3>
          <p className="mt-1 text-xs text-muted-foreground">محاكاة مغلقة تفتح لساعتين. تظهر فيها فقط الأدلة التي فتحتها.</p>
        </div>
        <span className={"rounded-md px-2 py-1 text-xs font-bold " + (lab?.active ? "bg-emerald-500/10 text-emerald-300" : "bg-secondary text-muted-foreground")}>
          {lab?.active ? "شغال" : "متوقف"}
        </span>
      </div>
      {!started && <p className="mt-3 text-sm text-muted-foreground">ابدأ القضية أولاً لفتح المختبر.</p>}
      {started && lab && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {lab.active ? (
            <>
              <Link href={`/lab/${caseId}`} className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">افتح المختبر</Link>
              <span className="font-mono text-sm tabular-nums text-muted-foreground">يطفي بعد {fmt(remaining)}</span>
              <button disabled={busy} onClick={() => act(() => stopLab(caseId))} className="rounded-lg border border-border px-3 py-2 text-sm font-bold disabled:opacity-50">أوقف المختبر</button>
            </>
          ) : (
            <button disabled={busy} onClick={() => act(() => startLab(caseId))} className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">شغّل الموقع</button>
          )}
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-rose-300">{err}</p>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-border p-4"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 text-2xl font-black tabular-nums">{value}</div></div>;
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <div><h3 className="mb-2 font-black">{title}</h3><div className="leading-7 text-muted-foreground">{children}</div></div>;
}

// ---------- characters ----------

function CharactersSection({ characters }: { characters: Character[] }) {
  if (!characters.length) return <Empty>لا توجد ملفات أشخاص في هذه القضية.</Empty>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {characters.map((c) => (
        <article key={c.id} className="rounded-xl border border-border p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-black">{c.name}</h3>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{ROLE_LABEL[c.role] || c.role}</span>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{c.bio}</p>
        </article>
      ))}
    </div>
  );
}

// ---------- evidence: list, open, analyze ----------

type Ctx = {
  detail: CaseDetail; progress: Progress | null; caseId: string; busy: boolean;
  act: <T,>(fn: () => Promise<T>, okText?: string) => Promise<T | null>;
  openedEvidence: EvidenceItem[]; evidence: EvidenceItem[]; counterFor: (id: string) => string;
  setSection: (s: Section) => void; setSelectedEvidence: (id: string | null) => void; selectedEvidence: string | null;
};

function EvidenceSection(ctx: Ctx) {
  const { evidence, busy, act, caseId, detail, counterFor, selectedEvidence, setSelectedEvidence } = ctx;
  const selected = evidence.find((e) => e.id === selectedEvidence) || null;
  const charName = (id?: string | null) => detail.characters?.find((c) => c.id === id)?.name;
  if (!evidence.length) return <Empty>لا توجد أدلة.</Empty>;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <ol className="space-y-2">
        {evidence.map((e, i) => (
          <li key={e.id}>
            <button onClick={() => setSelectedEvidence(e.id)} aria-pressed={selectedEvidence === e.id}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-right transition ${selectedEvidence === e.id ? "border-primary/40 bg-primary/10" : "border-border hover:bg-background"}`}>
              <span className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground tabular-nums">{i + 1}</span>
                <span>
                  <span className="block font-bold text-sm">{e.opened ? e.title : `دليل مغلق ${i + 1}`}</span>
                  <span className="block text-xs text-muted-foreground">{e.opened ? `${KIND_LABEL[e.kind || ""] || e.kind || ""}${charName(e.characterId) ? " · " + charName(e.characterId) : ""}` : e.available ? "جاهز للفتح" : "يحتاج فتح دليل سابق"}</span>
                </span>
              </span>
              {e.opened ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" /> : e.available ? <FileText className="h-4 w-4 shrink-0 text-muted-foreground" /> : <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />}
            </button>
          </li>
        ))}
      </ol>

      <div className="min-w-0 rounded-xl border border-border p-4">
        {!selected && <Empty>اختر دليلاً لعرضه.</Empty>}
        {selected && !selected.opened && (
          <div className="space-y-3">
            <h3 className="font-black">{`دليل مغلق ${counterFor(selected.id).replace("#", "")}`}</h3>
            <p className="text-sm text-muted-foreground">{selected.available ? "افتح الدليل لقراءة محتواه. الفتح يُسجَّل على حسابك." : "هذا الدليل يحتاج فتح دليل سابق أولاً."}</p>
            <button disabled={busy || !selected.available} onClick={() => act(() => openEvidence(caseId, selected.id), "تم فتح الدليل.")}
              className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-40">فتح الدليل</button>
          </div>
        )}
        {selected && selected.opened && (
          <article className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-full bg-secondary px-2 py-0.5">{KIND_LABEL[selected.kind || ""] || selected.kind}</span>
              {selected.occurredAt && <span className="tabular-nums">{new Date(selected.occurredAt).toLocaleString("ar", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })} (UTC)</span>}
              {charName(selected.characterId) && <span>{charName(selected.characterId)}</span>}
            </div>
            <h3 className="text-lg font-black">{selected.title}</h3>
            <pre className="whitespace-pre-wrap break-words rounded-lg bg-card p-4 text-sm leading-7 text-muted-foreground" dir="auto">{selected.content}</pre>
          </article>
        )}
      </div>
    </div>
  );
}

// ---------- timeline (the player's own ordering, with notes) ----------

function TimelineSection(ctx: Ctx) {
  const { progress, busy, act, caseId, openedEvidence, counterFor } = ctx;
  const items: TimelineItem[] = progress?.timeline || [];
  const [pick, setPick] = useState("");
  const [note, setNote] = useState("");
  const save = (next: TimelineItem[], ok: string) => act(() => saveProgress(caseId, { timeline: next }), ok);
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    save(next, "تم تحديث الترتيب.");
  };
  if (!openedEvidence.length) return <Empty>افتح دليلاً واحداً على الأقل لتبدأ الخط الزمني.</Empty>;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">رتّب الأدلة كما تراها، وأضف ملاحظة لكل منها. الترتيب هنا هو ترتيبك أنت، وليس الحل.</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <select aria-label="اختر دليلاً" value={pick} onChange={(e) => setPick(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
          <option value="">اختر دليلاً مفتوحاً</option>
          {openedEvidence.map((e) => <option key={e.id} value={e.id}>{counterFor(e.id)} · {e.title}</option>)}
        </select>
        <input aria-label="ملاحظة" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="ملاحظتك على هذا الحدث" className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-sm" />
        <button disabled={busy || !pick} onClick={() => { save([...items, { evidenceId: pick, note }], "أُضيف إلى الخط الزمني."); setPick(""); setNote(""); }}
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40"><Plus className="h-4 w-4" /> إضافة</button>
      </div>
      {!items.length && <Empty>الخط الزمني فارغ.</Empty>}
      <ol className="space-y-2">
        {items.map((t, i) => (
          <li key={`${t.evidenceId}-${i}`} className="flex items-start gap-3 rounded-xl border border-border p-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground tabular-nums">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-sm">{openedEvidence.find((e) => e.id === t.evidenceId)?.title || t.evidenceId}</div>
              {t.note && <div className="mt-1 text-sm text-muted-foreground">{t.note}</div>}
            </div>
            <div className="flex shrink-0 gap-1">
              <IconBtn label="تقديم" disabled={busy || i === 0} onClick={() => move(i, -1)}><ChevronUp className="h-4 w-4" /></IconBtn>
              <IconBtn label="تأخير" disabled={busy || i === items.length - 1} onClick={() => move(i, 1)}><ChevronDown className="h-4 w-4" /></IconBtn>
              <IconBtn label="حذف" disabled={busy} onClick={() => save(items.filter((_, k) => k !== i), "حُذف من الخط الزمني.")}><Trash2 className="h-4 w-4" /></IconBtn>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function IconBtn({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return <button aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-secondary disabled:opacity-30">{children}</button>;
}

// ---------- linking board ----------

function LinksSection(ctx: Ctx) {
  const { progress, busy, act, caseId, openedEvidence, counterFor } = ctx;
  const links: LinkItem[] = progress?.links || [];
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [label, setLabel] = useState("");
  const title = (id: string) => openedEvidence.find((e) => e.id === id)?.title || id;
  const add = () => {
    if (!from || !to || from === to) return;
    act(() => saveProgress(caseId, { links: [...links, { from, to, label }] }), "أُضيف الرابط.");
    setLabel("");
  };
  if (openedEvidence.length < 2) return <Empty>افتح دليلين على الأقل لتتمكن من ربطهما.</Empty>;
  const sel = "rounded-xl border border-border px-3 py-2 text-sm min-w-0 flex-1";
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">اربط أي دليلين مفتوحين وأضف سبب الربط. الروابط تُحفظ على حسابك.</p>
      <div className="flex flex-col gap-2 md:flex-row">
        <select aria-label="من الدليل" value={from} onChange={(e) => setFrom(e.target.value)} className={sel}>
          <option value="">من</option>
          {openedEvidence.map((e) => <option key={e.id} value={e.id}>{counterFor(e.id)} · {e.title}</option>)}
        </select>
        <select aria-label="إلى الدليل" value={to} onChange={(e) => setTo(e.target.value)} className={sel}>
          <option value="">إلى</option>
          {openedEvidence.map((e) => <option key={e.id} value={e.id}>{counterFor(e.id)} · {e.title}</option>)}
        </select>
        <input aria-label="سبب الربط" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} placeholder="سبب الربط" className={sel} />
        <button disabled={busy || !from || !to || from === to} onClick={add} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40">ربط</button>
      </div>
      {from && to && from === to && <p className="text-sm text-amber-200">اختر دليلين مختلفين.</p>}
      {!links.length && <Empty>لا توجد روابط بعد.</Empty>}
      <ul className="space-y-2">
        {links.map((l, i) => (
          <li key={`${l.from}-${l.to}-${i}`} className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm">
            <GitCompare className="h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <div className="font-bold break-words">{title(l.from)} ↔ {title(l.to)}</div>
              {l.label && <div className="text-muted-foreground">{l.label}</div>}
            </div>
            <IconBtn label="حذف الرابط" disabled={busy} onClick={() => act(() => saveProgress(caseId, { links: links.filter((_, k) => k !== i) }), "حُذف الرابط.")}><Trash2 className="h-4 w-4" /></IconBtn>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- notebook: notes and hypotheses ----------

function NotesSection(ctx: Ctx) {
  const { progress, busy, act, caseId } = ctx;
  const notes: NoteItem[] = progress?.notes || [];
  const hyps: HypothesisItem[] = progress?.hypotheses || [];
  const [note, setNote] = useState("");
  const [hyp, setHyp] = useState("");
  const newId = () => Math.random().toString(36).slice(2, 10);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <h3 className="font-black">الملاحظات</h3>
        <div className="flex gap-2">
          <input aria-label="ملاحظة جديدة" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="اكتب ملاحظة" className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-sm" />
          <button disabled={busy || !note.trim()} onClick={() => { act(() => saveProgress(caseId, { notes: [...notes, { id: newId(), text: note.trim() }] }), "حُفظت الملاحظة."); setNote(""); }}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40">حفظ</button>
        </div>
        {!notes.length && <Empty>لا توجد ملاحظات.</Empty>}
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start gap-2 rounded-xl border border-border p-3 text-sm">
              <span className="min-w-0 flex-1 break-words leading-6">{n.text}</span>
              <IconBtn label="حذف الملاحظة" disabled={busy} onClick={() => act(() => saveProgress(caseId, { notes: notes.filter((x) => x.id !== n.id) }), "حُذفت.")}><Trash2 className="h-4 w-4" /></IconBtn>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        <h3 className="font-black">الفرضيات</h3>
        <div className="flex gap-2">
          <input aria-label="فرضية جديدة" value={hyp} onChange={(e) => setHyp(e.target.value)} maxLength={500} placeholder="اكتب فرضية" className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-sm" />
          <button disabled={busy || !hyp.trim()} onClick={() => { act(() => saveProgress(caseId, { hypotheses: [...hyps, { id: newId(), text: hyp.trim(), status: "open" }] }), "أُضيفت الفرضية."); setHyp(""); }}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40">إضافة</button>
        </div>
        {!hyps.length && <Empty>لا توجد فرضيات.</Empty>}
        <ul className="space-y-2">
          {hyps.map((h, i) => (
            <li key={h.id} className="space-y-2 rounded-xl border border-border p-3 text-sm">
              <div className="break-words leading-6">{h.text}</div>
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="حالة الفرضية" value={h.status} disabled={busy}
                  onChange={(e) => act(() => saveProgress(caseId, { hypotheses: hyps.map((x, k) => (k === i ? { ...x, status: e.target.value as HypothesisItem["status"] } : x)) }), "حُدّثت الحالة.")}
                  className="rounded-lg border border-border px-2 py-1 text-xs">
                  <option value="open">مفتوحة</option>
                  <option value="supported">مدعومة</option>
                  <option value="rejected">مرفوضة</option>
                </select>
                <IconBtn label="حذف الفرضية" disabled={busy} onClick={() => act(() => saveProgress(caseId, { hypotheses: hyps.filter((x) => x.id !== h.id) }), "حُذفت.")}><Trash2 className="h-4 w-4" /></IconBtn>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---------- tasks and hints ----------

function TasksSection({ tasks, progress, busy, act, caseId, openedEvidence, counterFor }: Ctx & { tasks: TaskItem[] }) {
  if (!tasks.length) return <Empty>لا توجد مهام.</Empty>;
  return (
    <div className="space-y-5">
      {tasks.map((t) => (
        <TaskCard key={t.id} task={t} progress={progress} busy={busy} act={act} caseId={caseId} openedEvidence={openedEvidence} counterFor={counterFor} />
      ))}
    </div>
  );
}

function TaskCard({ task, progress, busy, act, caseId, openedEvidence, counterFor }: {
  task: TaskItem; progress: Progress | null; busy: boolean; caseId: string; openedEvidence: EvidenceItem[]; counterFor: (id: string) => string;
  act: <T,>(fn: () => Promise<T>, okText?: string) => Promise<T | null>;
}) {
  const used = progress?.hintsUsed?.[task.id] || 0;
  const [hints, setHints] = useState<string[]>([]);
  const [result, setResult] = useState<{ correct: boolean; awarded?: number; explanation?: string; remainingAttempts?: number; alreadySolved?: boolean } | null>(null);
  const [choice, setChoice] = useState("");
  const [pairs, setPairs] = useState<{ from: string; to: string }[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [pf, setPf] = useState(""); const [pt, setPt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const locked = task.solved || task.attempts >= 8;

  useEffect(() => { setHints([]); setResult(null); }, [task.id]);

  const revealHint = async () => {
    const h = await act(() => getHint(caseId, task.id, used + 1));
    if (h) setHints((prev) => [...prev, h.text]);
  };

  const submit = async (answer: unknown) => {
    setSubmitting(true);
    const r = await act(() => submitTask(caseId, task.id, answer));
    if (r) setResult(r);
    setSubmitting(false);
  };

  const canSubmit = !locked && !busy && !submitting;
  const evidenceOptions = openedEvidence.map((e) => <option key={e.id} value={e.id}>{counterFor(e.id)} · {e.title}</option>);

  return (
    <article className="rounded-2xl border border-border p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-black">{task.title}</h3>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-secondary px-2 py-0.5">{task.points} نقطة</span>
          {task.solved && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-300">محلولة</span>}
          <span className="text-muted-foreground">المحاولات: {task.attempts}/8</span>
        </div>
      </div>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">{task.brief}</p>

      {/* hints: sequential, revealed one by one */}
      <div className="mt-3 space-y-2">
        {hints.map((h, i) => (
          <div key={i} className="flex gap-2 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-200"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0" /><span>تلميح {i + 1}: {h}</span></div>
        ))}
        {!task.solved && used + hints.length < task.hintsAvailable && (
          <button disabled={busy} onClick={revealHint} className="text-sm font-bold text-amber-200 underline-offset-4 hover:underline disabled:opacity-40">
            عرض التلميح {used + 1} من {task.hintsAvailable}
          </button>
        )}
      </div>

      {task.kind === "analysis" || task.kind === "hypothesis" ? (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <select aria-label="اختر الدليل" value={choice} onChange={(e) => setChoice(e.target.value)} disabled={!canSubmit} className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-sm">
            <option value="">اختر دليلاً مفتوحاً</option>
            {evidenceOptions}
          </select>
          <button disabled={!canSubmit || !choice} onClick={() => submit({ choice })} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:bg-secondary disabled:text-muted-foreground disabled:cursor-not-allowed">إرسال الإجابة</button>
        </div>
      ) : task.kind === "link" ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <select aria-label="من" value={pf} onChange={(e) => setPf(e.target.value)} disabled={!canSubmit} className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-sm"><option value="">من</option>{evidenceOptions}</select>
            <select aria-label="إلى" value={pt} onChange={(e) => setPt(e.target.value)} disabled={!canSubmit} className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-sm"><option value="">إلى</option>{evidenceOptions}</select>
            <button disabled={!canSubmit || !pf || !pt || pf === pt} onClick={() => { setPairs([...pairs, { from: pf, to: pt }]); setPf(""); setPt(""); }} className="rounded-xl border border-border px-4 py-2 text-sm font-bold disabled:opacity-40">أضف الرابط</button>
          </div>
          {!!pairs.length && <ul className="space-y-1 text-sm">{pairs.map((p, i) => (
            <li key={i} className="flex items-center justify-between rounded-lg bg-background px-3 py-2">{counterFor(p.from)} ↔ {counterFor(p.to)}
              <button disabled={!canSubmit} onClick={() => setPairs(pairs.filter((_, k) => k !== i))} className="text-xs text-muted-foreground underline disabled:opacity-40">حذف</button></li>
          ))}</ul>}
          <button disabled={!canSubmit || !pairs.length} onClick={() => submit({ links: pairs.map((p) => ({ from: p.from, to: p.to })) })} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40">إرسال الروابط</button>
        </div>
      ) : task.kind === "timeline" ? (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-muted-foreground">اضغط الأدلة بالترتيب من الأقدم إلى الأحدث، ثم أرسل.</p>
          <div className="flex flex-wrap gap-2">
            {openedEvidence.map((e) => (
              <button key={e.id} disabled={!canSubmit || order.includes(e.id)} onClick={() => setOrder([...order, e.id])}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-bold disabled:opacity-40">{counterFor(e.id)} {e.title}</button>
            ))}
          </div>
          {!!order.length && <ol className="space-y-1 text-sm">{order.map((id, i) => (
            <li key={id} className="flex items-center justify-between rounded-lg bg-background px-3 py-2"><span>{i + 1}. {counterFor(id)}</span>
              <button disabled={!canSubmit} onClick={() => setOrder(order.filter((x) => x !== id))} className="text-xs text-muted-foreground underline disabled:opacity-40">إزالة</button></li>
          ))}</ol>}
          <div className="flex gap-2">
            <button disabled={!canSubmit || !order.length} onClick={() => submit({ order })} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40">إرسال الترتيب</button>
            <button disabled={!canSubmit || !order.length} onClick={() => setOrder([])} className="rounded-xl border border-border px-4 py-2 text-sm font-bold disabled:opacity-40">مسح</button>
          </div>
        </div>
      ) : null}

            {result && (
        <div role="status" className={`mt-3 rounded-xl p-3 text-sm ${result.correct ? "bg-emerald-500/10 text-emerald-300" : "bg-rose-500/10 text-rose-300"}`}>
          {result.correct ? (
            <>
              <div className="flex items-center gap-2 font-bold"><CheckCircle2 className="h-4 w-4" /> إجابة صحيحة{result.awarded !== undefined ? ` · ${result.awarded} نقطة` : ""}</div>
              {result.explanation && <p className="mt-1 leading-6">{result.explanation}</p>}
            </>
          ) : (
            <div className="flex items-center gap-2"><XCircle className="h-4 w-4" /> إجابة غير صحيحة{result.remainingAttempts !== undefined ? `، بقي ${result.remainingAttempts} محاولات` : ""}</div>
          )}
        </div>
      )}
    </article>
  );
}

// ---------- conclusion ----------

function ConclusionSection(ctx: Ctx & { task?: TaskItem }) {
  const { task, progress, busy, act, caseId, evidence } = ctx;
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ correct: boolean; score?: number; feedback?: string; awarded?: number; explanation?: string; remainingAttempts?: number } | null>(null);
  const unreadCount = evidence.filter((e) => !e.opened).length;
  const readingComplete = evidence.length > 0 && unreadCount === 0;
  const [submitting, setSubmitting] = useState(false);
  const done = Boolean(progress?.completedAt);
  if (!task) return <Empty>لا يوجد استنتاج مطلوب في هذه القضية.</Empty>;
  const locked = task.solved || task.attempts >= 8 || !readingComplete;

  const submit = async () => {
    setSubmitting(true);
    const r = await act(() => submitTask(caseId, task.id, { text }));
    if (r) setResult(r);
    setSubmitting(false);
  };
  // Errors (for example "incomplete") are shown in the page banner by act().
  const complete = () => act(() => completeCase(caseId), "أُغلقت القضية.");

  return (
    <div className="space-y-4">
      <h3 className="font-black">{task.title}</h3>
      <p className="text-sm leading-7 text-muted-foreground">{task.brief}</p>
      {!readingComplete && <p role="note" className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-200">اقرأ كل الأدلة أولاً ({evidence.length - unreadCount}/{evidence.length}). بعدها تفتح كتابة الاستنتاج.</p>}
      <textarea aria-label="نص الاستنتاج" value={text} onChange={(e) => setText(e.target.value)} disabled={locked || busy || submitting} maxLength={2000} rows={7}
        className="w-full rounded-xl border border-border p-3 text-sm leading-7 disabled:bg-background" placeholder="اكتب استنتاجك بالتفصيل: من المسؤول، وكيف تم، وما الأدلة التي تثبت ذلك" />
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={locked || busy || submitting || text.trim().length < 20} onClick={submit} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-40">إرسال الاستنتاج</button>
        <span className="text-xs text-muted-foreground tabular-nums">{text.length}/2000 · المحاولات {task.attempts}/8 · يصحح الذكاء الاصطناعي إجابتك</span>
      </div>
            {result && (
        <div role="status" className={`rounded-xl p-3 text-sm ${result.correct ? "bg-emerald-500/10 text-emerald-300" : "bg-rose-500/10 text-rose-300"}`}>
          {result.correct ? <>إجابة مقبولة{result.score !== undefined ? ` · الدرجة ${result.score}/100` : ""}{result.awarded !== undefined ? ` · ${result.awarded} نقطة` : ""}{result.explanation && <p className="mt-1 leading-6">{result.explanation}</p>}</>
            : <>لم يكتمل الاستنتاج بعد{result.score !== undefined ? ` · الدرجة ${result.score}/100` : ""}{result.remainingAttempts !== undefined ? `، بقي ${result.remainingAttempts} محاولات` : ""}.</>}
          {result.feedback && <p className="mt-2 leading-6 text-foreground">{result.feedback}</p>}
        </div>
      )}
      <div className="border-t border-border pt-4">
        {done ? <p className="font-bold text-emerald-300">القضية مغلقة. التفاصيل في قسم التقرير.</p> : (
          <>
            <button disabled={busy} onClick={complete} className="rounded-xl border border-border px-5 py-2.5 text-sm font-bold text-muted-foreground disabled:opacity-40">إغلاق القضية وإصدار التقرير</button>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- results ----------

function ResultsSection({ detail, tasks }: { detail: CaseDetail; tasks: TaskItem[] }) {
  const p = detail.progress;
  const [cert, setCert] = useState<{ certNo: string; issuedAt: string; accuracy: number } | null>(null);
  useEffect(() => {
    myCertificates().then((r) => {
      const c = r.certificates.find((x) => x.caseId === detail.id);
      setCert(c ? { certNo: c.certNo, issuedAt: c.issuedAt, accuracy: c.accuracy } : null);
    }).catch(() => setCert(null));
  }, [detail.id, p?.completedAt]);
  if (!p) return <Empty>ابدأ التحقيق لتظهر النتائج.</Empty>;
  const solved = tasks.filter((t) => t.solved).length;
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="الحالة" value={p.completedAt ? "مغلقة" : "قيد التحقيق"} />
        <Stat label="النقاط" value={String(p.score)} />
        <Stat label="الدقة" value={`${p.accuracy}%`} />
        <Stat label="المهام" value={`${solved}/${tasks.length}`} />
      </div>
      <div>
        <h3 className="mb-2 font-black">تفصيل المهام</h3>
        <ul className="divide-y divide-border rounded-xl border border-border">
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <span>{t.title}</span>
              <span className="flex items-center gap-2 text-xs">
                {t.solved ? <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-300">محلولة{p.taskPoints?.[t.id] ? ` · ${p.taskPoints[t.id].awarded} نقطة` : ""}</span>
                  : <span className="rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">غير محلولة</span>}
                <span className="tabular-nums text-muted-foreground">محاولات {t.attempts}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      {cert ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-emerald-300">
          <div className="flex items-center gap-2 font-black"><Award className="h-5 w-5" /> شهادة إتمام</div>
          <div className="mt-1 text-sm">رقم الشهادة: <b className="tabular-nums">{cert.certNo}</b> · الدقة {cert.accuracy}%</div>
          <div className="text-xs text-emerald-300">صدرت {new Date(cert.issuedAt).toLocaleDateString("ar")}</div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">تُصدر الشهادة بعد إغلاق القضية بدقة لا تقل عن 60%. الدقة هي نسبة المهام المحلولة من المحاولة الأولى.</p>
      )}
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><BookOpen className="h-3.5 w-3.5" /> النقاط والشهادة تُحسبان على الخادم وحده.</p>
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><ListOrdered className="h-3.5 w-3.5" /> أجِب من المحاولة الأولى لتحصل على كامل النقاط.</p>
    </div>
  );
}
