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
        <ul className="space-y-1.5 text-xs">
          {shown.slice(0, 20).map((x, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 ${SEVERITY[x.severity]?.[1] || ""}`}>{SEVERITY[x.severity]?.[0] || x.severity}</span>
              <span className="font-mono" dir="ltr">{x.file ? `${x.file}${x.line ? `:${x.line}` : ""}` : ""}</span>
              <span>{x.message}</span>
            </li>
          ))}
        </ul>
      )}
      {info > 0 && <p className="text-xs text-muted-foreground">{info} ملاحظة معلوماتية لا تغيّر النتيجة (مذكورة في التقرير).</p>}
      {sha && <p className="font-mono text-[11px] text-muted-foreground" dir="ltr">SHA-256: {sha.slice(0, 16)}…</p>}
      {verdict && VERDICT[verdict] && <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs ${VERDICT[verdict][1]}`}>{VERDICT[verdict][0]}</span>}
    </div>
  );
}
