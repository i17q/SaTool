// Tiny arithmetic evaluator used by the Python practice simulators instead of eval().
// Supports numbers, + - * / // % **, unary minus and parentheses. Anything else throws.
export function safeEval(src: string): number {
  const s = src.replace(/\s+/g, "");
  if (!s || !/^[\d.+\-*/%()]+$/.test(s)) throw new Error("unsupported expression");
  let i = 0;
  const peek = () => s[i];
  const num = (): number => {
    if (peek() === "(") { i++; const v = add(); if (s[i++] !== ")") throw new Error("syntax"); return v; }
    const m = /^\d+(\.\d+)?|^\.\d+/.exec(s.slice(i));
    if (!m) throw new Error("syntax");
    i += m[0].length; return parseFloat(m[0]);
  };
  const unary = (): number => (peek() === "-" ? (i++, -unary()) : peek() === "+" ? (i++, unary()) : pow());
  const pow = (): number => {
    const b = num();
    if (s[i] === "*" && s[i + 1] === "*") { i += 2; return Math.pow(b, unary()); }
    return b;
  };
  const mul = (): number => {
    let v = unary();
    for (;;) {
      if (s[i] === "/" && s[i + 1] === "/") { i += 2; v = Math.floor(v / unary()); }
      else if (s[i] === "/") { i++; v = v / unary(); }
      else if (s[i] === "*" && s[i + 1] !== "*") { i++; v = v * unary(); }
      else if (s[i] === "%") { i++; v = v % unary(); }
      else return v;
    }
  };
  const add = (): number => {
    let v = mul();
    for (;;) {
      if (s[i] === "+") { i++; v += mul(); }
      else if (s[i] === "-") { i++; v -= mul(); }
      else return v;
    }
  };
  const out = add();
  if (i !== s.length || !Number.isFinite(out)) throw new Error("syntax");
  return out;
}
