import { useEffect, useState } from "react";
import { api, errorMessage, getToken, API_BASE } from "@/lib/api";
import AdminShell, { box, inp, btn, btn2 } from "@/components/admin/AdminShell";

type Status = "pending" | "approved" | "rejected";
interface Req { id: number; username: string; kind: "plan" | "points"; plan: string; points: number | null; amountUsd: number; reference: string; status: Status; hasReceipt: boolean; rejectReason: string | null; createdAt: string; reviewedAt: string | null }
interface Stats { byStatus: Partial<Record<Status, number>>; last30Days: { plan: string; approved: number; totalUsd: number }[] }
interface Bank { bankName: string; accountName: string; accountNumber: string; iban: string; swift: string; note: string }

const PLAN_NAME: Record<string, string> = { basic: "الأساسية", pro: "الاحترافية", elite: "النخبة", points: "نقاط" };
const itemLabel = (r: Req) => (r.kind === "points" ? `${(r.points ?? 0).toLocaleString("en-US")} نقطة` : (PLAN_NAME[r.plan] || r.plan));
const STATUS_TEXT: Record<Status, string> = { pending: "قيد المراجعة", approved: "مقبول", rejected: "مرفوض" };
const EMPTY_BANK: Bank = { bankName: "", accountName: "", accountNumber: "", iban: "", swift: "", note: "" };

export default function AdminPaymentsPage() {
  const [filter, setFilter] = useState<Status | "all">("pending");
  const [rows, setRows] = useState<Req[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [bank, setBank] = useState<Bank>(EMPTY_BANK);
  const [msg, setMsg] = useState("");

  const load = async () => {
    try {
      const [l, s] = await Promise.all([api<{ requests: Req[] }>("GET", `/api/admin/payments?status=${filter}`), api<Stats>("GET", "/api/admin/payments/stats")]);
      setRows(l.requests); setStats(s);
    } catch (e) { setMsg(errorMessage(e)); }
  };
  useEffect(() => { load(); }, [filter]);
  useEffect(() => {
    api<{ settings: Bank | null }>("GET", "/api/admin/payment-settings")
      .then((r) => setBank({ ...EMPTY_BANK, ...(r.settings || {}) }))
      .catch((e) => setMsg(errorMessage(e)));
  }, []);

  const saveBank = async () => {
    try { await api("PUT", "/api/admin/payment-settings", bank); setMsg("تم حفظ بيانات الحساب البنكي."); }
    catch (e) { setMsg(errorMessage(e)); }
  };

  // The receipt needs the admin token, so it is fetched and opened as a blob instead of a plain link.
  const openReceipt = async (id: number) => {
    try {
      const r = await fetch(`${API_BASE}/api/admin/payments/${id}/receipt`, { headers: { Authorization: `Bearer ${getToken() || ""}` } });
      if (!r.ok) throw new Error(`receipt_${r.status}`);
      const url = URL.createObjectURL(await r.blob());
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { setMsg(errorMessage(e)); }
  };

  const approve = async (r: Req) => {
    if (!confirm(`الموافقة على طلب ${r.reference} بمبلغ $${r.amountUsd}؟ ${r.kind === "points" ? `سيُضاف ${r.points} نقطة` : "سيتم تفعيل الاشتراك"} للمستخدم ${r.username}.`)) return;
    try { await api("POST", `/api/admin/payments/${r.id}/approve`, {}); setMsg("تمت الموافقة وتفعيل الاشتراك."); load(); }
    catch (e) { setMsg(errorMessage(e)); load(); }
  };

  const reject = async (r: Req) => {
    const reason = prompt("سبب الرفض (يظهر للمستخدم):", "لم نستلم التحويل أو الإيصال غير واضح");
    if (!reason || reason.trim().length < 2) return;
    try { await api("POST", `/api/admin/payments/${r.id}/reject`, { reason: reason.trim() }); setMsg("تم الرفض."); load(); }
    catch (e) { setMsg(errorMessage(e)); load(); }
  };

  const field = (k: keyof Bank, label: string, ltr = false) => (
    <label className="block text-sm">{label}
      <input dir={ltr ? "ltr" : undefined} className={inp} value={bank[k]} onChange={(e) => setBank({ ...bank, [k]: e.target.value })} />
    </label>
  );

  return (
    <AdminShell title="طلبات الدفع البنكي" subtitle="راجع الإيصال قبل الموافقة. الموافقة تفعّل الاشتراك مرة واحدة فقط." msg={msg}>
      <div className="grid gap-4 md:grid-cols-3">
        <section className={`${box} space-y-2`}>
          <h2 className="font-bold">الحالات</h2>
          <p className="text-sm">قيد المراجعة: <strong>{stats?.byStatus.pending ?? 0}</strong></p>
          <p className="text-sm">مقبولة: <strong>{stats?.byStatus.approved ?? 0}</strong></p>
          <p className="text-sm">مرفوضة: <strong>{stats?.byStatus.rejected ?? 0}</strong></p>
        </section>
        <section className={`${box} space-y-2 md:col-span-2`}>
          <h2 className="font-bold">مبيعات آخر 30 يوماً (المقبولة)</h2>
          {!stats?.last30Days.length ? <p className="text-sm text-muted-foreground">لا توجد مبيعات بعد.</p> : (
            <ul className="text-sm space-y-1">
              {stats.last30Days.map((x) => <li key={x.plan}>{PLAN_NAME[x.plan] || x.plan}: {x.approved} طلب — ${x.totalUsd.toFixed(2)}</li>)}
            </ul>
          )}
        </section>
      </div>

      <section className={`${box} space-y-3`}>
        <div className="flex flex-wrap gap-2">
          {(["pending", "approved", "rejected", "all"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={filter === f ? btn : btn2}>
              {f === "all" ? "الكل" : STATUS_TEXT[f]}
            </button>
          ))}
        </div>
        {!rows ? <p className="text-muted-foreground">جارٍ التحميل</p> : !rows.length ? <p className="text-sm text-muted-foreground">لا توجد طلبات.</p> : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.id} className="rounded-xl border border-border p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm break-all" dir="ltr">{r.reference}</span>
                  <span className={`text-xs font-semibold rounded-full px-2 py-1 ${r.status === "approved" ? "bg-green-500/15 text-green-400" : r.status === "rejected" ? "bg-red-500/15 text-red-400" : "bg-amber-500/15 text-amber-400"}`}>{STATUS_TEXT[r.status]}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <span className="text-muted-foreground">المستخدم</span><span className="break-all">{r.username}</span>
                  <span className="text-muted-foreground">النوع</span><span>{r.kind === "points" ? "شحن نقاط" : "اشتراك"}: {itemLabel(r)}</span>
                  <span className="text-muted-foreground">المبلغ</span><span dir="ltr">${r.amountUsd}</span>
                  <span className="text-muted-foreground">التاريخ</span><span dir="ltr">{new Date(r.createdAt).toLocaleDateString("en-GB")}</span>
                  <span className="text-muted-foreground">الإيصال</span>
                  <span>{r.hasReceipt ? <button className="underline" onClick={() => openReceipt(r.id)}>عرض الإيصال</button> : <span className="text-muted-foreground">لم يُرفع</span>}</span>
                </div>
                {r.rejectReason && <p className="text-xs text-red-400">سبب الرفض: {r.rejectReason}</p>}
                {r.status === "pending" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button className={btn} disabled={!r.hasReceipt} title={r.hasReceipt ? "" : "لا يمكن الموافقة قبل رفع الإيصال"} onClick={() => approve(r)}>موافقة</button>
                    <button className={btn2} onClick={() => reject(r)}>رفض</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${box} space-y-3`}>
        <h2 className="font-bold">بيانات الحساب البنكي</h2>
        <p className="text-sm text-muted-foreground">تظهر للمستخدمين عند اختيار التحويل البنكي فقط. لا تُعرض في أي واجهة عامة.</p>
        <div className="grid gap-3 md:grid-cols-2">
          {field("bankName", "اسم البنك")}
          {field("accountName", "اسم صاحب الحساب")}
          {field("accountNumber", "رقم الحساب", true)}
          {field("iban", "IBAN", true)}
          {field("swift", "SWIFT", true)}
          {field("note", "ملاحظة للمستخدم")}
        </div>
        <button className={btn} onClick={saveBank}>حفظ بيانات الحساب</button>
      </section>
    </AdminShell>
  );
}
