// Simulated target for one investigation. Everything shown comes from the API and only covers what the
// learner has unlocked. It is a training mock: nothing here is a real site or a real account.
import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { ApiError } from "@/lib/api";
import { labSite, startLab, type LabSite } from "@/lib/investigation";
import { Clock, FolderOpen, LockKeyhole, RotateCcw, Users } from "lucide-react";

const ROLE_LABEL: Record<string, string> = { staff: "موظف", witness: "شاهد", suspect: "مشتبه به", victim: "متضرر", investigator: "محقق" };
const KIND_LABEL: Record<string, string> = { log: "سجل", message: "رسالة", record: "سجل بيانات", statement: "إفادة", network: "سجل شبكة", file: "ملف", device: "جهاز" };

const fmt = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
};

export default function LabSitePage() {
  const [match, params] = useRoute("/lab/:id");
  const caseId = match ? params?.id || "" : "";
  const [data, setData] = useState<LabSite | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "inactive" | "error">("loading");
  const [errorCode, setErrorCode] = useState("");
  const [remaining, setRemaining] = useState(0);
  const [tab, setTab] = useState<"home" | "staff" | "records">("home");

  const load = async () => {
    setState("loading");
    try {
      const d = await labSite(caseId);
      setData(d);
      setRemaining(d.session.remainingSeconds);
      setState("ready");
    } catch (e) {
      setErrorCode(e instanceof ApiError ? e.code : "");
      setState(e instanceof ApiError && e.status === 410 ? "inactive" : "error");
    }
  };
  useEffect(() => { if (caseId) load(); }, [caseId]);

  // Countdown from the server's remaining time; when it reaches zero the lab is closed.
  useEffect(() => {
    if (state !== "ready") return;
    const t = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) { window.clearInterval(t); setState("inactive"); return 0; }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [state]);

  const restart = async () => {
    try { await startLab(caseId); await load(); } catch (e) {
      setErrorCode(e instanceof ApiError ? e.code : "");
      setState("error");
    }
  };

  const errorText =
    errorCode === "unauthorized" ? "سجّل الدخول لفتح المختبر." :
    errorCode === "subscription_required" ? "هذه القضية تتطلب اشتراكاً فعالاً." :
    errorCode === "not_started" ? "ابدأ القضية أولاً ثم افتح المختبر." :
    errorCode === "not_found" ? "القضية غير موجودة." :
    "تعذّر تحميل المختبر، حاول مرة أخرى.";

  return (
    <div dir="rtl" className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
        <div className="flex items-center gap-2 text-amber-900">
          <LockKeyhole className="h-4 w-4" />
          محاكاة تعليمية مغلقة. ليست موقعاً حقيقياً.
        </div>
        <div className="flex items-center gap-3">
          {state === "ready" && (
            <span className="inline-flex items-center gap-1 font-mono text-sm tabular-nums text-amber-900"><Clock className="h-4 w-4" />{fmt(remaining)}</span>
          )}
          <Link href={`/investigations/${caseId}`} className="font-bold text-slate-900 underline-offset-4 hover:underline">العودة للقضية</Link>
        </div>
      </div>

      {state === "loading" && <div className="py-16 text-center text-slate-500">جارٍ تحميل المختبر…</div>}

      {state === "error" && (
        <div className="rounded-xl border border-slate-200 p-6 text-center">
          <p className="text-slate-700">{errorText}</p>
          <div className="mt-4 flex justify-center gap-3">
            <Link href={`/investigations/${caseId}`} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold">إلى القضية</Link>
            {errorCode === "unauthorized" && <Link href="/login" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">تسجيل الدخول</Link>}
          </div>
        </div>
      )}

      {state === "inactive" && (
        <div className="rounded-xl border border-slate-200 p-6 text-center">
          <p className="font-bold text-slate-900">انتهت جلسة المختبر.</p>
          <p className="mt-1 text-sm text-slate-600">المختبر مفتوح لمدة ساعتين. ابدأ جلسة جديدة لمتابعة التحليل. أدلتك المفتوحة محفوظة.</p>
          <button onClick={restart} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">
            <RotateCcw className="h-4 w-4" />ابدأ جلسة جديدة
          </button>
        </div>
      )}

      {state === "ready" && data && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <header className="border-b border-slate-200 bg-slate-50 px-5 py-4">
            <h1 className="text-xl font-black text-slate-900">{data.site.name}</h1>
            <p className="mt-1 text-sm text-slate-600">{data.site.summary}</p>
          </header>
          <nav className="flex gap-1 border-b border-slate-200 px-3 py-2">
            {([
              { id: "home", label: "الرئيسية", icon: null },
              { id: "staff", label: `الموظفون (${data.staff.length})`, icon: Users },
              { id: "records", label: `السجلات (${data.records.length})`, icon: FolderOpen },
            ] as const).map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
                className={"flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold " + (tab === t.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100")}>
                {t.icon && <t.icon className="h-4 w-4" />}{t.label}
              </button>
            ))}
          </nav>
          <div className="p-5">
            {tab === "home" && (
              <p className="leading-7 text-slate-700">
                هذه صفحة الهدف التدريبي. تصفح الموظفين والسجلات. السجلات تظهر فقط بعد فتح الأدلة المرتبطة بها داخل القضية.
              </p>
            )}
            {tab === "staff" && (
              <ul className="grid gap-2 sm:grid-cols-2">
                {data.staff.map((s) => (
                  <li key={s.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="font-bold text-slate-900">{s.name}</div>
                    <div className="text-xs text-slate-500">{ROLE_LABEL[s.role] || s.role}</div>
                  </li>
                ))}
              </ul>
            )}
            {tab === "records" && (
              data.records.length === 0
                ? <p className="text-sm text-slate-500">لا توجد سجلات مفتوحة بعد. افتح الأدلة من صفحة القضية.</p>
                : <ul className="space-y-3">
                    {data.records.map((r) => (
                      <li key={r.id} className="rounded-lg border border-slate-200 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">{r.title}</span>
                          <span className="text-xs text-slate-500">{KIND_LABEL[r.kind] || r.kind}{r.occurredAt ? ` · ${new Date(r.occurredAt).toLocaleString("ar")}` : ""}</span>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{r.content}</p>
                      </li>
                    ))}
                  </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
