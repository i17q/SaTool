import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";

function Register() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("كلمة المرور غير متطابقة");
      return;
    }

    if (password.length < 4) {
      setError("كلمة المرور يجب أن تكون 4 أحرف على الأقل");
      return;
    }

    if (username.length < 3) {
      setError("اسم المستخدم يجب أن يكون 3 أحرف على الأقل");
      return;
    }

    // منع الأسماء المحجوزة
    const reserved = ['admin', 'administrator', 'root', 'superuser', 'moderator'];
    if (reserved.includes(username.toLowerCase())) {
      setError("هذا الاسم غير متاح للتسجيل");
      return;
    }

    setLoading(true);

    try {
      const success = await register(username.trim(), password.trim(), username);
      
      if (success) {
        window.location.href = "/";
      } else {
        setError("اسم المستخدم موجود بالفعل");
      }
    } catch (err) {
      console.error(err);
      setError("حدث خطأ أثناء التسجيل");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold text-white">إنشاء حساب</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            أو{" "}
            <Link href="/login" className="font-medium text-primary hover:text-primary/80">
              لديك حساب؟ سجل دخول
            </Link>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-center text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">اسم المستخدم</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="saeed"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-white outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="mt-1 text-xs text-muted-foreground">لا يمكن استخدام: admin, administrator, root</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">كلمة المرور</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-white outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">تأكيد كلمة المرور</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-white outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-2 font-bold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "جاري التسجيل..." : "تسجيل"}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-muted-foreground">
          <p>حساب المدير: <strong>admin</strong> / <strong>admin123</strong> (للمدير فقط)</p>
        </div>
      </div>
    </div>
  );
}

export default Register;