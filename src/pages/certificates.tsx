import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Award, QrCode } from "lucide-react";
import { useAuth } from "@/lib/auth";
import LearnCertificate, { verifyUrl } from "@/components/LearnCertificate";
import { LEVEL_NAME, myCertificates, type StoredCert } from "@/lib/learn";

// Private vault: only the signed-in owner can list their certificates. Others can only verify one by its number (QR).
export default function CertificatesPage() {
  const { user } = useAuth();
  const [list, setList] = useState<StoredCert[] | null>(null);
  const [open, setOpen] = useState<StoredCert | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setList(null); setLoadError(false);
    if (user) myCertificates().then((items) => { if (active) { setList(items); setLoadError(false); } })
      .catch(() => { if (active) { setList([]); setLoadError(true); } });
    return () => { active = false; };
  }, [user, retry]);
  if (!user) return <div className="p-10 text-center"><Link href="/login" className="text-primary">سجّل الدخول</Link> لعرض شهاداتك.</div>;
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5" dir="rtl">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Award className="w-7 h-7 text-amber-400" />شهاداتي</h1>
      <p className="text-sm text-muted-foreground">هذه الصفحة خاصة بك وحدك. لكل شهادة رمز QR يفتح صفحة تحقق عامة تعرض بيانات الشهادة الموثّقة.</p>
      {list === null && <div className="text-muted-foreground">جارٍ التحميل...</div>}
      {loadError && <div className="rounded-2xl border border-rose-500/30 p-6 text-center text-sm"><p>تعذر تحميل شهاداتك من الخادم. هذا لا يعني أنها غير موجودة.</p><button onClick={() => { setList(null); setRetry((n) => n + 1); }} className="mt-3 rounded-lg bg-primary px-4 py-2 text-primary-foreground">إعادة المحاولة</button></div>}
      {list && !loadError && !list.length && <div className="rounded-2xl border p-8 text-center text-muted-foreground">لا توجد شهادات بعد. أكمل مساراً تعليمياً أو اجتز اختباراً تدريبياً لتحصل على أول شهادة.<div className="mt-3"><Link href="/roadmap" className="text-primary">افتح خريطة التعلم</Link></div></div>}
      {!loadError && <div className="grid sm:grid-cols-2 gap-4">
        {(list || []).map((c) => (
          <div key={c.no} className="rounded-2xl border bg-card p-5">
            <div className="font-bold">{c.title}</div>
            <div className="text-xs text-muted-foreground mt-1">{c.kind === "practice" ? "شهادة إكمال اختبار تدريبي · " + c.score + "% · " + c.correct + "/" + c.total + " إجابة صحيحة" : LEVEL_NAME[c.level] + " · " + c.completed + "/" + c.lessons + " دروس"} · {new Date(c.issuedAt).toLocaleDateString("ar-AE")}</div>
            <div className="mt-2 text-xs font-mono" dir="ltr">{c.no}</div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => setOpen(c)} className="flex-1 py-2 rounded-lg bg-primary text-primary-foreground text-sm">عرض الشهادة</button>
              <a href={verifyUrl(c.no)} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-lg border text-sm inline-flex items-center gap-1"><QrCode className="w-4 h-4" />تحقق</a>
            </div>
          </div>))}
      </div>}
      {open && <LearnCertificate info={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
