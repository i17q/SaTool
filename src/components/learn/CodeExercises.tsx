import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, Lightbulb } from "lucide-react";
import PythonRunner from "@/components/PythonRunner";
import { api, errorMessage } from "@/lib/api";
import type { Lesson } from "@/lib/learn";

type Item = NonNullable<Lesson["exercises"]>[number];

// Practice inside a lesson: tasks on one side, an in-browser Python editor and terminal on the other.
// The server compares the output and keeps the attempt count; the solution is released only after two real attempts.
const GENERIC_1 = "اقرأ المطلوب وقسّمه إلى خطوات صغيرة: ما البيانات الموجودة في الكود؟ وماذا يجب أن تحسب أو تطبع؟ اكتب الخطوات بالعربية أولاً ثم حوّلها إلى كود.";
const GENERIC_2 = "قارن ناتجك بالمطلوب سطراً سطراً: الفرق غالباً في مسافة أو علامة أو ترتيب. أضف print() مؤقتة لترى قيم المتغيرات في كل خطوة.";
// hint ladder: 1 general method, 2 the lesson's own hint, 3 a further hint, 4 the full solution (after two real attempts, checked on the server)
const ladder = (x: Item) => {
  const steps: { label: string; text: string; code?: boolean; needTries?: number; reveal?: boolean }[] = [
    { label: "تلميح 1", text: x.hints?.[0] || GENERIC_1 },
    { label: "تلميح 2", text: x.hints?.[1] || x.hint || GENERIC_2 },
    { label: "تلميح 3", text: x.hints?.[2] || GENERIC_2 },
  ];
  if (x.hasSolution) steps.push({ label: "الحل الكامل", text: "", code: true, needTries: 2, reveal: true });
  return steps;
};
const readDraft = (key: string | undefined, i: number): string | undefined => {
  if (!key) return undefined;
  try { const v = JSON.parse(localStorage.getItem(`satool.code.${key}.${i}`) || "{}"); return typeof v.code === "string" ? v.code : undefined; } catch { return undefined; }
};

export default function CodeExercises({ items, onAllDone, saveKey, lessonId }: { items: Item[]; onAllDone: () => void; saveKey?: string; lessonId?: string }) {
  const [open, setOpen] = useState(0);
  const [codes, setCodes] = useState<string[]>(() => items.map((x, i) => readDraft(saveKey, i) ?? x.starter));
  const [done, setDone] = useState<boolean[]>(() => items.map((x) => Boolean(x.done)));
  const [tries, setTries] = useState<number[]>(() => items.map((x) => x.tries || 0));
  const [solutions, setSolutions] = useState<Record<number, string>>({});
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [shown, setShown] = useState(0);
  const [note, setNote] = useState("");
  const first = useRef(true);
  const x = items[open];
  const count = done.filter(Boolean).length;
  // auto-save of the code draft only; attempts and completion live on the server
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!saveKey) return;
    const id = setTimeout(() => { try { items.forEach((_, i) => localStorage.setItem(`satool.code.${saveKey}.${i}`, JSON.stringify({ code: codes[i] }))); } catch { /* private mode or full storage: saving is optional */ } }, 400);
    return () => clearTimeout(id);
  }, [codes, saveKey, items]);
  const steps = ladder(x);

  const onResult = async (r: { ok: boolean; out: string }) => {
    if (!lessonId) return;
    setNote("");
    try {
      const res = await api<{ ok: boolean; tries: number; done: boolean }>("POST", `/api/learn/lessons/${encodeURIComponent(lessonId)}/exercises/${open}/check`, { out: r.ok ? r.out : "" });
      setTries((t) => t.map((n, i) => (i === open ? res.tries : n)));
      setVerdict(res.ok);
      if (res.done && !done[open]) {
        const n = done.map((d, i) => (i === open ? true : d));
        setDone(n);
        if (n.every(Boolean)) onAllDone();
      }
    } catch (e) {
      setVerdict(false);
      setNote(errorMessage(e));
    }
  };

  const reveal = async () => {
    if (!lessonId) return;
    setNote("");
    try {
      const res = await api<{ solution: string }>("POST", `/api/learn/lessons/${encodeURIComponent(lessonId)}/exercises/${open}/solution`);
      setSolutions((s) => ({ ...s, [open]: res.solution }));
    } catch (e) {
      setNote(errorMessage(e));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-sm"><div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${(count / items.length) * 100}%` }} /></div><span dir="ltr" className="text-muted-foreground">{count} / {items.length}</span></div>
      <div className="grid gap-4 xl:grid-cols-[minmax(260px,0.78fr)_minmax(0,1.45fr)] items-start">
        <div className="space-y-2">
          {items.map((t, i) => (
            <div key={i} className={`rounded-xl border bg-card ${open === i ? "border-primary/50" : ""}`}>
              <button onClick={() => { setOpen(i); setVerdict(null); setShown(0); setNote(""); }} className="w-full flex items-center gap-3 px-4 py-3 text-start">
                <span className={`text-sm ${done[i] ? "text-lime-400" : "text-rose-300"}`}>تدريب {i + 1}</span>
                {done[i] ? <CheckCircle2 className="w-4 h-4 text-lime-400" /> : <span className="w-4 h-4 rounded-full border" />}
                <span className="flex-1 text-sm">{t.title}</span><ChevronDown className={`w-4 h-4 transition ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && (
                <div className="px-4 pb-4 space-y-3 border-t pt-3 text-sm">
                  <p className="leading-7">{t.task}</p>
                  {verdict !== null && (verdict
                    ? <div className="rounded-lg bg-lime-500/10 border border-lime-500/30 text-lime-300 px-3 py-2">صحيح، أكملت التدريب.</div>
                    : <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 px-3 py-2">الناتج لا يطابق المطلوب بعد. راجع الكود وشغّله مرة أخرى.</div>)}
                  {note && <div className="rounded-lg bg-secondary/40 p-2 text-xs">{note}</div>}
                  <div className="flex items-center gap-3 text-xs"><span className="text-muted-foreground">المحاولات: {tries[i]}</span>
                    {shown < steps.length && <button onClick={() => setShown(shown + 1)} className="inline-flex items-center gap-1 text-amber-400"><Lightbulb className="w-3.5 h-3.5" />{steps[shown].needTries ? "عرض الحل" : "تلميح " + (shown + 1)}</button>}</div>
                  {steps.slice(0, shown).map((st, k) => {
                    if (st.reveal) {
                      if (tries[i] < (st.needTries || 0) && !done[i]) return <div key={k} className="rounded-lg bg-secondary/40 p-2 text-xs">جرّب تشغيل الكود مرتين على الأقل قبل عرض الحل ({tries[i]}/{st.needTries}).</div>;
                      if (solutions[i] === undefined) return <div key={k} className="rounded-lg bg-amber-500/10 p-2 text-xs"><button onClick={reveal} className="text-amber-300 underline">اعرض الحل الكامل</button></div>;
                      return <div key={k} className="rounded-lg bg-amber-500/10 p-2 text-xs"><div className="mb-1 font-semibold text-amber-300">{st.label}</div><pre dir="ltr" className="text-left whitespace-pre-wrap">{solutions[i]}</pre></div>;
                    }
                    return <div key={k} className="rounded-lg bg-amber-500/10 p-2 text-xs"><div className="mb-1 font-semibold text-amber-300">{st.label}</div>{st.code ? <pre dir="ltr" className="text-left whitespace-pre-wrap">{st.text}</pre> : <p className="leading-6">{st.text}</p>}</div>;
                  })}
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
