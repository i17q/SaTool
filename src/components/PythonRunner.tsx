import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Loader2, Play, RotateCcw } from "lucide-react";
import CodeEditor from "@/components/learn/CodeEditor";
import { explainError, lineLabel } from "@/lib/py-explain";

const TIMEOUT_MS = 10000;

// Code runs in a Web Worker in the learner's own browser, so it can be stopped and cannot touch the page or the account.
// The worker is a same-origin file (public/py-worker.js); load problems are reported from inside it with the real reason.

export interface RunResult { ok: boolean; out: string; error?: string }
export interface RunnerHandle { run: () => Promise<RunResult | null> }

// keep the user's own lines of a Python traceback and drop the interpreter's internal frames
const tidy = (e: string) => {
  const lines = e.split("\n").filter((l) => !/\/lib\/python|pyodide|_pyodide/.test(l));
  const tail = lines.slice(-7).join("\n").trim();
  return tail;
};

const PythonRunner = forwardRef<RunnerHandle, { code: string; onChange: (c: string) => void; onResult?: (r: RunResult) => void; resetTo?: string }>(
  ({ code, onChange, onResult, resetTo }, ref) => {
    const [state, setState] = useState<"idle" | "loading" | "running">("idle");
    const [out, setOut] = useState<{ text: string; err?: string } | null>(null);
    const worker = useRef<Worker | null>(null);
    const seq = useRef(0);
    const warm = useRef(false); // the first run also downloads the interpreter, so it gets a longer limit

    const drop = () => { worker.current?.terminate(); worker.current = null; };
    const spawn = () => { drop(); worker.current = new Worker("/py-worker.js"); };
    useEffect(() => drop, []);

    const run = () => new Promise<RunResult | null>((resolve) => {
      if (!worker.current) { spawn(); setState("loading"); } else setState("running");
      const id = ++seq.current;
      const w = worker.current!;
      const timer = setTimeout(() => {
        spawn(); warm.current = false; setState("idle");
        const r = { ok: false, out: "", error: "توقف البرنامج لأنه استغرق أكثر من 10 ثوانٍ. تحقق من حلقة لا تنتهي." };
        setOut({ text: "", err: r.error }); onResult?.(r); resolve(r);
      }, warm.current ? TIMEOUT_MS : 60000);
      w.onmessage = (e) => {
        if (e.data.id !== id) return;
        clearTimeout(timer); setState("idle");
        if (e.data.fatal) { w.terminate(); if (worker.current === w) worker.current = null; warm.current = false; }
        else warm.current = true;
        const r: RunResult = { ok: e.data.ok, out: e.data.out, error: e.data.error ? (e.data.fatal ? e.data.error : tidy(e.data.error)) : undefined };
        setOut({ text: r.out, err: r.error }); onResult?.(r); resolve(r);
      };
      w.onerror = (ev) => { clearTimeout(timer); setState("idle"); worker.current = null; const r = { ok: false, out: "", error: "تعذر تشغيل بيئة بايثون في هذا المتصفح." + (ev?.message ? " " + ev.message : "") }; setOut({ text: "", err: r.error }); onResult?.(r); resolve(r); };
      w.postMessage({ id, code });
    });
    useImperativeHandle(ref, () => ({ run }));

    const busy = state !== "idle";
    const explained = out?.err ? explainError(out.err, "ar") : null;
    return (
      <div className="rounded-2xl border bg-[#0b0e14] overflow-hidden flex flex-col" dir="ltr">
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#161b26] border-b border-white/10">
          <span className="text-sm text-white/80 font-mono">python@satool: ~</span>
          <div className="flex gap-2">
            {resetTo !== undefined && <button onClick={() => onChange(resetTo)} title="إعادة الكود الأصلي" className="p-1.5 rounded text-white/60 hover:text-white"><RotateCcw className="w-4 h-4" /></button>}
            <button onClick={run} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-lime-500 px-3 py-1.5 text-sm font-medium text-black disabled:opacity-60">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}{state === "loading" ? "تجهيز بايثون..." : state === "running" ? "يعمل..." : "تشغيل"}
            </button>
          </div>
        </div>
        <div className="min-h-[440px] overflow-auto"><CodeEditor value={code} onChange={onChange} onRun={run} errorLine={explained?.line ?? null} minLines={18} /></div>
        <div className="border-t border-white/10 min-h-[120px] p-4 font-mono text-sm whitespace-pre-wrap text-left">
          {out === null ? <span className="text-white/40">الناتج يظهر هنا. اضغط تشغيل أو Ctrl+Enter.</span> : (
            <>{out.text && <span className="text-white/90">{out.text}</span>}{out.err && (explained && explained.type ? (
              <div className="mt-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 font-sans text-right" dir="rtl">
                <div className="font-bold text-rose-300">{explained.type}{explained.line ? ` — ${lineLabel(explained.line, "ar")}` : ""}</div>
                <p className="mt-1 text-white/90">{explained.title}</p>
                <p className="mt-1 text-amber-200/90"><span className="font-semibold">الإصلاح المقترح: </span>{explained.tip}</p>
                <details className="mt-2 text-xs text-white/60"><summary className="cursor-pointer">الرسالة الأصلية</summary><pre dir="ltr" className="mt-1 whitespace-pre-wrap text-left font-mono text-rose-300/90">{out.err}</pre></details>
              </div>
            ) : <span className="block text-rose-400">{out.err}</span>)}{!out.text && !out.err && <span className="text-white/40">(لا يوجد ناتج)</span>}</>
          )}
        </div>
      </div>
    );
  });
export default PythonRunner;
