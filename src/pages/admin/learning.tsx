import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AdminShell, { box } from "@/components/admin/AdminShell";

// trainers see learner progress for their own tracks only: lesson counts, never names
interface MyPerf { tracks: { id: string; lessons: { id: string; title: string; started: number; done: number }[] }[] }

function TrainerPerformance() {
  const [d, setD] = useState<MyPerf | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { api<MyPerf>("GET", "/api/admin/learn/my-performance").then(setD).catch((e) => setMsg(errorMessage(e))); }, []);
  return (
    <AdminShell title="أداء مساراتي" subtitle="عدد المتعلمين الذين بدأوا كل درس وأنهوه في مساراتك. لا تُعرض أسماء." msg={msg}>
      <div className="flex justify-end"><Link href="/admin/learn" className="rounded-xl border px-4 py-2 text-sm">تحرير مساراتي</Link></div>
      {!d ? <div className={box}>جارٍ التحميل...</div> : d.tracks.length === 0 ? <div className={box}><p className="text-sm text-muted-foreground">لا توجد مسارات مسندة إليك بعد. يعيّن المشرف المالك لكل مسار.</p></div> : d.tracks.map((t) => (
        <section key={t.id} className={`${box} p-0 overflow-x-auto`}>
          <h2 className="p-3 font-bold">{t.id}</h2>
          <table className="w-full text-sm"><thead><tr className="border-b border-border text-muted-foreground"><th className="p-3 text-start">الدرس</th><th className="p-3 text-start">بدأه</th><th className="p-3 text-start">أنهاه</th></tr></thead>
            <tbody>{t.lessons.map((l) => <tr key={l.id} className="border-b border-border last:border-0"><td className="p-3">{l.title}</td><td className="p-3">{l.started}</td><td className="p-3">{l.done}</td></tr>)}</tbody></table>
        </section>
      ))}
    </AdminShell>
  );
}


interface Spec { id: string; ar: string; icon: string; lessons: number; enrolled: number; started: number; finished: number; completionRate: number; lessonsCompleted: number; examAttempts: number; examPassRate: number | null; avgExamScore: number | null }
interface Hard { id: string; spec: string; title: string; attempts: number; failRate: number; avgScore: number | null; avgMinutes: number | null; done: number; started: number }
interface Res { specs: Spec[]; hardest: Hard[]; activities: { name: string; count: number }[]; generatedAt: string }

const pct = (v: number | null) => (v === null ? "—" : `${v}%`);

export default function AdminLearning() {
  const { user } = useAuth();
  if (user && user.role !== "admin") return <TrainerPerformance />;
  return <AdminLearningFull />;
}

function AdminLearningFull() {
  const [d, setD] = useState<Res | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { api<Res>("GET", "/api/admin/learn/performance").then(setD).catch((e) => setMsg(errorMessage(e))); }, []);
  if (!d) return <AdminShell title="أداء التعلم" msg={msg}><div className={box}>جارٍ التحميل...</div></AdminShell>;
  const max = Math.max(1, ...d.activities.map((a) => a.count));
  return (
    <AdminShell title="أداء التعلم" subtitle="أرقام مجمّعة من قاعدة البيانات. لا تُعرض أسماء الطلاب أو بياناتهم الفردية." msg={msg}>
      <div className={`${box} p-0 overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-muted-foreground">
            {["التخصص", "المسجلون", "بدأوا التعلم", "أتموه", "نسبة الإكمال", "الدروس المكتملة", "محاولات الاختبارات", "نجاح الاختبارات", "متوسط النتيجة"].map((h) => <th key={h} className="p-3 text-start whitespace-nowrap">{h}</th>)}
          </tr></thead>
          <tbody>{d.specs.map((s) => (
            <tr key={s.id} className="border-b border-border last:border-0">
              <td className="p-3 whitespace-nowrap">{s.icon} {s.ar}<div className="text-xs text-muted-foreground">{s.lessons} درساً</div></td>
              <td className="p-3">{s.enrolled}</td><td className="p-3">{s.started}</td><td className="p-3">{s.finished}</td>
              <td className="p-3 min-w-[120px]"><div className="flex items-center gap-2"><div className="h-1.5 flex-1 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary" style={{ width: `${s.completionRate}%` }} /></div><span className="text-xs">{s.completionRate}%</span></div></td>
              <td className="p-3">{s.lessonsCompleted}</td><td className="p-3">{s.examAttempts}</td><td className="p-3">{pct(s.examPassRate)}</td><td className="p-3">{pct(s.avgExamScore)}</td>
            </tr>))}</tbody>
        </table>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={box}>
          <h2 className="font-bold mb-1">الدروس الأصعب</h2>
          <p className="text-xs text-muted-foreground mb-3">مرتبة بنسبة الفشل في اختبار الدرس. الأرقام الصغيرة (محاولة أو اثنتان) لا تدل على صعوبة حقيقية.</p>
          {d.hardest.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد محاولات بعد.</p> : (
            <ul className="space-y-2">{d.hardest.map((h) => (
              <li key={h.id} className="rounded-xl border p-3 text-sm">
                <div className="flex items-center justify-between gap-2"><span className="font-medium">{h.title}</span><span className={`text-xs rounded-full px-2 py-0.5 ${h.failRate >= 50 ? "bg-rose-500/15 text-rose-300" : "bg-secondary"}`}>فشل {h.failRate}%</span></div>
                <div className="text-xs text-muted-foreground mt-1">{h.spec} · {h.attempts} محاولة · متوسط النتيجة {pct(h.avgScore)} · أنجزه {h.done} من {h.started}{h.avgMinutes !== null ? ` · ${h.avgMinutes} دقيقة في المتوسط` : ""}</div>
              </li>))}</ul>
          )}
        </section>
        <section className={box}>
          <h2 className="font-bold mb-1">الأنشطة الأكثر استخداماً</h2>
          <p className="text-xs text-muted-foreground mb-3">محاولات الاختبارات وتمارين المختبرات المسجّلة.</p>
          {d.activities.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد بيانات بعد.</p> : (
            <ul className="space-y-2">{d.activities.map((a) => (
              <li key={a.name} className="text-sm"><div className="flex justify-between gap-2"><span className="truncate">{a.name}</span><span className="text-muted-foreground">{a.count}</span></div>
                <div className="h-1.5 rounded-full bg-secondary mt-1 overflow-hidden"><div className="h-full bg-violet-400" style={{ width: `${(a.count / max) * 100}%` }} /></div></li>))}</ul>
          )}
        </section>
      </div>
      <p className="text-xs text-muted-foreground">آخر تحديث: {new Date(d.generatedAt).toLocaleString("ar")}. «التدريب العملي» يُسجَّل من المتصفح وهو غير موثّق، لذلك يُعرض كاستخدام فقط ولا يدخل في النقاط.</p>
    </AdminShell>
  );
}
