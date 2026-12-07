import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react";
import type { Activity } from "@/lib/learn";

const shuffled = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

export function FlipCards({ cards }: { cards: { front: string; back: string }[] }) {
  const [i, setI] = useState(0); const [flip, setFlip] = useState(false);
  const c = cards[i];
  return (
    <div>
      <button type="button" onClick={() => setFlip(!flip)} className={`w-full min-h-[150px] rounded-2xl border p-6 text-center transition ${flip ? "bg-primary/15 border-primary" : "bg-card"}`}>
        <div className="text-xs text-muted-foreground mb-2">{flip ? "الإجابة" : "اضغط لقلب البطاقة"}</div>
        <div className="text-lg font-semibold">{flip ? c.back : c.front}</div>
      </button>
      <div className="flex items-center justify-between mt-3 text-sm">
        <button disabled={i === 0} onClick={() => { setI(i - 1); setFlip(false); }} className="px-4 py-2 rounded-lg border disabled:opacity-30">السابقة</button>
        <span className="text-muted-foreground">{i + 1} / {cards.length}</span>
        <button disabled={i === cards.length - 1} onClick={() => { setI(i + 1); setFlip(false); }} className="px-4 py-2 rounded-lg border disabled:opacity-30">التالية</button>
      </div>
    </div>
  );
}

// Tap-based (works on touch, mouse and pen): pick an item, then pick its target.
function Match({ a }: { a: Extract<Activity, { type: "match" }> }) {
  const rights = useMemo(() => shuffled(a.pairs.map((p) => p.right)), [a]);
  const lefts = useMemo(() => shuffled(a.pairs.map((p) => p.left)), [a]);
  const [sel, setSel] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  const [wrong, setWrong] = useState<string | null>(null);
  const pickRight = (r: string) => {
    if (!sel) return;
    if (a.pairs.find((p) => p.left === sel)?.right === r) { setDone({ ...done, [sel]: r }); setSel(null); }
    else { setWrong(r); setTimeout(() => setWrong(null), 600); }
  };
  const usedRight = new Set(Object.values(done));
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">{lefts.map((l) => (
          <button key={l} disabled={!!done[l]} onClick={() => setSel(l)} className={`w-full rounded-xl border p-3 text-sm ${done[l] ? "border-emerald-500/50 bg-emerald-500/10" : sel === l ? "border-primary bg-primary/15" : "bg-card"}`}>{l}</button>))}</div>
        <div className="space-y-2">{rights.map((r) => (
          <button key={r} disabled={usedRight.has(r)} onClick={() => pickRight(r)} className={`w-full rounded-xl border p-3 text-sm ${usedRight.has(r) ? "border-emerald-500/50 bg-emerald-500/10" : wrong === r ? "border-rose-500 bg-rose-500/10" : "bg-card"}`}>{r}</button>))}</div>
      </div>
      <div className="mt-3 text-sm text-center text-muted-foreground">{Object.keys(done).length === a.pairs.length ? "أحسنت، طابقت كل العناصر" : "اختر عنصراً من اليمين ثم ما يناسبه من اليسار"}</div>
    </div>
  );
}

function OrderAct({ a }: { a: Extract<Activity, { type: "order" }> }) {
  const [list, setList] = useState(() => shuffled(a.items));
  const [checked, setChecked] = useState(false);
  const ok = list.every((x, i) => x === a.items[i]);
  const move = (i: number, d: -1 | 1) => { const n = [...list]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setList(n); setChecked(false); };
  return (
    <div className="space-y-2">
      {list.map((x, i) => (
        <div key={x} className="flex items-center gap-2 rounded-xl border bg-card p-2">
          <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center shrink-0">{i + 1}</span>
          <span className="flex-1 text-sm">{x}</span>
          <button aria-label="أعلى" onClick={() => move(i, -1)} className="p-2 rounded-lg hover:bg-accent"><ArrowUp className="w-4 h-4" /></button>
          <button aria-label="أسفل" onClick={() => move(i, 1)} className="p-2 rounded-lg hover:bg-accent"><ArrowDown className="w-4 h-4" /></button>
        </div>
      ))}
      <button onClick={() => setChecked(true)} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">تحقق من الترتيب</button>
      {checked && <div className={`text-sm ${ok ? "text-emerald-400" : "text-rose-400"}`}>{ok ? "ترتيب صحيح" : "الترتيب غير صحيح بعد، حاول مجدداً"}</div>}
    </div>
  );
}

function SortAct({ a }: { a: Extract<Activity, { type: "sort" }> }) {
  const items = useMemo(() => shuffled(a.buckets.flatMap((b) => b.items.map((t) => ({ t, b: b.name })))), [a]);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<string | null>(null);
  const [bad, setBad] = useState<string | null>(null);
  const drop = (bucket: string) => {
    if (!sel) return;
    if (items.find((x) => x.t === sel)?.b === bucket) { setPlaced({ ...placed, [sel]: bucket }); setSel(null); }
    else { setBad(bucket); setTimeout(() => setBad(null), 600); }
  };
  const rest = items.filter((x) => !placed[x.t]);
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4 min-h-[44px]">{rest.map((x) => (
        <button key={x.t} onClick={() => setSel(x.t)} className={`rounded-full border px-3 py-2 text-sm ${sel === x.t ? "border-primary bg-primary/15" : "bg-card"}`}>{x.t}</button>))}
        {!rest.length && <span className="text-sm text-emerald-400">أحسنت، صنّفت كل العناصر</span>}</div>
      <div className="grid sm:grid-cols-2 gap-3">{a.buckets.map((b) => (
        <button key={b.name} onClick={() => drop(b.name)} className={`text-start rounded-2xl border-2 border-dashed p-3 min-h-[90px] ${bad === b.name ? "border-rose-500" : "border-border"}`}>
          <div className="font-semibold text-sm mb-2">{b.name}</div>
          <div className="flex flex-wrap gap-1.5">{items.filter((x) => placed[x.t] === b.name).map((x) => <span key={x.t} className="rounded-full bg-emerald-500/15 text-emerald-300 px-2.5 py-1 text-xs">{x.t}</span>)}</div>
        </button>))}</div>
      {rest.length > 0 && <div className="mt-2 text-xs text-muted-foreground">اختر عنصراً ثم اضغط المجموعة التي يتبعها</div>}
    </div>
  );
}

export function ActivityView({ a }: { a: Activity }) {
  const [key, setKey] = useState(0);
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold">{a.title}</h4>
        <button onClick={() => setKey(key + 1)} className="text-xs text-muted-foreground inline-flex items-center gap-1"><RotateCcw className="w-3 h-3" />إعادة</button>
      </div>
      <div key={key}>{a.type === "match" ? <Match a={a} /> : a.type === "order" ? <OrderAct a={a} /> : <SortAct a={a} />}</div>
    </div>
  );
}

// Guided scenario: answers are submitted to the server; no answer key is shipped to the browser.
export function LabView({ lab, onSubmit, onRetry }: {
  lab: { title: string; scenario: string; steps: { id: string; q: string; options: { i: number; t: string }[] }[] };
  onSubmit: (answers: Record<string, number>) => Promise<{ score: number; passed: boolean; detail: { q: string; ok: boolean; why: string }[] }>;
  onRetry: () => void;
}) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{ score: number; passed: boolean; detail: { q: string; ok: boolean; why: string }[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const s = lab.steps[i];
  const finish = async () => {
    setBusy(true); setErr("");
    try { setResult(await onSubmit(answers)); }
    catch (e) { setErr(e instanceof Error ? e.message : "تعذر إرسال نتيجة المختبر"); }
    finally { setBusy(false); }
  };
  if (result) return (
    <div className="rounded-2xl border bg-card p-5 space-y-3">
      <div className="text-center"><div className="text-3xl font-bold">{result.score}%</div><div className="text-sm text-muted-foreground mt-1">{result.passed ? "اجتزت التقييم العملي" : "لم تصل إلى درجة الاجتياز، راجع التفسير وحاول مجدداً بعد فتح جلسة جديدة"}</div></div>
      {result.detail.map((d, n) => <div key={n} className="rounded-xl border p-3"><div className="flex items-center gap-2 text-sm font-semibold"><span className={d.ok ? "text-emerald-500" : "text-rose-400"}>{d.ok ? "✓" : "×"}</span>{d.q}</div><p className="text-sm text-muted-foreground mt-1">{d.why}</p></div>)}
      {!result.passed && <button type="button" onClick={onRetry} className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">إعادة المحاولة</button>}
    </div>
  );
  if (!s) return null;
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-primary/10 border border-primary/30 p-3 text-sm">{lab.scenario}</div>
      <div className="text-xs text-muted-foreground">الخطوة {i + 1} من {lab.steps.length}</div>
      <div className="font-semibold">{s.q}</div>
      <div className="space-y-2">{s.options.map((o) => (
        <button key={o.i} type="button" onClick={() => setAnswers((a) => ({ ...a, [s.id]: o.i }))} className={`w-full text-start rounded-xl border p-3 text-sm ${answers[s.id] === o.i ? "border-primary bg-primary/10" : "hover:bg-accent"}`}>{o.t}</button>
      ))}</div>
      {err && <p className="text-sm text-rose-400">{err}</p>}
      <div className="flex justify-between gap-2">
        <button type="button" disabled={i === 0} onClick={() => setI((n) => n - 1)} className="px-4 py-2 rounded-lg border disabled:opacity-40">السابق</button>
        {i < lab.steps.length - 1
          ? <button type="button" disabled={answers[s.id] === undefined} onClick={() => setI((n) => n + 1)} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-40">التالي</button>
          : <button type="button" disabled={answers[s.id] === undefined || busy || Object.keys(answers).length !== lab.steps.length} onClick={finish} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-40">{busy ? "جارٍ التحقق..." : "إرسال التقييم"}</button>}
      </div>
    </div>
  );
}
