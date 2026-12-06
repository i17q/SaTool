// Runs learner Python inside Pyodide, in a Web Worker served from this site (a blob: worker can fail to start the interpreter in Safari).
const CDNS = ["https://cdn.jsdelivr.net/pyodide/v0.26.4/full/", "https://cdn.jsdelivr.net/npm/pyodide@0.26.4/"];
let py, loadError = "";
const ready = (async () => {
  for (const base of CDNS) {
    try { importScripts(base + "pyodide.js"); py = await loadPyodide({ indexURL: base }); return; }
    catch (err) { loadError = String(err && err.message || err); }
  }
  throw new Error(loadError || "load failed");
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
  try { await ready; } catch (err) { postMessage({ id, ok: false, out: "", error: "تعذر تحميل بيئة بايثون. تحقق من اتصالك، ومن حظر المحتوى لموقع cdn.jsdelivr.net، ومن أن المتصفح محدّث وأن وضع الحماية (Lockdown) متوقف. التفاصيل: " + loadError.slice(0, 160), fatal: true }); return; }
  let out = "";
  py.setStdout({ batched: (s) => { out += s + "\n"; } });
  py.setStderr({ batched: (s) => { out += s + "\n"; } });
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
