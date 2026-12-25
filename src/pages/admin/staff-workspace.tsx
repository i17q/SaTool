import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Activity, AlertTriangle, Bot, BookOpen, CheckCircle2, ClipboardList, FileBarChart2, Plus, Users } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AdminShell, { box, btn, btn2, inp } from "@/components/admin/AdminShell";

type Task = { id:number; title:string; description:string; category:string; assignedTo:number; assignedName?:string|null; assignedRole?:string|null; status:string; dueAt:string|null; completionNote:string; createdAt:string; };
type Staff = { id:number; username:string; displayName:string; role:string; status:string; warnings:number; activityCount:number; archived?:boolean; };
type Warning = { id:number; staffId:number; staffName?:string|null; issuer:string; reason:string; number:number; at:string; };
type Overview = { role:string; roleLabel:string; status:string; month:string; tasks:{total:number;completed:number;open:number}; activityCount:number; warnings:number; warningLimit:number; reviewRequired:boolean; monthlyReport?:{report:Monthly;generatedAt:string}|null; };
type Monthly = { month:string; activityCount:number; completedTasks:number; tasks:{id:number;title:string;category:string;status:string;completionNote?:string;createdAt:string;completedAt:string|null}[]; activity:{action:string;summary:string;route:string;at:string}[]; warnings:{number:number;reason:string;at:string}[]; };

const roleName:Record<string,string> = { admin:"مدير النظام", supervisor:"مشرف", moderator:"مودريتر", trainer:"مدرب", user:"مستخدم" };
const statusName:Record<string,string> = { pending:"جديدة", in_progress:"قيد التنفيذ", completed:"مكتملة", active:"نشط", inactive_review:"مراجعة عدم النشاط", review_required:"مراجعة الإنذارات", suspended:"موقوف مؤقتاً", dismissed:"منتهي التكليف" };
const categoryName:Record<string,string> = { content:"محتوى تعليمي", moderation:"إشراف المجتمع", support:"الدعم", quality:"مراجعة الجودة", research:"بحث وتطوير", general:"عامة" };

function Metric({ label, value, icon:Icon }: {label:string;value:string|number;icon:any}) {
  return <div className={box}><div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{label}</span><Icon size={17} className="text-cyan-300"/></div><div className="mt-2 text-2xl font-black tabular-nums">{value}</div></div>;
}

export default function StaffWorkspacePage() {
  const { user } = useAuth();
  const role = user?.role || "user";
  const isLead = role === "admin" || role === "supervisor";
  const isAdmin = role === "admin";
  const [overview,setOverview] = useState<Overview|null>(null);
  const [tasks,setTasks] = useState<Task[]>([]);
  const [team,setTeam] = useState<Staff[]>([]);
  const [warnings,setWarnings] = useState<Warning[]>([]);
  const [report,setReport] = useState<Monthly|null>(null);
  const [message,setMessage] = useState("");
  const [assistantQuestion,setAssistantQuestion] = useState("");
  const [assistantAnswer,setAssistantAnswer] = useState("");
  const [assistantBusy,setAssistantBusy] = useState(false);
  const [taskTitle,setTaskTitle] = useState("");
  const [taskDescription,setTaskDescription] = useState("");
  const [taskAssignee,setTaskAssignee] = useState("");
  const [taskCategory,setTaskCategory] = useState("general");
  const [taskDue,setTaskDue] = useState("");
  const [warningTarget,setWarningTarget] = useState("");
  const [warningReason,setWarningReason] = useState("");
  const [reportTarget,setReportTarget] = useState("");
  const [completionNotes,setCompletionNotes] = useState<Record<number,string>>({});

  const load = async () => {
    setMessage("");
    try {
      const [o,t,w] = await Promise.all([
        api<Overview>("GET","/api/staff/overview"),
        api<{tasks:Task[]}>("GET","/api/staff/tasks"),
        api<{warnings:Warning[]}>("GET","/api/staff/warnings"),
      ]);
      setOverview(o); setTasks(t.tasks); setWarnings(w.warnings); if(o.monthlyReport?.report) setReport(o.monthlyReport.report);
    } catch(e) { setMessage(errorMessage(e)); }
    if(isLead) {
      try { const r=await api<{team:Staff[]}>("GET","/api/staff/team"); setTeam(r.team); }
      catch(e) { setMessage(errorMessage(e)); }
    }
  };
  useEffect(()=>{ void load(); },[user?.id,role]);

  const openTasks = useMemo(()=>tasks.filter(t=>t.status!=="completed"),[tasks]);
  const selectedReportTarget = isLead && reportTarget ? reportTarget : "";
  const generateReport = async () => {
    try {
      const suffix = selectedReportTarget ? "?staffId="+encodeURIComponent(selectedReportTarget) : "";
      const r = await api<{report:Monthly}>("GET","/api/staff/reports/monthly"+suffix);
      setReport(r.report); setMessage("تم تحديث التقرير الشهري من سجل الأنشطة والمهام.");
    } catch(e) { setMessage(errorMessage(e)); }
  };
  const createTask = async () => {
    try {
      await api("POST","/api/staff/tasks",{title:taskTitle,description:taskDescription,assignedTo:Number(taskAssignee),category:taskCategory,dueAt:taskDue || null});
      setTaskTitle("");setTaskDescription("");setTaskAssignee("");setTaskDue("");setMessage("تم إنشاء المهمة وتسجيلها في سجل العمل."); await load();
    } catch(e) { setMessage(errorMessage(e)); }
  };
  const updateTask = async (task:Task) => {
    const status = task.status==="pending" ? "in_progress" : task.status==="in_progress" ? "completed" : "pending";
    const note = completionNotes[task.id] ?? task.completionNote ?? "";
    if(status==="completed" && note.trim().length<10) { setMessage("اكتب ملخصاً مختصراً للإنجاز قبل إغلاق المهمة (10 أحرف على الأقل)."); return; }
    try { await api("PATCH","/api/staff/tasks/"+task.id,{status,completionNote:status==="completed"?note:task.completionNote}); await load(); }
    catch(e) { setMessage(errorMessage(e)); }
  };
  const issueWarning = async () => {
    try { await api("POST","/api/staff/warnings",{staffId:Number(warningTarget),reason:warningReason}); setWarningReason("");setWarningTarget("");setMessage("تم توثيق الإنذار."); await load(); }
    catch(e) { setMessage(errorMessage(e)); }
  };
  const changeRole = async (id:number, nextRole:string) => {
    try { await api("POST","/api/staff/roles/"+id,{role:nextRole}); setMessage("تم تحديث الرتبة وإبطال الجلسات القديمة."); await load(); }
    catch(e) { setMessage(errorMessage(e)); }
  };
  const changeStatus = async (id:number,status:string) => {
    try { await api("POST","/api/staff/members/"+id+"/status",{status}); setMessage(status==="dismissed"?"تم إنهاء الصلاحية الإدارية وإرجاع الحساب إلى مستخدم.":"تم تحديث حالة الموظف."); await load(); }
    catch(e) { setMessage(errorMessage(e)); }
  };
  const askAssistant = async () => {
    if(!assistantQuestion.trim()) return;
    setAssistantBusy(true);setAssistantAnswer("");
    try { const r=await api<{answer:string;provider:string|null}>("POST","/api/staff/assistant",{question:assistantQuestion});setAssistantAnswer(r.answer); }
    catch(e) { setAssistantAnswer(errorMessage(e)); }
    finally { setAssistantBusy(false); }
  };
  const title = role==="admin" ? "عمليات الفريق والإدارة" : role==="supervisor" ? "لوحة المشرف" : role==="moderator" ? "لوحة المودريتر" : "مساحة المدرب";
  const subtitle = role==="admin" ? "إدارة الرتب والمهام ومراجعة أداء الفريق." : role==="supervisor" ? "إدارة جودة المحتوى وتوزيع العمل ومتابعة الفريق." : role==="moderator" ? "مساحة عمل المجتمع والبلاغات والتذاكر." : "مساحة بناء المسارات والدروس والتطبيقات العملية.";
  const teamOptions = team.filter(x=>["supervisor","moderator","trainer"].includes(x.role) && x.status !== "suspended" && (isAdmin || ["moderator","trainer"].includes(x.role)));

  return <AdminShell title={title} subtitle={subtitle} msg={message}>
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Metric label="مهام هذا الشهر" value={overview?.tasks.total ?? "—"} icon={ClipboardList}/>
      <Metric label="مهام مكتملة" value={overview?.tasks.completed ?? "—"} icon={CheckCircle2}/>
      <Metric label="إجراءات موثقة" value={overview?.activityCount ?? "—"} icon={Activity}/>
      <Metric label="الإنذارات" value={(overview?.warnings ?? "—")+" / 3"} icon={AlertTriangle}/>
    </section>

    {overview?.reviewRequired && <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-200">وصل سجل الإنذارات إلى ثلاثة. الحالة تتطلب مراجعة الإدارة العليا قبل اتخاذ قرار إداري.</div>}
    {overview?.status && overview.status!=="active" && <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm">حالة الحساب الإداري: {statusName[overview.status] || overview.status}</div>}

    {role==="trainer" && <section className={box+" space-y-3 border-cyan-400/30"}>
      <div><p className="text-xs font-bold text-cyan-300">ابدأ من هنا</p><h2 className="mt-1 text-lg font-bold">مساحة بناء الدروس والمسارات</h2><p className="mt-1 text-sm text-muted-foreground">أنشئ درساً، رتّب الوحدات، واسحب الدروس داخل لوحة المسار. احفظ كمسودة قبل النشر.</p></div>
      <Link href="/admin/learn" className={btn+" inline-flex w-full justify-center sm:w-auto"}><BookOpen size={17}/> فتح محرر خارطة التعلم</Link>
    </section>}

    <section className={box+" space-y-3"}>
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold">مهامي الحالية</h2><p className="mt-1 text-xs text-muted-foreground">تُسجّل المهام والإنجازات باسم منفّذها في التقرير الشهري.</p></div><button className={btn2} onClick={()=>void load()}>تحديث</button></div>
      {openTasks.length===0 && <p className="text-sm text-muted-foreground">لا توجد مهام مفتوحة حالياً.</p>}
      <div className="grid gap-2">{tasks.map(t=><article key={t.id} className="rounded-xl border border-border/70 bg-background/40 p-3">
        <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-semibold">{t.title}</h3><p className="mt-1 text-xs text-muted-foreground">{categoryName[t.category]||t.category} · {statusName[t.status]||t.status}{t.assignedName ? " · "+t.assignedName : ""}</p>{t.description&&<p className="mt-2 text-sm leading-6">{t.description}</p>}</div><button className={btn2} disabled={t.status==="completed"} onClick={()=>void updateTask(t)}>{t.status==="pending"?"بدء المهمة":t.status==="in_progress"?"تسجيل الإنجاز":"مكتملة"}</button></div>
        {t.status==="in_progress"&&<textarea className={inp+" mt-3"} rows={2} placeholder="اكتب ملخص الإنجاز وما تم تقديمه..." value={completionNotes[t.id] ?? t.completionNote ?? ""} onChange={e=>setCompletionNotes(v=>({...v,[t.id]:e.target.value}))}/>}
        {t.dueAt&&<p className="mt-2 text-xs text-muted-foreground">الموعد: {new Date(t.dueAt).toLocaleDateString("ar-AE")}</p>}
      </article>)}</div>
    </section>

    {isLead && <details className={box+" space-y-3"}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold"><span className="flex items-center gap-2"><Plus size={18} className="text-cyan-300"/>تكليف عضو بمهمة</span><span className="text-xs font-normal text-muted-foreground">فتح النموذج ⌄</span></summary>
      <section className="mt-3 space-y-3">
      <div className="flex items-center gap-2"><Plus size={18} className="text-cyan-300"/><h2 className="font-bold">تكليف عضو بمهمة</h2></div>
      <div className="grid gap-3 md:grid-cols-2">
        <input className={inp} placeholder="عنوان المهمة" value={taskTitle} onChange={e=>setTaskTitle(e.target.value)}/>
        <select className={inp} value={taskAssignee} onChange={e=>setTaskAssignee(e.target.value)}><option value="">اختر الموظف</option>{teamOptions.map(m=><option key={m.id} value={m.id}>{m.displayName||m.username} — {roleName[m.role]}</option>)}</select>
        <select className={inp} value={taskCategory} onChange={e=>setTaskCategory(e.target.value)}>{Object.entries(categoryName).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
        <input className={inp} type="date" value={taskDue} onChange={e=>setTaskDue(e.target.value)}/>
      </div>
      <textarea className={inp} rows={3} placeholder="وصف المهمة ومعيار قبول الإنجاز" value={taskDescription} onChange={e=>setTaskDescription(e.target.value)}/>
      <button className={btn} disabled={!taskTitle.trim()||!taskAssignee} onClick={()=>void createTask()}>إسناد المهمة</button>
      </section></details>}

    {isLead && <details className={box+" space-y-3"}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold"><span className="flex items-center gap-2"><Users size={18} className="text-cyan-300"/>الفريق وحالة الأداء</span><span className="text-xs text-muted-foreground">عرض التفاصيل ⌄</span></summary>
      <div className="mt-3 space-y-3">
      {team.length===0&&<p className="text-sm text-muted-foreground">لا توجد رتب إدارية مسجلة بعد.</p>}
      {team.map(m=><div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 p-3">
        <div className="min-w-0"><b>{m.displayName||m.username}</b><p className="text-xs text-muted-foreground">@{m.username} · {m.activityCount} إجراء هذا الشهر · {m.warnings}/3 إنذارات {m.archived ? "· أرشيف الموظفين" : ""}</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{statusName[m.status] || m.status}</span>
          {isAdmin&&<select className="rounded-lg border bg-background px-2 py-2 text-xs" value={m.role} onChange={e=>void changeRole(m.id,e.target.value)}><option value="supervisor">مشرف</option><option value="moderator">مودريتر</option><option value="trainer">مدرب</option><option value="user">مستخدم</option></select>}
          {isLead&&(isAdmin||["moderator","trainer"].includes(m.role))&&["supervisor","moderator","trainer"].includes(m.role)&&<select className="rounded-lg border bg-background px-2 py-2 text-xs" value={m.status} onChange={e=>void changeStatus(m.id,e.target.value)}><option value="active">نشط</option><option value="inactive_review">مراجعة عدم النشاط</option><option value="review_required">مراجعة الإنذارات</option><option value="suspended">موقوف مؤقتاً</option><option value="dismissed">إنهاء التكليف</option></select>}
          {["supervisor","moderator","trainer"].includes(m.role) && (isAdmin || m.role !== "supervisor") && <button className={btn2} onClick={()=>setWarningTarget(String(m.id))}>إنذار</button>}
          <button className={btn2} onClick={()=>{setReportTarget(String(m.id));void api<{report:Monthly}>("GET","/api/staff/reports/monthly?staffId="+m.id).then(r=>setReport(r.report)).catch(e=>setMessage(errorMessage(e)));}}>تقرير</button>
        </div>
      </div>)}
      {warningTarget&&<div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3 space-y-2"><p className="text-sm font-semibold">إصدار إنذار موثّق</p><textarea className={inp} rows={2} placeholder="سبب واضح ومحدد (10 أحرف على الأقل)" value={warningReason} onChange={e=>setWarningReason(e.target.value)}/><div className="flex gap-2"><button className={btn} disabled={warningReason.trim().length<10} onClick={()=>void issueWarning()}>تأكيد الإنذار</button><button className={btn2} onClick={()=>{setWarningTarget("");setWarningReason("");}}>إلغاء</button></div></div>}
      </div>
    </details>}

    {isLead && <details className={box+" space-y-3"}>
      <summary className="cursor-pointer list-none font-bold">التقارير الشهرية <span className="float-left text-xs font-normal text-muted-foreground">عرض التفاصيل ⌄</span></summary>
      <div className="mt-3 flex flex-wrap gap-2"><select className={inp+" max-w-xs"} value={reportTarget} onChange={e=>setReportTarget(e.target.value)}><option value="">تقريري أنا</option>{team.map(m=><option key={m.id} value={m.id}>{m.displayName||m.username} — {roleName[m.role]}</option>)}</select><button className={btn} onClick={()=>void generateReport()}>تجميع التقرير</button></div>
    </details>}
    {!isLead && <section className={box+" space-y-2"}><div className="flex items-center gap-2"><AlertTriangle size={18} className="text-cyan-300"/><h2 className="font-bold">سجل الإنذارات</h2></div>{warnings.length?warnings.map(w=><p key={w.id} className="text-sm">الإنذار {w.number}/3 — {w.reason} <span className="text-xs text-muted-foreground">{new Date(w.at).toLocaleDateString("ar-AE")}</span></p>):<p className="text-sm text-muted-foreground">لا توجد إنذارات مسجلة.</p>}</section>}

    {report&&<details className={box+" space-y-3"}><summary className="cursor-pointer list-none font-bold">التقرير التفصيلي لشهر {report.month} <span className="float-left text-xs font-normal text-muted-foreground">عرض التفاصيل ⌄</span></summary><section className="mt-3 space-y-3"><div className="flex items-center gap-2"><FileBarChart2 size={18} className="text-cyan-300"/><h2 className="font-bold">تقرير {report.month}</h2></div><div className="grid grid-cols-2 gap-3"><Metric label="إجراءات موثقة" value={report.activityCount} icon={Activity}/><Metric label="مهام مكتملة" value={report.completedTasks} icon={CheckCircle2}/></div><h3 className="text-sm font-bold">المهام</h3>{report.tasks.map(t=><p key={t.id} className="text-sm">{t.title} — {statusName[t.status]||t.status}{t.completionNote ? " · "+t.completionNote : ""}</p>)}<h3 className="text-sm font-bold">سجل العمل</h3>{report.activity.slice(0,30).map((a,i)=><p key={i} className="text-xs text-muted-foreground">{new Date(a.at).toLocaleString("ar-AE")} · {a.summary}</p>)}{report.warnings.length>0&&<p className="text-sm text-amber-300">عدد الإنذارات خلال الشهر: {report.warnings.length}</p>}</section></details>}

    <details className={box+" space-y-3"}><summary className="flex cursor-pointer list-none items-center gap-2 font-bold"><Bot size={18} className="text-cyan-300"/>مساعد الرتبة الذكي</summary><section className="mt-3 space-y-3">
      <div className="flex items-center gap-2"><Bot size={20} className="text-cyan-300"/><div><h2 className="font-bold">{role==="moderator"?"مساعد المودريتر":role==="supervisor"?"مساعد المشرف":role==="trainer"?"مساعد المدرب":"مساعد مدير النظام"}</h2><p className="text-xs text-muted-foreground">مساعد خاص بالرتبة، يلتزم بحدود صلاحياتك.</p></div></div>
      <textarea className={inp} rows={3} placeholder="اكتب ما تحتاج مساعدة فيه: تخطيط مهمة، مراجعة محتوى، بلاغ، أو فكرة تطوير..." value={assistantQuestion} onChange={e=>setAssistantQuestion(e.target.value)}/>
      <button className={btn} disabled={assistantBusy||!assistantQuestion.trim()} onClick={()=>void askAssistant()}>{assistantBusy?"جارٍ التفكير...":"اسأل مساعد الرتبة"}</button>
      {assistantAnswer&&<div className="whitespace-pre-wrap rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-7">{assistantAnswer}</div>}
    </section></details>

    {role==="trainer"&&<details className={box+" space-y-2"}><summary className="cursor-pointer list-none font-bold">مصادر تعليمية مساعدة <span className="float-left text-xs font-normal text-muted-foreground">عرض المصادر ⌄</span></summary><div className="mt-3 flex flex-wrap gap-3 text-sm"><a className="text-cyan-300 underline" href="https://portswigger.net/web-security" target="_blank" rel="noreferrer">Web Security Academy</a><a className="text-cyan-300 underline" href="https://skillsforall.com/" target="_blank" rel="noreferrer">Cisco Skills for All</a></div></details>}
    {role==="moderator"&&<section className={box+" space-y-2"}><h2 className="font-bold">أدوات المودريتر</h2><div className="flex flex-wrap gap-2"><Link className={btn2} href="/admin/chat">مراجعة البلاغات</Link><Link className={btn2} href="/admin/tickets">تذاكر الدعم</Link><Link className={btn2} href="/admin/users">حسابات الأعضاء</Link></div></section>}
    {role==="supervisor"&&<section className={box+" space-y-2"}><h2 className="font-bold">إدارة الجودة والمحتوى</h2><div className="flex flex-wrap gap-2"><Link className={btn2} href="/admin/learn">محرر خارطة التعلم</Link><Link className={btn2} href="/admin/learning">أداء التعلم</Link><Link className={btn2} href="/admin/submissions">مراجعة التسليمات</Link></div></section>}
  </AdminShell>;
}
