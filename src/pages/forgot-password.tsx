import { useState } from "react";
import { Link } from "wouter";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleReset = () => {
    if (!email) {
      setMessage("⚠️ أدخل بريدك الإلكتروني");
      return;
    }
    setMessage("✅ تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني");
    setTimeout(() => setMessage(""), 3000);
  };

  return (
    <div className="container mx-auto px-4 py-16 max-w-md">
      <div className="bg-card border border-border rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-center mb-6">🔐 استعادة كلمة المرور</h1>
        <input type="email" placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-3 bg-background border border-border rounded-lg text-white mb-4" />
        <button onClick={handleReset} className="w-full py-3 bg-primary rounded-lg font-bold">إرسال رابط الاستعادة</button>
        <p className="text-center mt-4"><Link href="/login" className="text-primary">← العودة لتسجيل الدخول</Link></p>
        {message && <p className="text-center mt-4 text-green-400">{message}</p>}
      </div>
    </div>
  );
}