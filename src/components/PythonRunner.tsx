import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Loader2, Play, RotateCcw } from "lucide-react";

const CDNS = ["https://cdn.jsdelivr.net/pyodide/v0.26.4/full/", "https://cdn.jsdelivr.net/npm/pyodide@0.26.4/"];
const TIMEOUT_MS = 10000;

// Code runs in a Web Worker in the learner's own browser, so it can be stopped and cannot touch the page or the account.
// Loading problems are reported from inside the worker with the real reason instead of a generic worker error.
const WORKER_SRC = `
const CDNS = ${JSON.stringify(CDNS)};
let py, loadError = "";
const ready = (async () => {
  for (const base of CDNS) {
    try { importScripts(base + "pyodide.js"); py = await loadPyodide({ indexURL: base }); return; }
    catch (err) { loadError = String(err && err.message || err); }
  }
  throw new Error(loadError || "load failed");
})();
ready.catch(() => {});
self.onmessage = async (e) => {
  const { id, code } = e.data;
  try { await ready; } catch (err) { postMessage({ id, ok: false, out: "", error: "تعذر تحميل بيئة بايثون. تحقق من اتصالك بالإنترنت أو من حظر الإعلانات/المحتوى لموقع cdn.jsdelivr.net. التفاصيل: " + loadError.slice(0, 160), fatal: true }); return; }
  let out = "";
  py.setStdout({ batched: (s) => { out += s + "\\n"; } });
  py.setStderr({ batched: (s) => { out += s + "\\n"; } });
  try { await py.runPythonAsync(code, { globals: py.globals.get("dict")() }); postMessage({ id, ok: true, out }); }
  catch (err) { postMessage({ id, ok: false, out, error: String(err && err.message || err) }); }
};`;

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

    const blobUrl = useRef<string | null>(null);
    const drop = () => { worker.current?.terminate(); worker.current = null; if (blobUrl.current) { URL.revokeObjectURL(blobUrl.current); blobUrl.current = null; } };
    // the URL stays valid until the worker is replaced: revoking it right away makes some Safari versions fail to start the worker
    const spawn = () => {
      drop();
      blobUrl.current = URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }));
      worker.current = new Worker(blobUrl.current);
    };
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
        clearTimeout(timer); setState("idle"); if (!e.data.fatal) warm.current = true;
        const r: RunResult = { ok: e.data.ok, out: e.data.out, error: e.data.error ? (e.data.fatal ? e.data.error : tidy(e.data.error)) : undefined };
        setOut({ text: r.out, err: r.error }); onResult?.(r); resolve(r);
      };
      w.onerror = (ev) => { clearTimeout(timer); setState("idle"); worker.current = null; const r = { ok: false, out: "", error: "تعذر تشغيل بيئة بايثون في هذا المتصفح." + (ev?.message ? " " + ev.message : "") }; setOut({ text: "", err: r.error }); onResult?.(r); resolve(r); };
      w.postMessage({ id, code });
    });
    useImperativeHandle(ref, () => ({ run }));

    const busy = state !== "idle";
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
        <textarea value={code} onChange={(e) => onChange(e.target.value)} spellCheck={false} dir="ltr" aria-label="محرر بايثون"
          onKeyDown={(e) => {
            if (e.key === "Tab") { e.preventDefault(); const t = e.currentTarget, s = t.selectionStart; onChange(code.slice(0, s) + "    " + code.slice(t.selectionEnd)); requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4; }); }
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
          }}
          className="min-h-[220px] w-full resize-y bg-transparent p-4 font-mono text-sm leading-6 text-lime-100 outline-none" />
        <div className="border-t border-white/10 min-h-[120px] p-4 font-mono text-sm whitespace-pre-wrap text-left">
          {out === null ? <span className="text-white/40">الناتج يظهر هنا. اضغط تشغيل أو Ctrl+Enter.</span> : (
            <>{out.text && <span className="text-white/90">{out.text}</span>}{out.err && <span className="block text-rose-400">{out.err}</span>}{!out.text && !out.err && <span className="text-white/40">(لا يوجد ناتج)</span>}</>
          )}
        </div>
      </div>
    );
  });
export default PythonRunner;
