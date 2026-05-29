```tsx
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const [, setLocation] = useLocation();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const success = await login(
        username.trim(),
        password.trim()
      );

      if (success) {
        setLocation("/");
      } else {
        setError("اسم المستخدم أو كلمة المرور غير صحيحة");
      }
    } catch (error) {
      console.error(error);
      setError("حدث خطأ أثناء تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl">

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold text-white">
            تسجيل الدخول
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            أو{" "}
            <Link
              href="/register"
              className="font-medium text-primary hover:text-primary/80"
            >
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
              <label
                htmlFor="username"
                className="mb-1 block text-sm font-medium"
              >
                اسم المستخدم
              </label>

              <input
                id="username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                dir="ltr"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-white outline-none transition focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-sm font-medium"
              >
                كلمة المرور
              </label>

              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                dir="ltr"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-white outline-none transition focus:ring-2 focus:ring-primary"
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

      </div>
    </div>
  );
}

export default Login;
```
