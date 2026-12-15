import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { ChevronLeft } from "lucide-react";
import { api, errorMessage, waitSuffix } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import Quiz from "@/components/learn/Quiz";
import LearnCertificate from "@/components/LearnCertificate";
import { myCertificates, type GradeResult, type Question, type StoredCert } from "@/lib/learn";

export default function RoadmapExamPage() {
  const [, p] = useRoute("/roadmap/:trackId/exam/:scope");
  const { user, refreshUser } = useAuth() as any;
  const [qs, setQs] = useState<Question[] | null>(null);
  const [sid, setSid] = useState("");
  const [err, setErr] = useState("");
  const [cert, setCert] = useState<StoredCert | null>(null);
  const [show, setShow] = useState(false);
  const scope = p ? decodeURIComponent(p.scope) : "";
  const isFinal = scope.startsWith("final:");

  const load = () => { setQs(null); setErr(""); api<{ sessionId: string; questions: Question[] }>("GET", `/api/learn/exams/${scope}`).then((r) => { setSid(r.sessionId); setQs(r.questions); }).catch((e) => setErr(errorMessage(e) === "locked" ? "هذا الاختبار مقفل حتى تكمل المطلوب." : errorMessage(e) + waitSuffix(e))); };
  useEffect(() => { if (user?.id && scope) { window.scrollTo(0, 0); load(); } }, [user?.id, scope]);

  if (!user) return <div className="p-10 text-center"><Link href="/login" className="text-primary">سجّل الدخول</Link></div>;
  if (err) return <div className="p-10 text-center"><p className="text-rose-400 mb-3">{err}</p><Link href={`/roadmap/${p?.trackId}`} className="text-primary">العودة للمسار</Link></div>;
  if (!qs) return <div className="p-10 text-center text-muted-foreground">جارٍ تجهيز الاختبار...</div>;

  const submit = async (answers: Record<string, number | number[]>): Promise<GradeResult> => {
    const r = await api<GradeResult>("POST", `/api/learn/exams/${scope}`, { sessionId: sid, answers });
    if (r.passed) { refreshUser?.(); if (isFinal && r.certNo) myCertificates().then((l) => setCert(l.find((c) => c.no === r.certNo) || null)).catch(() => {}); }
    return r;
  };
  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-5" dir="rtl">
      <Link href={`/roadmap/${p?.trackId}`} className="text-sm text-muted-foreground inline-flex items-center gap-1"><ChevronLeft className="w-4 h-4 rotate-180" />العودة للمسار</Link>
      <header className="rounded-2xl border border-primary/25 bg-gradient-to-l from-primary/10 via-card to-card p-4 md:p-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold text-primary">{isFinal ? "اختبار المسار" : "اختبار الوحدة"}</div>
            <h1 className="text-xl md:text-3xl font-extrabold tracking-tight">{isFinal ? "الاختبار النهائي" : "اختبار الوحدة"}</h1>
          </div>
          <div className="shrink-0 text-center rounded-xl border bg-background/70 px-4 py-2"><div className="text-xl font-black leading-none">{qs.length}</div><div className="text-xs text-muted-foreground mt-1">سؤالاً</div></div>
        </div>
        <ul className="text-sm text-muted-foreground leading-6 list-disc pr-5 space-y-0.5">
          <li>الأسئلة مختارة عشوائياً من بنك الأسئلة.</li>
          <li>بعد التسليم ترى سبب كل إجابة، وتظهر الإجابات الصحيحة عند النجاح.</li>
          <li>لكل اختبار حد يومي للمحاولات، وبين المحاولات فترة انتظار.</li>
        </ul>
      </header>
      <Quiz key={qs.map((q) => q.id).join()} questions={qs} onSubmit={submit} onRetry={load} />
      {cert && <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-center"><p className="font-bold mb-3">مبروك، حصلت على شهادة المسار</p><button onClick={() => setShow(true)} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold">عرض الشهادة</button></div>}
      {show && cert && <LearnCertificate info={cert} onClose={() => setShow(false)} />}
    </div>
  );
}
