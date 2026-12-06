import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { BadgeCheck, ShieldX } from "lucide-react";
import { api } from "@/lib/api";
import LearnCertificate, { type CertInfo } from "@/components/LearnCertificate";
import { LEVEL_NAME } from "@/lib/learn";

// Public page opened from the certificate's QR code. It only shows what the server recorded when the certificate was issued.
export default function VerifyCertificatePage() {
  const [, p] = useRoute("/verify/:no");
  const [state, setState] = useState<"loading" | "ok" | "bad" | "error">("loading");
  const [c, setC] = useState<CertInfo | null>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!p?.no) return;
    setState("loading"); setC(null);
    api<{ certificate: CertInfo }>("GET", `/api/certificates/${encodeURIComponent(p.no)}`).then((r) => { setC(r.certificate); setState("ok"); })
      .catch((e: any) => setState(e?.status === 404 ? "bad" : "error"));
  }, [p?.no]);

  if (state === "loading") return <div className="p-10 text-center text-muted-foreground">جارٍ التحقق من الشهادة...</div>;
  if (state === "error") return <div className="max-w-md mx-auto p-6 text-center" dir="rtl"><h1 className="text-xl font-bold">تعذر التحقق حالياً</h1><p className="mt-2 text-sm text-muted-foreground">تعذر الاتصال بخادم التحقق. لا يعني هذا أن الشهادة غير صالحة.</p><button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-primary px-4 py-2 text-primary-foreground">إعادة المحاولة</button></div>;
  if (state === "bad" || !c) return (
    <div className="max-w-md mx-auto p-6 text-center" dir="rtl"><ShieldX className="w-14 h-14 mx-auto text-rose-400" /><h1 className="text-xl font-bold mt-3">شهادة غير صالحة</h1>
      <p className="text-sm text-muted-foreground mt-2">لم نجد شهادة بهذا الرقم. تأكد من الرابط أو من رمز QR.</p><Link href="/" className="inline-block mt-4 text-primary">الصفحة الرئيسية</Link></div>);
  const rows: [string, string][] = [
    ["اسم المتعلم", c.name], [c.kind === "practice" ? "الاختبار التدريبي" : "المسار", c.title],
    ...(c.kind === "practice" ? [["نوع الشهادة", "إكمال اختبار تدريبي فقط"] as [string, string], ["الإجابات الصحيحة", `${c.correct ?? 0} / ${c.total ?? c.lessons}`] as [string, string], ["نتيجة الاختبار", `${c.score ?? 0}%`] as [string, string]]
      : [["المستوى", LEVEL_NAME[c.level] || c.level] as [string, string], ["المدة التدريبية", `${Math.max(1, Math.round(c.minutes / 60))} ساعة`] as [string, string], ["الدروس المكتملة", `${c.completed} / ${c.lessons}`] as [string, string], ["نسبة الإكمال", `${c.completion}%`] as [string, string], ...(c.score != null ? [["نتيجة الاختبار النهائي", `${c.score}%`] as [string, string]] : [])]),
    ["تاريخ الإصدار", new Date(c.issuedAt).toLocaleDateString("ar-AE", { year: "numeric", month: "long", day: "numeric" })], ["رقم الشهادة", c.no],
  ];
  return (
    <div className="max-w-xl mx-auto px-4 py-8" dir="rtl">
      <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 to-card p-6">
        <div className="flex items-center gap-3"><BadgeCheck className="w-10 h-10 text-emerald-400" /><div><h1 className="text-xl font-bold">شهادة صحيحة وموثّقة</h1><p className="text-sm text-muted-foreground">صادرة من منصة SaTool</p></div></div>
        <dl className="mt-5 divide-y">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5 text-sm"><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold text-end break-all">{v}</dd></div>)}</dl>
        <button onClick={() => setShow(true)} className="mt-5 w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold">عرض الشهادة</button>
      </div>
      {show && <LearnCertificate info={c} onClose={() => setShow(false)} />}
    </div>
  );
}
