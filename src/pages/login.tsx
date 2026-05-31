import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    console.log("محاولة تسجيل الدخول:", username);

    try {
      const success = await login(username.trim(), password.trim());
      console.log("نتيجة تسجيل الدخول:", success);
      
      if (success) {
        console.log("تم تسجيل الدخول بنجاح، جاري التوجيه...");
        window.location.href = "/";
      } else {
        setError("اسم المستخدم أو كلمة المرور غير صحيحة");
      }
    } catch (err) {
      console.error("خطأ:", err);
      setError("حدث خطأ أثناء تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold text-white">تسجيل الدخول</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            أو{" "}
            <Link href="/register" className="font-medium text-primary hover:text-primary/80">
              قم بإنشاء حساب جديد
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
                placeholder="admin"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-white outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">كلمة المرور</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-white outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-2 font-bold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "جاري الدخول..." : "دخول"}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-muted-foreground">
          <p>حساب تجريبي: <strong>admin</strong> / <strong>admin123</strong></p>
          <p>أو: <strong>user</strong> / <strong>user123</strong></p>
        </div>
      </div>
    </div>
  );
}

export default Login;