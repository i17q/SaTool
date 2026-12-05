import { useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, XCircle } from "lucide-react";
import type { GradeResult, Question } from "@/lib/learn";
import { errorMessage, waitSuffix } from "@/lib/api";

// Renders server-served questions (options carry their original index) and submits {questionId: answer}.
export default function Quiz({ questions, onSubmit, retryLabel = "حاول مرة أخرى", onRetry }: {
  questions: Question[]; onSubmit: (answers: Record<string, number | number[]>) => Promise<GradeResult>; retryLabel?: string; onRetry?: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number | number[]>>({});
  const [result, setResult] = useState<GradeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const answered = (q: Question) => (q.type === "order" ? Array.isArray(answers[q.id]) : typeof answers[q.id] === "number");
  const ready = questions.every(answered);

  const order = (q: Question) => (answers[q.id] as number[] | undefined) ?? q.options.map((o) => o.i);
  const move = (q: Question, from: number, dir: -1 | 1) => {
    const cur = [...order(q)]; const to = from + dir;
    if (to < 0 || to >= cur.length) return;
    [cur[from], cur[to]] = [cur[to], cur[from]];
    setAnswers((a) => ({ ...a, [q.id]: cur }));
  };
  const text = (q: Question, i: number) => q.options.find((o) => o.i === i)?.t ?? "";

  const submit = async () => {
    setBusy(true); setErr("");
    try {
      // untouched order questions are submitted in their shown order
      const full = { ...answers };
      for (const q of questions) if (q.type === "order" && !Array.isArray(full[q.id])) full[q.id] = q.options.map((o) => o.i);
      setResult(await onSubmit(full));
    } catch (e) { setErr(`${errorMessage(e)}${waitSuffix(e)}`); }
    setBusy(false);
  };

  if (result) {
    return (
      <div className="space-y-4">
        <div className={`rounded-2xl border p-5 text-center ${result.passed ? "border-emerald-500/40 bg-emerald-500/10" : "border-rose-500/40 bg-rose-500/10"}`}>
          <div className="text-4xl font-bold">{result.score}%</div>
          <div className="mt-1 font-semibold">{result.passed ? "أحسنت، اجتزت الاختبار" : `لم تصل لنسبة النجاح ${result.passPercent}%`}</div>
          {result.reward > 0 && <div className="mt-1 text-sm text-primary">+{result.reward} نقطة</div>}
        </div>
        <div className="space-y-2">
          {result.detail.map((d, n) => (
            <div key={d.id} className={`rounded-xl border p-3 text-sm ${d.ok ? "border-emerald-500/30" : "border-rose-500/30"}`}>
              <div className="flex items-start gap-2">
                {d.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
                <div className="min-w-0"><div className="font-medium">{n + 1}. {d.q}</div>
                  {!d.ok && d.correct != null && <div className="mt-1 text-muted-foreground">الإجابة الصحيحة: {Array.isArray(d.correct) ? d.correct.join(" ← ") : d.correct}</div>}
                  {d.why && <div className="mt-1 text-muted-foreground">{d.why}</div>}</div>
              </div>
            </div>
          ))}
        </div>
        {!result.passed && <p className="text-sm text-muted-foreground text-center">لا تُعرض الإجابات الصحيحة إلا بعد النجاح. راجع الشرح وتوضيح كل سؤال ثم حاول مرة أخرى.</p>}
        {!result.passed && onRetry && <button onClick={() => { setResult(null); setAnswers({}); onRetry(); }} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold">{retryLabel}</button>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {questions.map((q, n) => (
        <div key={q.id} className="rounded-2xl border bg-card p-4">
          <div className="font-semibold mb-3">{n + 1}. {q.q}</div>
          {q.type === "order" ? (
            <div className="space-y-2">
              <div className="text-xs text-muted-foreground">رتّب العناصر بالأسهم بالترتيب الصحيح</div>
              {order(q).map((id, pos) => (
                <div key={id} className="flex items-center gap-2 rounded-xl border bg-background/60 p-2">
                  <span className="w-6 h-6 shrink-0 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center">{pos + 1}</span>
                  <span className="flex-1 text-sm">{text(q, id)}</span>
                  <button type="button" aria-label="أعلى" onClick={() => move(q, pos, -1)} className="p-2 rounded-lg hover:bg-accent"><ArrowUp className="w-4 h-4" /></button>
                  <button type="button" aria-label="أسفل" onClick={() => move(q, pos, 1)} className="p-2 rounded-lg hover:bg-accent"><ArrowDown className="w-4 h-4" /></button>
                </div>
              ))}
              {!answered(q) && <button type="button" onClick={() => setAnswers((a) => ({ ...a, [q.id]: order(q) }))} className="text-xs text-primary">اعتمد هذا الترتيب</button>}
            </div>
          ) : (
            <div className={q.type === "tf" ? "grid grid-cols-2 gap-2" : "space-y-2"}>
              {q.options.map((o) => (
                <button key={o.i} type="button" onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.i }))}
                  className={`w-full text-start rounded-xl border p-3 text-sm transition ${answers[q.id] === o.i ? "border-primary bg-primary/15" : "hover:bg-accent"}`}>{o.t}</button>
              ))}
            </div>
          )}
        </div>
      ))}
      {err && <div className="text-sm text-rose-400">{err}</div>}
      <button disabled={!ready || busy} onClick={submit} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold disabled:opacity-40">{busy ? "جارٍ التصحيح..." : ready ? "تسليم الإجابات" : `أجب عن كل الأسئلة (${questions.filter(answered).length}/${questions.length})`}</button>
    </div>
  );
}
