import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, Lightbulb, Play, RotateCcw } from "lucide-react";
import { CHECKER } from "@/lib/webcheck";
import type { Lesson } from "@/lib/learn";

type Item = NonNullable<Lesson["exercises"]>[number];

// HTML/CSS/JS practice: the learner edits a page, the preview runs in a sandboxed iframe with no access to this site,
// and a small injected script reports which checks pass. The result is a learning aid only; nothing is awarded for it.
export default function WebExercises({ items, onAllDone }: { items: Item[]; onAllDone: () => void }) {
  const [open, setOpen] = useState(0);
  const [codes, setCodes] = useState<string[]>(() => items.map((x) => x.starter));
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const [doc, setDoc] = useState("");
  const [res, setRes] = useState<boolean[] | null>(null);
  const [hint, setHint] = useState(false);
  const token = useRef("");
  const x = items[open];
  const count = done.filter(Boolean).length;

  useEffect(() => {
    const on = (e: MessageEvent) => {
      const d = e.data;
      if (!d || d.satoolWebCheck !== token.current || !Array.isArray(d.results)) return;
      setRes(d.results);
      if (d.results.every(Boolean)) setDone((cur) => { const n = cur.map((v, i) => (i === open ? true : v)); if (n.every(Boolean)) onAllDone(); return n; });
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [open, onAllDone]);

  const run = () => {
    token.current = Math.random().toString(36).slice(2);
    const probe = `<script>addEventListener("load",function(){setTimeout(function(){parent.postMessage({satoolWebCheck:${JSON.stringify(token.current)},results:(${CHECKER})(${JSON.stringify(x.checks || [])})},"*")},60)})<\/script>`;
    setRes(null); setDoc(codes[open] + probe);
  };
  const pick = (i: number) => { setOpen(i); setRes(null); setDoc(""); setHint(false); };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-sm"><div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${(count / items.length) * 100}%` }} /></div><span dir="ltr" className="text-muted-foreground">{count} / {items.length}</span></div>
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <div className="space-y-2">
          {items.map((t, i) => (
            <div key={i} className={`rounded-xl border bg-card ${open === i ? "border-primary/50" : ""}`}>
              <button onClick={() => pick(i)} className="w-full flex items-center gap-3 px-4 py-3 text-start">
                <span className={`text-sm ${done[i] ? "text-lime-400" : "text-rose-300"}`}>تدريب {i + 1}</span>
                {done[i] ? <CheckCircle2 className="w-4 h-4 text-lime-400" /> : <span className="w-4 h-4 rounded-full border" />}
                <span className="flex-1 text-sm">{t.title}</span><ChevronDown className={`w-4 h-4 transition ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && (
                <div className="px-4 pb-4 space-y-3 border-t pt-3 text-sm">
                  <p className="leading-7">{t.task}</p>
                  <ul className="space-y-1">
                    {(t.checks || []).map((c, k) => (
                      <li key={k} className={`flex items-start gap-2 ${res ? (res[k] ? "text-lime-300" : "text-rose-300") : "text-muted-foreground"}`}>
                        <span className="mt-0.5">{res ? (res[k] ? "✓" : "✗") : "•"}</span><span>{c.msg}</span>
                      </li>
                    ))}
                  </ul>
                  {t.hint && <button onClick={() => setHint(!hint)} className="inline-flex items-center gap-1 text-xs text-amber-400"><Lightbulb className="w-3.5 h-3.5" />تلميح</button>}
                  {hint && <p className="rounded-lg bg-amber-500/10 p-2 text-xs leading-6">{t.hint}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="space-y-2 lg:sticky lg:top-4">
          <textarea dir="ltr" spellCheck={false} value={codes[open]} onChange={(e) => setCodes((v) => v.map((o, i) => (i === open ? e.target.value : o)))}
            className="w-full h-56 rounded-xl border bg-secondary/40 p-3 font-mono text-xs text-left leading-5 outline-none focus:border-primary/60" aria-label="محرر الكود" />
          <div className="flex gap-2">
            <button onClick={run} className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-primary-foreground px-3 py-1.5 text-sm"><Play className="w-4 h-4" />تشغيل وفحص</button>
            <button onClick={() => { setCodes((v) => v.map((o, i) => (i === open ? x.starter : o))); setRes(null); setDoc(""); }} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm"><RotateCcw className="w-4 h-4" />إعادة</button>
          </div>
          <iframe title="المعاينة" sandbox="allow-scripts" srcDoc={doc || "<p style='font:14px sans-serif;color:#888;padding:12px'>اضغط تشغيل لعرض النتيجة.</p>"} className="w-full h-56 rounded-xl border bg-white" />
          <p className="text-xs text-muted-foreground">تعمل المعاينة في بيئة معزولة لا تصل لحسابك أو بيانات الموقع.</p>
        </div>
      </div>
    </div>
  );
}
