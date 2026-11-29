import { useState } from "react";
import { Link } from "wouter";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleReset = () => {
    setMessage("ℹ️ الاستعادة التلقائية غير متاحة حالياً. افتح تذكرة دعم أو تواصل مع الإدارة لإعادة تعيين كلمة المرور.");
  };

  return (
    <div className="container mx-auto px-4 py-16 max-w-md">
      <div className="bg-card border border-border rounded-2xl p-8">
        <h1 className="text-2xl font-bold text-center mb-6">🔐 استعادة كلمة المرور</h1>
        <input type="email" placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-3 bg-background border border-border rounded-lg text-white mb-4" />
        <button onClick={handleReset} className="w-full py-3 bg-primary rounded-lg font-bold">تواصل مع الدعم</button>
        <p className="text-center mt-4"><Link href="/support" className="text-primary">فتح تذكرة دعم</Link></p>
        <p className="text-center mt-4"><Link href="/login" className="text-primary">← العودة لتسجيل الدخول</Link></p>
        {message && <p className="text-center mt-4 text-yellow-400">{message}</p>}
      </div>
    </div>
  );
}