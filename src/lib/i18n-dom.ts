// Runtime translator: when the site language is English, every Arabic text the UI renders
// (text nodes, placeholder/title/aria-label/alt attributes, alert/confirm/prompt) is swapped
// for its English version from i18n/en.ts, and restored when the language goes back to Arabic.
type Dict = { EXACT: Record<string, string>; PATTERNS: [string, string][] };

const AR = /[\u0600-\u06FF]/;
const EDGE = /^([^\w\u0600-\u06FF]*)([\s\S]*?)([^\w\u0600-\u06FF]*)$/;
const ATTRS = ["placeholder", "title", "aria-label", "alt", "dir"];
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT"]);
const SKIP_TEXT = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"]);

let lang: "ar" | "en" = "ar";
let dict: Dict | null = null;
let regs: { re: RegExp; out: string }[] = [];
let phraseRe: RegExp | null = null;
let phraseMap = new Map<string, string>();
let observer: MutationObserver | null = null;
let patched = false;
const cache = new Map<string, string>();
const textRec = new WeakMap<Text, { orig: string; tr: string }>();
const attrRec = new WeakMap<Element, Map<string, { orig: string; tr: string }>>();

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function buildPatterns(d: Dict) {
  regs = d.PATTERNS.map(([k, v]) => {
    const src = esc(norm(k)).replace(/\\\{(\d+)\\\}/g, "(.+?)");
    return { re: new RegExp("^" + src + "$"), out: v };
  });
  const stop = new Set(["هذا", "هذه", "ذلك", "هناك", "مع", "في", "من", "على", "إلى", "عن", "أو", "ثم", "لا", "نعم", "كل", "أي", "ما", "هو", "هي", "أن", "إن", "قد", "تم", "حتى", "بعد", "قبل", "ضمن", "بين", "لدى", "عند", "بعض", "كما"]);
  // A small allowlist of unambiguous short UI terms improves coverage in longer dynamic lesson text
  // without translating ambiguous three-letter words such as "عرض" or "عام" out of context.
  const shortSafe = new Set(["حفظ", "بحث", "حذف", "أمن", "يوم", "نسخ", "ملف", "مسح", "شحن", "خصم", "خاص", "درس", "عضو"]);
  const entries = Object.entries(d.EXACT)
    .filter(([k, v]) => (k.length >= 4 || shortSafe.has(k)) && AR.test(k) && Boolean(v) && !stop.has(k))
    .sort((a, b) => b[0].length - a[0].length);
  phraseMap = new Map(entries);
  phraseRe = entries.length
    ? new RegExp("(^|[^\\u0621-\\u064A\\u064B-\\u065F\\u0671-\\u06D3\\u06FA-\\u06FC])(" + entries.map(([k]) => esc(k)).join("|") + ")(?=$|[^\\u0621-\\u064A\\u064B-\\u065F\\u0671-\\u06D3\\u06FA-\\u06FC])", "g")
    : null;
}

export function translate(text: string): string {
  if (!dict || !AR.test(text)) return text;
  const hit = cache.get(text);
  if (hit !== undefined) return hit;
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
  const body = norm(m[2]);
  let out = text;
  const e = body.match(EDGE)!;
  const tr = dict.EXACT[e[2]];
  if (tr !== undefined) out = m[1] + e[1] + tr + e[3] + m[3];
  else {
    let matchedPattern = false;
    for (const r of regs) {
      const x = r.re.exec(body);
      if (x) {
        out = m[1] + r.out.replace(/\{(\d+)\}/g, (_, i) => translate(x[+i + 1] ?? "")) + m[3];
        matchedPattern = true;
        break;
      }
    }
    if (!matchedPattern) {
      let partial = e[2];
      if (phraseRe) {
        phraseRe.lastIndex = 0;
        partial = partial.replace(phraseRe, (_match, prefix, key) => prefix + (phraseMap.get(key) || key));
      }
      if (partial !== e[2]) out = m[1] + e[1] + partial + e[3] + m[3];
    }
  }
  if (lang === "en") out = out.replace(/،/g, ",").replace(/؛/g, ";").replace(/؟/g, "?");
  if (cache.size > 5000) cache.clear();
  cache.set(text, out);
  return out;
}

function doText(n: Text) {
  const val = n.nodeValue || "";
  const rec = textRec.get(n);
  if (rec && val === rec.tr) return;
  const tr = translate(val);
  if (tr !== val) { textRec.set(n, { orig: val, tr }); n.nodeValue = tr; } else textRec.delete(n);
}

function doAttr(el: Element, name: string) {
  const val = el.getAttribute(name);
  if (!val) return;
  if (name === "dir") {
    let directions = attrRec.get(el);
    const directionRec = directions?.get(name);
    if (directionRec && val === directionRec.tr) return;
    if (lang === "en" && val === "rtl") {
      if (!directions) { directions = new Map(); attrRec.set(el, directions); }
      directions.set(name, { orig: val, tr: "ltr" });
      el.setAttribute(name, "ltr");
    }
    return;
  }
  let m = attrRec.get(el);
  const rec = m?.get(name);
  if (rec && val === rec.tr) return;
  const tr = translate(val);
  if (tr !== val) {
    if (!m) { m = new Map(); attrRec.set(el, m); }
    m.set(name, { orig: val, tr });
    el.setAttribute(name, tr);
  } else m?.delete(name);
}

function doTree(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) {
    const p = root.parentElement;
    if (!p || !SKIP_TEXT.has(p.tagName)) doText(root as Text);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (SKIP.has(el.tagName)) return;
  for (const a of ATTRS) doAttr(el, a);
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === Node.ELEMENT_NODE && SKIP_TEXT.has((n as Element).tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n: Node | null = w.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) doText(n as Text);
    else for (const a of ATTRS) doAttr(n as Element, a);
    n = w.nextNode();
  }
}

function restoreAll() {
  const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n: Node | null = w.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) {
      const rec = textRec.get(n as Text);
      if (rec && n.nodeValue === rec.tr) (n as Text).nodeValue = rec.orig;
      textRec.delete(n as Text);
    } else {
      const el = n as Element;
      const m = attrRec.get(el);
      if (m) { for (const [name, rec] of m) if (el.getAttribute(name) === rec.tr) el.setAttribute(name, rec.orig); attrRec.delete(el); }
    }
    n = w.nextNode();
  }
}

function startObserver() {
  if (observer) return;
  observer = new MutationObserver((list) => {
    if (lang !== "en") return;
    for (const m of list) {
      if (m.type === "childList") m.addedNodes.forEach((x) => doTree(x));
      else if (m.type === "characterData") { const p = m.target.parentElement; if (!p || !SKIP_TEXT.has(p.tagName)) doText(m.target as Text); }
      else if (m.type === "attributes" && m.attributeName) doAttr(m.target as Element, m.attributeName);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

function patchDialogs() {
  if (patched) return;
  patched = true;
  const a = window.alert.bind(window), c = window.confirm.bind(window), p = window.prompt.bind(window);
  window.alert = (m?: any) => a(lang === "en" && typeof m === "string" ? translate(m) : m);
  window.confirm = (m?: string) => c(lang === "en" && typeof m === "string" ? translate(m) : m);
  window.prompt = (m?: string, d?: string) => p(lang === "en" && typeof m === "string" ? translate(m) : m, d);
}

export async function setDomLanguage(next: "ar" | "en") {
  lang = next;
  patchDialogs();
  if (next === "ar") {
    observer?.disconnect(); observer = null;
    restoreAll();
    return;
  }
  if (!dict) {
    const [mod, extra, curriculum1, curriculum2] = await Promise.all([import("@/i18n/en"), import("@/i18n/en-extra"), import("@/i18n/en-curriculum-1"), import("@/i18n/en-curriculum-2")]);
    if (lang !== "en") return; // switched back while loading
    dict = { EXACT: { ...mod.EXACT, ...extra.EXTRA, ...curriculum1.CURRICULUM_EXTRA_1, ...curriculum2.CURRICULUM_EXTRA_2 }, PATTERNS: mod.PATTERNS };
    buildPatterns(dict);
  }
  startObserver();
  doTree(document.documentElement);
}
