import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, Lightbulb } from "lucide-react";
import PythonRunner from "@/components/PythonRunner";
import type { Lesson } from "@/lib/learn";

const norm = (s: string) => s.replace(/\r/g, "").trim().split("\n").map((l) => l.trimEnd()).join("\n");

// Practice inside a lesson: tasks on one side, an in-browser Python editor and terminal on the other. Output is compared locally.
const GENERIC_1 = "اقرأ المطلوب وقسّمه إلى خطوات صغيرة: ما البيانات الموجودة في الكود؟ وماذا يجب أن تحسب أو تطبع؟ اكتب الخطوات بالعربية أولاً ثم حوّلها إلى كود.";
const GENERIC_2 = "قارن ناتجك بالمطلوب سطراً سطراً: الفرق غالباً في مسافة أو علامة أو ترتيب. أضف print() مؤقتة لترى قيم المتغيرات في كل خطوة.";
const half = (sol: string) => { const ls = sol.split("\n"); return ls.slice(0, Math.max(1, Math.ceil(ls.length / 2))).join("\n") + (ls.length > 1 ? "\n..." : ""); };
// hint ladder: 1 general method, 2 the lesson's own hint, 3 first half of a solution, 4 the full solution (after two real attempts)
const ladder = (x: NonNullable<Lesson["exercises"]>[number]) => {
  const steps: { label: string; text: string; code?: boolean; needTries?: number }[] = [{ label: "تلميح 1", text: x.hints?.[0] || GENERIC_1 }, { label: "تلميح 2", text: x.hints?.[1] || x.hint || GENERIC_2 }];
  if (x.solution) { steps.push({ label: "تلميح 3", text: x.hints?.[2] || half(x.solution), code: !x.hints?.[2] }); steps.push({ label: "الحل الكامل", text: x.solution, code: true, needTries: 2 }); }
  else if (x.hints?.[2]) steps.push({ label: "تلميح 3", text: x.hints[2] });
  return steps;
};
const readSaved = (key: string | undefined, i: number): { code?: string; tries?: number; done?: boolean } => {
  if (!key) return {};
  try { return JSON.parse(localStorage.getItem(`satool.code.${key}.${i}`) || "{}") || {}; } catch { return {}; }
};

export default function CodeExercises({ items, onAllDone, saveKey }: { items: NonNullable<Lesson["exercises"]>; onAllDone: () => void; saveKey?: string }) {
  const [open, setOpen] = useState(0);
  const [codes, setCodes] = useState<string[]>(() => items.map((x, i) => readSaved(saveKey, i).code ?? x.starter));
  const [done, setDone] = useState<boolean[]>(() => items.map((_, i) => Boolean(readSaved(saveKey, i).done)));
  const [tries, setTries] = useState<number[]>(() => items.map((_, i) => readSaved(saveKey, i).tries || 0));
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [shown, setShown] = useState(0);
  const first = useRef(true);
  const x = items[open];
  const count = done.filter(Boolean).length;
  // auto-save in this browser: code, attempt count and completion survive a refresh or a lost connection
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!saveKey) return;
    const id = setTimeout(() => { try { items.forEach((_, i) => localStorage.setItem(`satool.code.${saveKey}.${i}`, JSON.stringify({ code: codes[i], tries: tries[i], done: done[i] }))); } catch { /* private mode or full storage: saving is optional */ } }, 400);
    return () => clearTimeout(id);
  }, [codes, tries, done, saveKey, items]);
  const steps = ladder(x);

  const onResult = (r: { ok: boolean; out: string }) => {
    const ok = r.ok && norm(r.out) === norm(x.expected);
    setTries((t) => t.map((n, i) => (i === open ? n + 1 : n)));
    setVerdict(ok);
    if (ok && !done[open]) { const n = done.map((d, i) => (i === open ? true : d)); setDone(n); if (n.every(Boolean)) onAllDone(); }
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-sm"><div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${(count / items.length) * 100}%` }} /></div><span dir="ltr" className="text-muted-foreground">{count} / {items.length}</span></div>
      <div className="grid gap-4 xl:grid-cols-[minmax(260px,0.78fr)_minmax(0,1.45fr)] items-start">
        <div className="space-y-2">
          {items.map((t, i) => (
            <div key={i} className={`rounded-xl border bg-card ${open === i ? "border-primary/50" : ""}`}>
              <button onClick={() => { setOpen(i); setVerdict(null); setShown(0); }} className="w-full flex items-center gap-3 px-4 py-3 text-start">
                <span className={`text-sm ${done[i] ? "text-lime-400" : "text-rose-300"}`}>تدريب {i + 1}</span>
                {done[i] ? <CheckCircle2 className="w-4 h-4 text-lime-400" /> : <span className="w-4 h-4 rounded-full border" />}
                <span className="flex-1 text-sm">{t.title}</span><ChevronDown className={`w-4 h-4 transition ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && (
                <div className="px-4 pb-4 space-y-3 border-t pt-3 text-sm">
                  <p className="leading-7">{t.task}</p>
                  <div className="text-xs text-muted-foreground">الناتج المطلوب:</div>
                  <pre dir="ltr" className="rounded-lg bg-secondary/40 p-2 text-xs text-left whitespace-pre-wrap">{t.expected}</pre>
                  {verdict !== null && (verdict
                    ? <div className="rounded-lg bg-lime-500/10 border border-lime-500/30 text-lime-300 px-3 py-2">صحيح، أكملت التدريب.</div>
                    : <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 px-3 py-2">الناتج لا يطابق المطلوب بعد. راجع الكود وشغّله مرة أخرى.</div>)}
                  <div className="flex items-center gap-3 text-xs"><span className="text-muted-foreground">المحاولات: {tries[i]}</span>
                    {shown < steps.length && <button onClick={() => setShown(shown + 1)} className="inline-flex items-center gap-1 text-amber-400"><Lightbulb className="w-3.5 h-3.5" />{steps[shown].needTries ? "عرض الحل" : "تلميح " + (shown + 1)}</button>}</div>
                  {steps.slice(0, shown).map((st, k) => (st.needTries && tries[i] < st.needTries
                    ? <div key={k} className="rounded-lg bg-secondary/40 p-2 text-xs">جرّب تشغيل الكود مرتين على الأقل قبل عرض الحل ({tries[i]}/{st.needTries}).</div>
                    : <div key={k} className="rounded-lg bg-amber-500/10 p-2 text-xs"><div className="mb-1 font-semibold text-amber-300">{st.label}</div>{st.code ? <pre dir="ltr" className="text-left whitespace-pre-wrap">{st.text}</pre> : <p className="leading-6">{st.text}</p>}</div>))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="min-w-0 xl:sticky xl:top-4">
          <PythonRunner key={open} code={codes[open]} onChange={(c) => setCodes((v) => v.map((o, i) => (i === open ? c : o)))} onResult={onResult} resetTo={x.starter} />
          <p className="mt-2 text-xs text-muted-foreground">يعمل الكود في متصفحك داخل بيئة معزولة ويتوقف بعد 10 ثوانٍ. شغّل بـ Ctrl+Enter.</p>
        </div>
      </div>
    </div>
  );
}
