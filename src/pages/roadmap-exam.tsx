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
      <h1 className="text-2xl font-bold">{isFinal ? "الاختبار النهائي" : "اختبار الوحدة"}</h1>
      <p className="text-sm text-muted-foreground">{qs.length} سؤالاً مختارة عشوائياً. بعد التسليم ترى سبب كل إجابة، وتظهر الإجابات الصحيحة عند النجاح. لكل اختبار حد أقصى من المحاولات يومياً، وبين المحاولات فترة انتظار.</p>
      <Quiz key={qs.map((q) => q.id).join()} questions={qs} onSubmit={submit} onRetry={load} />
      {cert && <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-center"><p className="font-bold mb-3">مبروك، حصلت على شهادة المسار</p><button onClick={() => setShow(true)} className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold">عرض الشهادة</button></div>}
      {show && cert && <LearnCertificate info={cert} onClose={() => setShow(false)} />}
    </div>
  );
}
