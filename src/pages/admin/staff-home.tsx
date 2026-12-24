import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AdminShell, { box, btn2, inp, btn } from "@/components/admin/AdminShell";
import { Bot, CalendarClock, CheckCircle2, ClipboardList, FileText, Flag, GraduationCap, MessageSquare, Send, ShieldAlert, Sparkles, Users } from "lucide-react";

type Task = { id:number; title:string; description:string; category:string; status:string; due_at:string|null; resource_url:string|null; evidence:string; created_at:string; display_name?:string; username?:string; role?:string };
type Warning = { id:number; reason:string; evidence:string; status:string; created_at:string };
type Metrics = { tasksApproved:number; tasksSubmitted:number; tasksPending:number; successfulAdminActions:number; activeWarnings:number };
type Report = { id:number; period:string; metrics:Metrics; reflection:string; status:string; review_note:string };
type Staff = { id:number; display_name:string; username:string; role:string; pending_tasks:number; active_warnings:number };
type Workspace = { staff:{id:number;display_name:string;username:string;role:string}; period:string; metrics:Metrics; tasks:Task[]; warnings:Warning[]; reports:Report[]; staffDirectory:Staff[]; managedTasks:Task[] };
type ChatLine = { role:"user"|"assistant"; content:string };

const ROLE_NAME:Record<string,string> = { moderator:"المودريتر", supervisor:"المشرف", trainer:"المدرب" };
const ROLE_ASSISTANT:Record<string,string> = { moderator:"مساعد المودريتر", supervisor:"مساعد المشرف", trainer:"مساعد المدرب" };
const QUICK:Record<string,{href:string;title:string;desc:string}[]> = {
  moderator:[
    {href:"/admin/chat",title:"مركز البلاغات",desc:"مراجعة البلاغات وسلامة المجتمع"},
    {href:"/admin/tickets",title:"تذاكر الدعم",desc:"متابعة طلبات الأعضاء والرد عليها"},
    {href:"/admin/users",title:"إدارة الأعضاء",desc:"مراجعة الحسابات والإجراءات المسموحة"},
    {href:"/admin/submissions",title:"التسليمات",desc:"متابعة المشاركات والبلاغات"},
  ],
  supervisor:[
    {href:"/admin/learn",title:"محرر خارطة التعلم",desc:"إدارة المسارات والوحدات والدروس"},
    {href:"/admin/learning",title:"جودة التعلم",desc:"تحليل التقدم وصعوبة الدروس"},
    {href:"/admin/specializations",title:"التخصصات",desc:"إدارة المسارات والتخصصات التعليمية"},
  ],
  trainer:[
    {href:"/admin/learn",title:"استوديو خارطة التعلم",desc:"تحرير المسارات والدروس المسندة إليك"},
  ],
};

function Metric({label,value,hint,icon:Icon}:{label:string;value:number|string;hint?:string;icon:any}) {
  return <div className={box}><div className="flex items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-black tabular-nums text-cyan-300">{value}</p>{hint&&<p className="mt-1 text-xs text-muted-foreground">{hint}</p>}</div><span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Icon size={20}/></span></div></div>;
}

function StaffAssistant({role}:{role:string}) {
  const [question,setQuestion]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [history,setHistory]=useState<ChatLine[]>([]);
  const send=async()=>{
    const q=question.trim(); if(!q||busy)return;
    setQuestion(""); setError(""); setBusy(true);
    try {
      const r=await api<{answer:string}>("POST","/api/ai/ask",{question:q,history,mode:"staff"});
      setHistory((h)=>[...h,{role:"user",content:q},{role:"assistant",content:r.answer}].slice(-10));
    } catch(e) { setError(errorMessage(e)); setQuestion(q); }
    finally { setBusy(false); }
  };
  return <section className={box+" space-y-3"} aria-label={ROLE_ASSISTANT[role]}>
    <div className="flex items-center gap-2"><span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Bot size={21}/></span><div><h2 className="font-bold">{ROLE_ASSISTANT[role]}</h2><p className="text-xs text-muted-foreground">مساعد متخصص في مسؤوليات رتبتك، يخطط ويقترح ويراجع معك.</p></div></div>
    <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl bg-background/50 p-3">
      {history.length===0&&<p className="text-sm text-muted-foreground">اسأله عن مهامك أو اطلب منه صياغة رد أو خطة عمل أو مراجعة محتوى.</p>}
      {history.map((m,i)=><div key={i} className={m.role==="user"?"mr-8 rounded-xl bg-cyan-400/10 p-3 text-sm":"ml-4 rounded-xl border border-border p-3 text-sm"}><p className="mb-1 text-[10px] font-bold text-cyan-300">{m.role==="user"?"أنت":ROLE_ASSISTANT[role]}</p><p className="whitespace-pre-wrap leading-6">{m.content}</p></div>)}
      {busy&&<p className="text-xs text-muted-foreground">المساعد يجهز الرد…</p>}
    </div>
    {error&&<p role="alert" className="text-xs text-rose-400">{error}</p>}
    <div className="flex gap-2"><input className={inp} value={question} onChange={(e)=>setQuestion(e.target.value)} onKeyDown={(e)=>e.key==="Enter"&&send()} placeholder="اكتب طلبك للمساعد…"/><button className={btn} disabled={busy||!question.trim()} onClick={send} aria-label="إرسال"><Send size={17}/></button></div>
  </section>;
}

function TaskCard({task,onUpdate,canReview}:{task:Task;onUpdate:(id:number,body:any)=>Promise<void>;canReview:boolean}) {
  const [evidence,setEvidence]=useState(task.evidence||"");
  const [busy,setBusy]=useState(false);
  const act=async(body:any)=>{setBusy(true);try{await onUpdate(task.id,body);}finally{setBusy(false);}};
  const statusLabel:Record<string,string>={open:"جديدة",in_progress:"قيد التنفيذ",submitted:"بانتظار المراجعة",approved:"معتمدة",revision:"تحتاج تعديلاً",cancelled:"ملغاة"};
  return <article className="rounded-xl border border-border/80 bg-background/45 p-3">
    <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-semibold">{task.title}</h3><p className="mt-1 text-xs text-muted-foreground">{task.description}</p>{task.display_name&&<p className="mt-1 text-xs text-cyan-300">{task.display_name} · {ROLE_NAME[task.role||""]||task.role}</p>}</div><span className="rounded-full border border-cyan-300/20 px-2 py-1 text-[11px] text-cyan-200">{statusLabel[task.status]||task.status}</span></div>
    {task.resource_url&&<a className="mt-2 inline-block text-xs text-cyan-300 underline" href={task.resource_url} target="_blank" rel="noreferrer">مورد التدريب العملي</a>}
    {["open","in_progress","revision"].includes(task.status)&&<div className="mt-3 space-y-2"><textarea className={inp} rows={2} value={evidence} onChange={(e)=>setEvidence(e.target.value)} placeholder="اكتب ملخص العمل أو رابط التسليم أو ما أنجزته…"/><div className="flex flex-wrap gap-2">{task.status==="open"&&<button className={btn2} disabled={busy} onClick={()=>act({status:"in_progress"})}>بدء المهمة</button>}<button className={btn} disabled={busy||!evidence.trim()} onClick={()=>act({status:"submitted",evidence})}>إرسال للمراجعة</button></div></div>}
    {task.evidence&&task.status!=="open"&&<p className="mt-2 whitespace-pre-wrap rounded-lg bg-secondary/40 p-2 text-xs">{task.evidence}</p>}
    {canReview&&task.status==="submitted"&&<div className="mt-3 flex gap-2"><button className={btn} disabled={busy} onClick={()=>act({action:"review",status:"approved"})}>اعتماد الإنجاز</button><button className={btn2} disabled={busy} onClick={()=>act({action:"review",status:"revision"})}>طلب تعديل</button></div>}
  </article>;
}

export default function StaffHome() {
  const {user}=useAuth();
  const role=user?.role||"";
  const [data,setData]=useState<Workspace|null>(null);
  const [msg,setMsg]=useState("");
  const [loading,setLoading]=useState(true);
  const [reflection,setReflection]=useState("");
  const [taskTitle,setTaskTitle]=useState("");
  const [taskDescription,setTaskDescription]=useState("");
  const [taskAssignee,setTaskAssignee]=useState("");
  const [taskDue,setTaskDue]=useState("");
  const [taskUrl,setTaskUrl]=useState("");
  const [creating,setCreating]=useState(false);
  const isSupervisor=role==="supervisor";
  const canAssign=isSupervisor;
  const isManager=isSupervisor;
  const load=useCallback(async()=>{
    try { const r=await api<Workspace>("GET","/api/staff/workspace");setData(r);const draft=r.reports.find(x=>x.period===r.period);if(draft)setReflection(draft.reflection||""); }
    catch(e){setMsg(errorMessage(e));}
    finally{setLoading(false);}
  },[]);
  useEffect(()=>{load();},[load]);
  const updateTask=async(id:number,body:any)=>{try{await api("PATCH",`/api/staff/tasks/${id}`,body);await load();}catch(e){setMsg(errorMessage(e));}};
  const createTask=async()=>{
    if(!taskTitle.trim()||!taskDescription.trim()||!taskAssignee)return;
    setCreating(true);setMsg("");
    try{await api("POST","/api/staff/tasks",{assignedTo:Number(taskAssignee),title:taskTitle,description:taskDescription,dueAt:taskDue||undefined,resourceUrl:taskUrl||undefined});setTaskTitle("");setTaskDescription("");setTaskDue("");setTaskUrl("");setTaskAssignee("");await load();setMsg("تم إسناد المهمة.");}
    catch(e){setMsg(errorMessage(e));}finally{setCreating(false);}
  };
  const submitReport=async()=>{
    try{await api("POST","/api/staff/reports/submit",{period:data?.period,reflection});await load();setMsg("تم إرسال تقريرك الشهري للمراجعة.");}
    catch(e){setMsg(errorMessage(e));}
  };
  const currentReport=data?.reports.find(r=>r.period===data.period);
  const managedTasks=data?.managedTasks||[];
  const links=QUICK[role]||[];
  const pending=useMemo(()=>data?.tasks.filter(t=>["open","in_progress","revision"].includes(t.status)).length||0,[data]);
  if(!user)return null;
  return <AdminShell title={ROLE_NAME[role]?"لوحة "+ROLE_NAME[role]:"لوحة الفريق"} subtitle={`مساحة عمل مستقلة · ${ROLE_ASSISTANT[role]||"مساعد الإدارة"} · سجّل عملك وتابع مهامك`} msg={msg}>
    {loading?<div className={box}>جارٍ تحميل مساحة العمل…</div>:data&&<>
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric label="المهام المفتوحة" value={pending} hint="تحتاج إلى تنفيذ أو استكمال" icon={ClipboardList}/>
        <Metric label="إنجازات معتمدة" value={data.metrics.tasksApproved} hint="في الشهر الحالي" icon={CheckCircle2}/>
        <Metric label="تسليمات للمراجعة" value={data.metrics.tasksSubmitted} icon={FileText}/>
        <Metric label="الإنذارات النشطة" value={data.metrics.activeWarnings+"/3"} hint="ثلاثة إنذارات تستدعي مراجعة إدارية" icon={ShieldAlert}/>
      </section>

      {data.metrics.activeWarnings>=3&&<div className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-200">وصل عدد الإنذارات النشطة إلى ثلاثة. الحساب في حالة مراجعة إدارية؛ لا يتم إنهاء التكليف آلياً دون مراجعة الإدارة العليا.</div>}

      <div className="grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
        <section className={box+" space-y-3"}>
          <div className="flex items-center justify-between"><h2 className="font-bold">مهامي</h2><span className="text-xs text-muted-foreground">{data.tasks.length} مهمة</span></div>
          {data.tasks.length===0?<p className="text-sm text-muted-foreground">لا توجد مهام مسندة إليك حالياً. تابع لوحة العمل أو اطلب من المشرف تحديد الأولويات.</p>:<div className="space-y-2">{data.tasks.map(t=><TaskCard key={t.id} task={t} onUpdate={updateTask} canReview={false}/>)}</div>}
        </section>
        <div className="space-y-4">
          <section className={box+" space-y-3"}>
            <div className="flex items-center gap-2"><CalendarClock size={18} className="text-cyan-300"/><h2 className="font-bold">التقرير الشهري · {data.period}</h2></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-secondary/40 p-3">إجراءات ناجحة <b className="block text-lg">{data.metrics.successfulAdminActions}</b></div>
              <div className="rounded-lg bg-secondary/40 p-3">مهام معلقة <b className="block text-lg">{data.metrics.tasksPending}</b></div>
            </div>
            <textarea className={inp} rows={5} value={reflection} onChange={(e)=>setReflection(e.target.value)} placeholder="اكتب ملخصاً واضحاً: ما الذي أنجزته؟ ما أثره على SaTool؟ ما الذي يحتاج متابعة؟"/>
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">الحالة: {currentReport?.status==="approved"?"معتمد":currentReport?.status==="submitted"?"مرسل للمراجعة":currentReport?.status==="revision"?"يحتاج تعديلاً":"مسودة"}</span><button className={btn} disabled={!reflection.trim()||currentReport?.status==="approved"} onClick={submitReport}>إرسال التقرير</button></div>
            {currentReport?.review_note&&<p className="rounded-lg bg-secondary/40 p-2 text-xs">ملاحظة الإدارة: {currentReport.review_note}</p>}
          </section>
          <section className={box+" space-y-2"}>
            <div className="flex items-center gap-2"><Flag size={18} className="text-amber-300"/><h2 className="font-bold">سجل الإنذارات</h2></div>
            {data.warnings.length===0?<p className="text-sm text-muted-foreground">لا توجد إنذارات مسجلة.</p>:data.warnings.map(w=><div key={w.id} className="rounded-lg border border-border p-3"><div className="flex justify-between gap-2 text-xs"><b>{w.status==="active"?"نشط":w.status}</b><span className="text-muted-foreground">{new Date(w.created_at).toLocaleDateString("ar")}</span></div><p className="mt-1 text-sm">{w.reason}</p>{w.evidence&&<p className="mt-1 text-xs text-muted-foreground">{w.evidence}</p>}</div>)}
          </section>
        </div>
      </div>

      {canAssign&&<section className={box+" space-y-3"}>
        <div className="flex items-center gap-2"><Users size={18} className="text-cyan-300"/><h2 className="font-bold">إسناد مهمة للفريق</h2></div>
        <p className="text-xs text-muted-foreground">يمكن للمشرف إسناد مهام للمودريتر والمدرب. تغيير الرتب والإنذارات الرسمية من اختصاص الإدارة العليا.</p>
        <div className="grid gap-2 md:grid-cols-2">
          <select className={inp} value={taskAssignee} onChange={e=>setTaskAssignee(e.target.value)}><option value="">اختر الموظف</option>{data.staffDirectory.map(s=><option key={s.id} value={s.id}>{s.display_name||s.username} · {ROLE_NAME[s.role]||s.role}</option>)}</select>
          <input className={inp} value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="عنوان المهمة"/>
          <input className={inp} type="datetime-local" value={taskDue} onChange={e=>setTaskDue(e.target.value)} />
          <input className={inp} value={taskUrl} onChange={e=>setTaskUrl(e.target.value)} placeholder="رابط تدريب أو مرجع https اختياري"/>
        </div>
        <textarea className={inp} rows={3} value={taskDescription} onChange={e=>setTaskDescription(e.target.value)} placeholder="المطلوب ومعيار الإنجاز والنتيجة المتوقعة"/>
        <button className={btn} disabled={creating||!taskAssignee||!taskTitle.trim()||!taskDescription.trim()} onClick={createTask}>إسناد المهمة</button>
      </section>}

      {isManager&&<section className={box+" space-y-3"}>
        <h2 className="font-bold">متابعة تسليمات الفريق</h2>
        {managedTasks.length===0?<p className="text-sm text-muted-foreground">لا توجد مهام مسندة من حسابك بعد.</p>:<div className="space-y-2">{managedTasks.map(t=><TaskCard key={t.id} task={t} onUpdate={updateTask} canReview={true}/>)}</div>}
      </section>}

      <section className="space-y-3"><h2 className="font-bold">أدوات رتبتك</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{links.map(x=><Link key={x.href} href={x.href} className={box+" block transition hover:border-cyan-300/50"}><h3 className="font-semibold">{x.title}</h3><p className="mt-1 text-xs text-muted-foreground">{x.desc}</p></Link>)}</div></section>
      <StaffAssistant role={role}/>
      <p className="text-xs text-muted-foreground">تُحتسب الإنجازات من المهام المعتمدة وسجلات الإجراءات، ولا يكفي فتح اللوحة أو تنفيذ نشاط شكلي. القرارات التأديبية والرتب الحساسة محفوظة للإدارة العليا.</p>
    </>}
  </AdminShell>;
}
