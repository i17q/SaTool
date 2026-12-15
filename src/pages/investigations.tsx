// Catalogue of investigation cases. Shows metadata only; the room enforces access.
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Lock, Search, ShieldCheck, Users, FileSearch, CircleCheck, Sparkles } from "lucide-react";
import { listCases, type CaseSummary } from "@/lib/investigation";
import { useAuth } from "@/lib/auth";

const LEVELS = ["سهل", "متوسط", "صعب", "خبير"];

const HOW = [
  { icon: Search, title: "اقرأ الملف", text: "تبدأ بقصة قصيرة وقائمة بالشخصيات المشتبه بهم." },
  { icon: FileSearch, title: "اجمع الأدلة", text: "افتح السجلات والشهادات واحداً تلو الآخر، فكل دليل يكشف شيئاً جديداً." },
  { icon: Users, title: "رتّب الأحداث", text: "ضع الجدول الزمني بالترتيب الصحيح، وانتبه للتناقضات بين الأقوال." },
  { icon: CircleCheck, title: "اكتب استنتاجك", text: "اختر الفاعل والدافع والطريقة، ثم يصحح الخادم إجابتك." },
];

export default function InvestigationsPage() {
  const { user } = useAuth();
  const [cases, setCases] = useState<CaseSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    listCases().then((r) => setCases(r.cases)).catch(() => setError("تعذّر تحميل القضايا. حاول مرة أخرى."));
  }, [user?.username]);

  const firstFree = cases?.find((c) => c.tier !== "paid");

  return (
    <div dir="rtl" className="mx-auto w-full max-w-6xl space-y-10 px-4 pb-16 pt-6 md:px-6">
      <header className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 md:p-10">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(hsl(var(--primary)/.08)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--primary)/.08)_1px,transparent_1px)] [background-size:32px_32px]" aria-hidden="true" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary"><ShieldCheck className="h-4 w-4" aria-hidden="true" />تحقيقات رقمية · للتدريب فقط</span>
          <h1 className="mt-4 text-3xl font-black md:text-4xl">القضايا</h1>
          <p className="mt-3 max-w-2xl leading-7 text-muted-foreground">افحص الأدلة، رتّب الأحداث، واربط الوقائع، ثم اكتب استنتاجك. كل إجابة تُصحَّح على الخادم.</p>
          {firstFree && (
            <Link href={`/investigations/${encodeURIComponent(firstFree.id)}`} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
              <Sparkles className="h-4 w-4" aria-hidden="true" />ابدأ بقضية مجانية
            </Link>
          )}
        </div>
      </header>

      <section aria-labelledby="how-title" className="space-y-4">
        <h2 id="how-title" className="text-xl font-bold">كيف تعمل القضايا؟</h2>
        <ol className="grid gap-3 md:grid-cols-4">
          {HOW.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><s.icon className="h-4 w-4" aria-hidden="true" /></span>
                <span className="text-xs text-muted-foreground" dir="ltr">{i + 1}</span>
              </div>
              <h3 className="mt-3 font-bold">{s.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-bold">المستويات الأربعة</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">سهل ← متوسط ← صعب ← خبير. كلما ارتفع المستوى زاد عدد الشخصيات وتعقّدت الأدلة وتضاعف الفخ المضلل.</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <h3 className="font-bold">المجاني والمدفوع</h3>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">القضايا المجانية متاحة للجميع. المدفوعة تفتح لمن يملك الاشتراك، ولا يظهر محتواها قبل ذلك.</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="cases-title" className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <h2 id="cases-title" className="text-xl font-bold">كل القضايا</h2>
          {cases && <span className="text-sm text-muted-foreground">{cases.length} قضية</span>}
        </div>
        {error && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
        {!cases && !error && <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>}
        {cases && !cases.length && <p className="text-sm text-muted-foreground">لا توجد قضايا منشورة بعد.</p>}
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cases?.map((c) => {
            const paid = c.tier === "paid";
            return (
              <li key={c.id}>
                <Link href={`/investigations/${encodeURIComponent(c.id)}`} className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-primary">{c.level}</span>
                    <span className={`rounded-full px-2.5 py-0.5 ${paid ? "bg-amber-500/15 text-amber-300" : "bg-emerald-500/15 text-emerald-300"}`}>{paid ? "للمشتركين" : "مجانية"}</span>
                    {c.locked && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-muted-foreground"><Lock className="h-3 w-3" aria-hidden="true" />مغلقة</span>}
                  </div>
                  <h3 className="mt-4 text-lg font-black group-hover:text-primary">{c.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{c.summary}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <span>{c.pointsTotal} نقطة</span>
                    {c.progress
                      ? <span>{c.progress.status === "completed" ? "مكتملة" : "قيد التحقيق"} · الدقة {c.progress.accuracy}%</span>
                      : <span className="text-primary">ابدأ التحقيق</span>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
