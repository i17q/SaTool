import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { is2FAEnabled, enable2FA, disable2FA, generate2FASecret, verify2FACode } from "@/lib/security";

export default function Admin2FAPage() {
  const { user } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (user?.role === "admin") {
      setEnabled(is2FAEnabled(user.id));
    }
  }, [user]);

  const handleEnable = () => {
    const newSecret = generate2FASecret();
    setSecret(newSecret);
    setMessage(`🔐 رمز 2FA: ${newSecret.substring(0, 6)} (للتجربة فقط)`);
  };

  const handleVerify = () => {
    if (!user) return;
    if (verify2FACode(secret, code)) {
      enable2FA(user.id, secret);
      setEnabled(true);
      setMessage("✅ تم تفعيل المصادقة الثنائية بنجاح!");
      setSecret("");
      setCode("");
    } else {
      setMessage("❌ رمز غير صحيح!");
    }
    setTimeout(() => setMessage(""), 3000);
  };

  const handleDisable = () => {
    if (!user) return;
    disable2FA(user.id);
    setEnabled(false);
    setMessage("❌ تم تعطيل المصادقة الثنائية");
    setTimeout(() => setMessage(""), 3000);
  };

  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-red-500">⛔ غير مصرح</h1>
        <Link href="/" className="mt-4 inline-block text-primary">← العودة للرئيسية</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">🔐 المصادقة الثنائية (2FA)</h1>
      
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl font-bold">الحالة</h2>
            <p className={enabled ? "text-green-400" : "text-red-400"}>{enabled ? "✅ مفعل" : "❌ معطل"}</p>
          </div>
          {enabled ? (
            <button onClick={handleDisable} className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg">تعطيل</button>
          ) : (
            <button onClick={handleEnable} className="px-4 py-2 bg-primary rounded-lg">تفعيل</button>
          )}
        </div>

        {!enabled && secret && (
          <div className="space-y-4">
            <div className="bg-secondary/20 p-4 rounded-lg text-center">
              <p className="text-sm text-muted-foreground">كود التفعيل (للتجربة)</p>
              <p className="text-2xl font-mono font-bold text-primary">{secret.substring(0, 6)}</p>
            </div>
            <input type="text" placeholder="أدخل الرمز" value={code} onChange={(e) => setCode(e.target.value)} className="w-full p-3 bg-background border border-border rounded-lg text-white" />
            <button onClick={handleVerify} className="w-full py-2 bg-primary rounded-lg">تحقق وفعل</button>
          </div>
        )}
      </div>

      {message && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-900 border border-primary/50 rounded-lg px-6 py-3 shadow-xl z-50">
          <p className="text-primary">{message}</p>
        </div>
      )}
    </div>
  );
}