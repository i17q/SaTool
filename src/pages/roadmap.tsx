import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, Clock, Lock, Rocket, Search, Sparkles, Wrench } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { LEVEL_COLOR, LEVEL_NAME, type SpecCard, type SpecList } from "@/lib/learn";

const norm = (s: string) => s.toLowerCase().trim();

export default function RoadmapPage() {
  const { user } = useAuth();
  const [data, setData] = useState<SpecList | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [level, setLevel] = useState("all");
  const [only, setOnly] = useState(false);

  useEffect(() => {
    if (!user) { setData(null); return; }
    api<SpecList>("GET", "/api/learn/specs").then(setData).catch((e) => setErr(errorMessage(e)));
  }, [user]);

  const core = data?.specs.find((s) => s.id === data.core);
  const mine = useMemo(() => (data ? data.specs.filter((s) => data.plan.includes(s.id)) : []), [data]);
  const shown = useMemo(() => (data?.specs || []).filter((s) => s.id !== data?.core
    && (cat === "all" || s.cat === cat) && (level === "all" || s.level === level) && (!only || s.available)
    && (!q || norm(`${s.ar} ${s.en} ${s.desc}`).includes(norm(q)))), [data, q, cat, level, only]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6" dir="rtl">
      <header className="rounded-3xl border bg-gradient-to-br from-primary/20 via-card to-card p-6">
        <div className="flex items-center gap-3"><Rocket className="w-7 h-7 text-primary" /><h1 className="text-2xl font-bold">خريطة التعلم</h1></div>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
          مسارك يبدأ ببايثون كأساس لكل المستخدمين، ثم تختار تخصصين إضافيين من القائمة. التخصصات المعلّمة «تحت الصيانة» مغلقة مؤقتاً، وتُفتح فور اكتمال محتواها واعتماده.
        </p>
      </header>

      {!user && <div className="rounded-2xl border p-6 text-center"><Lock className="w-6 h-6 mx-auto mb-2 text-muted-foreground" /><p className="mb-3">سجّل الدخول لاستكشاف التخصصات وبناء خطتك.</p><Link href="/login" className="inline-block px-5 py-2 rounded-lg bg-primary text-primary-foreground">تسجيل الدخول</Link></div>}
      {err && <div className="text-sm text-rose-400">{err}</div>}
      {user && !data && !err && <div className="text-center text-muted-foreground py-10">جارٍ التحميل...</div>}

      {data && core && (
        <section className="rounded-2xl border border-primary/40 bg-card p-5 flex flex-wrap items-center gap-4">
          <div className="text-4xl">{core.icon}</div>
          <div className="flex-1 min-w-[220px]">
            <div className="flex items-center gap-2"><h2 className="text-lg font-bold">{core.ar}</h2><span className="text-xs rounded-full bg-primary/15 text-primary px-2 py-0.5">أساسي إلزامي</span></div>
            <p className="text-sm text-muted-foreground mt-1">{core.desc}</p>
          </div>
          <Link href="/python-lab" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">مختبر بايثون</Link>
          <Link href={`/specialization/${core.id}`} className="px-4 py-2 rounded-lg border hover:bg-secondary/40 text-sm">التفاصيل</Link>
          {!core.available && <p className="w-full text-xs text-amber-400">دروس بايثون الكاملة قيد التجهيز. مختبر بايثون متاح الآن للتدريب على الأساسيات.</p>}
        </section>
      )}

      {data && (
        <section className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between"><h2 className="font-bold">خطتي</h2><span className="text-xs text-muted-foreground">{mine.length} من {data.max} تخصصات إضافية</span></div>
          {mine.length === 0 ? <p className="text-sm text-muted-foreground mt-2">لم تختر تخصصات إضافية بعد. افتح أي تخصص «متاح» واضغط «أضف إلى خطتي».</p> : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">{mine.map((s) => (
              <Link key={s.id} href={`/specialization/${s.id}`} className="rounded-xl border p-3 flex items-center gap-3 hover:border-primary">
                <span className="text-2xl">{s.icon}</span>
                <div className="flex-1 min-w-0"><div className="font-medium truncate">{s.ar}</div>
                  <div className="h-1.5 rounded-full bg-secondary mt-1.5 overflow-hidden"><div className="h-full bg-primary" style={{ width: `${s.lessons ? (s.done / s.lessons) * 100 : 0}%` }} /></div></div>
                <span className="text-xs text-muted-foreground">{s.done}/{s.lessons}</span>
              </Link>))}</div>
          )}
        </section>
      )}

      {data && (
        <>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[220px]"><Search className="w-4 h-4 absolute top-3 right-3 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن تخصص..." className="w-full rounded-xl border bg-background pr-9 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary" /></div>
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-xl border bg-background px-3 py-2.5 text-sm">
              <option value="all">كل المستويات</option>{Object.entries(LEVEL_NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm rounded-xl border px-3 py-2.5 cursor-pointer"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />المتاح فقط</label>
          </div>
          <div className="flex flex-wrap gap-2">
            {[{ id: "all", name: "الكل" }, ...data.categories.filter((c) => c.id !== "core")].map((c) => (
              <button key={c.id} onClick={() => setCat(c.id)} className={`rounded-full px-4 py-1.5 text-sm ${cat === c.id ? "bg-primary text-primary-foreground" : "border hover:bg-secondary/40"}`}>{c.name}</button>
            ))}
          </div>
          {shown.length === 0 && <div className="text-center text-muted-foreground py-10">لا توجد تخصصات تطابق بحثك.</div>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{shown.map((s) => <SpecTile key={s.id} s={s} inPlan={data.plan.includes(s.id)} />)}</div>
        </>
      )}
    </div>
  );
}

function SpecTile({ s, inPlan }: { s: SpecCard; inPlan: boolean }) {
  return (
    <Link href={`/specialization/${s.id}`} className={`rounded-2xl border bg-card p-5 flex flex-col hover:border-primary transition ${s.maintenance ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="text-4xl">{s.icon}</div>
        <span className={`text-xs rounded-full border px-2.5 py-1 ${LEVEL_COLOR[s.level]}`}>{LEVEL_NAME[s.level]}</span>
      </div>
      <h3 className="mt-3 font-bold">{s.ar}</h3>
      <div className="text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{s.en}</div>
      <p className="mt-2 text-sm text-muted-foreground line-clamp-3">{s.desc}</p>
      <div className="mt-auto pt-4 flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="w-3.5 h-3.5" />≈ {s.hours} ساعة</span>
        {inPlan ? <span className="inline-flex items-center gap-1 text-emerald-400"><CheckCircle2 className="w-4 h-4" />في خطتك</span>
          : s.maintenance ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-400 px-2.5 py-1"><Wrench className="w-3.5 h-3.5" />تحت الصيانة</span>
          : s.available ? <span className="inline-flex items-center gap-1 text-primary"><Sparkles className="w-4 h-4" />متاح الآن</span>
          : <span className="rounded-full bg-secondary px-2.5 py-1">المحتوى قيد التجهيز</span>}
      </div>
    </Link>
  );
}
