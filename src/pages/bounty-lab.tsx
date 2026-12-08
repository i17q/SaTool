import { useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck, LockKeyhole, FileText, Play, X, CheckCircle2, Clock3, Target, Activity, BookOpen, ClipboardCheck, ChevronLeft, Award, AlertTriangle, RotateCcw, Crown } from "lucide-react";
import { Link } from "wouter";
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

  return <main dir="rtl" className="satool-bounty-page min-h-screen bg-slate-50 text-slate-900 pb-12">
    <section className="relative overflow-hidden rounded-[28px] mx-3 mt-4 md:mx-6 bg-gradient-to-l from-slate-950 via-slate-900 to-blue-950 text-white border border-slate-800 shadow-xl">
      <div className="absolute inset-0 opacity-20" style={{backgroundImage:"radial-gradient(circle at 15% 20%,#60a5fa 0,transparent 28%),radial-gradient(circle at 85% 85%,#ef4444 0,transparent 25%)"}}/>
      <div className="relative z-10 p-6 md:p-10 lg:p-12 grid lg:grid-cols-[1fr_300px] gap-8 items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/25 bg-blue-400/10 px-3 py-1 text-xs text-blue-100"><ShieldCheck className="w-4 h-4"/> مختبر محاكاة آمن · تدريب فقط</div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight mt-5">Bounty <span className="text-blue-300">Lab</span></h1>
          <p className="text-slate-200 leading-8 mt-4 max-w-2xl">تدرّب على اكتشاف المشكلات الأمنية وتحليلها وكتابة تقارير احترافية ضمن شركات خيالية وسيناريوهات مغلقة. تعلّم خطوة بخطوة، بدون استهداف أنظمة حقيقية.</p>
          <div className="flex flex-wrap gap-3 mt-7">
            <span className="rounded-xl bg-white/10 border border-white/10 px-4 py-2 text-sm"><b className="text-xl ml-2">{targets.length}</b> سيناريو تدريبي</span>
            <span className="rounded-xl bg-emerald-400/15 border border-emerald-300/20 px-4 py-2 text-sm"><b className="text-xl ml-2">3</b> مجانية</span>
            <span className="rounded-xl bg-amber-400/15 border border-amber-300/20 px-4 py-2 text-sm"><b className="text-xl ml-2">{targets.length-3}</b> للمشتركين</span>
            <span className="rounded-xl bg-white/10 border border-white/10 px-4 py-2 text-sm"><b className="text-xl ml-2">{doneCount}</b> مهمة مكتملة في الجلسة</span>
            <span className="rounded-xl bg-white/10 border border-white/10 px-4 py-2 text-sm"><b className="text-xl ml-2">3</b> مستويات</span>
          </div>
        </div>
        <div className="hidden lg:block rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur">
          <div className="flex items-center justify-between text-sm"><span className="text-slate-300">تقدمك في الجلسة</span><Activity className="w-5 h-5 text-blue-300"/></div>
          <div className="text-4xl font-black mt-3">{doneCount}<span className="text-lg text-slate-400"> / {targets.reduce((n,t)=>n+t.missions.length,0)}</span></div>
          <div className="h-2 rounded-full bg-white/10 mt-4 overflow-hidden"><div className="h-full bg-blue-400 rounded-full" style={{width:(doneCount/(targets.reduce((n,t)=>n+t.missions.length,0)))*100+"%"}}/></div>
          <p className="text-xs text-slate-400 mt-3">{user ? 'تتم مزامنة تقدمك وإجاباتك مع حسابك لتكمل من أجهزتك المختلفة.' : 'يُحفظ تقدمك على هذا الجهاز والمتصفح. سجّل الدخول لمزامنته مع حسابك.'}</p>
        </div>
      </div>
    </section>

    <section className="mx-3 md:mx-6 mt-6 rounded-2xl bg-white border border-slate-200 shadow-sm p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><div><h2 className="font-bold text-lg">استكشف السيناريوهات</h2><p className="text-sm text-slate-500 mt-1">أول 3 سيناريوهات مجانية، وبقية المختبرات تتطلب اشتراكاً فعالاً.</p></div><span className="text-sm text-slate-500">{filtered.length} من {targets.length}</span></div>
      {!hasPremium && <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-3"><span>{planLoading ? "جارٍ التحقق من اشتراكك..." : "تقدر تبدأ بثلاثة سيناريوهات مجانية. افتح بقية السيناريوهات بعد تفعيل اشتراكك."}</span><Link href={user ? "/plans" : "/login"} className="rounded-lg bg-amber-700 px-4 py-2 font-bold text-white">عرض الاشتراكات</Link></div>}
      <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
        <label className="relative"><Search className="absolute right-3 top-3.5 w-4 h-4 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث عن سيناريو أو مجال..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pr-10 pl-3 text-sm text-slate-900 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"/></label>
        <select value={level} onChange={e=>setLevel(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800"><option value="الكل">كل المستويات</option>{levels.slice(1).map(x=><option key={x}>{x}</option>)}</select>
        <select value={category} onChange={e=>setCategory(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800"><option value="الكل">كل المجالات</option>{categories.slice(1).map(x=><option key={x}>{x}</option>)}</select>
      </div>
    </section>

    <section className="mx-3 md:mx-6 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
      <div><p className="font-bold text-sm text-slate-800">نسخة احتياطية لتقدمك</p><p className="text-xs text-slate-600 mt-1">صدّر تقدمك وإجاباتك ومسودات تقاريرك للاحتفاظ بها.</p></div>
      <button onClick={exportProgress} className="rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white">تصدير التقدم JSON</button>
    </section>
    <section className="px-3 md:px-6 py-7">
      <div className="flex items-center gap-2 mb-4"><Target className="w-5 h-5 text-blue-600"/><h2 className="font-bold text-lg">السيناريوهات التدريبية</h2></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {targetsLoading ? <div className="col-span-full text-center py-10 text-slate-500">جارٍ تحميل السيناريوهات...</div> : filtered.map(t=>{
          const count=t.missions.filter((_,i)=>completed[t.id+":"+i]).length;
          return <article key={t.id} className="group rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all">
            <div className="h-2 bg-gradient-to-l from-blue-600 to-cyan-400"/>
            <div className="p-5">
              <div className="flex items-start justify-between gap-2"><div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 grid place-items-center"><ShieldCheck className="w-6 h-6"/></div><span className={"text-xs font-bold rounded-full px-3 py-1 "+(t.level==="مبتدئ"?"bg-emerald-50 text-emerald-700":t.level==="متوسط"?"bg-amber-50 text-amber-700":"bg-violet-50 text-violet-700")}>{t.level}</span></div>
              <div className="flex items-center justify-between gap-2 mt-4"><h3 className="font-black text-xl">{t.name}</h3>{isFreeScenario(t) ? <span className="text-[11px] rounded-full bg-emerald-100 text-emerald-800 px-2 py-1 font-bold">مجاني</span> : <span className="text-[11px] rounded-full bg-amber-100 text-amber-800 px-2 py-1 font-bold inline-flex items-center gap-1"><Crown className="w-3 h-3"/>اشتراك</span>}</div><p className="text-sm text-slate-500 mt-1">{t.ar}</p>
              <p className="text-sm text-slate-600 leading-7 mt-4 min-h-[76px]">{t.description}</p>
              <div className="flex flex-wrap gap-2 mt-4">{t.tags.slice(0,3).map(tag=><span key={tag} className="text-[11px] rounded-lg bg-slate-100 text-slate-600 px-2.5 py-1">{tag}</span>)}</div>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-5 pt-4 border-t border-slate-100"><span className="flex items-center gap-1"><Clock3 className="w-3.5 h-3.5"/>{t.duration}</span><span>{t.missions.length} مهام</span><span>{count}/{t.missions.length} مكتمل</span></div>
              <div className="h-1.5 rounded-full bg-slate-100 mt-3 overflow-hidden"><div className="h-full bg-blue-500 rounded-full" style={{width:(count/t.missions.length)*100+"%"}}/></div>
              <button disabled={!canOpenScenario(t) && planLoading} onClick={()=>openTarget(t)} className={"w-full mt-5 rounded-xl py-3 font-bold text-sm flex items-center justify-center gap-2 transition-colors "+(canOpenScenario(t)?"bg-slate-900 hover:bg-blue-700 text-white":"bg-amber-100 text-amber-900 hover:bg-amber-200")}>{canOpenScenario(t)?"فتح السيناريو":planLoading?"التحقق من الاشتراك":"اشترك لفتح السيناريو"} {canOpenScenario(t)?<ChevronLeft className="w-4 h-4"/>:<LockKeyhole className="w-4 h-4"/>}</button>
            </div>
          </article>;
        })}
      </div>
      {filtered.length===0&&<div className="text-center py-16 text-slate-500">ما لقينا سيناريو مطابق. جرّب تغيير البحث أو الفلاتر.</div>}
    </section>

    <section className="mx-3 md:mx-6 mb-8 rounded-2xl border border-slate-200 bg-white p-5 md:p-7 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-blue-700"/><h2 className="text-xl font-black">مكتبة الروابط التعليمية</h2></div><p className="text-sm text-slate-500 mt-2">مصادر موثوقة تكمل سيناريوهات SaTool وتشرح المفاهيم والمعالجة.</p></div><span className="rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs font-bold">روابط خارجية رسمية</span></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 mt-5">{learningLinks.map(link=><a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer" className="group rounded-xl border border-slate-200 p-4 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"><div className="flex items-start justify-between gap-2"><b className="text-sm text-slate-900 group-hover:text-blue-700">{link.name}</b><span className="text-blue-600 text-sm">↗</span></div><span className="inline-block mt-2 rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-600">{link.kind}</span><p className="text-xs leading-6 text-slate-500 mt-2">{link.desc}</p></a>)}</div>
      <p className="text-xs text-slate-400 mt-4">تنبيه: الروابط تفتح مواقع خارجية مستقلة. استخدم مختبرات التدريب المصرح بها فقط؛ لا تطبق الاختبارات على مواقع أو حسابات حقيقية.</p>
    </section>

    {selected&&<div className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm p-2 md:p-6 overflow-y-auto" onClick={closeTarget}>
      <div className="max-w-6xl mx-auto my-3 rounded-2xl bg-white text-slate-900 shadow-2xl overflow-hidden" onClick={e=>e.stopPropagation()}>
        <header className="bg-slate-950 text-white p-5 md:p-6 flex items-start justify-between gap-4"><div><div className="text-xs text-blue-300 font-bold">BOUNTY LAB / TRAINING SIMULATION</div><h2 className="text-2xl md:text-3xl font-black mt-2">{selected.name}</h2><p className="text-sm text-slate-300 mt-1">{selected.ar} · {selected.category} · {selected.level}</p></div><button onClick={closeTarget} className="p-2 rounded-lg hover:bg-white/10" aria-label="إغلاق"><X/></button></header>
        <nav className="flex gap-1 p-2 bg-slate-50 border-b border-slate-200">{([{id:"overview",label:"نظرة عامة",icon:BookOpen},{id:"missions",label:"المهام",icon:Target},{id:"report",label:"التقرير",icon:FileText}] as const).map(item=><button key={item.id} onClick={()=>setTab(item.id)} className={"flex-1 rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 "+(tab===item.id?"bg-white text-blue-700 shadow-sm border border-slate-200":"text-slate-500 hover:bg-white")}><item.icon className="w-4 h-4"/>{item.label}</button>)}</nav>
        <div className="grid lg:grid-cols-[1fr_280px] gap-6 p-4 md:p-7">
          <div className="min-w-0">
            {tab==="overview"&&<div className="space-y-6">
              <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-3">
                <h3 className="font-bold text-base text-blue-950">منهجية التعامل مع السيناريو</h3>
                <p className="text-sm leading-7 text-slate-700">تعامل مع الهدف بوصفه حالة تدريبية مغلقة. اقرأ وصف النظام والحدود أولاً، ثم حلّل الملاحظة بالاعتماد على المعلومات المعروضة داخل السيناريو فقط. لا تستخدم أدوات أو تختبر أي نطاق خارجي.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    ["١. افهم السياق","حدد نوع النظام والأصل الذي يحتاج إلى حماية، ومن المستخدم المصرح له، وما البيانات أو الوظائف المهمة."],
                    ["٢. افصل الحقيقة عن الافتراض","سجّل ما يثبته وصف السيناريو، وما يزال مجرد احتمال يحتاج إلى تحقق داخل المحاكاة."],
                    ["٣. قيّم الأثر","اشرح السرية أو السلامة أو التوافر أو الخصوصية التي قد تتأثر، وحدد من قد يتأثر ولماذا."],
                    ["٤. اقترح معالجة","اكتب تغييراً محدداً، وحدد المسؤول عنه، ثم اشرح كيف يمكن التحقق من نجاح الإصلاح."]
                  ].map(([title,body])=><div key={title} className="rounded-lg bg-white border border-blue-100 p-3"><b className="text-sm text-blue-950">{title}</b><p className="text-xs text-slate-600 leading-6 mt-1">{body}</p></div>)}
                </div>
                <div className="rounded-lg bg-white border border-blue-100 p-3"><b className="text-sm text-blue-950">معيار التقرير الجيد</b><p className="text-xs text-slate-600 leading-6 mt-1">يحتوي على عنوان واضح، وملخص قابل للفهم، وأثر مبرر، ودليل تدريبي لا يكشف أسراراً، ومعالجة قابلة للتنفيذ، وخطوة تحقق بعد الإصلاح. تجنب المبالغة في مستوى الخطورة أو كتابة ادعاء لا يدعمه السيناريو.</p></div>
              </section>
              <section><h3 className="font-bold text-lg">عن السيناريو</h3><p className="text-sm leading-8 text-slate-600 mt-2">{selected.description}</p></section>
              <section><h3 className="font-bold mb-3">ماذا ستتعلم؟</h3><div className="grid sm:grid-cols-2 gap-3">{selected.learning.map((x,i)=><div key={x} className="rounded-xl bg-blue-50/70 border border-blue-100 p-3 flex gap-2 text-sm text-slate-700"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5"/>{x}</div>)}</div></section>
              <section><h3 className="font-bold mb-3">النطاق والقواعد</h3><div className="rounded-xl border border-amber-200 bg-amber-50 p-4"><div className="flex gap-2 items-center text-amber-800 font-bold text-sm"><LockKeyhole className="w-4 h-4"/>محاكاة مغلقة وآمنة</div><ul className="mt-3 space-y-2 text-sm text-slate-700">{selected.scope.map(x=><li key={x} className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0"/>{x}</li>)}</ul></div></section>
              <button onClick={()=>{setTab("missions")}} className="rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-6 py-3 font-bold flex items-center gap-2"><Play className="w-4 h-4"/>ابدأ التدريب</button>
            </div>}
            {tab==="missions"&&<div><div className="flex items-center justify-between gap-3 mb-4"><div><h3 className="font-bold text-lg">مهامك التدريبية</h3><p className="text-sm text-slate-500 mt-1">اقرأ الحالة، ثم اكتب تحليلك هنا. تُحفظ إجابتك تلقائياً على هذا الجهاز.</p></div><span className="text-sm font-bold text-blue-700">{selected.missions.filter((_,i)=>completed[selected.id+":"+i]).length}/{selected.missions.length}</span></div>
              <div className="space-y-3"><div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 mb-4"><h3 className="font-bold text-sm text-indigo-950">كيف تكتب إجابة تحليلية قوية؟</h3><p className="text-xs text-slate-700 leading-6 mt-1">اكتب الإجابة بهذا الترتيب: الملاحظة التي ظهرت في الحالة، الدليل الذي يدعمها، سبب أهميتها، الأثر المحتمل، ثم الإجراء التصحيحي وطريقة التأكد منه. إذا لم تتوفر معلومة، اذكر أنها غير معروفة بدلاً من اختراعها.</p></div>{selected.missions.map((m,i)=>{const key=selected.id+":"+i;return <article key={key} className={"rounded-xl border p-4 "+(completed[key]?"border-emerald-200 bg-emerald-50/50":"border-slate-200 bg-white")}><div className="flex items-start gap-3"><div className="rounded-lg bg-slate-100 text-slate-600 font-mono font-bold px-3 py-2">{String(i+1).padStart(2,"0")}</div><div className="flex-1"><h4 className="font-bold">{m.title}</h4><p className="text-sm leading-7 text-slate-600 mt-2">{m.brief}</p>{m.learningGuide?.length ? <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-3 mt-3"><p className="text-xs font-bold text-indigo-900">خطوات التحليل المقترحة</p><ol className="list-decimal pr-5 mt-2 space-y-1 text-xs leading-6 text-slate-700">{m.learningGuide.map((step,si)=><li key={si}>{step}</li>)}</ol>{m.deliverable&&<p className="text-xs text-indigo-900 mt-2"><b>المخرج المتوقع:</b> {m.deliverable}</p>}{m.selfCheck?.length ? <div className="mt-3 border-t border-indigo-100 pt-2"><p className="text-[11px] font-bold text-indigo-900">راجع إجابتك قبل اعتمادها</p><ul className="mt-1 space-y-1">{m.selfCheck.map((item,ci)=><li key={ci} className="text-[11px] leading-5 text-slate-600">• {item}</li>)}</ul></div>:null}</div>:null}<div className="rounded-lg bg-blue-50 p-3 mt-3"><div className="text-xs text-blue-700 font-bold">المطلوب منك</div><p className="text-sm text-slate-700 mt-1">{m.objective}</p><details className="mt-2"><summary className="cursor-pointer text-xs font-bold text-blue-700">تلميح تعليمي</summary><p className="text-sm text-slate-600 mt-2">{m.hint}</p></details></div><label className="block mt-4"><span className="text-xs font-bold text-slate-600">إجابتك وتحليلك</span><textarea value={missionAnswers[key] || ""} onChange={e=>setMissionAnswers(old=>({...old,[key]:e.target.value}))} rows={3} maxLength={2000} placeholder="اكتب ما لاحظته، سبب أهمية المشكلة، الأثر المحتمل، والمعالجة المقترحة..." className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"/></label><div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-xs font-bold text-slate-700 mb-2">قائمة مراجعة الإجابة</p>{["حددت الملاحظة أو أصل المشكلة","شرحت الأثر المحتمل بوضوح","قدمت معالجة قابلة للتحقق"].map((label,ri)=><label key={ri} className="flex items-center gap-2 py-1.5 text-xs text-slate-600"><input type="checkbox" checked={!!(reviewChecks[key]||[])[ri]} onChange={e=>setReviewChecks(old=>({...old,[key]:Object.assign([],old[key]||[false,false,false],{[ri]:e.target.checked})}))} className="accent-blue-600"/>{label}</label>)}</div><div className="mt-2 text-[11px] text-slate-400">{(missionAnswers[key]||"").trim().length} / 2000 حرف</div><label className="flex items-center gap-2 mt-4 text-sm font-bold cursor-pointer"><input type="checkbox" checked={!!completed[key]} onChange={e=>setCompleted(old=>({...old,[key]:e.target.checked}))} className="w-4 h-4 accent-emerald-600"/>أنهيت هذه المهمة</label></div></div></article>})}</div>
              <button onClick={()=>setTab("report")} className="mt-5 rounded-xl bg-slate-900 text-white px-5 py-3 font-bold text-sm">انتقل إلى كتابة التقرير</button>
            </div>}
            {tab==="report"&&<div><h3 className="font-bold text-lg">اكتب تقريرك التدريبي</h3><p className="text-sm text-slate-500 mt-1 leading-7">استخدم هذا النموذج لتوثيق ملاحظتك. لا ترسل بيانات حقيقية أو أسراراً أو معلومات شخصية.</p>
              {submitted?<div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5"><div className="flex items-center gap-2 font-bold text-emerald-800"><ClipboardCheck className="w-5 h-5"/>تم إعداد التقرير محلياً</div><p className="text-sm text-emerald-800 mt-2">تم إنشاء تقرير تدريبي داخل هذه الجلسة فقط. لم يُرسل إلى أي جهة خارجية ولا يمثل بلاغاً حقيقياً.</p><div className="mt-4 rounded-xl bg-white border border-emerald-100 p-4 text-sm text-slate-700 space-y-2"><p><b>الهدف:</b> {selected.name}</p><p><b>العنوان:</b> {reportTitle}</p><p><b>الأثر:</b> {severity}</p><p><b>الملخص:</b> {summary}</p><p><b>الأثر المحتمل:</b> {impact}</p><p><b>الدليل التدريبي:</b> {evidence||"لم يذكر"}</p><p><b>المعالجة:</b> {fix}</p></div><div className="flex flex-wrap gap-2 mt-4"><button onClick={async()=>{const text=["تقرير تدريبي - SaTool Bounty Lab","الهدف: "+selected.name,"العنوان: "+reportTitle,"الأثر: "+severity,"الملخص: "+summary,"الأثر المحتمل: "+impact,"الدليل التدريبي: "+(evidence||"لم يذكر"),"المعالجة: "+fix,"تنبيه: تقرير خيالي للتدريب فقط."].join("\n");try{await navigator.clipboard.writeText(text);setCopied(true);}catch{setCopied(false);}}} className="rounded-lg bg-emerald-700 text-white px-4 py-2 text-sm font-bold">{copied?"تم النسخ":"نسخ التقرير"}</button><button onClick={()=>{setSubmitted(false);setCopied(false);}} className="rounded-lg border border-emerald-300 px-4 py-2 text-sm font-bold">تعديل التقرير</button></div><button onClick={()=>downloadReport(selected)} className="mt-3 rounded-lg border border-emerald-300 px-4 py-2 text-sm font-bold text-emerald-800">تنزيل التقرير TXT مع إجابات المهام</button><p className="text-xs text-emerald-800 mt-3">مسودتك محفوظة تلقائياً؛ عند تسجيل الدخول تتم مزامنتها مع حسابك. نزّل التقرير للاحتفاظ بنسخة مستقلة.</p></div>:<div className="space-y-4 mt-5">
                <label className="block"><span className="text-sm font-bold">عنوان الملاحظة</span><input value={reportTitle} onChange={e=>setReportTitle(e.target.value)} maxLength={100} placeholder="مثال: سياسة أمان غير مكتملة" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"/></label>
                <label className="block"><span className="text-sm font-bold">مستوى الأثر التقديري</span><select value={severity} onChange={e=>setSeverity(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm"><option>منخفض</option><option>متوسط</option><option>مرتفع</option><option>حرج</option></select></label>
                <label className="block"><span className="text-sm font-bold">ملخص المشكلة</span><textarea value={summary} onChange={e=>setSummary(e.target.value)} rows={3} maxLength={1200} placeholder="اشرح الملاحظة ضمن السيناريو التدريبي..." className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"/></label>
                <label className="block"><span className="text-sm font-bold">الأثر المحتمل</span><textarea value={impact} onChange={e=>setImpact(e.target.value)} rows={2} maxLength={800} placeholder="ما الذي قد يتأثر؟ ولماذا؟" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"/></label>
                <label className="block"><span className="text-sm font-bold">الدليل من السيناريو</span><textarea value={evidence} onChange={e=>setEvidence(e.target.value)} rows={2} maxLength={800} placeholder="اذكر وصف الدليل الافتراضي دون أسرار أو بيانات شخصية..." className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"/></label>
                <label className="block"><span className="text-sm font-bold">التوصية والمعالجة</span><textarea value={fix} onChange={e=>setFix(e.target.value)} rows={3} maxLength={1200} placeholder="اكتب خطوات إصلاح واضحة وكيف يمكن التحقق منها..." className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"/></label>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-500">لإكمال التقرير: العنوان 5 أحرف على الأقل، الملخص 20 حرفاً، الأثر 10 أحرف، والتوصية 15 حرفاً.</div>
                <button disabled={!reportReady} onClick={()=>setSubmitted(true)} className="rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white px-5 py-3 font-bold text-sm flex items-center gap-2"><FileText className="w-4 h-4"/>إنشاء التقرير التدريبي</button>
              </div>}
            </div>}
          </div>
          <aside className="space-y-3">
            <div className="rounded-xl border border-slate-200 p-4"><div className="text-xs text-slate-500">تقدم السيناريو</div><div className="text-3xl font-black mt-2">{selected.missions.filter((_,i)=>completed[selected.id+":"+i]).length}<span className="text-base text-slate-400"> / {selected.missions.length}</span></div><div className="h-2 rounded-full bg-slate-100 mt-3 overflow-hidden"><div className="h-full bg-emerald-500" style={{width:(selected.missions.filter((_,i)=>completed[selected.id+":"+i]).length/selected.missions.length)*100+"%"}}/></div><p className="text-xs text-slate-500 mt-3">تُحفظ حالة المهمة وإجابتك محلياً على هذا الجهاز.</p></div>
            <div className="rounded-xl border border-slate-200 p-4"><div className="flex items-center gap-2 font-bold text-sm"><Clock3 className="w-4 h-4 text-blue-600"/>الوقت المقترح</div><p className="text-sm text-slate-600 mt-2">{selected.duration}</p><div className="flex items-center gap-2 font-bold text-sm mt-4"><Award className="w-4 h-4 text-blue-600"/>المستوى</div><p className="text-sm text-slate-600 mt-2">{selected.level}</p></div>
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs leading-6 text-amber-900"><div className="flex gap-2 items-center font-bold"><AlertTriangle className="w-4 h-4"/>تنبيه النطاق</div>كل ما في هذا المختبر سيناريو تعليمي خيالي. لا تختبر مواقع أو حسابات أو شبكات حقيقية، ولا توجد مكافآت مالية أو بلاغات فعلية.</div>
            <button onClick={()=>{setCompleted(old=>{const next={...old};selected.missions.forEach((_,i)=>delete next[selected.id+":"+i]);return next;});}} className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-500 hover:bg-slate-50 flex items-center justify-center gap-2"><RotateCcw className="w-3.5 h-3.5"/>إعادة ضبط تقدم هذا السيناريو</button>
          </aside>
        </div>
      </div>
    </div>}
  </main>;
}
