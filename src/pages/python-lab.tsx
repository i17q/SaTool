import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, ChevronDown, Lightbulb } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import PythonRunner, { type RunnerHandle } from "@/components/PythonRunner";
import { PY_TASKS } from "@/lib/pylab-tasks";

const norm = (s: string) => s.replace(/\r/g, "").trim().split("\n").map((l) => l.trimEnd()).join("\n");

export default function PythonLabPage() {
  const { user } = useAuth();
  const [open, setOpen] = useState(PY_TASKS[0].id);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [verdict, setVerdict] = useState<{ id: string; ok: boolean; got: string } | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const runner = useRef<RunnerHandle>(null);

  useEffect(() => {
    if (!user) return;
    api<{ tasks: Record<string, { code: string; done: boolean }> }>("GET", "/api/learn/pylab").then((r) => {
      setCodes(Object.fromEntries(Object.entries(r.tasks).map(([k, v]) => [k, v.code])));
      setDone(Object.fromEntries(Object.entries(r.tasks).map(([k, v]) => [k, v.done])));
    }).catch(() => {});
  }, [user?.id]);

  const task = PY_TASKS.find((t) => t.id === open)!;
  const code = codes[task.id] ?? task.starter;
  const count = PY_TASKS.filter((t) => done[t.id]).length;
  const setCode = (c: string) => setCodes((v) => ({ ...v, [task.id]: c }));

  const onResult = (r: { ok: boolean; out: string }) => {
    const ok = r.ok && norm(r.out) === norm(task.expected);
    setVerdict({ id: task.id, ok, got: r.out });
    if (user) api("PUT", `/api/learn/pylab/${task.id}`, { code, done: ok }).catch(() => {});
    if (ok) setDone((d) => ({ ...d, [task.id]: true }));
  };

  if (!user) return <div className="p-10 text-center"><Link href="/login" className="text-primary">سجّل الدخول</Link> لاستخدام مختبر بايثون وحفظ تقدمك.</div>;
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4" dir="rtl">
      <header className="rounded-2xl border bg-card overflow-hidden">
        <div className="p-5 flex items-center gap-4"><div className="text-4xl">🐍</div>
          <div className="flex-1"><h1 className="text-xl font-bold">مختبر بايثون</h1><p className="text-sm text-muted-foreground">اكتب الكود، شغّله داخل متصفحك، ويُقيَّم ناتجه تلقائياً.</p></div>
          <div dir="ltr" className="text-sm text-muted-foreground">{count} / {PY_TASKS.length}</div></div>
        <div className="h-1.5 bg-secondary"><div className="h-full bg-primary transition-all" style={{ width: `${(count / PY_TASKS.length) * 100}%` }} /></div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <div className="space-y-2">
          {PY_TASKS.map((t, i) => (
            <div key={t.id} className={`rounded-xl border bg-card ${open === t.id ? "border-primary/50" : ""}`}>
              <button onClick={() => { setOpen(t.id); setVerdict(null); setHint(null); }} className="w-full flex items-center gap-3 px-4 py-3 text-start">
                <span className={`text-sm ${done[t.id] ? "text-lime-400" : "text-rose-300"}`}>المهمة {i + 1}</span>
                {done[t.id] ? <CheckCircle2 className="w-4 h-4 text-lime-400" /> : <span className="w-4 h-4 rounded-full border" />}
                <span className="flex-1 text-sm">{t.title}</span><ChevronDown className={`w-4 h-4 transition ${open === t.id ? "rotate-180" : ""}`} />
              </button>
              {open === t.id && (
                <div className="px-4 pb-4 space-y-3 border-t pt-3 text-sm">
                  {t.body.map((p) => <p key={p}>{p}</p>)}
                  <div className="text-xs text-muted-foreground">الناتج المطلوب:</div>
                  <pre dir="ltr" className="rounded-lg bg-secondary/40 p-2 text-xs text-left">{t.expected}</pre>
                  {verdict?.id === t.id && (verdict.ok
                    ? <div className="rounded-lg bg-lime-500/10 border border-lime-500/30 text-lime-300 px-3 py-2">صحيح، أكملت المهمة.</div>
                    : <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 px-3 py-2">الناتج لا يطابق المطلوب بعد. راجع الكود وشغّله مرة أخرى.</div>)}
                  <button onClick={() => setHint(hint === t.id ? null : t.id)} className="inline-flex min-h-[44px] items-center gap-1 text-xs text-amber-400"><Lightbulb className="w-3.5 h-3.5" />تلميح</button>
                  {hint === t.id && <pre dir="ltr" className="rounded-lg bg-amber-500/10 p-2 text-xs text-left whitespace-pre-wrap">{t.hint}</pre>}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="lg:sticky lg:top-4">
          <PythonRunner key={task.id} ref={runner} code={code} onChange={setCode} onResult={onResult} resetTo={task.starter} />
          <p className="mt-2 text-xs text-muted-foreground">يعمل الكود في متصفحك داخل بيئة معزولة، ويتوقف تلقائياً بعد 10 ثوانٍ. أول تشغيل يحتاج اتصالاً بالإنترنت لتحميل بيئة بايثون.</p>
        </div>
      </div>
    </div>
  );
}
