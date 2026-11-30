import { useState, useEffect } from "react";

export interface MapNode { id: string; title: string; category: string; children?: MapNode[] }
interface Props {
  nodes: MapNode[];
  isDone: (n: MapNode) => boolean;
  doneCount: (n: MapNode) => number;
  total: (n: MapNode) => number;
  isDev: (n: MapNode) => boolean;
  onLeaf: (n: MapNode) => void;
  onBranch: (n: MapNode) => void;
}

const COLORS: Record<string, string> = { basics: "#22c55e", networking: "#3b82f6", security: "#a855f7", advanced: "#f97316", specialized: "#ec4899" };
const wrap = (t: string, n = 16): string[] => {
  const words = t.split(" "); const lines: string[] = []; let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
};

export default function RoadmapMindMap({ nodes, isDone, doneCount, total, isDev, onLeaf, onBranch }: Props) {
  const [open, setOpen] = useState<string[]>(nodes.map((n) => n.id));
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < 700);
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 700);
    window.addEventListener("resize", on); window.addEventListener("orientationchange", on);
    return () => { window.removeEventListener("resize", on); window.removeEventListener("orientationchange", on); };
  }, []);
  const W = 1100, H = 860, cx = W / 2, cy = H / 2;
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const els: JSX.Element[] = [];

  if (narrow) {
    // phones: a vertical mind map (root -> branches -> boxes) that fits the screen
    return (
      <div className="force-dark rounded-2xl border border-border/50 bg-[#0b1220] p-3">
        <div className="mx-auto w-28 h-28 rounded-full flex flex-col items-center justify-center text-white" style={{ background: "radial-gradient(circle,#38bdf8,#6366f1)" }}>
          <b className="text-xl">SaTool</b><span className="text-[11px] opacity-90">مسار التعلم</span>
        </div>
        <div className="mt-3 space-y-3">
          {nodes.map((b) => {
            const col = COLORS[b.category] || "#64748b"; const isOpen = open.includes(b.id);
            return (
              <div key={b.id} className="border-s-4 ps-3" style={{ borderColor: col }}>
                <div className="flex items-center gap-2">
                  <button onClick={() => toggle(b.id)} className="flex-1 min-h-[44px] rounded-xl px-3 text-start font-bold text-sm text-white" style={{ background: col + "30", border: `2px solid ${isDone(b) ? "#22c55e" : col}` }}>
                    {b.title} <span className="text-[11px] opacity-70">{isOpen ? "▲" : "▼"}</span>
                  </button>
                  <button onClick={() => onBranch(b)} className="w-11 h-11 rounded-full text-white shrink-0" style={{ background: col }} aria-label="start">▶</button>
                </div>
                {isOpen && (
                  <div className="mt-2 grid grid-cols-1 min-[480px]:grid-cols-2 gap-2">
                    {(b.children || []).map((k) => (
                      <button key={k.id} disabled={isDev(k)} onClick={() => onLeaf(k)} className="min-h-[52px] rounded-xl px-3 py-2 text-start text-xs text-slate-100 disabled:opacity-50" style={{ background: "#0f172a", border: `2px solid ${isDone(k) ? "#22c55e" : col}` }}>
                        <span className="block font-semibold">{k.title}</span>
                        <span style={{ color: isDone(k) ? "#22c55e" : col }}>{isDev(k) ? "قيد التطوير" : `${doneCount(k)}/${total(k)}`}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  nodes.forEach((b, i) => {
    const a = (-90 + (360 / nodes.length) * i) * (Math.PI / 180);
    const bx = cx + Math.cos(a) * 190, by = cy + Math.sin(a) * 190;
    const col = COLORS[b.category] || "#64748b";
    const kids = open.includes(b.id) ? b.children || [] : [];
    kids.forEach((k, j) => {
      const spread = 0.42, off = kids.length === 1 ? 0 : (j / (kids.length - 1) - 0.5) * 2 * spread;
      const ka = a + off, kx = cx + Math.cos(ka) * 370, ky = cy + Math.sin(ka) * 330;
      const kcol = isDone(k) ? "#22c55e" : col;
      els.push(
        <g key={k.id}>
          <path d={`M${bx},${by} Q${(bx + kx) / 2},${(by + ky) / 2 - 20} ${kx},${ky}`} stroke={col} strokeWidth={2.5} fill="none" opacity={0.55} strokeDasharray={isDev(k) ? "6 5" : undefined} />
          <g className="cursor-pointer" onClick={() => !isDev(k) && onLeaf(k)} opacity={isDev(k) ? 0.5 : 1}>
            <rect x={kx - 78} y={ky - 26} width={156} height={52} rx={14} fill="#0f172a" stroke={kcol} strokeWidth={2} />
            {wrap(k.title, 17).map((l, n, arr) => (
              <text key={n} x={kx} y={ky - (arr.length - 1) * 7 + n * 14 - 2} textAnchor="middle" fontSize={12} fill="#f1f5f9">{l}</text>
            ))}
            <text x={kx} y={ky + 21} textAnchor="middle" fontSize={10} fill={kcol}>{isDev(k) ? "قيد التطوير" : `${doneCount(k)}/${total(k)}`}</text>
          </g>
        </g>
      );
    });
    els.push(
      <g key={b.id}>
        <path d={`M${cx},${cy} L${bx},${by}`} stroke={col} strokeWidth={5} opacity={0.7} />
        <g className="cursor-pointer" onClick={() => toggle(b.id)}>
          <circle cx={bx} cy={by} r={62} fill={col} fillOpacity={0.18} stroke={isDone(b) ? "#22c55e" : col} strokeWidth={3} />
          {wrap(b.title, 12).map((l, n, arr) => (
            <text key={n} x={bx} y={by - (arr.length - 1) * 8 + n * 16 + 2} textAnchor="middle" fontSize={13} fontWeight={700} fill="#f8fafc">{l}</text>
          ))}
          <text x={bx} y={by + 46} textAnchor="middle" fontSize={10} fill="#cbd5e1">{open.includes(b.id) ? "▲ طيّ" : "▼ عرض"}</text>
        </g>
        <g className="cursor-pointer" onClick={() => onBranch(b)}>
          <circle cx={bx + 50} cy={by - 50} r={14} fill={col} />
          <text x={bx + 50} y={by - 45} textAnchor="middle" fontSize={14} fill="#fff">▶</text>
        </g>
      </g>
    );
  });

  return (
    <div className="force-dark rounded-2xl border border-border/50 bg-[#0b1220] overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[820px]" role="img" aria-label="خريطة التعلم">
        <defs><radialGradient id="mm-c"><stop offset="0%" stopColor="#38bdf8" /><stop offset="100%" stopColor="#6366f1" /></radialGradient></defs>
        {els}
        <circle cx={cx} cy={cy} r={78} fill="url(#mm-c)" />
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize={22} fontWeight={800} fill="#fff">SaTool</text>
        <text x={cx} y={cy + 20} textAnchor="middle" fontSize={12} fill="#e0f2fe">مسار التعلم</text>
      </svg>
      <p className="text-center text-xs text-slate-400 pb-3">اضغط الدائرة لطيّ/عرض الفرع، ▶ لبدء الفرع، وأي مربع لفتح دروسه</p>
    </div>
  );
}
