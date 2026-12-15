import { useEffect, useRef, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

// Scan progress ring. The server returns the whole scan in one reply, so while it runs the percentage is an
// estimate (it never reaches 100 on its own). When the reply arrives the ring jumps to 100 and shows the measured time.
export function useScanTimer(running: boolean) {
  const [ms, setMs] = useState(0);
  const start = useRef<number | null>(null);
  const [final, setFinal] = useState<number | null>(null);
  useEffect(() => {
    if (running) {
      start.current = performance.now(); setFinal(null); setMs(0);
      const id = window.setInterval(() => setMs(performance.now() - (start.current ?? 0)), 100);
      return () => window.clearInterval(id);
    }
    if (start.current !== null) { const d = performance.now() - start.current; setFinal(d); setMs(d); start.current = null; }
  }, [running]);
  return { elapsed: ms, final };
}

export function ScanRing({ running, failed, elapsed, finalMs, size = 72 }: { running: boolean; failed?: boolean; elapsed: number; finalMs: number | null; size?: number }) {
  const estimate = Math.min(95, Math.round(100 * (1 - Math.exp(-elapsed / 3500))));
  const pct = failed ? 0 : running ? estimate : finalMs !== null ? 100 : 0;
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const sec = ((running ? elapsed : finalMs ?? 0) / 1000).toFixed(1);
  return (
    <div className="flex items-center gap-3" dir="ltr">
      <div className="relative" style={{ width: size, height: size }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="تقدم الفحص">
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={6} className="stroke-secondary" />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={6} strokeLinecap="round"
            className={failed ? "stroke-rose-500" : pct === 100 ? "stroke-emerald-500" : "stroke-primary"}
            strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} style={{ transition: "stroke-dashoffset 300ms ease" }} />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums">
          {failed ? <XCircle className="h-5 w-5 text-rose-500" aria-hidden="true" /> : pct === 100 ? <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden="true" /> : `${pct}%`}
        </div>
      </div>
      <div className="text-xs text-muted-foreground" dir="rtl">
        {running ? <>جارٍ الفحص… {sec} ث</> : failed ? "فشل الفحص" : finalMs !== null ? <>اكتمل الفحص في {sec} ث</> : null}
      </div>
    </div>
  );
}
