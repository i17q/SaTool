import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { ChevronRight, Sparkles, Loader2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { VERDICT, ENGINE_LABEL, ENGINE_STATUS, SEVERITY } from "@/lib/security-lab";

type Engine = { engine: string; status: string; summary: string; duration_ms: number };
type Finding = { engine: string; rule: string; severity: string; file: string; line: number | null; message: string };
type Detail = { id: number; fileName: string; status: string; verdict: string | null; engines: Engine[]; findings: Finding[] };

export default function SecurityScanPage() {
  const [, params] = useRoute("/security-lab/:id");
  const [data, setData] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ai, setAi] = useState<{ text?: string; error?: string } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  useEffect(() => {
    if (!params?.id) return;
    api<Detail>("GET", `/api/security/scans/${params.id}`)
      .then(setData)
      .catch((e) => setErr(e instanceof ApiError ? e.code : "load_failed"));
  }, [params?.id]);

  async function explain() {
    if (!data) return;
    setAiBusy(true);
    setAi(null);
    try {
      const r = await api<{ text: string }>("POST", `/api/security/scans/${data.id}/explain`);
      setAi({ text: r.text });
    } catch (e: any) {
      setAi({ error: e.code || "ai_unavailable" });
    } finally {
      setAiBusy(false);
    }
  }

  if (err) return <div className="mx-auto max-w-5xl px-4 py-10 text-rose-400" role="alert">تعذّر تحميل الفحص: {err}</div>;
  if (!data) return <div className="mx-auto max-w-5xl px-4 py-10 text-muted-foreground">جارٍ التحميل…</div>;
  const v = data.verdict ? VERDICT[data.verdict] : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <Link href="/security-lab" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ChevronRight className="h-4 w-4" aria-hidden="true" /> مختبر الفحص
      </Link>

      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 md:p-7">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-extrabold">{data.fileName}</h1>
          <p className="text-sm text-muted-foreground">رقم الفحص #{data.id}</p>
        </div>
        {v && <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${v[1]}`}>{v[0]}</span>}
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {data.engines.map((e) => {
          const st = ENGINE_STATUS[e.status] || [e.status, "text-muted-foreground"];
          return (
            <div key={e.engine} className="rounded-2xl border border-border bg-card p-4">
              <div className="text-sm font-bold">{ENGINE_LABEL[e.engine] || e.engine}</div>
              <div className={`mt-1 text-sm font-semibold ${st[1]}`}>{st[0]}</div>
              <p className="mt-2 text-xs text-muted-foreground">{e.summary}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-bold">المشكلات المكتشفة ({data.findings.length})</h2>
        {data.findings.length === 0 && <p className="text-sm text-muted-foreground">لم تُكتشف مشكلات في المحركات المنطبقة.</p>}
        <ul className="space-y-2">
          {data.findings.map((f, i) => {
            const sev = SEVERITY[f.severity] || [f.severity, "bg-muted text-muted-foreground"];
            return (
              <li key={i} className="flex flex-col gap-1 rounded-xl border border-border bg-background p-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="text-sm">{f.message}</div>
                  <div className="mt-1 text-xs text-muted-foreground" dir="ltr">
                    {f.file}{f.line ? `:${f.line}` : ""} · {f.rule}
                  </div>
                </div>
                <span className={`shrink-0 self-start rounded-full px-2.5 py-0.5 text-xs ${sev[1]}`}>{sev[0]}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border border-primary/30 bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">شرح بالذكاء الاصطناعي</h2>
          <button
            type="button"
            onClick={explain}
            disabled={aiBusy || data.findings.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {aiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            شرح النتائج
          </button>
        </div>
        {ai?.text && <p className="mt-4 whitespace-pre-wrap text-sm leading-7">{ai.text}</p>}
        {ai?.error && <p role="alert" className="mt-4 text-sm text-rose-400">تعذّر الشرح الآن ({ai.error}). نتائج الفحص محفوظة.</p>}
        {data.findings.length === 0 && <p className="mt-2 text-xs text-muted-foreground">لا توجد نتائج لشرحها.</p>}
      </section>
    </div>
  );
}
