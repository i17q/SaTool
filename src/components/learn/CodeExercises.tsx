import { useState } from "react";
import { CheckCircle2, ChevronDown, Lightbulb } from "lucide-react";
import PythonRunner from "@/components/PythonRunner";
import type { Lesson } from "@/lib/learn";

const norm = (s: string) => s.replace(/\r/g, "").trim().split("\n").map((l) => l.trimEnd()).join("\n");

// Practice inside a lesson: tasks on one side, an in-browser Python editor and terminal on the other. Output is compared locally.
export default function CodeExercises({ items, onAllDone }: { items: NonNullable<Lesson["exercises"]>; onAllDone: () => void }) {
  const [open, setOpen] = useState(0);
  const [codes, setCodes] = useState<string[]>(() => items.map((x) => x.starter));
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [hint, setHint] = useState(false);
  const x = items[open];
  const count = done.filter(Boolean).length;

  const onResult = (r: { ok: boolean; out: string }) => {
    const ok = r.ok && norm(r.out) === norm(x.expected);
    setVerdict(ok);
    if (ok && !done[open]) { const n = done.map((d, i) => (i === open ? true : d)); setDone(n); if (n.every(Boolean)) onAllDone(); }
  };
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-sm"><div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${(count / items.length) * 100}%` }} /></div><span dir="ltr" className="text-muted-foreground">{count} / {items.length}</span></div>
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <div className="space-y-2">
          {items.map((t, i) => (
            <div key={i} className={`rounded-xl border bg-card ${open === i ? "border-primary/50" : ""}`}>
              <button onClick={() => { setOpen(i); setVerdict(null); setHint(false); }} className="w-full flex items-center gap-3 px-4 py-3 text-start">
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
                  {t.hint && <button onClick={() => setHint(!hint)} className="inline-flex items-center gap-1 text-xs text-amber-400"><Lightbulb className="w-3.5 h-3.5" />تلميح</button>}
                  {hint && <pre dir="ltr" className="rounded-lg bg-amber-500/10 p-2 text-xs text-left whitespace-pre-wrap">{t.hint}</pre>}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="lg:sticky lg:top-4">
          <PythonRunner key={open} code={codes[open]} onChange={(c) => setCodes((v) => v.map((o, i) => (i === open ? c : o)))} onResult={onResult} resetTo={x.starter} />
          <p className="mt-2 text-xs text-muted-foreground">يعمل الكود في متصفحك داخل بيئة معزولة ويتوقف بعد 10 ثوانٍ. شغّل بـ Ctrl+Enter.</p>
        </div>
      </div>
    </div>
  );
}
