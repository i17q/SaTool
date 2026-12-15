import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { Coins, FileText, Gauge, Clock, CloudUpload, Paperclip, Send, Tag, Layers, UploadCloud, X, Star, Users } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtBytes, fmtTime, uploadToolFile, type UploadJob, type UploadProgress } from "@/lib/upload";
import { VERDICT, SEVERITY, SCAN_REFUSAL, type ScanFinding } from "@/lib/security-lab";

const LANGS = [["python", "Python", "🐍"], ["javascript", "JavaScript", "📜"], ["html", "HTML", "🌐"], ["css", "CSS", "🎨"], ["bash", "Bash", "⚡"], ["php", "PHP", "🐘"], ["other", "أخرى", "📦"]];
const CATS = ["أدوات برمجية", "شبكات", "أمن سيبراني", "تحليل بيانات", "أتمتة", "تعليم", "أخرى"];
const EXT = ["py", "txt", "zip", "rar", "7z"];
const MAX = 25 * 1024 * 1024;
const input = "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary";

export default function PublishPage() {
  const { user } = useAuth();
  const [, nav] = useLocation();
  const [f, setF] = useState({ name: "", description: "", language: "python", category: CATS[0], keywords: "", code: "", price: 0, isPublic: true, featured: false });
  const [file, setFile] = useState<File | null>(null);
  const [prog, setProg] = useState<UploadProgress | null>(null);
  const [fileId, setFileId] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [scan, setScan] = useState<{ busy: boolean; id?: number; verdict?: string; error?: string; findings?: ScanFinding[] }>({ busy: false });
  const job = useRef<UploadJob | null>(null);
  const pick = useRef<HTMLInputElement>(null);
  const isAdmin = user?.role === "admin";

  useEffect(() => () => job.current?.cancel(), []);

  const start = (file: File) => {
    setErr("");
    const ext = file.name.toLowerCase().split(".").pop() || "";
    if (!file.name.includes(".") || !EXT.includes(ext)) { setErr("نوع الملف غير مدعوم. المسموح: py, txt, zip, rar, 7z"); return; }
    if (file.size > MAX) { setErr("حجم الملف يتجاوز 25 ميغابايت"); return; }
    if (file.size === 0) { setErr("الملف فارغ"); return; }
    setFile(file); setFileId(null); setProg({ loaded: 0, total: file.size, percent: 0, speed: 0, remaining: 0 }); setState("uploading");
    const j = uploadToolFile(file, setProg); job.current = j;
    j.promise.then((r) => { setFileId(r.id); setState("done"); void runScan(r.id); })
      .catch((e) => { if (e.code === "cancelled") return; setState("error"); setErr(e.code === "network" ? "انقطع الاتصال أثناء الرفع. حاول مرة أخرى" : errorMessage(new ApiError(0, e.code || "upload_failed"))); });
  };
  const cancel = () => {
    job.current?.cancel(); job.current = null;
    if (fileId) api("DELETE", `/api/tools/files/${fileId}`).catch(() => {});
    setFile(null); setFileId(null); setProg(null); setState("idle"); setScan({ busy: false });
  };

  // Every uploaded file is scanned before it can be published. The server enforces the same rule.
  const runScan = async (id: number) => {
    setScan({ busy: true });
    try {
      const r = await api<{ id: number; verdict: string }>("POST", "/api/security/scans", { fileId: id });
      // Warnings are allowed, but the author must see exactly what was flagged before publishing.
      let findings: ScanFinding[] | undefined;
      if (r.verdict === "warning") {
        try { findings = (await api<{ findings: ScanFinding[] }>("GET", `/api/security/scans/${r.id}`)).findings; } catch { findings = undefined; }
      }
      setScan({ busy: false, id: r.id, verdict: r.verdict, findings });
    } catch (e) {
      setScan({ busy: false, error: errorMessage(e) });
    }
  };
  const scanClear = !!scan.verdict && (scan.verdict === "passed" || scan.verdict === "warning");

  const submit = async () => {
    if (!user) return;
    setErr("");
    if (f.name.trim().length < 2) { setErr("اكتب اسم الأداة"); return; }
    if (f.description.trim().length < 5) { setErr("اكتب وصفاً مختصراً للأداة"); return; }
    if (state === "uploading") { setErr("انتظر انتهاء رفع الملف أو ألغِه"); return; }
    if (!fileId && !f.code.trim()) { setErr("ارفع ملفاً أو الصق الكود"); return; }
    if (fileId && !scanClear) { setErr(scan.busy ? "انتظر انتهاء الفحص الأمني" : "الملف لم يجتز الفحص الأمني، لا يمكن نشره"); return; }
    if (f.code.length > 16000) { setErr("الكود النصي يتجاوز الحد المسموح (16,000 حرف). استخدم رفع الملف بدلاً منه."); return; }
    setBusy(true);
    try {
      if (!isAdmin) {
        const st = await api<{ allowed: boolean; nextAt: string | null }>("GET", "/api/economy/publish-status");
        if (!st.allowed) { setErr(`النشر متاح مرة كل 3 أيام للخطة المجانية والأساسية. المتاح التالي: ${st.nextAt ? new Date(st.nextAt).toLocaleString("ar") : "قريباً"}`); setBusy(false); return; }
      }
      const tool: any = {
        id: Date.now(), name: f.name.trim().slice(0, 80), description: f.description.trim().slice(0, 500), language: f.language, category: f.category,
        keywords: f.keywords.split(/[,،]/).map((k) => k.trim()).filter(Boolean).slice(0, 8), code: f.code, isPublic: f.isPublic, price: Math.max(0, Math.floor(f.price) || 0),
        userId: user.id, username: user.username, uses: 0, createdAt: new Date().toISOString(),
        ...(fileId && file ? { fileId, fileName: file.name, fileSize: file.size } : {}), ...(isAdmin && f.featured ? { featured: true } : {}),
      };
      await api("POST", "/api/shared/satool_user_tools/ops", { add: [tool] });
      nav("/my-tools");
    } catch (e) {
      // Server-side gate refusals carry a code; show what to do about it rather than the raw code.
      const code = e instanceof ApiError ? e.code : "";
      setErr(SCAN_REFUSAL[code] || errorMessage(e));
    }
    setBusy(false);
  };

  if (!user) return <div className="p-10 text-center"><Link href="/login" className="text-primary">سجّل الدخول</Link> لنشر أداة.</div>;
  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5" dir="rtl">
      <h1 className="text-xl font-bold flex items-center gap-2"><UploadCloud className="w-6 h-6 text-primary" />نشر أداة جديدة</h1>

      <section className="rounded-2xl border bg-card p-5 space-y-4">
        <h2 className="font-bold">بيانات الأداة</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm space-y-1.5 block">اسم الأداة *<input className={input} maxLength={80} placeholder="مثال: أداة تحليل الشبكة" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label className="text-sm space-y-1.5 block">الوصف *<input className={input} maxLength={500} placeholder="وصف مختصر للأداة ووظيفتها..." value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
          <label className="text-sm space-y-1.5 block">لغة البرمجة *<select className={input} value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}>{LANGS.map(([v, l, i]) => <option key={v} value={v}>{i} {l}</option>)}</select></label>
          <label className="text-sm space-y-1.5 block"><span className="inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5" />القسم *</span><select className={input} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm space-y-1.5 block"><span className="inline-flex items-center gap-1"><Tag className="w-3.5 h-3.5" />كلمات مفتاحية</span><input className={input} placeholder="مثل: شبكة، أمان، تحليل" value={f.keywords} onChange={(e) => setF({ ...f, keywords: e.target.value })} /></label>
          <label className="text-sm space-y-1.5 block"><span className="inline-flex items-center gap-1"><Coins className="w-3.5 h-3.5" />السعر بالنقاط (0 = مجاني)</span><input type="number" min={0} className={input} value={f.price} onChange={(e) => setF({ ...f, price: Number(e.target.value) })} /></label>
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-5 space-y-4">
        <h2 className="font-bold flex items-center gap-2"><Paperclip className="w-4 h-4 text-primary" />رفع الملف</h2>
        {state === "idle" && (
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); const x = e.dataTransfer.files?.[0]; if (x) start(x); }}
            onClick={() => pick.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && pick.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${drag ? "border-primary bg-primary/10" : "border-primary/40 hover:bg-primary/5"}`}>
            <CloudUpload className="w-12 h-12 mx-auto text-primary" />
            <p className="mt-2 font-medium">اسحب الملف هنا أو اضغط للاختيار</p>
            <p className="text-xs text-muted-foreground mt-1" dir="ltr">.py  .txt  .zip  .rar  .7z</p>
            <p className="text-xs text-muted-foreground">(بحد أقصى 25 MB)</p>
            <input ref={pick} type="file" hidden accept=".py,.txt,.zip,.rar,.7z" onChange={(e) => { const x = e.target.files?.[0]; if (x) start(x); e.target.value = ""; }} />
          </div>
        )}
        {file && prog && state !== "idle" && (
          <div className="rounded-xl border p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="rounded-lg border p-2.5 text-primary"><FileText className="w-6 h-6" /></div>
              <div className="flex-1 min-w-0"><div className="font-medium truncate" dir="ltr" style={{ textAlign: "right" }}>{file.name}</div><div className="text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{fmtBytes(file.size)}</div></div>
              <span className="text-sm">{state === "uploading" ? "جارٍ رفع الملف..." : state === "done" ? "تم الرفع" : "فشل الرفع"}</span>
              <span className="text-xl font-bold tabular-nums" dir="ltr">{prog.percent}%</span>
              <button onClick={cancel} aria-label={state === "uploading" ? "إلغاء الرفع" : "إزالة الملف"} className="rounded-lg border p-2 hover:bg-secondary/40"><X className="w-4 h-4" /></button>
            </div>
            <div className="h-2.5 rounded-full bg-secondary overflow-hidden"><div className={`h-full transition-all ${state === "error" ? "bg-rose-500" : state === "done" ? "bg-emerald-500" : "bg-primary"}`} style={{ width: `${prog.percent}%` }} /></div>
            {state === "done" && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">الفحص الأمني:</span>
                {scan.busy && <span className="text-muted-foreground">جارٍ الفحص…</span>}
                {scan.verdict && VERDICT[scan.verdict] && <span className={`rounded-full px-2.5 py-0.5 text-xs ${VERDICT[scan.verdict][1]}`}>{VERDICT[scan.verdict][0]}</span>}
                {scan.id && <Link href={`/security-lab/${scan.id}`} className="text-primary underline underline-offset-4">عرض التقرير</Link>}
                {scan.error && <span className="text-rose-400">{scan.error}</span>}
                {scan.verdict && !scanClear && <span className="text-rose-400">لا يمكن نشر هذا الملف</span>}
              </div>
            )}
            {state === "done" && scan.verdict === "warning" && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                <p className="font-medium text-amber-300">الفحص وجد ملاحظات تحذيرية. يمكن النشر، وستظهر هذه التحذيرات للإدارة وعلى بطاقة الأداة.</p>
                {scan.findings && scan.findings.length > 0 && (
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {scan.findings.filter((x) => x.severity !== "informational").map((x, i) => (
                      <li key={i} className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 ${SEVERITY[x.severity]?.[1] || ""}`}>{SEVERITY[x.severity]?.[0] || x.severity}</span>
                        <span className="font-mono" dir="ltr">{x.file ? `${x.file}${x.line ? `:${x.line}` : ""}` : ""}</span>
                        <span>{x.message}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {state === "uploading" && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground" dir="ltr">
                <span className="inline-flex items-center gap-1"><Gauge className="w-3.5 h-3.5" />{prog.speed ? `${(prog.speed / 1048576).toFixed(1)} MB/s` : "..."}</span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{prog.speed ? fmtTime(prog.remaining) : "--:--:--"} :الوقت المتبقي</span>
                <span className="inline-flex items-center gap-1"><UploadCloud className="w-3.5 h-3.5" />{fmtBytes(prog.loaded)} / {fmtBytes(prog.total)}</span>
              </div>
            )}
          </div>
        )}
        <details className="text-sm"><summary className="cursor-pointer text-muted-foreground">أو الصق الكود مباشرة</summary>
          <textarea dir="ltr" rows={8} maxLength={16000} className={`${input} mt-2 font-mono`} placeholder="# الصق الكود هنا" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></details>
        <p className="text-xs text-muted-foreground">لا يشغَّل أي ملف على الخادم. المستخدمون يحمّلونه ويتحملون مسؤولية تشغيله، فلا تنشر ما لا تملك حق نشره.</p>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={f.isPublic} onChange={(e) => setF({ ...f, isPublic: e.target.checked })} /><Users className="w-4 h-4 text-primary" />أداة متاحة للجميع</label>
          {isAdmin && <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} /><Star className="w-4 h-4 text-amber-400" />إضافة إلى المميزة</label>}
        </div>
      </section>

      {err && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{err}</div>}
      <div className="flex justify-between">
        <Link href="/community-tools" className="rounded-xl border px-5 py-2.5 text-sm hover:bg-secondary/40">إلغاء</Link>
        <button onClick={submit} disabled={busy || state === "uploading"} className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"><Send className="w-4 h-4" />نشر الأداة</button>
      </div>
    </div>
  );
}
