// Runs learner Python inside Pyodide, in a same-origin Web Worker.
// Multiple independent CDNs are tried so a blocked or unavailable jsDelivr endpoint does not permanently break the lab.
const CDNS = [
  "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
  "https://unpkg.com/pyodide@0.26.4/",
  "https://cdn.jsdelivr.net/npm/pyodide@0.26.4/",
];
let py, loadError = "";
const describeError = (err) => {
  if (!err) return "Unknown loader error";
  const message = String(err.message || err);
  const stack = err.stack ? String(err.stack).split("\\n").slice(0, 3).join(" | ") : "";
  return (message + (stack && !message.includes(stack) ? " (" + stack + ")" : "")).slice(0, 360);
};
const ready = (async () => {
  const failures = [];
  for (const base of CDNS) {
    try {
      // importScripts is relative to the CDN root; loadPyodide then fetches the matching WASM assets from that same root.
      if (typeof self.loadPyodide !== "function") importScripts(base + "pyodide.js");
      py = await self.loadPyodide({ indexURL: base });
      return;
    } catch (err) {
      const reason = describeError(err);
      failures.push(base + " -> " + reason);
      loadError = reason;
      // A failed partial initialization must not be reused for the next mirror.
      try { delete self.loadPyodide; } catch { /* browser global may be non-configurable */ }
    }
  }
  throw new Error("All Python runtime mirrors failed: " + failures.join(" || "));
})();
ready.catch(() => {});
// Interactive shell mode: one persistent namespace, and the value of a final expression is echoed like the real >>> prompt.
const REPL_HELPER = `
import ast
def __satool_repl(src, g):
    tree = ast.parse(src, "<stdin>")
    last = tree.body.pop() if tree.body and isinstance(tree.body[-1], ast.Expr) else None
    exec(compile(tree, "<stdin>", "exec"), g)
    if last is not None:
        v = eval(compile(ast.Expression(last.value), "<stdin>", "eval"), g)
        if v is not None:
            g["_"] = v
            print(repr(v))
`;
let replGlobals = null;
self.onmessage = async (e) => {
  const { id, code, repl, reset } = e.data;
  if (reset) { replGlobals = null; postMessage({ id, ok: true, out: "" }); return; }
  try {
    await ready;
  } catch (err) {
    const detail = describeError(err) || loadError || "Unknown initialization error";
    postMessage({
      id,
      ok: false,
      out: "",
      error: "تعذر تحميل بيئة بايثون بعد تجربة أكثر من مصدر. تحقق من اتصالك أو قيود الشبكة/المتصفح. إذا استمر الخطأ، جرّب متصفحاً آخر. التفاصيل: " + detail.slice(0, 360),
      fatal: true
    });
    return;
  }
  let out = "";
  py.setStdout({ batched: (s) => { out += s + "\\n"; } });
  py.setStderr({ batched: (s) => { out += s + "\\n"; } });
  if (repl) {
    try {
      if (!replGlobals) { py.runPython(REPL_HELPER); replGlobals = py.globals.get("dict")(); }
      py.globals.get("__satool_repl")(code, replGlobals);
      postMessage({ id, ok: true, out });
    } catch (err) { postMessage({ id, ok: false, out, error: String(err && err.message || err) }); }
    return;
  }
  try { await py.runPythonAsync(code, { globals: py.globals.get("dict")() }); postMessage({ id, ok: true, out }); }
  catch (err) { postMessage({ id, ok: false, out, error: String(err && err.message || err) }); }
};
