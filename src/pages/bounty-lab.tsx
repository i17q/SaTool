import { useEffect, useMemo, useState } from "react";
import { Search, LockKeyhole, FileText, Play, X, CheckCircle2, Clock3, Target, BookOpen, ClipboardCheck, ChevronLeft, Award, AlertTriangle, RotateCcw } from "lucide-react";
import { Link } from "wouter";
import { createPortal } from "react-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Mission = { title: string; brief: string; objective: string; hint: string; learningGuide?: string[]; selfCheck?: string[]; deliverable?: string };
type TargetItem = {
  id: string; name: string; ar: string; category: string; industry: string;
  level: "مبتدئ" | "متوسط" | "متقدم"; duration: string; tags: string[];
  description: string; scope: string[]; learning: string[]; missions: Mission[];
};


const learningLinks = [
  {name:"PortSwigger Web Security Academy",kind:"مختبرات تفاعلية مجانية",url:"https://portswigger.net/web-security",desc:"مسارات عملية لفهم أمن تطبيقات الويب ضمن مختبرات مخصصة للتعلم."},
  {name:"OWASP Juice Shop",kind:"تطبيق تدريبي",url:"https://owasp.org/www-project-juice-shop/",desc:"تطبيق تعليمي متعمد الضعف لتعلّم مفاهيم أمن التطبيقات."},
  {name:"OWASP WebGoat",kind:"دروس تطبيقية",url:"https://owasp.org/www-project-webgoat/",desc:"دروس موجهة لفهم أخطاء أمن تطبيقات الويب وطرق معالجتها."},
  {name:"OWASP Web Security Testing Guide",kind:"دليل مرجعي",url:"https://owasp.org/www-project-web-security-testing-guide/",desc:"مرجع منهجي لتخطيط مراجعات أمن تطبيقات الويب وتوثيقها."},
  {name:"OWASP Application Security Verification Standard",kind:"معايير تحقق",url:"https://owasp.org/www-project-application-security-verification-standard/",desc:"قائمة ضوابط تساعد فرق التطوير على بناء تطبيقات أكثر أماناً."},
  {name:"MITRE CWE",kind:"مرجع تصنيف",url:"https://cwe.mitre.org/",desc:"قاموس لأنواع الضعف البرمجي الشائعة وأسبابها وطرق الحد منها."}
];

const levels = ["الكل","مبتدئ","متوسط","متقدم"];

const LEVEL_TONE: Record<string,string> = { "مبتدئ":"#3ddc97", "متوسط":"#6ab7ff", "متقدم":"#ff7a59" };
const hueOf = (id:string) => { let h=0; for (const ch of id) h=(h*31+ch.charCodeAt(0))>>>0; return h%360; };
const monogram = (name:string) => name.trim().slice(0,2).toUpperCase();
const BL_CSS = `
.bl-root { background:#07090c; }
.bl-grid { background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px); background-size:48px 48px; -webkit-mask-image:radial-gradient(ellipse at top right,#000 20%,transparent 72%); mask-image:radial-gradient(ellipse at top right,#000 20%,transparent 72%); }
.bl-stripes { background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 2px,transparent 2px 14px); }
.bl-input { background:#07090c !important; border:1px solid #1d242e; color:#e8edf3 !important; outline:none; }
.bl-input::placeholder { color:#5d6875 !important; opacity:1; }
.bl-input:focus { border-color:#ffc93c; box-shadow:0 0 0 3px rgba(255,201,60,.15); }
.bl-card { transition:border-color .2s ease, transform .2s ease; }
.bl-card:hover { border-color:rgba(255,201,60,.35); }
button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, summary:focus-visible { outline:2px solid #ffc93c; outline-offset:2px; }
@media (prefers-reduced-motion: reduce) { .bl-root * { transition:none !important; animation:none !important; } }
`;

export default function BountyLabPage() {
  const { user } = useAuth();
  const [targets,setTargets] = useState<TargetItem[]>([]);
  const [targetsLoading,setTargetsLoading] = useState(true);
  const categories = useMemo(() => ["الكل", ...Array.from(new Set(targets.map(t => t.category)))], [targets]);
  useEffect(() => {
    let alive = true;
    api<{scenarios:TargetItem[]}>("GET", "/api/bounty-lab/scenarios")
      .then((result) => { if (alive) setTargets(Array.isArray(result.scenarios) ? result.scenarios : []); })
      .catch(() => { if (alive) setTargets([]); })
      .finally(() => { if (alive) setTargetsLoading(false); });
    return () => { alive = false; };
  }, [user?.id]);

  const [hasPremium,setHasPremium] = useState(false);
  const [planLoading,setPlanLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    if (!user) { setHasPremium(false); setPlanLoading(false); return; }
    setPlanLoading(true);
    api<{plan:string;expiresAt:string|null}>("GET", "/api/plans/me").then((p) => { if (alive) setHasPremium(["basic","pro","elite"].includes(p.plan)); }).catch(() => { if (alive) setHasPremium(false); }).finally(() => { if (alive) setPlanLoading(false); });
    return () => { alive = false; };
  }, [user?.id]);
  const isFreeScenario = (t:TargetItem) => targets.slice(0,3).some((x) => x.id === t.id);
  const canOpenScenario = (t:TargetItem) => isFreeScenario(t) || hasPremium;
  const [query,setQuery] = useState("");
  const [level,setLevel] = useState("الكل");
  const [category,setCategory] = useState("الكل");
  const [selected,setSelected] = useState<TargetItem|null>(null);
  const [tab,setTab] = useState<"overview"|"missions"|"report">("overview");
  const [completed,setCompleted] = useState<Record<string,boolean>>(() => { try { return JSON.parse(localStorage.getItem("satool:bounty-lab:completed") || "{}"); } catch { return {}; } });
  const [missionAnswers,setMissionAnswers] = useState<Record<string,string>>(() => { try { return JSON.parse(localStorage.getItem("satool:bounty-lab:answers") || "{}"); } catch { return {}; } });
  useEffect(() => { try { localStorage.setItem("satool:bounty-lab:completed", JSON.stringify(completed)); } catch { /* Storage may be unavailable; keep the session usable. */ } }, [completed]);
  useEffect(() => { try { localStorage.setItem("satool:bounty-lab:answers", JSON.stringify(missionAnswers)); } catch { /* Storage may be unavailable; keep the session usable. */ } }, [missionAnswers]);
  const [reportTitle,setReportTitle] = useState("");
  const [severity,setSeverity] = useState("متوسط");
  const [summary,setSummary] = useState("");
  const [impact,setImpact] = useState("");
  const [evidence,setEvidence] = useState("");
  const [fix,setFix] = useState("");
  const [submitted,setSubmitted] = useState(false);
  const [copied,setCopied] = useState(false);
  const [reportDrafts,setReportDrafts] = useState<Record<string,any>>(() => { try { return JSON.parse(localStorage.getItem("satool:bounty-lab:reports") || "{}"); } catch { return {}; } });
  const [reviewChecks,setReviewChecks] = useState<Record<string,boolean[]>>(() => { try { return JSON.parse(localStorage.getItem("satool:bounty-lab:review") || "{}"); } catch { return {}; } });
  const [progressReady,setProgressReady] = useState(false);
  useEffect(() => { try { localStorage.setItem("satool:bounty-lab:reports", JSON.stringify(reportDrafts)); } catch {} }, [reportDrafts]);
  useEffect(() => { try { localStorage.setItem("satool:bounty-lab:review", JSON.stringify(reviewChecks)); } catch {} }, [reviewChecks]);

  // Signed-in learners keep the same Bounty Lab progress across devices; guests retain local-only progress.
  useEffect(() => {
    let alive = true;
    if (!user) { setProgressReady(true); return () => { alive = false; }; }
    setProgressReady(false);
    api<{ progress?: { completed?: Record<string,boolean>; missionAnswers?: Record<string,string>; reportDrafts?: Record<string,any>; reviewChecks?: Record<string,boolean[]> } }>("GET", "/api/bounty-lab/progress")
      .then(({ progress }) => {
        if (!alive || !progress || !Object.keys(progress).length) return;
        setCompleted(progress.completed || {});
        setMissionAnswers(progress.missionAnswers || {});
        setReportDrafts(progress.reportDrafts || {});
        setReviewChecks(progress.reviewChecks || {});
      })
      .catch(() => { /* Local progress remains available if the network is unavailable. */ })
      .finally(() => { if (alive) setProgressReady(true); });
    return () => { alive = false; };
  }, [user?.id]);

  useEffect(() => {
    if (!user || !progressReady) return;
    const timer = window.setTimeout(() => {
      api("PUT", "/api/bounty-lab/progress", { progress: { completed, missionAnswers, reportDrafts, reviewChecks } }).catch(() => {
        /* The browser copy remains saved if account sync is temporarily unavailable. */
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [user?.id, progressReady, completed, missionAnswers, reportDrafts, reviewChecks]);
  const exportProgress = () => {
    const payload = { product:"SaTool Bounty Lab", exportedAt:new Date().toISOString(), completed, missionAnswers, reportDrafts, reviewChecks };
    const blob = new Blob([JSON.stringify(payload,null,2)], {type:"application/json;charset=utf-8"});
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href=url; a.download="satool-bounty-lab-progress.json"; a.click(); URL.revokeObjectURL(url);
  };
  const downloadReport = (target:TargetItem) => {
    const lines = ["SaTool Bounty Lab - Training Report","Target: "+target.name,"Title: "+reportTitle,"Severity: "+severity,"","Summary:",summary,"","Potential impact:",impact,"","Training evidence:",evidence||"Not provided","","Recommendation:",fix,"","Mission answers:"];
    target.missions.forEach((m,i)=>lines.push(m.title,missionAnswers[target.id+":"+i]||"Not answered",""));
    lines.push("Fictional training content only.");
    const blob = new Blob(["\\ufeff"+lines.join("\\n")],{type:"text/plain;charset=utf-8"});
    const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="bounty-lab-"+target.id+"-report.txt"; a.click(); URL.revokeObjectURL(url);
  };

  const filtered = useMemo(() => targets.filter(t =>
    (t.name+" "+t.ar+" "+t.description+" "+t.tags.join(" ")).toLowerCase().includes(query.toLowerCase()) &&
    (level==="الكل" || t.level===level) && (category==="الكل" || t.category===category)
  ),[targets,query,level,category]);
  const doneCount = Object.values(completed).filter(Boolean).length;
  const openTarget = async (t:TargetItem) => {
    if (!canOpenScenario(t)) { window.location.href = user ? "/plans" : "/login"; return; }
    try {
      const full = await api<TargetItem>("GET", "/api/bounty-lab/scenarios/" + encodeURIComponent(t.id));
      const draft=reportDrafts[t.id] || {};
      setSelected(full); setTab("overview"); setSubmitted(false);
      setReportTitle(draft.reportTitle || ""); setSeverity(draft.severity || "متوسط");
      setSummary(draft.summary || ""); setImpact(draft.impact || ""); setEvidence(draft.evidence || "");
      setFix(draft.fix || ""); setCopied(false);
    } catch {
      window.location.href = user ? "/plans" : "/login";
    }
  };
  useEffect(() => {
    if (!selected) return;
    setReportDrafts(old=>({...old,[selected.id]:{reportTitle,severity,summary,impact,evidence,fix}}));
  }, [selected,reportTitle,severity,summary,impact,evidence,fix]);
  const closeTarget = () => setSelected(null);
  const reportReady = reportTitle.trim().length>=5 && summary.trim().length>=20 && impact.trim().length>=10 && fix.trim().length>=15;


  const totalMissions = targets.reduce((n,t)=>n+t.missions.length,0);
  const doneRatio = totalMissions ? Math.round((doneCount/totalMissions)*100) : 0;
  const selectedDone = selected ? selected.missions.filter((_,i)=>completed[selected.id+":"+i]).length : 0;
  const selectedRatio = selected && selected.missions.length ? Math.round((selectedDone/selected.missions.length)*100) : 0;

  return <div dir="rtl" className="bl-root min-h-screen text-[#e8edf3] pb-16">
    <style>{BL_CSS}</style>

    <section className="bl-hero relative overflow-hidden">
      <div className="bl-grid absolute inset-0 pointer-events-none" aria-hidden="true"/>
      <div className="relative z-10 mx-auto max-w-[1280px] px-5 pt-10 pb-8 md:px-10 md:pt-16 md:pb-12 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-[#9aa6b4]"><span className="h-2 w-2 rounded-full bg-[#3ddc97] shadow-[0_0_12px_#3ddc97]"/>بيئة تدريب مغلقة · لا أهداف حقيقية</div>
          <div className="mt-6 flex items-center gap-2">
            <span className="rounded-md bg-[#ffc93c] px-3 py-1.5 text-lg font-black tracking-wide text-[#07090c]">BOUNTY</span>
            <span className="rounded-md border border-[#ffc93c] px-3 py-1.5 text-lg font-black tracking-wide text-[#ffc93c]">LAB</span>
          </div>
          <h1 className="mt-6 text-4xl font-black leading-[1.2] md:text-6xl">صيد الثغرات صار تدريباً</h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-[#9aa6b4]">كل هدف شركة كاملة لها نطاق وسياسة ومكافآت. لاحظ المشكلة داخل السيناريو، حلّلها، واكتب تقريرك بالطريقة التي يكتبها المحترفون.</p>
        </div>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#1d242e] bg-[#1d242e]">
          <div className="bg-[#0d1116] p-5"><div className="text-xs text-[#7d8896]">أهداف تدريبية</div><div className="mt-2 text-4xl font-black tabular-nums">{targets.length}</div></div>
          <div className="bg-[#0d1116] p-5"><div className="text-xs text-[#7d8896]">مجانية</div><div className="mt-2 text-4xl font-black tabular-nums text-[#3ddc97]">{Math.min(3,targets.length)}</div></div>
          <div className="bg-[#0d1116] p-5"><div className="text-xs text-[#7d8896]">مهام مكتملة</div><div className="mt-2 text-4xl font-black tabular-nums">{doneCount}<span className="text-base text-[#7d8896]"> / {totalMissions}</span></div></div>
          <div className="bg-[#0d1116] p-5"><div className="text-xs text-[#7d8896]">تقدمك</div><div className="mt-2 text-4xl font-black tabular-nums text-[#ffc93c]">{doneRatio}%</div></div>
          <div className="col-span-2 bg-[#0d1116] px-5 py-4 text-xs leading-6 text-[#7d8896]">{user ? "تتم مزامنة تقدمك وإجاباتك مع حسابك لتكمل من أي جهاز." : "يُحفظ تقدمك على هذا الجهاز والمتصفح. سجّل الدخول لمزامنته مع حسابك."}</div>
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-[1280px] px-5 md:px-10">
      <div className="rounded-2xl border border-[#1d242e] bg-[#0d1116] p-4 md:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7d8896]"/>
            <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث باسم الهدف أو المجال أو الأداة" className="bl-input w-full rounded-xl py-3 pr-11 pl-4 text-sm"/>
          </label>
          <div role="group" aria-label="المستوى" className="flex gap-1.5 overflow-x-auto">
            {levels.map(lv=><button key={lv} type="button" aria-pressed={level===lv} onClick={()=>setLevel(lv)} className={"shrink-0 rounded-lg px-3.5 py-2.5 text-sm font-bold transition "+(level===lv?"bg-[#ffc93c] text-[#07090c]":"border border-[#1d242e] text-[#9aa6b4] hover:text-[#e8edf3]")}>{lv}</button>)}
          </div>
          <select aria-label="المجال" value={category} onChange={e=>setCategory(e.target.value)} className="bl-input rounded-xl px-3 py-2.5 text-sm lg:w-56">
            <option value="الكل">كل المجالات</option>{categories.slice(1).map(x=><option key={x}>{x}</option>)}
          </select>
        </div>
        {!hasPremium && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ffc93c]/25 bg-[#ffc93c]/5 px-4 py-3 text-sm text-[#f3dc9a]">
          <span>{planLoading ? "جارٍ التحقق من اشتراكك…" : "ثلاثة سيناريوهات مجانية. افتح بقيتها باشتراك فعّال."}</span>
          <Link href={user ? "/plans" : "/login"} className="inline-flex min-h-[44px] items-center rounded-lg bg-[#ffc93c] px-4 font-black text-[#07090c]">{user ? "عرض الاشتراكات" : "تسجيل الدخول"}</Link>
        </div>}
        <div className="mt-4 flex items-center justify-between text-xs text-[#7d8896]"><span>{filtered.length} من {targets.length} هدفاً</span><button type="button" onClick={exportProgress} className="underline-offset-4 hover:text-[#e8edf3] hover:underline">تصدير تقدمي (JSON)</button></div>
      </div>
    </section>

    <section className="mx-auto max-w-[1280px] px-5 py-8 md:px-10">
      {targetsLoading ? <div className="py-16 text-center text-[#7d8896]">جارٍ تحميل الأهداف…</div> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map(t=>{
            const count=t.missions.filter((_,i)=>completed[t.id+":"+i]).length;
            const free=isFreeScenario(t);
            const open=canOpenScenario(t);
            const hue=hueOf(t.id);
            return <article key={t.id} className="bl-card flex flex-col overflow-hidden rounded-2xl border border-[#1d242e] bg-[#0d1116]">
              <div className="relative h-36 overflow-hidden" style={{background:`radial-gradient(120% 90% at 100% 0%, hsl(${hue} 70% 22%) 0%, #0d1116 70%)`}}>
                <div className="bl-stripes absolute inset-0 opacity-50" aria-hidden="true"/>
                <span className="absolute -bottom-5 right-3 select-none text-[96px] font-black leading-none text-white/[.08]" aria-hidden="true">{monogram(t.name)}</span>
                <div className="absolute right-4 top-4 flex gap-2">
                  <span className="rounded-md bg-black/50 px-2.5 py-1 text-xs font-bold" style={{color:LEVEL_TONE[t.level]||"#e8edf3"}}>{t.level}</span>
                </div>
                <div className="absolute left-4 top-4">
                  {free ? <span className="rounded-md bg-[#3ddc97]/15 px-2.5 py-1 text-xs font-bold text-[#3ddc97]">مجاني</span>
                    : <span className="inline-flex items-center gap-1 rounded-md bg-black/60 px-2.5 py-1 text-xs font-bold text-[#ffc93c]"><LockKeyhole className="h-3 w-3"/>للمشتركين</span>}
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-xl font-black">{t.name}</h3>
                <p className="mt-1 text-sm text-[#7d8896]">{t.ar}</p>
                <p className="mt-3 text-sm leading-7 text-[#b5bfcb]" style={{display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{t.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">{t.tags.slice(0,3).map(tag=><span key={tag} className="rounded-md border border-[#1d242e] px-2 py-0.5 text-[11px] text-[#9aa6b4]">{tag}</span>)}</div>
                <div className="mt-auto pt-5">
                  <div className="flex items-center justify-between text-xs text-[#7d8896]"><span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5"/>{t.duration}</span><span className="tabular-nums">{count}/{t.missions.length} مهام</span></div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#1d242e]"><div className="h-full rounded-full bg-[#ffc93c] transition-[width]" style={{width:(t.missions.length?count/t.missions.length*100:0)+"%"}}/></div>
                  <button type="button" disabled={!open && planLoading} onClick={()=>openTarget(t)} className={"mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-black transition "+(open?"bg-[#ffc93c] text-[#07090c] hover:brightness-110":"border border-[#1d242e] text-[#e8edf3] hover:border-[#ffc93c]/50")}>
                    {open ? <>فتح الهدف <ChevronLeft className="h-4 w-4"/></> : planLoading ? "التحقق من الاشتراك" : <>اشترك لفتح الهدف <LockKeyhole className="h-4 w-4"/></>}
                  </button>
                </div>
              </div>
            </article>;
          })}
        </div>
      )}
      {!targetsLoading && filtered.length===0 && <div className="py-16 text-center text-[#7d8896]">ما لقينا هدفاً مطابقاً. جرّب تغيير البحث أو الفلاتر.</div>}
    </section>

    <section className="mx-auto max-w-[1280px] px-5 pb-10 md:px-10">
      <div className="rounded-2xl border border-[#1d242e] bg-[#0d1116] p-6 md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="flex items-center gap-2 text-xl font-black"><BookOpen className="h-5 w-5 text-[#ffc93c]"/>مكتبة المراجع</h2><p className="mt-2 text-sm text-[#7d8896]">مصادر خارجية موثوقة تشرح المفاهيم والمعالجة.</p></div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {learningLinks.map(link=><a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer" className="group rounded-xl border border-[#1d242e] p-4 transition hover:border-[#ffc93c]/50">
            <div className="flex items-start justify-between gap-2"><b className="text-sm group-hover:text-[#ffc93c]">{link.name}</b><span className="text-[#7d8896]">↗</span></div>
            <span className="mt-2 inline-block rounded-md bg-[#1d242e] px-2 py-0.5 text-[11px] text-[#9aa6b4]">{link.kind}</span>
            <p className="mt-2 text-xs leading-6 text-[#7d8896]">{link.desc}</p>
          </a>)}
        </div>
        <p className="mt-5 text-xs text-[#5d6875]">الروابط تفتح مواقع خارجية مستقلة. استخدم مختبرات التدريب المصرح بها فقط؛ لا تطبق الاختبارات على مواقع أو حسابات حقيقية.</p>
      </div>
    </section>

    {selected&&createPortal(<div className="fixed inset-0 z-[100] overflow-y-auto bg-black/75 p-0 backdrop-blur-sm md:p-6" onClick={closeTarget} role="dialog" aria-modal="true" aria-label={selected.name}>
      <div className="mx-auto min-h-full max-w-6xl overflow-hidden bg-[#0a0d11] text-[#e8edf3] md:min-h-0 md:rounded-2xl md:border md:border-[#1d242e] md:shadow-2xl" onClick={e=>e.stopPropagation()}>
        <header className="relative overflow-hidden border-b border-[#1d242e] p-5 md:p-7" style={{background:`radial-gradient(120% 120% at 100% 0%, hsl(${hueOf(selected.id)} 65% 18%) 0%, #0a0d11 65%)`}}>
          <div className="bl-stripes absolute inset-0 opacity-30" aria-hidden="true"/>
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-white/10 bg-black/40 text-xl font-black text-[#ffc93c]">{monogram(selected.name)}</div>
              <div>
                <h2 className="text-2xl font-black md:text-3xl">{selected.name}</h2>
                <p className="mt-1 text-sm text-[#9aa6b4]">{selected.ar} · {selected.category}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-md border border-white/10 px-2 py-0.5" style={{color:LEVEL_TONE[selected.level]}}>{selected.level}</span>
                  <span className="rounded-md border border-white/10 px-2 py-0.5 text-[#9aa6b4]">{selected.duration}</span>
                  <span className="rounded-md border border-white/10 px-2 py-0.5 text-[#9aa6b4]">{selected.missions.length} مهام</span>
                </div>
              </div>
            </div>
            <button onClick={closeTarget} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-white/10 text-[#9aa6b4] hover:text-white" aria-label="إغلاق"><X className="h-5 w-5"/></button>
          </div>
        </header>
        <nav role="tablist" className="flex gap-1 overflow-x-auto border-b border-[#1d242e] p-2">{([{id:"overview",label:"نظرة عامة",icon:BookOpen},{id:"missions",label:"المهام",icon:Target},{id:"report",label:"التقرير",icon:FileText}] as const).map(item=><button key={item.id} role="tab" aria-selected={tab===item.id} onClick={()=>setTab(item.id)} className={"flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition "+(tab===item.id?"bg-[#ffc93c] text-[#07090c]":"text-[#9aa6b4] hover:text-[#e8edf3]")}><item.icon className="h-4 w-4"/>{item.label}</button>)}</nav>

        <div className="grid gap-6 p-5 md:p-7 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0">
            {tab==="overview"&&<div className="space-y-8">
              <section className="rounded-xl border border-[#1d242e] bg-[#0d1116] p-5">
                <h3 className="font-black">منهجية التعامل مع السيناريو</h3>
                <p className="mt-2 text-sm leading-7 text-[#b5bfcb]">تعامل مع الهدف بوصفه حالة تدريبية مغلقة. اقرأ وصف النظام والحدود أولاً، ثم حلّل الملاحظة بالاعتماد على المعلومات المعروضة داخل السيناريو فقط.</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[
                    ["١. افهم السياق","حدد نوع النظام والأصل الذي يحتاج إلى حماية، ومن المستخدم المصرح له، وما البيانات أو الوظائف المهمة."],
                    ["٢. افصل الحقيقة عن الافتراض","سجّل ما يثبته وصف السيناريو، وما يزال مجرد احتمال يحتاج إلى تحقق داخل المحاكاة."],
                    ["٣. قيّم الأثر","اشرح السرية أو السلامة أو التوافر أو الخصوصية التي قد تتأثر، وحدد من قد يتأثر ولماذا."],
                    ["٤. اقترح معالجة","اكتب تغييراً محدداً، وحدد المسؤول عنه، ثم اشرح كيف يمكن التحقق من نجاح الإصلاح."]
                  ].map(([title,body])=><div key={title} className="rounded-lg border border-[#1d242e] p-4"><b className="text-sm text-[#ffc93c]">{title}</b><p className="mt-1 text-xs leading-6 text-[#9aa6b4]">{body}</p></div>)}
                </div>
                <div className="mt-2 rounded-lg border border-[#1d242e] p-4"><b className="text-sm text-[#ffc93c]">معيار التقرير الجيد</b><p className="mt-1 text-xs leading-6 text-[#9aa6b4]">عنوان واضح، وملخص قابل للفهم، وأثر مبرر، ودليل تدريبي لا يكشف أسراراً، ومعالجة قابلة للتنفيذ، وخطوة تحقق بعد الإصلاح. تجنب المبالغة في مستوى الخطورة.</p></div>
              </section>
              <section><h3 className="font-black">عن السيناريو</h3><p className="mt-2 text-sm leading-8 text-[#b5bfcb]">{selected.description}</p></section>
              <section><h3 className="mb-3 font-black">ماذا ستتعلم؟</h3><ul className="grid gap-2 sm:grid-cols-2">{selected.learning.map(x=><li key={x} className="flex gap-2 rounded-lg border border-[#1d242e] p-3 text-sm text-[#b5bfcb]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3ddc97]"/>{x}</li>)}</ul></section>
              <section><h3 className="mb-3 font-black">النطاق والقواعد</h3><div className="rounded-xl border border-[#ffc93c]/25 bg-[#ffc93c]/5 p-5"><div className="flex items-center gap-2 text-sm font-black text-[#ffc93c]"><LockKeyhole className="h-4 w-4"/>محاكاة مغلقة وآمنة</div><ul className="mt-3 space-y-2 text-sm text-[#b5bfcb]">{selected.scope.map(x=><li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3ddc97]"/>{x}</li>)}</ul></div></section>
              <button onClick={()=>{setTab("missions")}} className="flex items-center gap-2 rounded-xl bg-[#ffc93c] px-6 py-3 font-black text-[#07090c]"><Play className="h-4 w-4"/>ابدأ التدريب</button>
            </div>}

            {tab==="missions"&&<div>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-black">مهامك التدريبية</h3><p className="mt-1 text-sm text-[#7d8896]">اقرأ الحالة واكتب تحليلك. تُحفظ إجابتك تلقائياً.</p></div><span className="text-sm font-black tabular-nums text-[#ffc93c]">{selectedDone}/{selected.missions.length}</span></div>
              <div className="mb-5 rounded-xl border border-[#1d242e] p-4"><h4 className="text-sm font-black text-[#ffc93c]">كيف تكتب إجابة تحليلية قوية؟</h4><p className="mt-1 text-xs leading-6 text-[#9aa6b4]">اكتب الإجابة بهذا الترتيب: الملاحظة التي ظهرت في الحالة، الدليل الذي يدعمها، سبب أهميتها، الأثر المحتمل، ثم الإجراء التصحيحي وطريقة التأكد منه. إذا لم تتوفر معلومة، اذكر أنها غير معروفة بدلاً من اختراعها.</p></div>
              <div className="space-y-4">{selected.missions.map((m,i)=>{const key=selected.id+":"+i;const isDone=!!completed[key];return <article key={key} className={"rounded-xl border p-5 "+(isDone?"border-[#3ddc97]/30 bg-[#3ddc97]/[.03]":"border-[#1d242e]")}>
                <div className="flex items-start gap-4">
                  <div className="shrink-0 rounded-lg border border-[#1d242e] px-3 py-1.5 font-mono text-sm font-bold text-[#9aa6b4] tabular-nums">{String(i+1).padStart(2,"0")}</div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-black">{m.title}</h4>
                    <p className="mt-2 text-sm leading-7 text-[#b5bfcb]">{m.brief}</p>
                    {m.learningGuide?.length ? <div className="mt-4 rounded-lg border border-[#1d242e] p-4"><p className="text-xs font-black text-[#ffc93c]">خطوات التحليل المقترحة</p><ol className="mt-2 list-decimal space-y-1 pr-5 text-xs leading-6 text-[#9aa6b4]">{m.learningGuide.map((step,si)=><li key={si}>{step}</li>)}</ol>{m.deliverable&&<p className="mt-2 text-xs text-[#b5bfcb]"><b>المخرج المتوقع:</b> {m.deliverable}</p>}{m.selfCheck?.length ? <div className="mt-3 border-t border-[#1d242e] pt-3"><p className="text-[11px] font-black text-[#ffc93c]">راجع إجابتك قبل اعتمادها</p><ul className="mt-1 space-y-1">{m.selfCheck.map((item,ci)=><li key={ci} className="text-[11px] leading-5 text-[#9aa6b4]">• {item}</li>)}</ul></div>:null}</div>:null}
                    <div className="mt-4 rounded-lg bg-[#1d242e]/50 p-4"><div className="text-xs font-black text-[#ffc93c]">المطلوب منك</div><p className="mt-1 text-sm text-[#e8edf3]">{m.objective}</p><details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-[#9aa6b4] hover:text-[#e8edf3]">تلميح تعليمي</summary><p className="mt-2 text-sm text-[#b5bfcb]">{m.hint}</p></details></div>
                    <label className="mt-4 block"><span className="text-xs font-bold text-[#9aa6b4]">إجابتك وتحليلك</span><textarea value={missionAnswers[key] || ""} onChange={e=>setMissionAnswers(old=>({...old,[key]:e.target.value}))} rows={3} maxLength={2000} placeholder="اكتب ما لاحظته، وسبب أهمية المشكلة، والأثر المحتمل، والمعالجة المقترحة…" className="bl-input mt-2 w-full rounded-xl p-3 text-sm"/></label>
                    <div className="mt-3 rounded-lg border border-[#1d242e] p-4"><p className="mb-2 text-xs font-black text-[#9aa6b4]">قائمة مراجعة الإجابة</p>{["حددت الملاحظة أو أصل المشكلة","شرحت الأثر المحتمل بوضوح","قدمت معالجة قابلة للتحقق"].map((label,ri)=><label key={ri} className="flex cursor-pointer items-center gap-2 py-1.5 text-xs text-[#9aa6b4]"><input type="checkbox" checked={!!(reviewChecks[key]||[])[ri]} onChange={e=>setReviewChecks(old=>{const arr=[...(old[key]||[false,false,false])];arr[ri]=e.target.checked;return {...old,[key]:arr};})} className="accent-[#ffc93c]"/>{label}</label>)}</div>
                    <div className="mt-2 text-[11px] tabular-nums text-[#5d6875]">{(missionAnswers[key]||"").trim().length} / 2000 حرف</div>
                    <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-black"><input type="checkbox" checked={isDone} onChange={e=>setCompleted(old=>({...old,[key]:e.target.checked}))} className="h-4 w-4 accent-[#3ddc97]"/>{isDone ? "أكملت هذه المهمة" : "وضع علامة على اكتمال المهمة"}</label>
                  </div>
                </div>
              </article>;})}</div>
              <button onClick={()=>setTab("report")} className="mt-6 rounded-xl bg-[#ffc93c] px-5 py-3 text-sm font-black text-[#07090c]">انتقل إلى كتابة التقرير</button>
            </div>}

            {tab==="report"&&<div>
              <h3 className="text-lg font-black">اكتب تقريرك التدريبي</h3>
              <p className="mt-1 text-sm leading-7 text-[#7d8896]">استخدم هذا النموذج لتوثيق ملاحظتك. لا ترسل بيانات حقيقية أو أسراراً أو معلومات شخصية.</p>
              {submitted ? <div className="mt-6 rounded-xl border border-[#3ddc97]/30 bg-[#3ddc97]/5 p-5">
                <div className="flex items-center gap-2 font-black text-[#3ddc97]"><ClipboardCheck className="h-5 w-5"/>تم إعداد التقرير محلياً</div>
                <p className="mt-2 text-sm leading-7 text-[#b5bfcb]">تم إنشاء تقرير تدريبي داخل هذه الجلسة فقط. لم يُرسل إلى أي جهة خارجية ولا يمثل بلاغاً حقيقياً.</p>
                <div className="mt-4 space-y-2 rounded-xl border border-[#1d242e] bg-[#0d1116] p-4 text-sm text-[#b5bfcb]"><p><b className="text-[#e8edf3]">الهدف:</b> {selected.name}</p><p><b className="text-[#e8edf3]">العنوان:</b> {reportTitle}</p><p><b className="text-[#e8edf3]">الأثر:</b> {severity}</p><p><b className="text-[#e8edf3]">الملخص:</b> {summary}</p><p><b className="text-[#e8edf3]">الأثر المحتمل:</b> {impact}</p><p><b className="text-[#e8edf3]">الدليل التدريبي:</b> {evidence||"لم يذكر"}</p><p><b className="text-[#e8edf3]">المعالجة:</b> {fix}</p></div>
                <button onClick={()=>setSubmitted(false)} className="mt-4 text-sm font-bold text-[#ffc93c] underline-offset-4 hover:underline">تعديل التقرير</button>
              </div> : <div className="mt-6 space-y-5">
                <label className="block"><span className="text-sm font-bold">عنوان الملاحظة</span><input value={reportTitle} onChange={e=>setReportTitle(e.target.value)} maxLength={100} placeholder="مثال: سياسة أمان غير مكتملة" className="bl-input mt-2 w-full rounded-xl p-3 text-sm"/></label>
                <label className="block"><span className="text-sm font-bold">مستوى الأثر التقديري</span><select value={severity} onChange={e=>setSeverity(e.target.value)} className="bl-input mt-2 w-full rounded-xl p-3 text-sm"><option>منخفض</option><option>متوسط</option><option>مرتفع</option><option>حرج</option></select></label>
                <label className="block"><span className="text-sm font-bold">ملخص المشكلة</span><textarea value={summary} onChange={e=>setSummary(e.target.value)} rows={3} maxLength={1200} placeholder="اشرح الملاحظة ضمن السيناريو التدريبي…" className="bl-input mt-2 w-full rounded-xl p-3 text-sm"/></label>
                <label className="block"><span className="text-sm font-bold">الأثر المحتمل</span><textarea value={impact} onChange={e=>setImpact(e.target.value)} rows={2} maxLength={800} placeholder="ما الذي قد يتأثر؟ ولماذا؟" className="bl-input mt-2 w-full rounded-xl p-3 text-sm"/></label>
                <label className="block"><span className="text-sm font-bold">الدليل من السيناريو</span><textarea value={evidence} onChange={e=>setEvidence(e.target.value)} rows={2} maxLength={800} placeholder="وصف الدليل الافتراضي دون أسرار أو بيانات شخصية…" className="bl-input mt-2 w-full rounded-xl p-3 text-sm"/></label>
                <label className="block"><span className="text-sm font-bold">التوصية والمعالجة</span><textarea value={fix} onChange={e=>setFix(e.target.value)} rows={3} maxLength={1200} placeholder="خطوات إصلاح واضحة وكيف يمكن التحقق منها…" className="bl-input mt-2 w-full rounded-xl p-3 text-sm"/></label>
                <div className="rounded-xl border border-[#1d242e] p-3 text-xs text-[#7d8896]">لإكمال التقرير: العنوان 5 أحرف على الأقل، الملخص 20 حرفاً، الأثر 10 أحرف، والتوصية 15 حرفاً.</div>
                <button disabled={!reportReady} onClick={()=>setSubmitted(true)} className="flex items-center gap-2 rounded-xl bg-[#ffc93c] px-5 py-3 text-sm font-black text-[#07090c] disabled:opacity-35"><FileText className="h-4 w-4"/>إنشاء التقرير التدريبي</button>
                <button type="button" onClick={()=>downloadReport(selected)} disabled={!reportReady} className="ms-3 rounded-xl border border-[#1d242e] px-5 py-3 text-sm font-bold text-[#e8edf3] disabled:opacity-35">تنزيل نسخة نصية</button>
              </div>}
            </div>}
          </div>

          <aside className="space-y-3 lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-xl border border-[#1d242e] bg-[#0d1116] p-5"><div className="text-xs text-[#7d8896]">تقدم السيناريو</div><div className="mt-2 text-3xl font-black tabular-nums">{selectedDone}<span className="text-base text-[#5d6875]"> / {selected.missions.length}</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#1d242e]"><div className="h-full rounded-full bg-[#3ddc97] transition-[width]" style={{width:selectedRatio+"%"}}/></div><p className="mt-3 text-xs leading-6 text-[#7d8896]">تُحفظ حالة المهمة وإجابتك {user?"في حسابك":"على هذا الجهاز"}.</p></div>
            <div className="rounded-xl border border-[#1d242e] bg-[#0d1116] p-5 text-sm"><div className="flex items-center gap-2 text-xs text-[#7d8896]"><Clock3 className="h-3.5 w-3.5"/>الوقت المقترح</div><p className="mt-1 font-bold">{selected.duration}</p><div className="mt-4 flex items-center gap-2 text-xs text-[#7d8896]"><Award className="h-3.5 w-3.5"/>المستوى</div><p className="mt-1 font-bold" style={{color:LEVEL_TONE[selected.level]}}>{selected.level}</p></div>
            <div className="rounded-xl border border-[#ffc93c]/25 bg-[#ffc93c]/5 p-4 text-xs leading-6 text-[#f3dc9a]"><div className="flex items-center gap-2 font-black"><AlertTriangle className="h-4 w-4"/>تنبيه النطاق</div>كل ما في هذا المختبر سيناريو تعليمي خيالي. لا تختبر مواقع أو حسابات أو شبكات حقيقية، ولا توجد مكافآت مالية أو بلاغات فعلية.</div>
            <button onClick={()=>{setCompleted(old=>{const next={...old};selected.missions.forEach((_,i)=>delete next[selected.id+":"+i]);return next;});}} className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1d242e] p-3 text-xs text-[#7d8896] hover:text-[#e8edf3]"><RotateCcw className="h-3.5 w-3.5"/>إعادة ضبط تقدم هذا السيناريو</button>
          </aside>
        </div>
      </div>
    </div>, document.body)}
  </div>;
}
