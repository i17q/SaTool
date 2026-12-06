// Tiny Python tokenizer for syntax colouring. It only needs to be good enough to colour code, not to parse it.
const KEYWORDS = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);
const BUILTINS = new Set(['print', 'input', 'len', 'range', 'int', 'float', 'str', 'bool', 'list', 'dict', 'set', 'tuple', 'sum', 'min', 'max', 'abs', 'round', 'sorted', 'reversed', 'enumerate', 'zip', 'map', 'filter', 'type', 'isinstance', 'open', 'any', 'all', 'divmod', 'pow', 'chr', 'ord', 'repr', 'format', 'self']);

// returns [{t: 'kw'|'bi'|'str'|'num'|'com'|'fn'|'op'|'id'|'ws', s: string}]
export function tokenize(src) {
  const out = []; const n = src.length; let i = 0; let prevKw = '';
  const push = (t, s) => { out.push({ t, s }); };
  while (i < n) {
    const c = src[i];
    if (c === '#') { let j = i; while (j < n && src[j] !== '\n') j++; push('com', src.slice(i, j)); i = j; continue; }
    const sm = /^([rRbBfFuU]{0,2})('''|"""|'|")/.exec(src.slice(i, i + 5));
    if (sm) {
      const q = sm[2]; let j = i + sm[0].length;
      while (j < n) { if (src[j] === '\\') { j += 2; continue; } if (src.startsWith(q, j)) { j += q.length; break; } if (q.length === 1 && src[j] === '\n') break; j++; }
      push('str', src.slice(i, Math.min(j, n))); i = Math.min(j, n); continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) { const m = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|[0-9][0-9_]*\.?[0-9_]*(?:[eE][+-]?[0-9]+)?|\.[0-9]+)/.exec(src.slice(i)); push('num', m[0]); i += m[0].length; continue; }
    if (/[A-Za-z_\u0080-￿]/.test(c)) {
      let j = i + 1; while (j < n && /[A-Za-z0-9_\u0080-￿]/.test(src[j])) j++;
      const w = src.slice(i, j);
      if (KEYWORDS.has(w)) { push('kw', w); prevKw = w; } else if (prevKw === 'def' || prevKw === 'class') { push('fn', w); prevKw = ''; } else if (BUILTINS.has(w)) { push('bi', w); } else push('id', w);
      i = j; continue;
    }
    if (c === ' ' || c === '\t' || c === '\n') { push('ws', c); i++; continue; }
    push('op', c); i++;
  }
  return out;
}
