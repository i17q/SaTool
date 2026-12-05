// Circular progress used on the learning map (dashboard, specialization tiles, path header).
export default function ProgressRing({ value, size = 56, stroke = 6, label, className = "" }: { value: number; size?: number; stroke?: number; label?: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }} role="img" aria-label={`${label || "التقدم"} ${pct}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-secondary" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" className={pct === 100 ? "stroke-emerald-400" : "stroke-primary"}
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} style={{ transition: "stroke-dashoffset .6s" }} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[11px] font-bold" dir="ltr">{pct}%</span>
    </div>
  );
}
