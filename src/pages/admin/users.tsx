import { useCallback, useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AdminShell, { box, inp, btn2, danger } from "@/components/admin/AdminShell";

interface U { id: number; username: string; displayName: string; email: string; role: string; points: number; banned: boolean; createdAt: string }
interface P { userId: number; plan: string; expiresAt: string | null }
const ROLES: Record<string, string> = { user: "عضو", moderator: "مودريتر", supervisor: "مشرف", trainer: "مدرب", admin: "إدارة", super_admin: "الإدارة العليا" };
const PLAN: Record<string, string> = { free: "مجانية", basic: "أساسية", pro: "احترافية", elite: "نخبة" };
const PAGE = 25;

export default function AdminUsers() {
  const { user: me } = useAuth();
  const isAdmin = me?.role === "admin" || me?.role === "super_admin";
  const isStaff = isAdmin || me?.role === "moderator";
  const [users, setUsers] = useState<U[] | null>(null);
  const [plans, setPlans] = useState<Record<number, P>>({});
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(0);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const [u, p] = await Promise.all([api<{ users: U[] }>("GET", "/api/admin/users"), isStaff ? api<{ plans: P[] }>("GET", "/api/admin/plans") : Promise.resolve({ plans: [] as P[] })]);
      setUsers(u.users); setPlans(Object.fromEntries(p.plans.map((x) => [x.userId, x])));
    } catch (e) { setMsg(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setMsg(ok); await load(); } catch (e) { setMsg(errorMessage(e)); } };
  const filtered = useMemo(() => (users ?? []).filter((u) => (!role || u.role === role) && (!q.trim() || `${u.username} ${u.displayName} ${u.email} ${u.id}`.toLowerCase().includes(q.trim().toLowerCase()))), [users, q, role]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const shown = filtered.slice(page * PAGE, page * PAGE + PAGE);

  const adjust = (u: U) => {
    const d = Number(prompt(`تعديل نقاط ${u.displayName} (الرصيد ${u.points ?? "غير متاح"}). اكتب رقماً موجباً للإضافة أو سالباً للخصم`, "100"));
    if (!Number.isInteger(d) || d === 0) return;
    const reason = prompt("السبب (يظهر للمستخدم)", "تعديل من الإدارة") || "تعديل من الإدارة";
    act(() => api("POST", `/api/admin/users/${u.id}/points`, { delta: d, reason }), "تم تعديل الرصيد");
  };
  const grant = (u: U) => {
    const plan = prompt("اكتب الخطة: basic أو pro أو elite، أو free لإلغاء الاشتراك", "pro")?.trim();
    if (!plan) return;
    const days = plan === "free" ? undefined : Number(prompt("عدد الأيام (اتركه فارغاً للمدة الافتراضية للخطة)", "") || 0) || undefined;
    act(() => api("POST", `/api/admin/users/${u.id}/plan`, { plan, ...(days ? { days } : {}) }), "تم تحديث الاشتراك");
  };

  return (
    <AdminShell title="إدارة المستخدمين" subtitle={users ? `${users.length} مستخدم، ${users.filter((u) => u.banned).length} محظور` : ""} msg={msg}>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="بحث بالاسم أو البريد أو الرقم" className={`${inp} max-w-xs`} />
        <select value={role} onChange={(e) => { setRole(e.target.value); setPage(0); }} className={`${inp} max-w-[10rem]`}><option value="">كل الرتب</option>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button onClick={load} className={btn2}>تحديث</button>
      </div>
      <div className={`${box} overflow-x-auto p-0`}>
        {users === null ? <p className="p-6 text-center text-muted-foreground">جارٍ التحميل</p> : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="p-3 text-start">المستخدم</th><th className="p-3 text-start">الرتبة</th><th className="p-3 text-start">النقاط</th><th className="p-3 text-start">الخطة</th><th className="p-3 text-start">انضم</th><th className="p-3" /></tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">لا نتائج.</td></tr>}
              {shown.map((u) => {
                const p = plans[u.id]; const self = u.id === me?.id;
                return (
                  <tr key={u.id} className={`border-b border-border last:border-0 ${u.banned ? "opacity-60" : ""}`}>
                    <td className="p-3"><div className="font-medium">{u.displayName}{u.banned && <span className="mr-2 rounded bg-red-500/15 px-2 py-0.5 text-xs text-red-400">محظور</span>}</div><div className="text-xs text-muted-foreground">@{u.username} · #{u.id}{u.email ? ` · ${u.email}` : ""}</div></td>
                    <td className="p-3"><select value={u.role} disabled={self || !isAdmin} onChange={(e) => act(() => api("PATCH", `/api/admin/users/${u.id}`, { role: e.target.value }), "تم تغيير الرتبة")} className="rounded border border-border bg-background px-2 py-1">{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                    <td className="p-3">{isAdmin ? u.points.toLocaleString("ar") : "—"}</td>
                    <td className="p-3">{PLAN[p?.plan ?? "free"]}{p?.expiresAt && <div className="text-xs text-muted-foreground">حتى {new Date(p.expiresAt).toLocaleDateString("ar")}</div>}</td>
                    <td className="p-3 text-xs text-muted-foreground">{u.createdAt ? new Date(u.createdAt).toLocaleDateString("ar") : ""}</td>
                    <td className="p-3"><div className="flex flex-wrap justify-end gap-1.5">
                      <button className={btn2} onClick={() => adjust(u)}>النقاط</button>
                      {isStaff && u.role !== "admin" && <button className={btn2} onClick={() => grant(u)}>الاشتراك</button>}
                      {!self && u.role !== "admin" && <button className={btn2} onClick={() => act(() => api("PATCH", `/api/admin/users/${u.id}`, { banned: !u.banned }), u.banned ? "تم رفع الحظر" : "تم الحظر")}>{u.banned ? "رفع الحظر" : "حظر"}</button>}
                      {!self && (isAdmin || u.role !== "admin") && <button className={danger} onClick={() => confirm(`حذف ${u.displayName} نهائياً مع كل بياناته؟`) && act(() => api("DELETE", `/api/admin/users/${u.id}`), "تم الحذف")}>حذف</button>}
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {pages > 1 && <div className="flex items-center justify-center gap-3 text-sm"><button className={btn2} disabled={page === 0} onClick={() => setPage(page - 1)}>السابق</button><span>{page + 1} / {pages}</span><button className={btn2} disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>التالي</button></div>}
    </AdminShell>
  );
}
