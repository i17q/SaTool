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
self.onmessage = async (e) => {
  const { id, code } = e.data;
  try { await ready; } catch (err) { postMessage({ id, ok: false, out: "", error: "تعذر تحميل بيئة بايثون. تحقق من اتصالك، ومن حظر المحتوى لموقع cdn.jsdelivr.net، ومن أن المتصفح محدّث وأن وضع الحماية (Lockdown) متوقف. التفاصيل: " + loadError.slice(0, 160), fatal: true }); return; }
  let out = "";
  py.setStdout({ batched: (s) => { out += s + "\n"; } });
  py.setStderr({ batched: (s) => { out += s + "\n"; } });
  try { await py.runPythonAsync(code, { globals: py.globals.get("dict")() }); postMessage({ id, ok: true, out }); }
  catch (err) { postMessage({ id, ok: false, out, error: String(err && err.message || err) }); }
};
