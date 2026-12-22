import { useEffect, useState, type ReactNode } from "react";
import { useRoute } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { api, errorMessage } from "@/lib/api";

interface InvoiceDetail {
  invoiceNumber: string;
  purchaseRef: string;
  toolId: string;
  toolName: string;
  toolType: string;
  amount: number;
  currency: string;
  paymentStatus: string;
  paidAt: string;
  issuedAt: string;
  buyer: { username: string | null; email: string | null };
  userId?: number;
}

// The printable invoice. "Download PDF" opens the browser's print dialog, where "Save as PDF" gives the file.
// Colors are fixed to white for printing, whatever theme is active.
export default function InvoiceViewPage() {
  const [match, params] = useRoute("/invoice/:number");
  const { user } = useAuth();
  const { language } = useLanguage();
  const ar = language === "ar";
  const [inv, setInv] = useState<InvoiceDetail | null>(null);
  const [error, setError] = useState("");

  const number = match ? decodeURIComponent(params!.number) : "";

  useEffect(() => {
    if (!user || !number) return;
    api<{ invoice: InvoiceDetail }>("GET", `/api/invoices/${encodeURIComponent(number)}`)
      .then((r) => setInv(r.invoice))
      .catch((e) => setError(errorMessage(e)));
  }, [user, number]);

  useEffect(() => {
    if (!inv) return;
    const prev = document.title;
    document.title = inv.invoiceNumber;
    const wantPrint = new URLSearchParams(window.location.search).get("print") === "1";
    if (wantPrint) setTimeout(() => window.print(), 300);
    return () => { document.title = prev; };
  }, [inv]);

  if (!user) return <div className="p-6 text-center" dir={ar ? "rtl" : "ltr"}>{ar ? "سجّل الدخول لعرض الفاتورة." : "Sign in to view the invoice."}</div>;
  if (error) return <div className="p-6 text-center text-sm" dir={ar ? "rtl" : "ltr"}>{ar ? "الفاتورة غير متاحة." : "Invoice not available."}</div>;
  if (!inv) return <div className="p-6 text-center text-sm">…</div>;

  const dt = (s: string) => new Date(s).toLocaleString(ar ? "ar" : "en");
  const row = (label: string, value: ReactNode) => (
    <tr><th className="text-start font-medium py-2 pe-4 align-top w-1/3">{label}</th><td className="py-2">{value}</td></tr>
  );

  return (
    <div className="p-4">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .invoice-print, .invoice-print * { visibility: visible !important; }
          .invoice-print { position: absolute; inset: 0; margin: 0; box-shadow: none !important; }
          @page { size: A4; margin: 16mm; }
        }
      `}</style>
      <div className="no-print flex justify-center gap-3 mb-4">
        <button onClick={() => window.print()} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">
          {ar ? "تحميل PDF / طباعة" : "Download PDF / Print"}
        </button>
      </div>
      <article dir={ar ? "rtl" : "ltr"} className="invoice-print mx-auto max-w-2xl bg-white text-black rounded-xl border border-gray-200 p-8" style={{ colorScheme: "light" }}>
        <header className="flex items-start justify-between border-b-4 pb-4" style={{ borderColor: "#06b6d4" }}>
          <div>
            <div className="text-2xl font-black" style={{ color: "#0891b2" }}>SaTool</div>
            <div className="text-xs text-gray-600">{ar ? "منصة الأمن السيبراني" : "Cybersecurity learning platform"}</div>
          </div>
          <div className="text-end">
            <h1 className="text-xl font-bold">{ar ? "فاتورة شراء أداة" : "Tool purchase invoice"}</h1>
            <div className="font-mono text-sm mt-1">{inv.invoiceNumber}</div>
            <div className="text-xs text-gray-600">{ar ? "تاريخ الإصدار" : "Issued"}: {dt(inv.issuedAt)}</div>
          </div>
        </header>

        <section className="mt-6">
          <h2 className="font-semibold mb-2" style={{ color: "#0891b2" }}>{ar ? "بيانات المشتري" : "Buyer"}</h2>
          <table className="w-full text-sm">
            <tbody>
              {row(ar ? "اسم المستخدم" : "Username", inv.buyer.username ?? "—")}
              {row(ar ? "البريد الإلكتروني" : "Email", inv.buyer.email ?? "—")}
              {inv.userId !== undefined && row(ar ? "معرف المستخدم (الإدارة)" : "User ID (admin)", inv.userId)}
            </tbody>
          </table>
        </section>

        <section className="mt-6">
          <h2 className="font-semibold mb-2" style={{ color: "#0891b2" }}>{ar ? "تفاصيل الأداة" : "Tool"}</h2>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-cyan-50 text-start">
                <th className="text-start p-2 border">{ar ? "الأداة" : "Tool"}</th>
                <th className="text-start p-2 border">{ar ? "النوع" : "Type"}</th>
                <th className="text-end p-2 border">{ar ? "السعر" : "Price"}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-2 border">{inv.toolName}<div className="text-xs text-gray-500 font-mono">{inv.toolId}</div></td>
                <td className="p-2 border">{inv.toolType === "builtin" ? (ar ? "مدمجة" : "Built-in") : (ar ? "مرفوعة" : "Uploaded")}</td>
                <td className="p-2 border text-end">{inv.amount.toLocaleString(ar ? "ar" : "en")} {ar ? "نقطة" : "points"}</td>
              </tr>
            </tbody>
          </table>
          <div className="flex justify-between items-center mt-4 p-3 rounded-lg" style={{ background: "#ecfeff" }}>
            <span className="font-bold">{ar ? "الإجمالي النهائي" : "Total"}</span>
            <span className="text-lg font-black">{inv.amount.toLocaleString(ar ? "ar" : "en")} {ar ? "نقطة" : "points"}</span>
          </div>
        </section>

        <section className="mt-6">
          <h2 className="font-semibold mb-2" style={{ color: "#0891b2" }}>{ar ? "حالة العملية" : "Payment"}</h2>
          <table className="w-full text-sm">
            <tbody>
              {row(ar ? "الحالة" : "Status", inv.paymentStatus === "paid" ? (ar ? "مدفوعة" : "Paid") : inv.paymentStatus)}
              {row(ar ? "تاريخ الدفع" : "Paid at", dt(inv.paidAt))}
              {row(ar ? "معرف عملية الشراء" : "Purchase reference", <span className="font-mono text-xs break-all">{inv.purchaseRef}</span>)}
            </tbody>
          </table>
        </section>

        <footer className="mt-8 pt-3 border-t text-xs text-gray-500 text-center">SaTool</footer>
      </article>
    </div>
  );
}
