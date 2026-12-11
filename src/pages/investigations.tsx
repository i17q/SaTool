// Catalogue of investigation cases. Shows metadata only; the room enforces access.
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Lock, ShieldCheck } from "lucide-react";
import { listCases, type CaseSummary } from "@/lib/investigation";
import { useAuth } from "@/lib/auth";

export default function InvestigationsPage() {
  const { user } = useAuth();
  const [cases, setCases] = useState<CaseSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    listCases().then((r) => setCases(r.cases)).catch(() => setError("تعذّر تحميل القضايا. حاول مرة أخرى."));
  }, [user?.username]);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 pb-16 text-slate-900">
      <header className="mx-3 md:mx-6 mt-4 rounded-[24px] border border-slate-800 bg-gradient-to-l from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-xl md:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/25 bg-blue-400/10 px-3 py-1 text-xs text-blue-100"><ShieldCheck className="h-4 w-4" /> تحقيقات رقمية · تدريب فقط</div>
        <h1 className="mt-4 text-3xl font-black md:text-4xl">القضايا</h1>
        <p className="mt-3 max-w-2xl leading-7 text-slate-200">افحص الأدلة، رتّب الأحداث، واربط الوقائع، ثم اكتب استنتاجك. كل شيء يُصحَّح على الخادم.</p>
      </header>

      <div className="mx-3 md:mx-6 mt-6">
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {!cases && !error && <p className="text-slate-500">جارٍ التحميل…</p>}
        {cases && !cases.length && <p className="text-slate-500">لا توجد قضايا منشورة بعد.</p>}
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cases?.map((c) => (
            <li key={c.id}>
              <Link href={`/investigations/${encodeURIComponent(c.id)}`} className="block h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5">{c.level}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5">{c.tier === "paid" ? "للمشتركين" : "مجانية"}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5">{c.pointsTotal} نقطة</span>
                  {c.locked && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-amber-900"><Lock className="h-3 w-3" /> مغلقة</span>}
                </div>
                <h2 className="mt-3 text-lg font-black">{c.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{c.summary}</p>
                {c.progress && <p className="mt-3 text-xs text-slate-500">الحالة: {c.progress.status === "completed" ? "مغلقة" : "قيد التحقيق"} · الدقة {c.progress.accuracy}%</p>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
