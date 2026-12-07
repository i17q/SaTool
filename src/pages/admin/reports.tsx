import { useCallback, useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

type Kind = "overview" | "users" | "points";
interface UserRow { id: number; username: string; displayName: string; email: string; role: string; points: number; banned: boolean; createdAt: string }
interface PointRow { id: number; user_id: number; delta: number; reason: string; actor_id: number | null; created_at: string }
interface Stats { [key: string]: any }

const csvCell = (value: unknown) => {
  let s = String(value ?? "");
  if (/^[=+@\\-\\t\\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};

export default function AdminReportsPage() {
  const [kind, setKind] = useState<Kind>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [points, setPoints] = useState<PointRow[]>([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setBusy(true); setMsg("");
    try {
      const [s, u, p] = await Promise.all([
        api<Stats>("GET", "/api/admin/stats"),
        api<{ users: UserRow[] }>("GET", "/api/admin/users"),
        api<{ rows: PointRow[] }>("GET", "/api/admin/database/export/points_log"),
      ]);
      setStats(s); setUsers(u.users || []); setPoints(p.rows || []);
    } catch (e) { setMsg(errorMessage(e)); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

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
      "البريد": u.email, "الرتبة": u.role, "النقاط الحالية": u.points,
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
      { "المؤشر": "إجمالي النقاط الحالية", "القيمة": stats.totalPoints ?? 0 },
      { "المؤشر": "متوسط النقاط", "القيمة": stats.avgPoints ?? 0 },
      { "المؤشر": "النقاط المضافة تاريخياً", "القيمة": stats.pointsEarned ?? 0 },
      { "المؤشر": "رسائل الدردشة", "القيمة": stats.chatMessages ?? 0 },
      { "المؤشر": "الأدوات المجتمعية", "القيمة": stats.communityTools ?? 0 },
      { "المؤشر": "تذاكر الدعم", "القيمة": stats.tickets ?? 0 },
      { "المؤشر": "التذاكر المفتوحة", "القيمة": stats.openTickets ?? 0 },
      { "المؤشر": "اختبارات مكتملة مع شهادة تدريبية", "القيمة": stats.certificatesCompleted ?? 0 },
      { "المؤشر": "مشاركات الفعاليات", "القيمة": stats.eventEntries ?? 0 },
    ] : [];
  }, [kind, stats, filteredUsers, filteredPoints]);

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
