import { useState, useEffect } from "react";
import { api, errorMessage } from "@/lib/api";

interface RestoreRequest {
  userId: number;
  username: string | null;
  key: string;
  toolName: string;
  status: "pending" | "granted" | "denied";
  note: string;
  reason?: string;
  requestedAt: string;
  decidedAt?: string;
}

const LABEL: Record<RestoreRequest["status"], string> = {
  pending: "قيد المراجعة",
  granted: "تمت الاستعادة",
  denied: "مرفوض",
};

export default function AdminToolRestoresPage() {
  const [requests, setRequests] = useState<RestoreRequest[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    try {
      const r = await api<{ requests: RestoreRequest[] }>("GET", "/api/admin/tool-restores");
      setRequests(r.requests);
    } catch (e) {
      setMessage(`تعذر التحميل: ${errorMessage(e)}`);
    }
  };

  useEffect(() => { load(); }, []);

  const decide = async (r: RestoreRequest, decision: "grant" | "deny") => {
    const confirmText = decision === "grant"
      ? `منح ${r.toolName} للمستخدم ${r.username ?? r.userId} دون خصم نقاط؟ تأكد من الدليل أولاً.`
      : `رفض طلب ${r.username ?? r.userId}؟`;
    if (!window.confirm(confirmText)) return;
    const reason = window.prompt("سبب القرار (اختياري)", "") ?? "";
    const id = `${r.userId}:${r.key}`;
    setBusy(id);
    try {
      await api("POST", "/api/admin/tool-restores/decide", { userId: r.userId, key: r.key, decision, reason });
      setMessage(decision === "grant" ? "تمت الاستعادة." : "تم الرفض.");
      await load();
    } catch (e) {
      setMessage(`فشل: ${errorMessage(e)}`);
    } finally {
      setBusy(null);
    }
  };

  const pending = requests.filter((r) => r.status === "pending");
  const decided = requests.filter((r) => r.status !== "pending");

  const row = (r: RestoreRequest) => {
    const id = `${r.userId}:${r.key}`;
    return (
      <div key={id} className="border border-border rounded-lg p-4 space-y-2">
        <div className="flex flex-wrap justify-between gap-2">
          <div className="font-semibold">{r.toolName}</div>
          <div className="text-sm text-muted-foreground">{LABEL[r.status]}</div>
        </div>
        <div className="text-sm">المستخدم: {r.username ?? `#${r.userId}`} · الطلب: {new Date(r.requestedAt).toLocaleString("ar")}</div>
        {r.note && <div className="text-sm whitespace-pre-wrap">ملاحظة المستخدم: {r.note}</div>}
        {r.reason && <div className="text-sm text-muted-foreground">سبب القرار: {r.reason}</div>}
        {r.status === "pending" && (
          <div className="flex gap-2 pt-1">
            <button disabled={busy === id} onClick={() => decide(r, "grant")} className="px-3 py-1.5 rounded bg-primary text-primary-foreground text-sm disabled:opacity-60">منح الملكية</button>
            <button disabled={busy === id} onClick={() => decide(r, "deny")} className="px-3 py-1.5 rounded border border-border text-sm disabled:opacity-60">رفض</button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6" dir="rtl">
      <div>
        <h1 className="text-xl font-bold">طلبات استعادة الشراء</h1>
        <p className="text-sm text-muted-foreground mt-1">
          امنح الملكية فقط بعد التحقق من دليل شراء في سجلات الخادم (إيصال أو مرجع خصم نقاط). المتصفح لا يُعتمد عليه، ولا يُخصم شيء عند المنح.
        </p>
      </div>
      {message && <div className="text-sm">{message}</div>}
      <section className="space-y-3">
        <h2 className="font-semibold">قيد المراجعة ({pending.length})</h2>
        {pending.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد طلبات.</p> : pending.map(row)}
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold">السابقة ({decided.length})</h2>
        {decided.map(row)}
      </section>
    </div>
  );
}
