import { useState, useEffect } from "react";
import { Link } from "wouter";
import { api, errorMessage } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [mailOn, setMailOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ email: boolean }>("GET", "/api/auth/providers").then((r) => setMailOn(!!r.email)).catch(() => setMailOn(false));
  }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("POST", "/api/auth/forgot", { email });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-16 max-w-md">
      <div className="bg-card border border-border rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-center mb-6">استعادة كلمة المرور</h1>
        {sent ? (
          <p className="text-center text-emerald-400 leading-7">إذا كان البريد مسجلاً لدينا فقد أرسلنا إليه رابط الاستعادة (صالح لمدة ساعة). تفقد البريد المزعج أيضاً.</p>
        ) : mailOn === false ? (
          <div className="text-center space-y-3">
            <p className="text-muted-foreground leading-7">استعادة كلمة المرور عبر البريد غير مفعّلة حالياً. يمكنك التواصل مع فريق SaTool عبر ديسكورد للمساعدة. لا ترسل كلمة مرورك أو رموز التحقق لأي شخص.</p>
            <a href="https://discord.gg/bRfjPtp8ST" target="_blank" rel="noopener noreferrer" className="inline-block px-5 py-2 bg-primary text-white rounded-lg font-bold">التواصل عبر ديسكورد</a>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-4">
            <input type="email" required placeholder="البريد الإلكتروني المسجل" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-3 bg-background border border-border rounded-lg text-white" />
            <button type="submit" disabled={busy || !email} className="w-full py-3 bg-primary text-white rounded-lg font-bold disabled:opacity-50">
              {busy ? "جارٍ الإرسال..." : "إرسال رابط الاستعادة"}
            </button>
            {error && <p className="text-center text-red-400 text-sm">{error}</p>}
          </form>
        )}
        <p className="text-center mt-6"><Link href="/login" className="text-primary">← العودة لتسجيل الدخول</Link></p>
      </div>
    </div>
  );
}
