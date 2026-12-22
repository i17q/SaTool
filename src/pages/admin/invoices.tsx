import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, errorMessage } from "@/lib/api";

interface AdminInvoice {
  invoiceNumber: string;
  purchaseRef: string;
  userId: number;
  toolName: string;
  toolType: string;
  amount: number;
  paymentStatus: string;
  issuedAt: string;
  buyer: { username: string | null; email: string | null };
}

export default function AdminInvoicesPage() {
  const [rows, setRows] = useState<AdminInvoice[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    try {
      const r = await api<{ invoices: AdminInvoice[] }>("GET", `/api/admin/invoices?${p.toString()}`);
      setRows(r.invoices);
      setMessage(`${r.invoices.length}`);
    } catch (e) {
      setMessage(errorMessage(e));
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-4" dir="rtl">
      <div>
        <h1 className="text-xl font-bold">الفواتير</h1>
        <p className="text-sm text-muted-foreground">كل فاتورة مرتبطة بعملية شراء مسجلة على الخادم. الاستعادات لا تُصدر فواتير.</p>
      </div>
      <form className="grid grid-cols-1 sm:grid-cols-5 gap-2" onSubmit={(e) => { e.preventDefault(); load(); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="رقم الفاتورة أو المستخدم أو الأداة" className="rounded border border-border bg-background px-3 py-2 text-sm sm:col-span-2" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-border bg-background px-3 py-2 text-sm">
          <option value="">كل الحالات</option>
          <option value="paid">مدفوعة</option>
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded border border-border bg-background px-3 py-2 text-sm" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded border border-border bg-background px-3 py-2 text-sm" />
        <button type="submit" className="rounded bg-primary text-primary-foreground px-3 py-2 text-sm sm:col-span-5">بحث</button>
      </form>
      {message && <div className="text-sm text-muted-foreground">{message}</div>}
      <div className="overflow-x-auto border border-border rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr>
              <th className="p-2 text-start">الرقم</th><th className="p-2 text-start">المستخدم</th><th className="p-2 text-start">الأداة</th>
              <th className="p-2 text-start">النوع</th><th className="p-2 text-end">المبلغ</th><th className="p-2 text-start">الحالة</th>
              <th className="p-2 text-start">التاريخ</th><th className="p-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.invoiceNumber} className="border-t border-border align-top">
                <td className="p-2 font-mono text-xs">{r.invoiceNumber}<div className="text-[10px] text-muted-foreground break-all max-w-[14rem]">{r.purchaseRef}</div></td>
                <td className="p-2">{r.buyer.username ?? `#${r.userId}`}<div className="text-xs text-muted-foreground">{r.buyer.email}</div></td>
                <td className="p-2">{r.toolName}</td>
                <td className="p-2">{r.toolType === "builtin" ? "مدمجة" : "مرفوعة"}</td>
                <td className="p-2 text-end">{r.amount}</td>
                <td className="p-2">{r.paymentStatus === "paid" ? "مدفوعة" : r.paymentStatus}</td>
                <td className="p-2 text-xs">{new Date(r.issuedAt).toLocaleString("ar")}</td>
                <td className="p-2 space-x-2 space-x-reverse whitespace-nowrap">
                  <Link href={`/invoice/${encodeURIComponent(r.invoiceNumber)}`} className="text-primary underline">عرض</Link>
                  <Link href={`/invoice/${encodeURIComponent(r.invoiceNumber)}?print=1`} className="text-primary underline">PDF</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
