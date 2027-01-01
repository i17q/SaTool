import { useEffect, useRef, useState } from "react";
import { Landmark } from "lucide-react";
import { api, errorMessage } from "@/lib/api";

// Bank transfer is the only payment method in dollars: the user sees the bank details and a unique
// reference, sends the transfer, uploads the receipt, and the plan or points are granted only after an admin approves.
// The bank details come from /api/payments/bank, which reads the admin settings: they are never in the code.
type Status = "pending" | "approved" | "rejected";
type Kind = "plan" | "points" | "tool";
interface Req { id: number; kind: Kind; plan: string; packId: string | null; toolKey?: string | null; points: number | null; amountUsd: number; reference: string; status: Status; hasReceipt: boolean; rejectReason: string | null; createdAt: string }
interface Bank { bankName: string; accountName: string; accountNumber?: string; iban?: string; swift?: string; note?: string }

const MAX_BYTES = 1_000_000;
const TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
const STATUS_TEXT: Record<Status, string> = { pending: "قيد المراجعة", approved: "تمت الموافقة", rejected: "مرفوض" };

const toBase64 = (file: File) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(",")[1] || "");
  r.onerror = () => reject(new Error("read_failed"));
  r.readAsDataURL(file);
});

export default function BankTransferPanel({ kind, id, title, usd, onClose, onApproved }: { kind: Kind; id: string; title: string; usd: number; onClose: () => void; onApproved?: () => void }) {
  const pendingId = useRef<number | null>(null);
  const [bank, setBank] = useState<Bank | null | undefined>(undefined);
  const [req, setReq] = useState<Req | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const matches = (x: Req) => x.kind === kind && (kind === "plan" ? x.plan === id : kind === "tool" ? x.toolKey === id : x.packId === id);

  const load = async () => {
    try {
      const [b, r] = await Promise.all([api<{ bank: Bank | null }>("GET", "/api/payments/bank"), api<{ requests: Req[] }>("GET", "/api/payments/requests")]);
      setBank(b.bank);
      // a request that was pending here and is now approved: the balance or plan has changed
      if (pendingId.current !== null && r.requests.some((x) => x.id === pendingId.current && x.status === "approved")) onApproved?.();
      const latest = r.requests.find((x) => matches(x) && (x.status === "pending" || x.status === "rejected")) || null;
      pendingId.current = latest?.status === "pending" ? latest.id : null;
      setReq(latest);
    } catch (e) { setMsg(errorMessage(e)); }
  };
  useEffect(() => { load(); }, [kind, id]);
  // while a request is pending, check its status every 20 seconds
  useEffect(() => {
    if (req?.status !== "pending") return;
    const t = setInterval(load, 20_000);
    return () => clearInterval(t);
  }, [req?.status, req?.id]);

  const create = async () => {
    setBusy(true); setMsg("");
    try {
      let body: Record<string, unknown> = kind === "plan" ? { plan: id } : kind === "points" ? { pack: id } : { tool: id };
      if (kind === "tool") {
        // a priced tool needs a fresh scan of its code first; the scan result decides whether the request is allowed
        const s = await api<{ scanJobId: number; allowed: boolean; verdict: string }>("POST", "/api/builtin/purchase/scan", { key: id });
        if (!s.allowed) { setMsg("لم يجتز الفحص الأمني لهذه الأداة، لذلك لا يمكن طلب شرائها حالياً."); return; }
        body = { tool: id, scanJobId: s.scanJobId };
      }
      const r = await api<{ request: Req }>("POST", "/api/payments/requests", body);
      setReq(r.request);
    } catch (e: any) {
      if (e?.data?.request) setReq(e.data.request); else setMsg(errorMessage(e));
    } finally { setBusy(false); }
  };

  const upload = async (file: File) => {
    if (!req) return;
    setMsg("");
    if (!TYPES.includes(file.type)) return setMsg("الملف يجب أن يكون صورة PNG أو JPG أو WebP أو PDF.");
    if (file.size > MAX_BYTES) return setMsg("حجم الإيصال يجب ألا يتجاوز 1 ميغابايت.");
    setBusy(true);
    try {
      const data = await toBase64(file);
      const r = await api<{ request: Req }>("POST", `/api/payments/requests/${req.id}/receipt`, { mime: file.type, data });
      setReq(r.request);
      setMsg("تم إرسال الإيصال. سيتم التفعيل بعد مراجعته.");
    } catch (e) { setMsg(errorMessage(e)); } finally { setBusy(false); }
  };

  const grantText = kind === "plan" ? "سيتم تفعيل الاشتراك بعد الموافقة" : kind === "points" ? "ستُضاف النقاط إلى رصيدك بعد الموافقة" : "ستُفتح الأداة في مكتبتك بعد الموافقة";

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4" dir="rtl">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold flex items-center gap-2"><Landmark className="w-5 h-5 text-primary" aria-hidden="true" />الدفع بتحويل بنكي — {title} (${usd})</h3>
        <button onClick={onClose} className="text-sm text-muted-foreground underline">إغلاق</button>
      </div>

      {bank === undefined ? <p className="text-sm text-muted-foreground">جارٍ التحميل</p> : !bank ? (
        <p className="text-sm text-amber-400">التحويل البنكي غير متاح حالياً. حاول لاحقاً.</p>
      ) : (
        <div className="space-y-1 text-sm">
          <p>البنك: {bank.bankName}</p>
          <p>اسم الحساب: {bank.accountName}</p>
          {bank.iban && <p dir="ltr" className="break-all">IBAN: {bank.iban}</p>}
          {bank.accountNumber && <p dir="ltr">رقم الحساب: {bank.accountNumber}</p>}
          {bank.swift && <p dir="ltr">SWIFT: {bank.swift}</p>}
          {bank.note && <p className="text-muted-foreground">{bank.note}</p>}
        </div>
      )}

      {bank && !req && (
        <button disabled={busy} onClick={create} className="w-full min-h-[44px] rounded-xl bg-primary text-primary-foreground font-medium disabled:opacity-50">
          {busy ? "جارٍ الإنشاء" : `إنشاء طلب تحويل بمبلغ $${usd}`}
        </button>
      )}

      {req && (
        <div className="space-y-3 text-sm">
          <p>المرجع (اكتبه في خانة الوصف عند التحويل): <strong dir="ltr" className="font-mono">{req.reference}</strong></p>
          <p>المبلغ: <strong dir="ltr">${req.amountUsd}</strong></p>
          <p>الحالة: <strong>{STATUS_TEXT[req.status]}</strong></p>
          {req.status === "pending" && <p className="text-muted-foreground">{grantText}.</p>}
          {req.status === "rejected" && req.rejectReason && <p className="text-red-400">السبب: {req.rejectReason}</p>}
          {req.status === "pending" && (
            <label className="block">
              <span className="block mb-1">{req.hasReceipt ? "تم رفع إيصال. يمكنك رفع إيصال آخر قبل المراجعة:" : "ارفع إيصال التحويل:"}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" disabled={busy}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} className="block w-full text-sm" />
            </label>
          )}
          {req.status === "rejected" && bank && (
            <button disabled={busy} onClick={create} className="w-full min-h-[44px] rounded-xl border border-border">إنشاء طلب جديد</button>
          )}
        </div>
      )}

      {msg && <p className="text-sm text-amber-400">{msg}</p>}
    </div>
  );
}
