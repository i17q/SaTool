import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Award, CheckCircle2, Clock, Flame, GraduationCap, Lock, PlayCircle, Rocket, Search, Sparkles, Star, Trophy, Wrench } from "lucide-react";
import ProgressRing from "@/components/learn/ProgressRing";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { LEVEL_COLOR, LEVEL_NAME, type ProfileData, type SpecCard, type SpecList } from "@/lib/learn";

const norm = (s: string) => s.toLowerCase().trim();

export default function RoadmapPage() {
  const { user } = useAuth();
  const [data, setData] = useState<SpecList | null>(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [level, setLevel] = useState("all");
  const [only, setOnly] = useState(false);
  const [me, setMe] = useState<ProfileData | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const value = JSON.parse(localStorage.getItem("satool:roadmap:favorites") || "[]");
      return Array.isArray(value) ? value.filter((x) => typeof x === "string") : [];
    } catch { return []; }
  });
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  useEffect(() => {
    try { localStorage.setItem("satool:roadmap:favorites", JSON.stringify(favorites)); } catch {}
  }, [favorites]);
  const toggleFavorite = (id: string) => setFavorites((prev) =>
    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
  );

  useEffect(() => {
    if (!user) { setData(null); return; }
    api<SpecList>("GET", "/api/learn/specs").then(setData).catch((e) => setErr(errorMessage(e)));
    api<ProfileData>("GET", "/api/profile/summary").then(setMe).catch(() => {});
  }, [user?.id]);

  const core = data?.specs.find((s) => s.id === data.core);
  const mine = useMemo(() => (data ? data.specs.filter((s) => data.plan.includes(s.id)) : []), [data]);
  // where to continue: a started specialization first, otherwise the first one in the plan that has a lesson left
  const resume = useMemo(() => {
    if (!data) return null;
    const mineAll = data.specs.filter((s) => s.id === data.core || data.plan.includes(s.id)).filter((s) => s.next && s.available);
    return mineAll.find((s) => s.done > 0 && s.done < s.lessons) || mineAll[0] || null;
  }, [data]);
  const shown = useMemo(() => (data?.specs || []).filter((s) => s.id !== data?.core
    && (cat === "all" || s.cat === cat) && (level === "all" || s.level === level || s.levels?.includes(level as SpecCard["level"])) && (!only || s.available)
    && (!q || norm(`${s.ar} ${s.en} ${s.desc}`).includes(norm(q)))
    && (!favoritesOnly || favorites.includes(s.id))), [data, q, cat, level, only, favoritesOnly, favorites]);

  return (
    <div className="satool-roadmap-page mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8" dir="rtl">
      <header className="roadmap-hero relative isolate overflow-hidden rounded-3xl border border-primary/25 bg-gradient-to-br from-[#071321] via-[#0a1c2e] to-[#07111d] text-white p-6 md:p-10">
        <div aria-hidden className="absolute inset-0 opacity-[.22]" style={{ backgroundImage: "linear-gradient(rgba(34,211,238,.10) 1px,transparent 1px),linear-gradient(90deg,rgba(34,211,238,.10) 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
        <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/40/25 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-200"><GraduationCap className="h-4 w-4" aria-hidden /> خريطة التعلم</div>
            <h1 className="mt-4 text-3xl font-black leading-tight md:text-5xl">ابنِ مهارتك خطوة خطوة</h1>
            <p className="mt-4 text-base leading-8 text-slate-300">مسارات مترابطة: تفهم المفهوم، تطبّقه في تدريب آمن، ثم تختبر نفسك قبل الانتقال. اختر تخصصاً، وتابع من حيث توقفت.</p>
          </div>
          <dl className="grid w-full grid-cols-3 gap-3 lg:w-auto lg:min-w-[380px]">
            {[
              [data ? data.specs.filter((s) => s.available).length : "—", "تخصص متاح"],
              [data ? data.specs.reduce((n, s) => n + s.lessons, 0) : "—", "غرفة تعلم"],
              [data ? data.specs.reduce((n, s) => n + (s.practice?.total || 0), 0) : "—", "تدريب عملي"],
            ].map(([v, l]) => (
              <div key={String(l)} className="rounded-2xl border border-white/10 bg-white/[.06] p-4 text-center">
                <dt className="order-2 mt-1 text-xs text-slate-400">{l}</dt>
                <dd className="order-1 text-2xl font-black tabular-nums md:text-3xl">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="relative z-10 mt-6 flex items-center gap-2 text-xs text-slate-400"><span aria-hidden className={`h-2 w-2 rounded-full ${user ? "bg-emerald-400" : "bg-slate-500"}`} />{user ? "تقدمك محفوظ على حسابك" : "سجّل الدخول لحفظ تقدمك"}</p>
      </header>

      <details className="rounded-2xl border border-border bg-card p-5 text-foreground group">
        <summary className="cursor-pointer font-bold list-none flex items-center justify-between text-foreground">كيف تستخدم خريطة التعلم، وسُلّم المستويات<span className="text-xs text-muted-foreground group-open:hidden">عرض</span><span className="text-xs text-muted-foreground hidden group-open:inline">إخفاء</span></summary>
        <div className="mt-5 space-y-6">
        <section className="space-y-4">
        <div><h2 className="font-bold text-lg">كيف تستخدم خريطة التعلم؟</h2><p className="text-sm text-muted-foreground mt-1 leading-7">الخريطة ليست قائمة دورات فقط؛ هي خطة متدرجة تربط المعرفة بالتطبيق والقياس. اختر تخصصاً يناسب هدفك، ثم اتبع ترتيب الوحدات حتى لا تبني مهارة متقدمة على أساس غير مكتمل.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["١. افهم المسار","اقرأ وصف التخصص وأهدافه ومتطلباته السابقة، وحدد المهارات التي ستخرج بها."],
            ["٢. تعلّم بالتسلسل","ابدأ بالوحدة الأولى، اقرأ الشرح والمصطلحات والأمثلة، وسجّل النقاط التي تحتاج مراجعة."],
            ["٣. طبّق بنفسك","نفّذ النشاط أو المختبر داخل البيئة التعليمية، واكتب ما فعلته ولماذا اخترت هذا الحل."],
            ["٤. قِس تقدمك","أكمل اختبار الدرس وتحدي الوحدة، ثم راجع الإجابات والتفسيرات قبل الانتقال."]
          ].map(([title,body])=><div key={title} className="rounded-xl border bg-background p-4"><h3 className="font-semibold text-sm">{title}</h3><p className="text-xs leading-6 text-muted-foreground mt-2">{body}</p></div>)}
        </div>
        <p className="text-xs text-muted-foreground">نصيحة: خصص جلسة قصيرة للفهم، وجلسة للتطبيق، ثم ارجع إلى ملخص الدرس قبل الاختبار. لا تنتقل لمجرد إنهاء الصفحة؛ انتقل عندما تستطيع شرح الفكرة وتطبيقها.</p>
      </section>

        <section className="space-y-3">
        <div><h2 className="font-bold text-lg">سُلّم مستويات التعلم</h2><p className="text-sm text-muted-foreground mt-1">تدرّج من فهم المفاهيم إلى تنفيذ مشروع احترافي موثق. المستوى يصف عمق المهارة المطلوبة، وليس مجرد عدد الدروس.</p></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {Object.entries(LEVEL_NAME).map(([id, name], i) => (
            <div key={id} className={`rounded-xl border p-3 ${LEVEL_COLOR[id as keyof typeof LEVEL_COLOR]}`}>
              <div className="text-[10px] opacity-75">المرحلة {i + 1}</div>
              <div className="font-bold text-sm mt-1">{name}</div>
              <div className="text-[11px] text-muted-foreground mt-1 leading-5">{(["بناء الأساس", "تطبيق المهارات", "حل مسائل مركبة", "تحليل مستقل", "تخصص عميق", "مشروع احترافي متكامل"])[i]}</div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">يُفتح التقدم حسب ترتيب الدروس واختبارات الوحدات والاختبار النهائي، وليس بتغيير المستوى من المتصفح.</p>
      </section>

        </div>
      </details>

      {!user && <div className="rounded-2xl border border-border bg-card p-6 text-center text-foreground"><Lock className="w-6 h-6 mx-auto mb-2 text-muted-foreground" aria-hidden /><p className="mb-3 text-slate-800">سجّل الدخول لاستكشاف التخصصات وبناء خطتك.</p><Link href="/login" className="inline-block rounded-lg bg-emerald-400 px-5 py-2 font-bold text-slate-950">تسجيل الدخول</Link></div>}
      {err && <div className="text-sm text-rose-400">{err}</div>}
      {user && !data && !err && <div className="text-center text-muted-foreground py-10">جارٍ التحميل...</div>}

      {data && (
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 lg:self-start flex flex-col gap-5 rounded-3xl border border-primary/40 bg-card p-5 text-foreground md:flex-row md:items-center md:p-6">
            {resume && resume.next ? (
              <>
                <ProgressRing value={resume.lessons ? (resume.done / resume.lessons) * 100 : 0} size={80} stroke={7} label={resume.ar} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-primary">{resume.done > 0 ? "تابع من حيث توقفت" : "ابدأ رحلتك"}</div>
                  <div className="mt-1 flex items-center gap-2 text-lg font-bold text-foreground"><span aria-hidden>{resume.icon}</span>{resume.ar}</div>
                  <div className="mt-1 text-sm text-foreground/80">الغرفة التالية: {resume.next.title} <span className="text-muted-foreground">({resume.next.minutes} دقيقة)</span></div>
                  <div className="mt-2 text-xs tabular-nums text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{resume.done} / {resume.lessons}</div>
                </div>
                <Link href={`/roadmap/${resume.next.trackId}/${resume.next.lessonId}`} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground md:w-auto"><PlayCircle className="h-5 w-5" aria-hidden />{resume.done > 0 ? "تابع" : "ابدأ"}</Link>
              </>
            ) : <p className="text-sm text-muted-foreground">أكملت كل الدروس المتاحة في خطتك. اختر تخصصاً جديداً من الأسفل.</p>}
          </div>
          <div className="grid grid-cols-3 lg:grid-cols-2 gap-3">
            {[[Star, me ? `المستوى ${me.level.level}` : "...", me ? `${me.level.pct}% للتالي` : ""], [Award, me ? `${me.stats.points}` : "...", "نقطة"], [Flame, me ? `${me.streak?.current ?? 0} ${(me.streak?.current ?? 0) === 1 ? "يوم" : "أيام"}` : "...", me ? `سلسلة التعلم (الأفضل ${me.streak?.best ?? 0})` : ""], [Trophy, me ? `#${me.rank}` : "...", me ? `ترتيبك من ${me.members}` : ""], [CheckCircle2, me ? `${me.stats.lessons}` : "...", "درس مكتمل"], [GraduationCap, me ? `${me.stats.certificates}` : "...", "شهادة"]].map(([I, v, l]: any, i) => (
              <div key={i} className="rounded-2xl border bg-card p-3 text-center"><I className="w-4 h-4 mx-auto text-primary" /><div className="font-bold mt-1">{v}</div><div className="text-[11px] text-muted-foreground">{l}</div></div>
            ))}
          </div>
        </section>
      )}

      {me && me.badges.length > 0 && (
        <section className="rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-sm">شاراتي</h2><span className="text-xs text-muted-foreground">{me.badges.filter((b) => b.on).length} من {me.badges.length}</span></div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {me.badges.map((b) => (
              <div key={b.id} title={b.name} className={`shrink-0 w-24 rounded-xl border p-2 text-center ${b.on ? "border-amber-400/40 bg-amber-500/10" : "opacity-45 grayscale"}`}>
                <div className="text-2xl">{b.icon}</div><div className="text-[11px] leading-4 mt-1 line-clamp-2">{b.name}</div>
              </div>
            ))}
          </div>
        </section>
      )}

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
                <ProgressRing value={s.lessons ? (s.done / s.lessons) * 100 : 0} size={48} stroke={5} label={s.ar} />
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
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative min-w-0 flex-1"><Search className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن تخصص..." aria-label="ابحث عن تخصص" className="w-full rounded-xl border bg-background py-2.5 pl-3 pr-9 text-sm outline-none focus:ring-2 focus:ring-primary" /></div>
            <div className="flex flex-wrap items-center gap-2 self-start">
              <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="المستوى" className="rounded-xl border bg-background px-3 py-2.5 text-sm">
                <option value="all">كل المستويات</option>{Object.entries(LEVEL_NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button type="button" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly((v) => !v)} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${favoritesOnly ? "border-amber-400/60 bg-amber-500/10 text-amber-400" : "hover:bg-secondary/40"}`}><Star className="h-4 w-4" aria-hidden />المفضلة ({favorites.length})</button>
              <label className="flex h-10 shrink-0 cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-xl border px-3 text-sm"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />المتاح فقط</label>
            </div>
          </div>
          <div role="group" aria-label="التصنيفات" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {[{ id: "all", name: "الكل" }, ...data.categories.filter((c) => c.id !== "core")].map((c) => (
              <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)} className={`shrink-0 rounded-full px-4 py-1.5 text-sm ${cat === c.id ? "bg-primary text-primary-foreground" : "border hover:bg-secondary/40"}`}>{c.name}</button>
            ))}
          </div>
          {shown.length === 0 && <div className="text-center text-muted-foreground py-10">لا توجد تخصصات تطابق بحثك.</div>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{shown.map((s) => <SpecTile key={s.id} s={s} inPlan={data.plan.includes(s.id)} planFull={mine.length >= data.max} favorite={favorites.includes(s.id)} onToggleFavorite={toggleFavorite} />)}</div>
        </>
      )}
    </div>
  );
}

function SpecTile({ s, inPlan, planFull, favorite, onToggleFavorite }: { s: SpecCard; inPlan: boolean; planFull: boolean; favorite: boolean; onToggleFavorite: (id: string) => void }) {
  const pct = s.lessons ? Math.round((s.done / s.lessons) * 100) : 0;
  const status = inPlan
    ? { label: "في خطتك", cls: "text-emerald-700", icon: <CheckCircle2 className="h-4 w-4" aria-hidden /> }
    : s.maintenance
      ? { label: "تحت الصيانة", cls: "text-amber-700", icon: <Wrench className="h-4 w-4" aria-hidden /> }
      : s.available && planFull
        ? { label: "حد باقتك ممتلئ · رقِّ الباقة", cls: "text-amber-700", icon: <Lock className="h-4 w-4" aria-hidden /> }
        : s.available
          ? { label: "متاح الآن", cls: "text-cyan-700", icon: <Sparkles className="h-4 w-4" aria-hidden /> }
        : { label: "قيد التجهيز", cls: "text-muted-foreground", icon: <Lock className="h-4 w-4" aria-hidden /> };
  return (
    <article className={`group relative flex flex-col rounded-2xl border border-border bg-card p-5 text-foreground transition hover:border-cyan-500 hover:shadow-lg hover:shadow-cyan-500/10 ${s.maintenance ? "opacity-70" : ""}`}>
      <button type="button" aria-label={favorite ? `إزالة ${s.ar} من المفضلة` : `إضافة ${s.ar} إلى المفضلة`} aria-pressed={favorite} onClick={() => onToggleFavorite(s.id)} className="absolute bottom-4 left-4 z-10 rounded-full border border-border bg-card p-2 hover:bg-muted">
        <Star className={`h-4 w-4 ${favorite ? "fill-amber-400 text-amber-500" : "text-muted-foreground"}`} aria-hidden />
      </button>
      <Link href={`/specialization/${s.id}`} className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3">
          <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-2xl">{s.icon}</span>
          <span className={`rounded-full border px-2.5 py-1 text-xs ${LEVEL_COLOR[s.level]}`}>{LEVEL_NAME[s.level]}</span>
        </div>
        <h3 className="mt-4 text-base font-bold text-foreground">{s.ar}</h3>
        <div className="text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{s.en}</div>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{s.desc}</p>
        {s.lessons > 0 && (
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs text-slate-600"><span>تقدمك</span><span className="tabular-nums">{s.done} / {s.lessons}</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`تقدم ${s.ar}`}><div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-slate-600">
          <span className="rounded-full bg-muted px-2.5 py-1">{s.lessons} غرفة</span>
          <span className="rounded-full bg-muted px-2.5 py-1">{s.practice?.total || 0} تدريب عملي</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1"><Clock className="h-3 w-3" aria-hidden />≈ {s.hours} ساعة</span>
        </div>
        <div className={`mt-auto flex items-center gap-1.5 pt-4 pl-12 text-xs font-semibold ${status.cls}`}>{status.icon}{status.label}</div>
      </Link>
    </article>
  );
}
