import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ShieldCheck, Upload, Loader2, ChevronLeft } from "lucide-react";
import { api, API_BASE, getToken, ApiError } from "@/lib/api";
import { VERDICT, ENGINE_LABEL, SEVERITY, STAGES, type ScanFinding } from "@/lib/security-lab";
import { useAuth } from "@/lib/auth";

type Warning = { toolId: string; name: string; ownerId: number; scanJobId: number | null; findings: ScanFinding[] };

type Job = { id: number; file_name: string; status: string; verdict: string | null; created_at: string };

async function uploadToolFile(file: File): Promise<number> {
  const token = getToken();
  const r = await fetch(`${API_BASE}/api/tools/files?name=${encodeURIComponent(file.name)}`, {
    method: "POST",
    headers: { "content-type": "application/octet-stream", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: file,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, data.error || "upload_failed");
  return Number(data.id);
}

export default function SecurityLabPage() {
  const [, navigate] = useLocation();
  const { user } = useAuth() as any;
  const isAdmin = user?.role === "admin";
  const [warnings, setWarnings] = useState<Warning[] | null>(null);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Admins see published tools that went out with a Warning verdict, with the findings behind it.
  useEffect(() => {
    if (!isAdmin) return;
    api<{ items: Warning[] }>("GET", "/api/admin/security/warnings")
      .then((d) => setWarnings(d.items))
      .catch(() => setWarnings([]));
  }, [isAdmin]);

  useEffect(() => {
    api<{ items: Job[] }>("GET", "/api/security/scans")
      .then((d) => setJobs(d.items))
      .catch((e) => { setErr(e.code || "load_failed"); setJobs([]); });
  }, []);

  async function start(file: File) {
    setErr(null);
    setBusy(true);
    try {
      const fileId = await uploadToolFile(file);
      const job = await api<{ id: number }>("POST", "/api/security/scans", { fileId });
      navigate(`/security-lab/${job.id}`);
    } catch (e: any) {
      setErr(e.code || e.message || "scan_failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header className="rounded-3xl border border-primary/30 bg-card p-5 shadow-sm md:p-7">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary" aria-hidden="true" />
          <div>
            <h1 className="text-2xl font-extrabold md:text-3xl">مختبر الفحص الأمني</h1>
            <p className="text-sm text-muted-foreground">فحص ثابت متعدد المحركات. الملف لا يُشغَّل ولا يُفك ضغطه.</p>
          </div>
        </div>
        <ol className="mt-5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
          {STAGES.map((s) => (
            <li key={s} className="rounded-xl border border-border bg-background px-3 py-2 text-center text-muted-foreground">{s}</li>
          ))}
        </ol>
      </header>

      {isAdmin && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-semibold">أدوات منشورة بتحذيرات</h2>
          {warnings === null && <p className="mt-2 text-sm text-muted-foreground">جارٍ التحميل…</p>}
          {warnings && warnings.length === 0 && <p className="mt-2 text-sm text-muted-foreground">لا توجد أدوات منشورة بتحذيرات.</p>}
          {warnings && warnings.length > 0 && (
            <ul className="mt-3 space-y-3 text-sm">
              {warnings.map((w) => (
                <li key={w.toolId} className="rounded-xl border border-amber-500/30 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{w.name}</span>
                    <span className="text-xs text-muted-foreground">رقم المالك {w.ownerId}</span>
                    {w.scanJobId && <Link href={`/security-lab/${w.scanJobId}`} className="text-xs text-primary underline underline-offset-4">التقرير</Link>}
                  </div>
                  <ul className="mt-2 space-y-1 text-xs">
                    {w.findings.filter((x) => x.severity !== "informational").map((x, i) => (
                      <li key={i} className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 ${SEVERITY[x.severity]?.[1] || ""}`}>{SEVERITY[x.severity]?.[0] || x.severity}</span>
                        <span className="font-mono" dir="ltr">{x.file ? `${x.file}${x.line ? `:${x.line}` : ""}` : ""}</span>
                        <span>{x.message}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-bold">فحص أداة جديدة</h2>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground hover:border-primary/50">
          {busy ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <Upload className="h-6 w-6 text-primary" />}
          <span>{busy ? "جارٍ الرفع والفحص…" : "اختر ملفاً (.py .txt .zip .rar .7z) حتى 25 ميغابايت"}</span>
          <input
            type="file"
            accept=".py,.txt,.zip,.rar,.7z"
            className="sr-only"
            disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) start(f); e.target.value = ""; }}
          />
        </label>
        {err && <p role="alert" className="mt-3 text-sm text-rose-400">تعذّر الفحص: {err}</p>}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-bold">آخر عمليات الفحص</h2>
        {jobs === null && <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>}
        {jobs && jobs.length === 0 && <p className="text-sm text-muted-foreground">لا توجد عمليات فحص بعد.</p>}
        <ul className="divide-y divide-border">
          {(jobs || []).map((j) => {
            const v = j.verdict ? VERDICT[j.verdict] : null;
            return (
              <li key={j.id}>
                <Link href={`/security-lab/${j.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-primary">
                  <span className="min-w-0 truncate font-medium">{j.file_name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs">
                    {v ? <span className={`rounded-full px-2.5 py-0.5 ${v[1]}`}>{v[0]}</span> : <span className="text-muted-foreground">{j.status}</span>}
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <p className="text-xs text-muted-foreground">{Object.keys(ENGINE_LABEL).map((k) => ENGINE_LABEL[k]).join(" • ")}</p>
    </div>
  );
}
