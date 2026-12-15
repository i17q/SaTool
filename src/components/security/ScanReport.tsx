import { ENGINE_LABEL, ENGINE_STATUS, SEVERITY, VERDICT, type ScanFinding } from "@/lib/security-lab";

export interface EngineResult { engine: string; status: string; summary?: string | null }

// One report for every scan, whether it came from an upload or a purchase.
export function ScanReport({ verdict, engines, findings, sha }: { verdict: string; engines?: EngineResult[]; findings?: ScanFinding[]; sha?: string | null }) {
  const shown = (findings || []).filter((x) => x.severity !== "informational");
  const info = (findings || []).length - shown.length;
  return (
    <div className="space-y-3 text-sm">
      {engines && engines.length > 0 && (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {engines.map((e) => (
            <li key={e.engine} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-1.5">
              <span>{ENGINE_LABEL[e.engine] || e.engine}</span>
              <span className={`text-xs ${ENGINE_STATUS[e.status]?.[1] || ""}`}>{ENGINE_STATUS[e.status]?.[0] || e.status}</span>
            </li>
          ))}
        </ul>
      )}
      {verdict === "warning" && <p className="font-medium text-amber-300">الفحص وجد ملاحظات تحذيرية. التحذيرات تظهر للإدارة وعلى بطاقة الأداة.</p>}
      {shown.length > 0 && (
        <ul className="divide-y divide-border rounded-lg border border-border text-xs">
          {shown.slice(0, 20).map((x, i) => (
            <li key={i} className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1 px-3 py-2">
              <span className={`mt-0.5 rounded-full px-2 py-0.5 ${SEVERITY[x.severity]?.[1] || ""}`}>{SEVERITY[x.severity]?.[0] || x.severity}</span>
              <span className="leading-relaxed">{x.message}</span>
              {x.file && <span className="col-start-2 font-mono text-[11px] text-muted-foreground" dir="ltr">{`${x.file}${x.line ? `:${x.line}` : ""}`}</span>}
            </li>
          ))}
        </ul>
      )}
      {info > 0 && <p className="text-xs text-muted-foreground">{info} ملاحظة معلوماتية لا تغيّر النتيجة (مذكورة في التقرير).</p>}
      {sha && <p className="font-mono text-[11px] text-muted-foreground" dir="ltr">SHA-256: {sha.slice(0, 16)}…</p>}
    </div>
  );
}
