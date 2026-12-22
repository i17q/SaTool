import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { api, errorMessage } from "@/lib/api";

interface Invoice {
  invoiceNumber: string;
  toolName: string;
  toolType: string;
  amount: number;
  currency: string;
  paymentStatus: string;
  paidAt: string;
  issuedAt: string;
}

export default function MyInvoicesPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const ar = language === "ar";
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) return;
    api<{ invoices: Invoice[] }>("GET", "/api/invoices")
      .then((r) => setInvoices(r.invoices))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoaded(true));
  }, [user]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((i) => i.invoiceNumber.toLowerCase().includes(q) || i.toolName.toLowerCase().includes(q));
  }, [invoices, query]);

  const date = (s: string) => new Date(s).toLocaleDateString(ar ? "ar" : "en", { year: "numeric", month: "short", day: "numeric" });
  const statusLabel = (s: string) => (s === "paid" ? (ar ? "مدفوعة" : "Paid") : s);
  const typeLabel = (s: string) => (s === "builtin" ? (ar ? "مدمجة" : "Built-in") : (ar ? "مرفوعة" : "Uploaded"));

  if (!user) {
    return <div className="p-6 text-center" dir={ar ? "rtl" : "ltr"}>{ar ? "سجّل الدخول لعرض فواتيرك." : "Sign in to view your invoices."}</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-5" dir={ar ? "rtl" : "ltr"}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{ar ? "فواتيري" : "My Invoices"}</h1>
          <p className="text-sm text-muted-foreground mt-1">{ar ? "فاتورة لكل شراء أداة مدفوعة." : "One invoice for each paid tool purchase."}</p>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={ar ? "ابحث برقم الفاتورة أو اسم الأداة" : "Search by invoice number or tool"}
          className="w-full sm:w-72 rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
      </div>

      {error && <div className="text-sm text-red-500">{error}</div>}
      {loaded && shown.length === 0 && !error && (
        <div className="text-sm text-muted-foreground border border-border rounded-lg p-6 text-center">
          {ar ? "لا توجد فواتير بعد." : "No invoices yet."}
        </div>
      )}

      <div className="space-y-3">
        {shown.map((inv) => (
          <div key={inv.invoiceNumber} className="rounded-xl border border-border bg-card p-4 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
            <div className="space-y-1 min-w-0">
              <div className="font-mono text-sm">{inv.invoiceNumber}</div>
              <div className="font-semibold truncate">{inv.toolName}</div>
              <div className="text-xs text-muted-foreground">
                {date(inv.issuedAt)} · {typeLabel(inv.toolType)} · {statusLabel(inv.paymentStatus)}
              </div>
            </div>
            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
              <div className="font-bold">{inv.amount.toLocaleString(ar ? "ar" : "en")} {ar ? "نقطة" : "pts"}</div>
              <div className="flex gap-2">
                <Link href={`/invoice/${encodeURIComponent(inv.invoiceNumber)}`} className="px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-muted">
                  {ar ? "عرض" : "View"}
                </Link>
                <Link href={`/invoice/${encodeURIComponent(inv.invoiceNumber)}?print=1`} className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm">
                  {ar ? "تحميل PDF" : "Download PDF"}
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
