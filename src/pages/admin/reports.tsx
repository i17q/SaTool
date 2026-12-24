import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

type Kind = "overview" | "users" | "points";
interface UserRow { id: number; username: string; displayName: string; email: string; role: string; points: number; banned: boolean; createdAt: string }
interface PointRow { id: number; user_id: number; delta: number; reason: string; actor_id: number | null; created_at: string }
interface Stats { [key: string]: any }
interface DailyReport {
  id: string; date: string; generatedAt: string; aiStatus: string;
  counts: { activeTickets: number; newTickets: number; userMessages: number; adminReplies: number; aiReplies: number; escalated: number; unresolved: number };
  report: { summary?: string; issues?: Array<{ title: string; details: string; count?: number; ticketIds?: string[]; priority?: string }>; featureRequests?: Array<{ title: string; details: string; ticketIds?: string[]; priority?: string }>; urgent?: Array<{ ticketId: string; reason: string }>; recommendations?: string[]; notes?: string };
}

const csvCell = (value: unknown) => {
  let s = String(value ?? "");
  if (/^[=+@\\-\\t\\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};

export default function AdminReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [kind, setKind] = useState<Kind>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [points, setPoints] = useState<PointRow[]>([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [dailyReports, setDailyReports] = useState<DailyReport[]>([]);
  const [reportRunning, setReportRunning] = useState(false);

  const load = useCallback(async () => {
    setBusy(true); setMsg("");
    try {
      const [s, u, p, daily] = await Promise.all([
        api<Stats>("GET", "/api/admin/stats"),
        api<{ users: UserRow[] }>("GET", "/api/admin/users"),
        api<{ rows: PointRow[] }>("GET", "/api/admin/database/export/points_log"),
        api<{ reports: DailyReport[] }>("GET", "/api/admin/daily-reports"),
      ]);
      setStats(s); setUsers(u.users || []); setPoints(p.rows || []); setDailyReports(daily.reports || []);
    } catch (e) { setMsg(errorMessage(e)); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const generateDailyReport = async () => {
    setReportRunning(true); setMsg("");
    try {
      await api("POST", "/api/admin/daily-reports/run-now", {});
      await load();
      setMsg("تم إنشاء التقرير اليومي وتحديث القائمة.");
    } catch (e) { setMsg(errorMessage(e)); }
    finally { setReportRunning(false); }
  };

  const inRange = (value: string) => {
    const t = new Date(value).getTime();
    if (!Number.isFinite(t)) return false;
    if (start && t < new Date(start + "T00:00:00").getTime()) return false;
    if (end && t > new Date(end + "T23:59:59.999").getTime()) return false;
    return true;
  };
  const filteredUsers = useMemo(() => users.filter(u => !start && !end ? true : inRange(u.createdAt)), [users, start, end]);
  const filteredPoints = useMemo(() => points.filter(p => !start && !end ? true : inRange(p.created_at)), [points, start, end]);

  const rows = useMemo(() => {
    if (kind === "users") return filteredUsers.map(u => ({
      "معرف المستخدم": u.id, "اسم المستخدم": u.username, "الاسم المعروض": u.displayName,
      ...(isAdmin ? { "البريد": u.email } : {}), "الرتبة": u.role, "النقاط الحالية": u.points,
      "الحالة": u.banned ? "محظور" : "نشط", "تاريخ التسجيل": u.createdAt,
    }));
    if (kind === "points") return filteredPoints.map(p => ({
      "رقم العملية": p.id, "معرف المستخدم": p.user_id, "التغيير": p.delta,
      "السبب": p.reason, "معرف منفذ العملية": p.actor_id ?? "", "التاريخ": p.created_at,
    }));
    return stats ? [
      { "المؤشر": "إجمالي المستخدمين", "القيمة": stats.users ?? 0 },
      { "المؤشر": "المستخدمون الجدد خلال 7 أيام", "القيمة": stats.newLast7 ?? 0 },
      { "المؤشر": "المستخدمون المحظورون", "القيمة": stats.bannedUsers ?? 0 },
      { "المؤشر": "المشتركون النشطون", "القيمة": stats.proUsers ?? 0 },
      ...(isAdmin ? [
      { "المؤشر": "إجمالي النقاط الحالية", "القيمة": stats.totalPoints ?? 0 },
      { "المؤشر": "متوسط النقاط", "القيمة": stats.avgPoints ?? 0 },
      { "المؤشر": "النقاط المضافة تاريخياً", "القيمة": stats.pointsEarned ?? 0 },
      ] : []),
      { "المؤشر": "رسائل الدردشة", "القيمة": stats.chatMessages ?? 0 },
      { "المؤشر": "الأدوات المجتمعية", "القيمة": stats.communityTools ?? 0 },
      { "المؤشر": "تذاكر الدعم", "القيمة": stats.tickets ?? 0 },
      { "المؤشر": "التذاكر المفتوحة", "القيمة": stats.openTickets ?? 0 },
      { "المؤشر": "اختبارات مكتملة مع شهادة تدريبية", "القيمة": stats.certificatesCompleted ?? 0 },
      { "المؤشر": "مشاركات الفعاليات", "القيمة": stats.eventEntries ?? 0 },
    ] : [];
  }, [kind, stats, filteredUsers, filteredPoints, isAdmin]);

  const exportCSV = () => {
    if (!rows.length) { setMsg("لا توجد بيانات لتصديرها"); return; }
    const headers = Object.keys(rows[0]);
    const csv = [headers.map(csvCell).join(","), ...rows.map(row => headers.map(h => csvCell((row as any)[h])).join(","))].join("\\r\\n");
    const blob = new Blob(["\\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `satool-${kind}-${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const labels: [Kind, string][] = [["overview", "ملخص المنصة"], ["users", "المستخدمون"], ["points", "سجل النقاط"]];
  const count = kind === "users" ? filteredUsers.length : kind === "points" ? filteredPoints.length : rows.length;

  return (
    <AdminShell title="التقارير" subtitle="تقارير مبنية على بيانات الخادم وقاعدة البيانات فقط؛ لا تُعرض مبيعات أو سجلات غير موجودة." msg={msg}>
      <section className={box + " space-y-4"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold">🤖 التقرير اليومي الذكي</h2><p className="mt-1 text-sm text-muted-foreground">يُنشأ تلقائياً يومياً عند الساعة 12:00 منتصف الليل بتوقيت الإمارات، ويحلل بلاغات اليوم السابق وطلبات المساعدة واقتراحات التطوير.</p></div>
          <button onClick={() => void generateDailyReport()} disabled={reportRunning} className={btn2}>{reportRunning ? "جارٍ إنشاء التقرير اليومي..." : "إنشاء تقرير الآن"}</button>
        </div>
        {!dailyReports.length && <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">لا توجد تقارير محفوظة حتى الآن. سيظهر التقرير عند موعد التشغيل التالي، أو اضغط إنشاء تقرير الآن.</p>}
        <div className="space-y-4">
          {dailyReports.map((item) => <article key={item.id} className="rounded-xl border border-border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-bold">تقرير يوم {item.date}</h3><p className="text-xs text-muted-foreground">تم الإنشاء: {new Date(item.generatedAt).toLocaleString("ar-AE", { timeZone: "Asia/Dubai" })} · {item.aiStatus === "available" ? "تحليل ذكي مكتمل" : "ملخص احتياطي"}</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-xs">{item.counts?.activeTickets ?? 0} تذكرة/نشاط</span></div>
            <p className="leading-7">{item.report?.summary || "لا يوجد ملخص."}</p>
            <div className="grid gap-2 grid-cols-2 sm:grid-cols-4">
              {[[ "بلاغات جديدة", item.counts?.newTickets ], [ "رسائل المستخدمين", item.counts?.userMessages ], [ "ردود الإدارة", item.counts?.adminReplies ], [ "غير المغلقة", item.counts?.unresolved ]].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-secondary/40 p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold">{Number(value || 0).toLocaleString("ar")}</p></div>)}
            </div>
            {!!item.report?.issues?.length && <div><h4 className="mb-2 font-semibold">أبرز المشكلات</h4><div className="space-y-2">{item.report.issues.map((x, i) => <div key={i} className="rounded-lg bg-secondary/30 p-3"><div className="flex flex-wrap justify-between gap-2"><b>{x.title}</b><span className="text-xs text-muted-foreground">{x.priority || "—"} · {x.count || 1} بلاغ</span></div><p className="mt-1 text-sm text-muted-foreground">{x.details}</p>{!!x.ticketIds?.length && <p className="mt-1 text-xs">التذاكر: {x.ticketIds.map(id => "#" + id).join("، ")}</p>}</div>)}</div></div>}
            {!!item.report?.featureRequests?.length && <div><h4 className="mb-2 font-semibold">طلبات التطوير</h4><div className="space-y-2">{item.report.featureRequests.map((x, i) => <div key={i} className="rounded-lg bg-secondary/30 p-3"><b>{x.title}</b><p className="mt-1 text-sm text-muted-foreground">{x.details}</p>{!!x.ticketIds?.length && <p className="mt-1 text-xs">التذاكر: {x.ticketIds.map(id => "#" + id).join("، ")}</p>}</div>)}</div></div>}
            {!!item.report?.urgent?.length && <div><h4 className="mb-2 font-semibold text-amber-500">تحتاج متابعة عاجلة</h4>{item.report.urgent.map((x, i) => <p key={i} className="text-sm">#{x.ticketId}: {x.reason}</p>)}</div>}
            {!!item.report?.recommendations?.length && <div><h4 className="mb-2 font-semibold">اقتراحات المساعد للإدارة</h4><ul className="list-disc space-y-1 pr-5 text-sm">{item.report.recommendations.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
            {item.report?.notes && <p className="text-xs text-muted-foreground">{item.report.notes}</p>}
          </article>)}
        </div>
      </section>
      <div className={`${box} space-y-4`}>
        <div className="flex flex-wrap gap-2">
          {labels.map(([id, label]) => <button key={id} onClick={() => setKind(id)} className={kind === id ? "rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground" : btn2}>{label}</button>)}
          <button onClick={load} disabled={busy} className={btn2}>{busy ? "جارٍ التحديث..." : "تحديث البيانات"}</button>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">من تاريخ<input type="date" value={start} max={end || undefined} onChange={e => setStart(e.target.value)} className="mt-1 block rounded-lg border border-border bg-background px-3 py-2" /></label>
          <label className="text-sm">إلى تاريخ<input type="date" value={end} min={start || undefined} onChange={e => setEnd(e.target.value)} className="mt-1 block rounded-lg border border-border bg-background px-3 py-2" /></label>
          <button onClick={() => { setStart(""); setEnd(""); }} className={btn2}>مسح الفترة</button>
          <button onClick={exportCSV} disabled={!rows.length} className={btn2}>تصدير CSV</button>
        </div>
        <p className="text-sm text-muted-foreground">عدد السجلات المعروضة: {count.toLocaleString("ar")}. {kind === "overview" ? "ملخص حالي، لا يتأثر بالفترة المحددة." : "تُطبّق الفترة على تاريخ التسجيل أو تاريخ العملية."}</p>
      </div>
      {kind === "overview" && stats && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(rows as unknown as Record<string, unknown>[]).map((r, i) => <div key={i} className={box}><p className="text-sm text-muted-foreground">{String(r["المؤشر"] ?? "")}</p><p className="mt-1 text-2xl font-bold tabular-nums">{Number(r["القيمة"] || 0).toLocaleString("ar")}</p></div>)}
        </div>
      )}
      {kind !== "overview" && (
        <div className={`${box} overflow-x-auto p-0`}>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border">{(rows[0] ? Object.keys(rows[0]) : []).map(k => <th key={k} className="p-3 text-start">{k}</th>)}</tr></thead>
            <tbody>
              {rows.slice(0, 2000).map((row, i) => <tr key={i} className="border-b border-border last:border-0">{Object.values(row).map((v, j) => <td key={j} className="p-3 whitespace-nowrap">{String(v ?? "—")}</td>)}</tr>)}
              {!rows.length && <tr><td className="p-6 text-center text-muted-foreground">لا توجد بيانات في الفترة المحددة.</td></tr>}
            </tbody>
          </table>
          {rows.length > 2000 && <p className="p-3 text-xs text-muted-foreground">يُعرض أول 2000 سجل؛ ملف CSV يحتوي جميع النتائج المحمّلة.</p>}
        </div>
      )}
      <p className="text-xs text-muted-foreground">تنبيه: لا يوجد حالياً نظام دفع إلكتروني مرتبط بالخادم، لذلك لا تعرض هذه التقارير مبيعات بالدولار أو أرباحاً تقديرية.</p>
    </AdminShell>
  );
}
