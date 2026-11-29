import { useState } from "react";
import { Link, useLocation } from "wouter";
import { api, errorMessage } from "@/lib/api";

export default function ResetPasswordPage() {
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل");
    if (password !== confirm) return setError("كلمتا المرور غير متطابقتين");
    setBusy(true);
    try {
      await api("POST", "/api/auth/reset", { token, password });
      setDone(true);
      setTimeout(() => setLocation("/login"), 1800);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-16 max-w-md">
      <div className="bg-card border border-border rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-center mb-6">كلمة مرور جديدة</h1>
        {!token ? (
          <p className="text-center text-red-400">الرابط غير صالح. <Link href="/forgot-password" className="text-primary">اطلب رابطاً جديداً</Link></p>
        ) : done ? (
          <p className="text-center text-emerald-400">تم تغيير كلمة المرور. سننقلك لتسجيل الدخول...</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <input type="password" autoComplete="new-password" placeholder="كلمة المرور الجديدة" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-3 bg-background border border-border rounded-lg text-white" />
            <input type="password" autoComplete="new-password" placeholder="تأكيد كلمة المرور" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="w-full p-3 bg-background border border-border rounded-lg text-white" />
            <button type="submit" disabled={busy} className="w-full py-3 bg-primary text-white rounded-lg font-bold disabled:opacity-50">{busy ? "جارٍ الحفظ..." : "حفظ كلمة المرور"}</button>
            {error && <p className="text-center text-red-400 text-sm">{error}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
