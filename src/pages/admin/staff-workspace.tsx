import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AdminShell, { box, btn, btn2, inp } from "@/components/admin/AdminShell";
import { Activity, AlertTriangle, Bot, CalendarCheck, ClipboardList, Plus, ShieldCheck, Sparkles } from "lucide-react";

type Task = { id: number; assigned_to: number; title: string; description: string; status: string; priority: string; due_at: string | null; assignee_name?: string; assignee_username?: string };
type Staff = { id: number; username: string; display_name: string; role: string };
type Review = { id: number; username: string; display_name: string; role: string; status: string; reason: string; active_warnings: number };
type TeamReport = { staff_id: number; month_key: string; summary: Record<string, any> } | null;
type TeamWarning = { id: number; staff_id: number; username: string; display_name: string; role: string; reason: string; status: string; issuer_username: string };
type Me = { role: string; roleLabel: string; month: string; employment: { status: string; reason: string }; tasks: { pending: number; completed: number }; warnings: { id: number; reason: string; status: string; createdAt: string }[]; activeWarnings: number; warningLimit: number; monthlyReport: { month: string; summary: Record<string, unknown>; generatedAt: string } | null };

const roleNames: Record<string,string> = { moderator: "مودريتر", supervisor: "مشرف", trainer: "مدرب", admin: "إدارة", super_admin: "الإدارة العليا" };
const statusNames: Record<string,string> = { open: "مفتوحة", in_progress: "قيد التنفيذ", blocked: "متوقفة", done: "مكتملة", cancelled: "ملغاة" };
const priorityNames: Record<string,string> = { low: "منخفضة", normal: "عادية", high: "عالية", urgent: "عاجلة" };

export default function StaffWorkspacePage() {
  const { user } = useAuth();
  const role = user?.role || "user";
  const manager = ["admin","super_admin","supervisor"].includes(role);
  const top = ["admin","super_admin"].includes(role);
  const [me, setMe] = useState<Me | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [directory, setDirectory] = useState<Staff[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reportStaffId, setReportStaffId] = useState("");
  const [teamReport, setTeamReport] = useState<TeamReport>(null);
  const [teamWarnings, setTeamWarnings] = useState<TeamWarning[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState("normal");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [warningTarget, setWarningTarget] = useState("");
  const [warningReason, setWarningReason] = useState("");

  const load = useCallback(async () => {
    try {
      const [profile, taskData] = await Promise.all([
        api<Me>("GET", "/api/staff/me"),
        api<{ tasks: Task[] }>("GET", "/api/staff/tasks"),
      ]);
      setMe(profile); setTasks(taskData.tasks);
      if (manager) {
        const [d, w] = await Promise.all([
          api<{ staff: Staff[] }>("GET", "/api/staff/directory"),
          api<{ warnings: TeamWarning[] }>("GET", "/api/staff/warnings"),
        ]);
        setDirectory(d.staff); setTeamWarnings(w.warnings);
      }
      if (top) { const r = await api<{ reviews: Review[] }>("GET", "/api/staff/reviews"); setReviews(r.reviews); }
    } catch (e) { setMsg(errorMessage(e)); }
  }, [manager, top]);

  useEffect(() => { load(); }, [load]);
  const completed = useMemo(() => tasks.filter((t) => t.status === "done").length, [tasks]);

  const updateTask = async (task: Task, status: string) => {
    setBusy(true); setMsg("");
    try { await api("PATCH", `/api/staff/tasks/${task.id}`, { status }); await load(); setMsg("تم تحديث المهمة وتسجيل الإجراء."); }
    catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };

  const createTask = async (e: FormEvent) => {
    e.preventDefault(); if (!assignee || !title.trim()) return;
    setBusy(true); setMsg("");
    try {
      await api("POST", "/api/staff/tasks", { assignedTo: Number(assignee), title, description, priority });
      setTitle(""); setDescription(""); await load(); setMsg("تم إسناد المهمة وتسجيلها.");
    } catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };

  const issueWarning = async (e: FormEvent) => {
    e.preventDefault(); if (!warningTarget || !warningReason.trim()) return;
    setBusy(true); setMsg("");
    try {
      const r = await api<{ warningNumber: number; requiresReview: boolean }>("POST", "/api/staff/warnings", { staffId: Number(warningTarget), reason: warningReason });
      setWarningReason(""); await load();
      setMsg(r.requiresReview ? "وصل الموظف إلى الإنذار الثالث؛ الحالة تحتاج مراجعة إدارية." : `تم تسجيل الإنذار رقم ${r.warningNumber}.`);
    } catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };

  const askAssistant = async (e: FormEvent) => {
    e.preventDefault(); if (!question.trim()) return;
    setBusy(true); setAnswer("");
    try { const r = await api<{ answer: string }>("POST", "/api/staff/assistant", { question }); setAnswer(r.answer); }
    catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };

  const resolveWarning = async (warningId: number) => {
    const resolution = window.prompt("اكتب قرار معالجة الإنذار وسبب إغلاقه:");
    if (!resolution?.trim()) return;
    setBusy(true);
    try { await api("PATCH", "/api/staff/warnings/" + warningId + "/resolve", { resolution }); await load(); setMsg("تمت معالجة الإنذار وتوثيق القرار."); }
    catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };
  const decideReview = async (staffId: number, decision: "retain" | "dismiss") => {
    const reason = window.prompt(decision === "dismiss" ? "اكتب سبب قرار إنهاء التكليف مع ملخص المراجعة:" : "اكتب سبب إبقاء الموظف وخطة التحسين:");
    if (!reason?.trim()) return;
    setBusy(true);
    try { await api("POST", "/api/staff/employment/" + staffId + "/decision", { decision, reason }); await load(); setMsg(decision === "dismiss" ? "تم إنهاء التكليف وإرجاع الحساب إلى رتبة مستخدم." : "تم اعتماد استمرار الموظف."); }
    catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };
  const loadTeamReport = async () => {
    if (!reportStaffId || !me?.month) return;
    setBusy(true);
    try { const r = await api<{ report: TeamReport }>("GET", "/api/staff/reports/" + me.month + "?staffId=" + reportStaffId); setTeamReport(r.report); }
    catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };
  const generateReport = async () => {
    if (!me) return;
    setBusy(true);
    try { await api("POST", `/api/staff/reports/generate/${me.month}`); await load(); setMsg("تم إنشاء التقارير الشهرية للموظفين."); }
    catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };

  const titleByRole = role === "moderator" ? "مساحة عمل المودريتر" : role === "supervisor" ? "مساحة عمل المشرف" : role === "trainer" ? "مساحة عمل المدرب" : "مساحة إدارة الفريق";
  const subtitle = role === "trainer" ? "إدارة مساراتك ودروسك ومهامك، مع حفظ كل مساهمة في سجل العمل." : role === "moderator" ? "إدارة المجتمع والبلاغات والمهام المسندة إليك." : "توزيع العمل ومتابعة جودة التنفيذ والتقارير والإنذارات.";

  return (
    <AdminShell title={titleByRole} subtitle={subtitle} msg={msg} actions={<button className={btn2} onClick={load}>تحديث البيانات</button>}>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={box}><div className="flex items-center gap-2 text-xs text-muted-foreground"><ClipboardList size={16}/> مهام معلقة</div><strong className="mt-2 block text-3xl font-black text-cyan-300">{me?.tasks.pending ?? "—"}</strong></div>
        <div className={box}><div className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarCheck size={16}/> مهام مكتملة</div><strong className="mt-2 block text-3xl font-black text-cyan-300">{me?.tasks.completed ?? completed}</strong></div>
        <div className={box}><div className="flex items-center gap-2 text-xs text-muted-foreground"><AlertTriangle size={16}/> الإنذارات النشطة</div><strong className="mt-2 block text-3xl font-black text-amber-300">{me?.activeWarnings ?? "—"} / 3</strong><span className="mt-1 block text-[11px] text-muted-foreground">{me?.employment?.status === "review" ? "تحت المراجعة" : me?.employment?.status === "dismissed" ? "منتهية" : "الحالة: نشط"}</span></div>
        <div className={box}><div className="flex items-center gap-2 text-xs text-muted-foreground"><Activity size={16}/> الشهر الحالي</div><strong className="mt-2 block text-xl font-black text-cyan-300">{me?.month ?? "—"}</strong></div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_.8fr]">
        <section className={box}>
          <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-bold">مهامي</h2><span className="text-xs text-muted-foreground">{tasks.length} مهمة</span></div>
          {!tasks.length && <p className="text-sm text-muted-foreground">لا توجد مهام حالياً. ستظهر هنا المهام المسندة إليك.</p>}
          <div className="space-y-3">
            {tasks.map((t) => <article key={t.id} className="rounded-xl border border-border/70 bg-background/40 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold">{t.title}</h3><p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-muted-foreground">{t.description || "بدون تفاصيل إضافية"}</p></div><span className="rounded-lg bg-cyan-400/10 px-2 py-1 text-xs text-cyan-300">{priorityNames[t.priority] || t.priority}</span></div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{statusNames[t.status] || t.status}{t.assignee_name ? ` · ${t.assignee_name}` : ""}</span><select disabled={busy} value={t.status} onChange={(e) => updateTask(t,e.target.value)} className="rounded-lg border border-border bg-background px-2 py-2 text-xs">{Object.entries(statusNames).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            </article>)}
          </div>
        </section>

        <section className={box}>
          <div className="mb-3 flex items-center gap-2"><Bot className="text-cyan-300"/><h2 className="font-bold">مساعد {roleNames[role] || "الإدارة"}</h2></div>
          <p className="mb-3 text-xs leading-6 text-muted-foreground">مساعد إرشادي خاص بمهام رتبتك، يساعدك على اختيار الإجراء والصفحة المناسبة.</p>
          <form onSubmit={askAssistant} className="space-y-2">
            <textarea className={inp} rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1000} placeholder="اكتب سؤالك أو المهمة التي تحتاج مساعدة فيها..."/>
            <button disabled={busy || !question.trim()} className={btn} type="submit"><Sparkles size={15} className="inline ml-2"/>اسأل المساعد</button>
          </form>
          {answer && <div className="mt-3 whitespace-pre-wrap rounded-xl border border-cyan-300/20 bg-cyan-300/5 p-3 text-sm leading-7">{answer}</div>}
        </section>
      </div>

      {manager && <section className={box}>
        <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-bold">إنذارات الفريق ومراجعتها</h2><span className="text-xs text-muted-foreground">{teamWarnings.length} إنذارات مفتوحة أو معترض عليها</span></div>
        {!teamWarnings.length && <p className="text-sm text-muted-foreground">لا توجد إنذارات تحتاج معالجة.</p>}
        <div className="space-y-2">{teamWarnings.map((w) => <article key={w.id} className="rounded-xl border border-border/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><b>{w.display_name || w.username}</b><span className="text-xs text-muted-foreground">{roleNames[w.role] || w.role} · {w.status === "appealed" ? "معترض عليه" : "نشط"} · بواسطة {w.issuer_username}</span></div>
          <p className="mt-2 text-sm leading-6">{w.reason}</p>
          <div className="mt-2"><button disabled={busy} onClick={() => resolveWarning(w.id)} className={btn2}>مراجعة وإغلاق الإنذار</button></div>
        </article>)}</div>
      </section>}
      {manager && <section className={box}>
        <div className="mb-4 flex items-center gap-2"><Plus className="text-cyan-300"/><h2 className="font-bold">إسناد مهمة لموظف</h2></div>
        {!directory.length && <p className="text-xs text-muted-foreground">لا يوجد موظفون مضافون بعد.</p>}
        <form onSubmit={createTask} className="grid gap-3 md:grid-cols-2">
          <select className={inp} value={assignee} onChange={(e) => setAssignee(e.target.value)} required><option value="">اختر الموظف</option>{directory.map((s) => <option key={s.id} value={s.id}>{s.display_name || s.username} · {roleNames[s.role] || s.role}</option>)}</select>
          <select className={inp} value={priority} onChange={(e) => setPriority(e.target.value)}><option value="low">أولوية منخفضة</option><option value="normal">أولوية عادية</option><option value="high">أولوية عالية</option><option value="urgent">عاجلة</option></select>
          <input className={inp} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان المهمة" maxLength={160} required/>
          <textarea className={inp} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف واضح ومعيار إنجاز المهمة" maxLength={3000} rows={2}/>
          <button disabled={busy || !assignee || !title.trim()} className={btn} type="submit">إسناد المهمة</button>
        </form>
      </section>}

      {manager && <section className={box}>
        <div className="mb-3 flex items-center gap-2"><ShieldCheck className="text-amber-300"/><h2 className="font-bold">نظام الإنذارات</h2></div>
        <p className="mb-3 text-xs leading-6 text-muted-foreground">كل إنذار يجب أن يتضمن سبباً موثقاً. عند الإنذار الثالث تتحول الحالة إلى مراجعة إدارية، ولا يتم الفصل آلياً دون مراجعة الأدلة والرد.</p>
        <form onSubmit={issueWarning} className="grid gap-3 md:grid-cols-[1fr_2fr_auto]">
          <select className={inp} value={warningTarget} onChange={(e) => setWarningTarget(e.target.value)} required><option value="">اختر الموظف</option>{directory.map((s) => <option key={s.id} value={s.id}>{s.display_name || s.username} · {roleNames[s.role] || s.role}</option>)}</select>
          <input className={inp} value={warningReason} onChange={(e) => setWarningReason(e.target.value)} placeholder="سبب الإنذار والأدلة المرتبطة" maxLength={1200} required/>
          <button disabled={busy || !warningTarget || !warningReason.trim()} className={btn2} type="submit">تسجيل إنذار</button>
        </form>
      </section>}

      <section className={box}>
        <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-bold">التقرير الشهري · {me?.monthlyReport?.month || me?.month || ""}</h2>{top && <button disabled={busy} onClick={generateReport} className={btn2}>إنشاء تقارير الشهر</button>}</div>
        {me?.monthlyReport ? <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl bg-background/50 p-3"><span className="text-xs text-muted-foreground">إجراءات مسجلة</span><b className="mt-1 block text-2xl text-cyan-300">{String(me.monthlyReport.summary.activityActions ?? 0)}</b></div>
          <div className="rounded-xl bg-background/50 p-3"><span className="text-xs text-muted-foreground">مهام مكتملة</span><b className="mt-1 block text-2xl text-cyan-300">{String(me.monthlyReport.summary.tasksCompleted ?? 0)}</b></div>
          <div className="rounded-xl bg-background/50 p-3"><span className="text-xs text-muted-foreground">مناطق العمل</span><b className="mt-1 block text-2xl text-cyan-300">{String(me.monthlyReport.summary.areasTouched ?? 0)}</b></div>
          {Boolean(me.monthlyReport.summary.inactivityFlag) && <p className="sm:col-span-3 rounded-lg border border-amber-400/30 bg-amber-400/5 p-3 text-xs text-amber-200">لا توجد مساهمات مسجلة لهذا الشهر؛ يحتاج الأمر مراجعة عادلة مع الموظف قبل اتخاذ قرار.</p>}
        </div> : <p className="text-sm text-muted-foreground">سيظهر تقريرك بعد إنشاء التقرير الشهري الأول.</p>}
      </section>

      {manager && <section className={box}>
        <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-bold">تقارير الفريق</h2><span className="text-xs text-muted-foreground">عرض تقرير أي موظف تحت إشرافك</span></div>
        <div className="flex flex-wrap gap-2"><select className={inp + " min-w-[220px] flex-1"} value={reportStaffId} onChange={(e) => { setReportStaffId(e.target.value); setTeamReport(null); }}><option value="">اختر الموظف</option>{directory.map((s) => <option key={s.id} value={s.id}>{s.display_name || s.username} · {roleNames[s.role] || s.role}</option>)}</select><button disabled={busy || !reportStaffId} onClick={loadTeamReport} className={btn2}>عرض التقرير</button></div>
        {teamReport && <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl bg-background/50 p-3"><span className="text-xs text-muted-foreground">إجراءات</span><b className="mt-1 block text-2xl text-cyan-300">{String(teamReport.summary.activityActions ?? 0)}</b></div>
          <div className="rounded-xl bg-background/50 p-3"><span className="text-xs text-muted-foreground">مهام مكتملة</span><b className="mt-1 block text-2xl text-cyan-300">{String(teamReport.summary.tasksCompleted ?? 0)}</b></div>
          <div className="rounded-xl bg-background/50 p-3"><span className="text-xs text-muted-foreground">الإنذارات المستلمة</span><b className="mt-1 block text-2xl text-amber-300">{String(teamReport.summary.warningsReceived ?? 0)}</b></div>
          <div className="sm:col-span-3 rounded-xl border border-border/70 p-3"><b className="text-xs">تفصيل مناطق العمل</b><div className="mt-2 flex flex-wrap gap-2">{Object.entries((teamReport.summary.areaBreakdown || {}) as Record<string,number>).map(([area,n]) => <span key={area} className="rounded-lg bg-cyan-300/10 px-2 py-1 text-xs text-cyan-200">{area}: {n}</span>)}</div></div>
          {teamReport.summary.inactivityFlag && <p className="sm:col-span-3 text-xs text-amber-300">لا توجد مساهمات موثقة لهذا الشهر؛ يلزم مراجعة السياق والمهام المسندة قبل اتخاذ قرار.</p>}
        </div>}
      </section>}
      {top && <section className={box}>
        <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-bold">مراجعات الأداء والإنذارات</h2><span className="text-xs text-amber-300">{reviews.length} حالة تحتاج مراجعة</span></div>
        {!reviews.length && <p className="text-sm text-muted-foreground">لا توجد حالات معلقة حالياً.</p>}
        <div className="space-y-3">{reviews.map((r) => <article key={r.id} className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><b>{r.display_name || r.username}</b><span className="text-xs text-muted-foreground">{roleNames[r.role] || r.role} · {r.active_warnings} إنذارات نشطة</span></div>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">{r.reason || "تحتاج مراجعة بسبب انخفاض المساهمات أو بلوغ حد الإنذارات."}</p>
          <div className="mt-3 flex flex-wrap gap-2"><button disabled={busy} onClick={() => decideReview(r.id,"retain")} className={btn2}>إبقاء مع خطة تحسين</button><button disabled={busy} onClick={() => decideReview(r.id,"dismiss")} className="rounded-xl border border-red-400/40 px-4 py-2 text-sm text-red-300">إنهاء التكليف</button></div>
        </article>)}</div>
      </section>}
      <section className={box}>
        <h2 className="mb-3 font-bold">سجل الإنذارات</h2>
        {!me?.warnings.length && <p className="text-sm text-muted-foreground">لا توجد إنذارات مسجلة.</p>}
        <div className="space-y-2">{me?.warnings.map((w) => <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 p-3 text-sm"><span>{w.reason}</span><span className="text-xs text-muted-foreground">{w.status} · {new Date(w.createdAt).toLocaleDateString("ar")}</span>{w.status === "active" && <button className={btn2} onClick={async () => { try { await api("POST", `/api/staff/warnings/${w.id}/appeal`, {}); await load(); } catch (e) { setMsg(errorMessage(e)); } }}>اعتراض</button>}</div>)}</div>
      </section>
    </AdminShell>
  );
}
