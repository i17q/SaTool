import { useLayoutEffect, useMemo, useRef } from "react";
import { tokenize, type Token } from "@/lib/py-highlight";
import { onBackspace, onEnter, onTab, type Edit } from "@/lib/py-edit";

const COLOR: Record<Token["t"], string> = {
  kw: "text-fuchsia-400", bi: "text-sky-300", str: "text-amber-300", num: "text-orange-300",
  com: "text-slate-500 italic", fn: "text-lime-300", op: "text-slate-300", id: "text-slate-100", ws: "",
};
const LH = 24; // line height in px; the gutter, the colours layer and the textarea must all share it

// A light code editor: a transparent textarea on top of a coloured copy of the same text, plus line numbers.
// Text stays left-to-right even on an Arabic page, as code should.
export default function CodeEditor({ value, onChange, onRun, errorLine, minLines = 9, label = "محرر بايثون" }: {
  value: string; onChange: (v: string) => void; onRun?: () => void; errorLine?: number | null; minLines?: number; label?: string;
}) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const tokens = useMemo(() => tokenize(value), [value]);
  const lines = value.split("\n").length;
  const rows = Math.max(minLines, lines);

  // React rewrites the textarea value after our edit and moves the caret to the end, so the wanted caret is applied
  // in a layout effect: after that rewrite and before the next key press, even when typing fast.
  const pending = useRef<{ start: number; end: number } | null>(null);
  useLayoutEffect(() => {
    const t = ta.current, p = pending.current;
    if (t && p) { t.selectionStart = p.start; t.selectionEnd = p.end; pending.current = null; }
  });
  const apply = (r: Edit) => { pending.current = { start: r.start, end: r.end }; onChange(r.value); };

  return (
    <div dir="ltr" className="flex font-mono text-sm" style={{ lineHeight: `${LH}px` }}>
      <div aria-hidden className="select-none text-right text-white/30 py-3 pl-3 pr-2 border-r border-white/10 bg-black/20" style={{ minWidth: 40 }}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className={errorLine === i + 1 ? "text-rose-400 font-bold" : ""}>{i + 1}</div>
        ))}
      </div>
      <div className="relative flex-1 overflow-x-auto">
        <div className="relative min-w-full w-max">
          {errorLine ? <div aria-hidden className="absolute left-0 right-0 bg-rose-500/15 border-l-2 border-rose-400" style={{ top: 12 + (errorLine - 1) * LH, height: LH }} /> : null}
          <pre aria-hidden className="m-0 py-3 px-3 whitespace-pre pointer-events-none" style={{ minHeight: rows * LH + 24 }}>
            {tokens.map((t, i) => (t.t === "ws" ? t.s : <span key={i} className={COLOR[t.t]}>{t.s}</span>))}{"\n"}
          </pre>
          <textarea
            ref={ta} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" dir="ltr" aria-label={label} wrap="off"
            onKeyDown={(e) => {
              const t = e.currentTarget; const s = t.selectionStart, en = t.selectionEnd;
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); onRun?.(); return; }
              if (e.key === "Tab") { e.preventDefault(); apply(onTab(value, s, en, e.shiftKey)); return; }
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); apply(onEnter(value, s, en)); return; }
              if (e.key === "Backspace") { const r = onBackspace(value, s, en); if (r) { e.preventDefault(); apply(r); } }
            }}
            className="absolute inset-0 w-full h-full resize-none overflow-hidden bg-transparent py-3 px-3 text-transparent caret-lime-300 outline-none whitespace-pre selection:bg-sky-500/30"
            style={{ lineHeight: `${LH}px` }}
          />
        </div>
      </div>
    </div>
  );
}
