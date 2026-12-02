import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { qrMatrix } from "@/lib/qr";
import AdminShell, { box, inp, btn, btn2 } from "@/components/admin/AdminShell";

function Qr({ text }: { text: string }) {
  let m: boolean[][] | null = null;
  try { m = qrMatrix(text); } catch { /* text too long for the built-in encoder */ }
  if (!m) return null;
  const n = m.length; const q = 3;
  return (
    <svg viewBox={`${-q} ${-q} ${n + q * 2} ${n + q * 2}`} className="h-44 w-44 rounded-lg bg-white" role="img" aria-label="رمز QR للمصادقة">
      {m.flatMap((row, y) => row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)))}
    </svg>
  );
}

export default function Admin2FAPage() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { api<{ enabled: boolean }>("GET", "/api/auth/2fa").then((r) => setEnabled(r.enabled)).catch((e) => setMsg(errorMessage(e))); }, []);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setMsg(""); try { await fn(); } catch (e) { setMsg(errorMessage(e)); } setBusy(false); };

  return (
    <AdminShell title="المصادقة الثنائية" subtitle="تحمي حسابك حتى لو سُرقت كلمة المرور: يُطلب رمز من تطبيق المصادقة عند كل تسجيل دخول." msg={msg}>
      <section className={`${box} space-y-4`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold">الحالة</h2>
          <span className={`rounded-full px-3 py-1 text-xs ${enabled ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>{enabled === null ? "..." : enabled ? "مفعّلة" : "غير مفعّلة"}</span>
        </div>

        {enabled === false && !setup && <button disabled={busy} className={btn} onClick={() => run(async () => setSetup(await api("POST", "/api/auth/2fa/setup", {})))}>ابدأ التفعيل</button>}

        {setup && (
          <div className="space-y-3">
            <p className="text-sm">1. افتح تطبيق المصادقة (Google Authenticator أو Microsoft Authenticator أو Authy) وامسح الرمز، أو أدخل المفتاح يدوياً.</p>
            <div className="flex flex-wrap items-center gap-4">
              <Qr text={setup.uri} />
              <div className="min-w-0"><div className="text-xs text-muted-foreground">المفتاح اليدوي</div><code dir="ltr" className="block break-all rounded bg-secondary/40 px-2 py-1 text-sm">{setup.secret}</code></div>
            </div>
            <p className="text-sm">2. اكتب الرمز المكوّن من 6 أرقام الظاهر في التطبيق لتأكيد التفعيل.</p>
            <div className="flex gap-2">
              <input dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" className={`${inp} max-w-[10rem] text-center tracking-widest`} />
              <button disabled={busy || code.length !== 6} className={btn} onClick={() => run(async () => { await api("POST", "/api/auth/2fa/enable", { code }); setEnabled(true); setSetup(null); setCode(""); setMsg("تم تفعيل المصادقة الثنائية. ستُطلب عند تسجيل الدخول القادم."); })}>تأكيد وتفعيل</button>
              <button className={btn2} onClick={() => { setSetup(null); setCode(""); }}>إلغاء</button>
            </div>
          </div>
        )}

        {enabled && (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">لتعطيلها أدخل رمزاً حالياً من التطبيق. احفظ المفتاح اليدوي في مكان آمن، فبدون الجهاز لن تستطيع الدخول إلا بتدخل من قاعدة البيانات.</p>
            <div className="flex gap-2">
              <input dir="ltr" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" className={`${inp} max-w-[10rem] text-center tracking-widest`} />
              <button disabled={busy || code.length !== 6} className="rounded-lg border border-red-500/50 px-4 py-2 text-sm text-red-400 disabled:opacity-50" onClick={() => run(async () => { await api("POST", "/api/auth/2fa/disable", { code }); setEnabled(false); setCode(""); setMsg("تم تعطيل المصادقة الثنائية."); })}>تعطيل</button>
            </div>
          </div>
        )}
      </section>
      <p className="text-xs text-muted-foreground">ملاحظة: الدخول عبر Google أو GitHub لا يمر بهذه الخطوة. إن كان حساب الأدمن مرتبطاً بهما فاعتمد كلمة المرور فقط للدخول.</p>
    </AdminShell>
  );
}
