import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, btn, btn2, inp, danger } from "@/components/admin/AdminShell";
import { AlertTriangle, ClipboardList, FileCheck2, ShieldCheck, Users } from "lucide-react";

type Staff = {id:number;display_name:string;username:string;role:string;pending_tasks:number;active_warnings:number};
type Task = {id:number;title:string;description:string;status:string;due_at:string|null;resource_url:string|null;evidence:string;display_name:string;username:string;role:string};
type Report = {id:number;period:string;metrics:any;reflection:string;status:string;review_note:string;display_name:string;username:string;role:string};
type Warning = {id:number;user_id:number;reason:string;evidence:string;status:string;created_at:string;display_name:string;username:string;role:string};
type Workspace = {staffDirectory:Staff[];managedTasks:Task[]};

const ROLE:Record<string,string>={moderator:"مودريتر",supervisor:"مشرف",trainer:"مدرب"};
const STATUS:Record<string,string>={open:"جديدة",in_progress:"قيد التنفيذ",submitted:"مرسلة",approved:"معتمدة",revision:"تحتاج تعديل",cancelled:"ملغاة",draft:"مسودة",approved_report:"معتمد",revision_report:"تحتاج تعديل"};

export default function AdminStaffManagement() {
  const [workspace,setWorkspace]=useState<Workspace|null>(null);
  const [reports,setReports]=useState<Report[]>([]);
  const [warnings,setWarnings]=useState<Warning[]>([]);
  const [msg,setMsg]=useState("");
  const [busy,setBusy]=useState(false);
  const [assignee,setAssignee]=useState("");
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [dueAt,setDueAt]=useState("");
  const [resourceUrl,setResourceUrl]=useState("");
  const load=useCallback(async()=>{
    try{
      const [w,r,a]=await Promise.all([
        api<Workspace>("GET","/api/staff/workspace"),
        api<{reports:Report[]}>("GET","/api/staff/reports"),
        api<{warnings:Warning[]}>("GET","/api/staff/warnings")
      ]);
      setWorkspace(w);setReports(r.reports);setWarnings(a.warnings);
    }catch(e){setMsg(errorMessage(e));}
  },[]);
  useEffect(()=>{load();},[load]);
  const assign=async()=>{
    if(!assignee||!title.trim()||!description.trim())return;
    setBusy(true);
    try{await api("POST","/api/staff/tasks",{assignedTo:Number(assignee),title,description,dueAt:dueAt||undefined,resourceUrl:resourceUrl||undefined});setTitle("");setDescription("");setDueAt("");setResourceUrl("");setAssignee("");setMsg("تم إسناد المهمة.");await load();}
    catch(e){setMsg(errorMessage(e));}finally{setBusy(false);}
  };
  const warn=async(s:Staff)=>{
    const reason=prompt("سبب الإنذار مع وصف المخالفة أو التقصير:");if(!reason?.trim())return;
    const evidence=prompt("دليل أو رابط للمراجعة (اختياري):")||"";
    try{const r=await api<{activeWarnings:number;terminationReviewRequired:boolean}>("POST","/api/staff/warnings",{userId:s.id,reason,evidence});setMsg(r.terminationReviewRequired?"تم تسجيل الإنذار الثالث. أصبح الموظف بحاجة إلى مراجعة قرار التكليف.":"تم تسجيل الإنذار.");await load();}
    catch(e){setMsg(errorMessage(e));}
  };
  const resolveWarning=async(id:number,status:"resolved"|"dismissed")=>{try{await api("PATCH",`/api/staff/warnings/${id}`,{status});await load();}catch(e){setMsg(errorMessage(e));}};
  const reviewReport=async(id:number,status:"approved"|"revision")=>{const note=status==="revision"?(prompt("ما المطلوب تعديله؟")||"يرجى استكمال التقرير"): "";try{await api("PATCH",`/api/staff/reports/${id}/review`,{status,note});await load();}catch(e){setMsg(errorMessage(e));}};
  const removeStaff=async(s:Staff)=>{
    if(s.active_warnings<3)return;
    if(!confirm(`تأكيد إنهاء تكليف ${s.display_name||s.username} وإعادته إلى رتبة المستخدم؟ سيبقى حسابه وبياناته محفوظة.`))return;
    try{await api("PATCH",`/api/admin/users/${s.id}`,{role:"user"});setMsg("تم إنهاء التكليف مع الاحتفاظ بالحساب والبيانات.");await load();}
    catch(e){setMsg(errorMessage(e));}
  };
  return <AdminShell title="إدارة الفريق والرتب" subtitle="إسناد العمل، متابعة الإنجاز، مراجعة التقارير الشهرية وإدارة الإنذارات" msg={msg}>
    {!workspace?<div className={box}>جارٍ تحميل بيانات الفريق…</div>:<>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className={box}><p className="text-xs text-muted-foreground">أعضاء الفريق</p><p className="mt-2 text-3xl font-black text-cyan-300">{workspace.staffDirectory.length}</p></div>
        <div className={box}><p className="text-xs text-muted-foreground">مهام غير مكتملة</p><p className="mt-2 text-3xl font-black text-cyan-300">{workspace.managedTasks.filter(t=>["open","in_progress","revision"].includes(t.status)).length}</p></div>
        <div className={box}><p className="text-xs text-muted-foreground">تقارير بانتظار المراجعة</p><p className="mt-2 text-3xl font-black text-cyan-300">{reports.filter(r=>r.status==="submitted"||r.status==="revision").length}</p></div>
      </section>

      <section className={box+" space-y-3"}>
        <div className="flex items-center gap-2"><ClipboardList size={19} className="text-cyan-300"/><h2 className="font-bold">إسناد مهمة جديدة</h2></div>
        <div className="grid gap-2 md:grid-cols-2">
          <select className={inp} value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="">اختر الموظف</option>{workspace.staffDirectory.map(s=><option key={s.id} value={s.id}>{s.display_name||s.username} · {ROLE[s.role]||s.role}</option>)}</select>
          <input className={inp} value={title} onChange={e=>setTitle(e.target.value)} placeholder="عنوان المهمة"/>
          <input className={inp} type="datetime-local" value={dueAt} onChange={e=>setDueAt(e.target.value)}/>
          <input className={inp} value={resourceUrl} onChange={e=>setResourceUrl(e.target.value)} placeholder="رابط خارجي https للتدريب أو المرجع"/>
        </div>
        <textarea className={inp} rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="وصف واضح ومعيار قبول المهمة"/>
        <button className={btn} disabled={busy||!assignee||!title.trim()||!description.trim()} onClick={assign}>إسناد المهمة</button>
      </section>

      <section className={box+" space-y-3"}>
        <div className="flex items-center gap-2"><Users size={19} className="text-cyan-300"/><h2 className="font-bold">الفريق ومؤشرات الأداء</h2></div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-muted-foreground"><th className="p-2 text-start">الموظف</th><th className="p-2 text-start">الرتبة</th><th className="p-2 text-start">مهام معلقة</th><th className="p-2 text-start">إنذارات</th><th className="p-2"/></tr></thead><tbody>
          {workspace.staffDirectory.map(s=><tr key={s.id} className="border-b border-border/60"><td className="p-2"><b>{s.display_name||s.username}</b><div className="text-xs text-muted-foreground">@{s.username}</div></td><td className="p-2">{ROLE[s.role]||s.role}</td><td className="p-2 tabular-nums">{s.pending_tasks}</td><td className="p-2"><span className={s.active_warnings>=3?"text-rose-400 font-bold":"text-muted-foreground"}>{s.active_warnings}/3</span></td><td className="p-2"><div className="flex flex-wrap justify-end gap-1"><button className={btn2} onClick={()=>warn(s)}>إصدار إنذار</button>{s.active_warnings>=3&&<button className={danger} onClick={()=>removeStaff(s)}>إنهاء التكليف</button>}</div></td></tr>)}
        </tbody></table></div>
        <p className="text-xs text-muted-foreground">الإنذار لا يصدر إلا بسبب موثق. عند ثلاثة إنذارات يظهر خيار مراجعة إنهاء التكليف؛ القرار النهائي بيد الإدارة العليا.</p>
      </section>

      <section className={box+" space-y-3"}>
        <div className="flex items-center gap-2"><FileCheck2 size={19} className="text-cyan-300"/><h2 className="font-bold">التقارير الشهرية</h2></div>
        {reports.length===0?<p className="text-sm text-muted-foreground">لا توجد تقارير مسجلة حتى الآن.</p>:reports.map(r=><article key={r.id} className="rounded-xl border border-border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><b>{r.display_name||r.username}</b><p className="text-xs text-muted-foreground">{ROLE[r.role]||r.role} · {r.period}</p></div><span className="rounded-full bg-secondary px-2 py-1 text-xs">{STATUS[r.status]||r.status}</span></div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"><span>مهام معتمدة: {r.metrics?.tasksApproved??0}</span><span>تسليمات: {r.metrics?.tasksSubmitted??0}</span><span>إجراءات: {r.metrics?.successfulAdminActions??0}</span><span>إنذارات: {r.metrics?.activeWarnings??0}</span></div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{r.reflection||"لم يضف الموظف ملخصه بعد."}</p>
          {r.review_note&&<p className="mt-2 rounded-lg bg-secondary/40 p-2 text-xs">ملاحظة: {r.review_note}</p>}
          {r.status==="submitted"&&<div className="mt-3 flex gap-2"><button className={btn} onClick={()=>reviewReport(r.id,"approved")}>اعتماد التقرير</button><button className={btn2} onClick={()=>reviewReport(r.id,"revision")}>طلب استكمال</button></div>}
        </article>)}
      </section>

      <section className={box+" space-y-3"}>
        <div className="flex items-center gap-2"><AlertTriangle size={19} className="text-amber-300"/><h2 className="font-bold">سجل الإنذارات</h2></div>
        {warnings.length===0?<p className="text-sm text-muted-foreground">لا توجد إنذارات.</p>:warnings.map(w=><article key={w.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border p-3"><div><b>{w.display_name||w.username} · {ROLE[w.role]||w.role}</b><p className="mt-1 text-sm">{w.reason}</p>{w.evidence&&<p className="mt-1 break-all text-xs text-muted-foreground">{w.evidence}</p>}<p className="mt-1 text-xs text-muted-foreground">{new Date(w.created_at).toLocaleString("ar")} · {w.status}</p></div>{w.status==="active"&&<div className="flex gap-2"><button className={btn2} onClick={()=>resolveWarning(w.id,"resolved")}>تمت المعالجة</button><button className={btn2} onClick={()=>resolveWarning(w.id,"dismissed")}>إلغاء الإنذار</button></div>}</article>)}
      </section>

      <section className={box+" space-y-2"}><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-cyan-300"/><h2 className="font-bold">مبادئ المساءلة</h2></div><p className="text-sm text-muted-foreground">يُقيّم الفريق وفق نتائج موثقة وجودة العمل والالتزام بالمواعيد، وليس بعدد مرات فتح اللوحة. التقارير والمهام والإنذارات محفوظة كسجلات منفصلة قابلة للمراجعة.</p></section>
    </>}
  </AdminShell>;
}
