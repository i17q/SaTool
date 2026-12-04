// Declarative checks for in-lesson web exercises. The same function runs inside the learner's sandboxed preview
// (src/components/learn/WebExercises.tsx) and in api/test/webdev-content.test.js against real Chromium.
// A check: { sel, msg, count?, text?, css?: {prop: value}, attr?: {name: value}, click?: selector }.
// Without count/text/css/attr the check only requires that the selector matches something.
export const CHECKER = `(checks) => checks.map((c) => {
  try {
    if (c.click) { const b = document.querySelector(c.click); if (b) b.click(); }
    const all = document.querySelectorAll(c.sel);
    if (typeof c.count === 'number') return all.length === c.count;
    const el = all[0];
    if (!el) return false;
    if (c.text !== undefined && !(el.textContent || '').replace(/\\s+/g, ' ').trim().includes(c.text)) return false;
    if (c.css) for (const k of Object.keys(c.css)) if (getComputedStyle(el)[k] !== c.css[k]) return false;
    if (c.attr) for (const k of Object.keys(c.attr)) if (el.getAttribute(k) !== c.attr[k]) return false;
    return true;
  } catch (e) { return false; }
})`;
