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
    <div className="satool-roadmap-page max-w-none mx-auto px-4 md:px-8 py-6 space-y-6" dir="rtl">
      <header className="relative isolate overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-[#071321] text-white p-6 md:p-9">
        <div className="absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(rgba(34,211,238,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(34,211,238,.07) 1px,transparent 1px)",backgroundSize:"34px 34px"}}/>
        <div className="relative z-10 grid lg:grid-cols-[1fr_280px] gap-8 items-center">
          <div><div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-bold tracking-widest text-cyan-200"><GraduationCap className="w-4 h-4"/> LEARNING PATH ARCHITECTURE</div><h1 className="text-3xl md:text-5xl font-black mt-5">خريطة التعلم <span className="text-cyan-300">/ Roadmap</span></h1><p className="mt-4 text-sm md:text-base text-slate-300 leading-8 max-w-2xl">ابنِ مهاراتك على مراحل مترابطة: افهم المفهوم، طبّقه في تدريب آمن، اختبر استيعابك، ثم انتقل إلى مستوى أعمق. كل تخصص يوضح لك ما ستتعلمه وكيف ستستخدمه.</p></div>
          <div className="rounded-2xl border border-cyan-300/20 bg-[#0d2032] p-5"><div className="text-xs tracking-widest text-cyan-200">YOUR LEARNING MAP</div><div className="grid grid-cols-3 gap-2 mt-4">
            <div className="rounded-xl bg-white/[.05] p-3"><div className="text-2xl font-black">{data ? data.specs.filter(s=>s.available).length : '—'}</div><div className="text-[10px] text-slate-400 mt-1">تخصص متاح</div></div>
            <div className="rounded-xl bg-white/[.05] p-3"><div className="text-2xl font-black">{data ? data.specs.reduce((n,s)=>n+s.lessons,0) : '—'}</div><div className="text-[10px] text-slate-400 mt-1">غرفة</div></div>
            <div className="rounded-xl bg-white/[.05] p-3"><div className="text-2xl font-black">{data ? data.specs.reduce((n,s)=>n+(s.practice?.total||0),0) : '—'}</div><div className="text-[10px] text-slate-400 mt-1">تدريب</div></div>
          </div><div className="mt-4 text-xs text-slate-400 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400"/>{user?'تقدمك مرتبط بحسابك':'سجّل الدخول لحفظ تقدمك'}</div></div>
        </div>
      </header>

      <details className="rounded-2xl border bg-card p-5 group">
        <summary className="cursor-pointer font-bold list-none flex items-center justify-between">كيف تستخدم خريطة التعلم، وسُلّم المستويات<span className="text-xs text-muted-foreground group-open:hidden">عرض</span><span className="text-xs text-muted-foreground hidden group-open:inline">إخفاء</span></summary>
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

      {!user && <div className="rounded-2xl border p-6 text-center"><Lock className="w-6 h-6 mx-auto mb-2 text-muted-foreground" /><p className="mb-3">سجّل الدخول لاستكشاف التخصصات وبناء خطتك.</p><Link href="/login" className="inline-block px-5 py-2 rounded-lg bg-primary text-primary-foreground">تسجيل الدخول</Link></div>}
      {err && <div className="text-sm text-rose-400">{err}</div>}
      {user && !data && !err && <div className="text-center text-muted-foreground py-10">جارٍ التحميل...</div>}

      {data && (
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-2xl border border-primary/40 bg-gradient-to-l from-primary/15 via-card to-card p-5">
            {resume && resume.next ? (
              <div className="flex flex-wrap items-center gap-4">
                <ProgressRing value={resume.lessons ? (resume.done / resume.lessons) * 100 : 0} size={72} stroke={7} label={resume.ar} />
                <div className="text-4xl">{resume.icon}</div>
                <div className="flex-1 min-w-[200px]">
                  <div className="text-xs text-primary font-medium">{resume.done > 0 ? "تابع من حيث توقفت" : "ابدأ رحلتك"}</div>
                  <div className="font-bold text-lg mt-0.5">{resume.ar}</div>
                  <div className="text-sm text-muted-foreground mt-0.5">الغرفة التالية: {resume.next.title} ({resume.next.minutes} دقيقة)</div>
                  <div className="mt-2 text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{resume.done}/{resume.lessons}</div>
                </div>
                <Link href={`/roadmap/${resume.next.trackId}/${resume.next.lessonId}`} className="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-3 font-bold"><PlayCircle className="w-5 h-5" />{resume.done > 0 ? "تابع" : "ابدأ"}</Link>
              </div>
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
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[220px]"><Search className="w-4 h-4 absolute top-3 right-3 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن تخصص..." className="w-full rounded-xl border bg-background pr-9 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary" /></div>
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-xl border bg-background px-3 py-2.5 text-sm">
              <option value="all">كل المستويات</option>{Object.entries(LEVEL_NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button type="button" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly((v) => !v)} className={`flex items-center gap-2 text-sm rounded-xl border px-3 py-2.5 ${favoritesOnly ? "border-amber-400/60 bg-amber-500/10 text-amber-400" : "hover:bg-secondary/40"}`}><Star className="w-4 h-4" />المفضلة ({favorites.length})</button>
            <label className="flex items-center gap-2 text-sm rounded-xl border px-3 py-2.5 cursor-pointer"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />المتاح فقط</label>
          </div>
          <div className="flex flex-wrap gap-2">
            {[{ id: "all", name: "الكل" }, ...data.categories.filter((c) => c.id !== "core")].map((c) => (
              <button key={c.id} onClick={() => setCat(c.id)} className={`rounded-full px-4 py-1.5 text-sm ${cat === c.id ? "bg-primary text-primary-foreground" : "border hover:bg-secondary/40"}`}>{c.name}</button>
            ))}
          </div>
          {shown.length === 0 && <div className="text-center text-muted-foreground py-10">لا توجد تخصصات تطابق بحثك.</div>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{shown.map((s) => <SpecTile key={s.id} s={s} inPlan={data.plan.includes(s.id)} favorite={favorites.includes(s.id)} onToggleFavorite={toggleFavorite} />)}</div>
        </>
      )}
    </div>
  );
}

function SpecTile({ s, inPlan, favorite, onToggleFavorite }: { s: SpecCard; inPlan: boolean; favorite: boolean; onToggleFavorite: (id: string) => void }) {
  return (
    <div className={`relative rounded-2xl border bg-card p-5 flex flex-col hover:border-primary transition ${s.maintenance ? "opacity-60" : ""}`}>
      <button type="button" aria-label={favorite ? "إزالة من المفضلة" : "إضافة إلى المفضلة"} aria-pressed={favorite} onClick={() => onToggleFavorite(s.id)} className="absolute left-4 top-4 z-10 rounded-full border bg-background/90 p-2 hover:bg-secondary/60">
        <Star className={`w-4 h-4 ${favorite ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`} />
      </button>
      <Link href={`/specialization/${s.id}`} className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3 pl-10">
          <div className="text-4xl">{s.icon}</div>
          <span className={`text-xs rounded-full border px-2.5 py-1 ${LEVEL_COLOR[s.level]}`}>{LEVEL_NAME[s.level]}</span>
        </div>
        <h3 className="mt-3 font-bold">{s.ar}</h3>
        <div className="text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{s.en}</div>
        <p className="mt-2 text-sm text-muted-foreground line-clamp-3">{s.desc}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
          <span className="rounded-full bg-secondary px-2.5 py-1">{s.lessons} غرفة</span>
          <span className="rounded-full bg-secondary px-2.5 py-1">{s.practice?.total || 0} تدريب عملي</span>
        </div>
        {s.lessons > 0 && <div className="mt-3"><div className="flex justify-between text-[11px] text-muted-foreground mb-1"><span>تقدمك</span><span>{s.done}/{s.lessons}</span></div><div className="h-1.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary" style={{width: (Math.round((s.done / s.lessons) * 100)) + "%"}} /></div></div>}
        <div className="mt-auto pt-4 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="w-3.5 h-3.5" />≈ {s.hours} ساعة</span>
          {inPlan ? <span className="inline-flex items-center gap-1 text-emerald-400"><CheckCircle2 className="w-4 h-4" />في خطتك</span>
            : s.maintenance ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-400 px-2.5 py-1"><Wrench className="w-3.5 h-3.5" />تحت الصيانة</span>
            : s.available ? <span className="inline-flex items-center gap-1 text-primary"><Sparkles className="w-4 h-4" />متاح الآن</span>
            : <span className="rounded-full bg-secondary px-2.5 py-1">المحتوى قيد التجهيز</span>}
        </div>
      </Link>
    </div>
  );
}
