import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { VERDICT } from "@/lib/security-lab";

type Summary = { bySourceVerdict: { source: string; verdict: string; count: number }[]; ai: { calls: number; ok: number; tokens: number } };
type Row = { id: number; source: string; verdict: string; username: string | null; toolId: string | null; toolName: string | null; fileName: string; versionSha256: string | null; finishedAt: string | null };

const SOURCE: Record<string, string> = { upload: "رفع ملف", purchase: "شراء أداة" };
const VERDICTS = ["passed", "warning", "blocked", "failed", "review_required"];

// Admin view of every scan: uploads (publish) and purchases (tools), with user, tool, version and verdict.
export default function AdminSecurityPage() {
  const [sum, setSum] = useState<Summary | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [source, setSource] = useState("");
  const [verdict, setVerdict] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    api<Summary>("GET", "/api/admin/security/summary").then(setSum).catch((e) => setErr(errorMessage(e)));
  }, []);
  useEffect(() => {
    const q = new URLSearchParams();
    if (source) q.set("source", source);
    if (verdict) q.set("verdict", verdict);
    api<{ items: Row[] }>("GET", `/api/admin/security/scans?${q.toString()}`).then((d) => setRows(d.items)).catch((e) => { setErr(errorMessage(e)); setRows([]); });
  }, [source, verdict]);

  const count = (src: string, v: string) => sum?.bySourceVerdict.find((r) => r.source === src && r.verdict === v)?.count ?? 0;

  return (
    <div dir="rtl" className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4" />لوحة الإدارة</Link>
      <header className="flex items-center gap-3">
        <ShieldCheck className="h-7 w-7 text-primary" aria-hidden="true" />
        <div>
          <h1 className="text-2xl font-bold">فحوصات الأمان</h1>
          <p className="text-sm text-muted-foreground">رفع الملفات وشراء الأدوات يستخدمان المحرك نفسه.</p>
        </div>
      </header>
      {err && <p role="alert" className="text-sm text-rose-400">{err}</p>}

      <section className="grid gap-3 md:grid-cols-2">
        {Object.entries(SOURCE).map(([src, label]) => (
          <div key={src} className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-semibold">{label}</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
              {VERDICTS.map((v) => (
                <li key={v} className="rounded-xl border border-border p-2">
                  <span className="block text-xs text-muted-foreground">{VERDICT[v]?.[0] || v}</span>
                  <span className="text-lg font-bold tabular-nums">{count(src, v)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 text-sm">
        <h2 className="font-semibold">استهلاك الذكاء الأمني</h2>
        <p className="mt-2 text-muted-foreground">
          {sum ? `${sum.ai.calls} طلب، ${sum.ai.ok} ناجح، ${sum.ai.tokens.toLocaleString("en")} رمز` : "جارٍ التحميل…"}
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2">النوع
            <select value={source} onChange={(e) => setSource(e.target.value)} className="rounded-lg border border-border bg-background px-2 py-1.5">
              <option value="">الكل</option>
              <option value="upload">رفع ملف</option>
              <option value="purchase">شراء أداة</option>
            </select>
          </label>
          <label className="flex items-center gap-2">النتيجة
            <select value={verdict} onChange={(e) => setVerdict(e.target.value)} className="rounded-lg border border-border bg-background px-2 py-1.5">
              <option value="">الكل</option>
              {VERDICTS.map((v) => <option key={v} value={v}>{VERDICT[v]?.[0] || v}</option>)}
            </select>
          </label>
        </div>

        {rows === null && <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>}
        {rows && rows.length === 0 && <p className="text-sm text-muted-foreground">لا توجد فحوصات تطابق الفلاتر.</p>}
        {rows && rows.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-secondary/40 text-right text-xs text-muted-foreground">
                <tr>
                  <th className="p-2">#</th><th className="p-2">النوع</th><th className="p-2">المستخدم</th><th className="p-2">الأداة / الملف</th>
                  <th className="p-2">الإصدار (SHA-256)</th><th className="p-2">النتيجة</th><th className="p-2">التقرير</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-border">
                    <td className="p-2 tabular-nums">{r.id}</td>
                    <td className="p-2">{SOURCE[r.source] || r.source}</td>
                    <td className="p-2">{r.username || "—"}</td>
                    <td className="p-2">{r.toolName || r.fileName}{r.toolId ? <span className="block text-xs text-muted-foreground">أداة {r.toolId}</span> : null}</td>
                    <td className="p-2 font-mono text-xs" dir="ltr">{r.versionSha256 ? r.versionSha256.slice(0, 12) : "—"}</td>
                    <td className="p-2"><span className={`rounded-full px-2 py-0.5 text-xs ${VERDICT[r.verdict]?.[1] || ""}`}>{VERDICT[r.verdict]?.[0] || r.verdict}</span></td>
                    <td className="p-2"><Link href={`/security-lab/${r.id}`} className="text-primary underline underline-offset-4">عرض</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
