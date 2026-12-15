import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, X } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { SCAN_REFUSAL, type ScanFinding } from "@/lib/security-lab";
import { ScanReport, type EngineResult } from "@/components/security/ScanReport";
import { ScanRing, useScanTimer } from "@/components/security/ScanRing";

type Scan = { exempt?: boolean; already?: boolean; scanJobId?: number; verdict?: string; allowed?: boolean; fileSha256?: string; engines?: EngineResult[]; findings?: ScanFinding[]; price?: number };

// Buying or adding a community tool: scan first, show the result, charge only after the server accepts the scan.
// kind "community": toolId is the shared tool id. kind "builtin": toolId is the built-in key (builtin:<slug>).
export default function PurchaseScanDialog({ kind = "community", toolId, toolName, price, onClose, onDone }: {
  kind?: "community" | "builtin"; toolId: string; toolName: string; price: number; onClose: () => void; onDone: (r: { points?: number; verdict?: string }) => void;
}) {
  const base = kind === "builtin" ? "/api/builtin" : "/api/tools";
  const idBody = (extra: Record<string, unknown> = {}) => (kind === "builtin" ? { key: toolId, ...extra } : { toolId, ...extra });
  const [scan, setScan] = useState<Scan | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"scanning" | "ready" | "failed">("scanning");
  const timer = useScanTimer(phase === "scanning");

  useEffect(() => {
    let alive = true;
    api<Scan>("POST", `${base}/purchase/scan`, idBody())
      .then((s) => {
        if (!alive) return;
        if (s.already || s.exempt) { onDone({}); return; }
        setScan(s); setPhase("ready");
      })
      .catch((e) => { if (!alive) return; setErr(e instanceof ApiError && SCAN_REFUSAL[e.code] ? SCAN_REFUSAL[e.code] : errorMessage(e)); setPhase("failed"); });
    return () => { alive = false; };
  }, [toolId, kind]);

  const confirm = async () => {
    if (!scan?.scanJobId) return;
    setBusy(true); setErr("");
    try {
      const r = await api<{ points?: number; verdict?: string }>("POST", `${base}/purchase`, idBody({ scanJobId: scan.scanJobId }));
      onDone(r);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      setErr(code === "insufficient_points" ? `رصيدك غير كافٍ. السعر ${price} نقطة.` : (SCAN_REFUSAL[code] || errorMessage(e)));
      setBusy(false);
    }
  };

  const allowed = !!scan?.allowed;
  // Portal: the page's own stacking context must not keep the dialog under the mobile tab bar.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="scan-dialog-title" className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-3 pb-4 sm:items-center" onClick={onClose}>
      <div dir="rtl" onClick={(e) => e.stopPropagation()} className="max-h-[85vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="scan-dialog-title" className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />فحص "{toolName}" قبل {price > 0 ? "الشراء" : "الإضافة"}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{price > 0 ? `السعر ${price} نقطة. لا تُخصم النقاط إلا بعد نجاح الفحص.` : "الأداة مجانية، لكن تُفحص قبل إضافتها إلى مكتبتك."}</p>
          </div>
          <button onClick={onClose} aria-label="إغلاق" className="rounded-lg border p-2 hover:bg-secondary/40"><X className="h-4 w-4" /></button>
        </div>

        {phase === "scanning" && <ScanRing running elapsed={timer.elapsed} finalMs={null} />}
        {phase === "ready" && <ScanRing running={false} elapsed={timer.elapsed} finalMs={timer.final} />}
        {phase === "failed" && <><ScanRing running={false} failed elapsed={0} finalMs={null} /><p role="alert" className="text-sm text-rose-400">{err}</p></>}

        {phase === "ready" && scan && (
          <>
            <ScanReport verdict={scan.verdict || ""} engines={scan.engines} findings={scan.findings} sha={scan.fileSha256} />
            {allowed && <p className="text-sm">{price > 0 ? `تأكيد الشراء يخصم ${price} نقطة.` : "تأكيد الإضافة لا يخصم شيئاً."}</p>}
            {!allowed && <p role="alert" className="text-sm text-rose-400">رُفضت العملية بسبب نتيجة الفحص. لم تُخصم أي نقاط.</p>}
            {err && <p role="alert" className="text-sm text-rose-400">{err}</p>}
          </>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button onClick={onClose} className="rounded-lg border px-4 py-2 text-sm hover:bg-secondary/40">إلغاء</button>
          {phase === "ready" && allowed && (
            <button disabled={busy} onClick={confirm} className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">
              {busy ? "جارٍ…" : price > 0 ? `تأكيد الشراء (${price} نقطة)` : "إضافة الأداة"}
            </button>
          )}
        </div>
      </div>
    </div>
  , document.body);
}
