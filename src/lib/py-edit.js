// Keyboard behaviour of the code editor as pure functions: (text, selectionStart, selectionEnd) -> new text + selection.
const IND = '    ';
const lineStart = (v, i) => v.lastIndexOf('\n', i - 1) + 1;

export function onTab(v, s, e, shift) {
  if (!shift && s === e) return { value: v.slice(0, s) + IND + v.slice(e), start: s + IND.length, end: s + IND.length };
  // indent / dedent every line touched by the selection
  const a = lineStart(v, s);
  let endIdx = e; if (e > s && v[e - 1] === '\n') endIdx = e - 1;
  let b = v.indexOf('\n', endIdx); if (b === -1) b = v.length;
  const lines = v.slice(a, b).split('\n');
  let first = 0, total = 0;
  const out = lines.map((l, i) => {
    if (!shift) { if (i === 0) first = IND.length; total += IND.length; return IND + l; }
    const m = /^( {1,4}|\t)/.exec(l); const n = m ? m[0].length : 0;
    if (i === 0) first = -n; total -= n; return l.slice(n);
  });
  return { value: v.slice(0, a) + out.join('\n') + v.slice(b), start: Math.max(a, s + first), end: Math.max(a, e + total) };
}

export function onEnter(v, s, e) {
  const a = lineStart(v, s);
  const line = v.slice(a, s);
  let indent = /^[ \t]*/.exec(line)[0];
  if (/:\s*(#.*)?$/.test(line.trimEnd()) && !/^\s*#/.test(line)) indent += IND;
  const ins = '\n' + indent;
  return { value: v.slice(0, s) + ins + v.slice(e), start: s + ins.length, end: s + ins.length };
}

// Backspace on pure indentation removes one indent level instead of a single space
export function onBackspace(v, s, e) {
  if (s !== e || s === 0) return null;
  const a = lineStart(v, s); const before = v.slice(a, s);
  if (before.length >= 1 && /^ +$/.test(before) && before.length % IND.length === 0) return { value: v.slice(0, s - IND.length) + v.slice(s), start: s - IND.length, end: s - IND.length };
  return null;
}
