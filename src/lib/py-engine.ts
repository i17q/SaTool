// Real Python (Pyodide in a Web Worker) for the interactive shells. One persistent namespace per page, like a real >>> prompt.
import { explainError, lineLabel } from "@/lib/py-explain";

export interface ReplResult { ok: boolean; out: string; error?: string }
const LIMIT = 10000, FIRST_LOAD = 60000;

let worker: Worker | null = null;
let seq = 0;
let warm = false;

const tidy = (e: string) => e.split("\n").filter((l) => !/\/lib\/python|pyodide|_pyodide|__satool_repl/.test(l)).slice(-8).join("\n").trim();

function spawn() { worker?.terminate(); worker = new Worker("/py-worker.js"); warm = false; return worker; }

export function runRepl(code: string): Promise<ReplResult> {
  return new Promise((resolve) => {
    const w = worker ?? spawn();
    const id = ++seq;
    const timer = setTimeout(() => {
      spawn();
      resolve({ ok: false, out: "", error: "توقف البرنامج لأنه استغرق أكثر من 10 ثوانٍ. تحقق من حلقة لا تنتهي. تم تصفير الجلسة (المتغيرات السابقة حُذفت)." });
    }, warm ? LIMIT : FIRST_LOAD);
    w.onmessage = (e) => {
      if (e.data.id !== id) return;
      clearTimeout(timer);\n      if (e.data.fatal) { w.terminate(); if (worker === w) worker = null; warm = false; }\n      else warm = true;
      resolve({ ok: e.data.ok, out: e.data.out, error: e.data.error ? (e.data.fatal ? e.data.error : tidy(e.data.error)) : undefined });
    };
    w.onerror = (ev) => { clearTimeout(timer); worker = null; resolve({ ok: false, out: "", error: "تعذر تشغيل بيئة بايثون في هذا المتصفح. " + (ev?.message || "") }); };
    w.postMessage({ id, code, repl: true });
  });
}

// forget all variables (a fresh interpreter session)
export function resetRepl() { worker?.terminate(); worker = null; warm = false; }

// lines to print in the shell for a result: program output first, then an Arabic explanation of any error
export function replLines(r: ReplResult): { text: string; err: boolean }[] {
  const lines: { text: string; err: boolean }[] = [];
  if (r.out.trim()) lines.push({ text: r.out.replace(/\n+$/, ""), err: false });
  if (r.error) {
    const x = explainError(r.error, "ar");
    if (x && x.type) {
      lines.push({ text: `❌ ${x.type}${x.line ? ` (${lineLabel(x.line, "ar")})` : ""}: ${x.title}`, err: true });
      lines.push({ text: `💡 ${x.tip}`, err: false });
      const last = r.error.trim().split("\n").pop() || "";
      if (last) lines.push({ text: last, err: true });
    } else lines.push({ text: `❌ ${r.error}`, err: true });
  }
  return lines;
}
