import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth, getAuthError } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { api, API_BASE } from "@/lib/api";
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  Shield, 
  ArrowRight,
  Zap,
  Sparkles,
  Rocket,
  CheckCircle,
  AlertCircle,
  Mail,
  UserPlus,
  LogIn,
  Crown,
  Star,
  Flame,
  Github,
  Twitter,
  MessageCircle,
  Globe,
  ChevronRight
} from "lucide-react";

export default function LoginPage() {
  const { login, register, user } = useAuth();
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState({ google: false, github: false });
  useEffect(() => {
    api<{ google: boolean; github: boolean }>("GET", "/api/auth/providers")
      .then((r) => setProviders({ google: !!r.google, github: !!r.github }))
      .catch(() => {});
    const err = new URLSearchParams(window.location.search).get("oauth_error");
    if (err) {
      const m: Record<string, string> = {
        email_not_verified: "بريد الحساب غير مؤكد لدى المزود",
        admin_use_password: "حساب الإدارة يدخل بكلمة المرور فقط",
        cancelled: "تم إلغاء تسجيل الدخول",
      };
      setError(m[err] || "تعذر تسجيل الدخول عبر المزود، حاول مرة أخرى");
    }
  }, []);
  const [error, setError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [registerData, setRegisterData] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    displayName: "",
    email: ""
  });
  const [registerError, setRegisterError] = useState("");
  const [registerSuccess, setRegisterSuccess] = useState(false);

  // ✅ إذا كان المستخدم مسجل الدخول، نوجهه للرئيسية
  useEffect(() => {
    if (user) {
      setLocation("/");
    }
  }, [user, setLocation]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("⚠️ يرجى ملء جميع الحقول");
      return;
    }
    
    setLoading(true);
    setError("");
    
    const success = await login(username, password);
    
    if (success) {
      setLocation("/");
    } else {
      setError("❌ " + (getAuthError() || "اسم المستخدم أو كلمة المرور غير صحيحة"));
    }
    setLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const { username, password, confirmPassword, displayName, email } = registerData;
    
    if (!username.trim() || !password.trim() || !displayName.trim()) {
      setRegisterError("⚠️ يرجى ملء جميع الحقول المطلوبة");
      return;
    }
    
    if (password.length < 8) {
      setRegisterError("⚠️ كلمة المرور يجب أن تكون 8 أحرف على الأقل");
      return;
    }
    
    if (password !== confirmPassword) {
      setRegisterError("⚠️ كلمتا المرور غير متطابقتين");
      return;
    }
    
    setLoading(true);
    setRegisterError("");
    
    const ok = await register(username, password, displayName || username, email || undefined);
    if (!ok) {
      setRegisterError("❌ " + (getAuthError() || "حدث خطأ، يرجى المحاولة مرة أخرى"));
      setLoading(false);
      return;
    }
    setRegisterSuccess(true);
    setLoading(false);
    setTimeout(() => setLocation("/"), 1000);
  };

  // ترجمات
  const tLogin = {
    title: "🔐 تسجيل الدخول",
    subtitle: "أو قم بإنشاء حساب جديد",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    confirmPassword: "تأكيد كلمة المرور",
    displayName: "الاسم الظاهر",
    email: "البريد الإلكتروني (اختياري)",
    login: "دخول",
    register: "إنشاء حساب",
    loginButton: "دخول",
    registerButton: "إنشاء حساب",
    noAccount: "ليس لديك حساب؟",
    hasAccount: "لديك حساب بالفعل؟",
    createAccount: "إنشاء حساب جديد",
    loginNow: "تسجيل الدخول الآن",
    forgotPassword: "نسيت كلمة المرور؟",
    welcomeBack: "مرحباً بعودتك",
    welcome: "مرحباً بك",
    error: "حدث خطأ، يرجى المحاولة مرة أخرى",
    success: "تم إنشاء الحساب بنجاح!",
    redirecting: "جاري التوجيه...",
  };

  return (
    <div className="relative overflow-hidden min-h-screen flex items-center justify-center p-4">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-blue-900/30 to-pink-900/30 animate-gradient-xy"></div>
      
      {/* جسيمات متحركة */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(40)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1.5 h-1.5 bg-primary/20 rounded-full animate-float"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDuration: `${3 + Math.random() * 5}s`,
              animationDelay: `${Math.random() * 5}s`,
              width: `${2 + Math.random() * 4}px`,
              height: `${2 + Math.random() * 4}px`,
            }}
          />
        ))}
      </div>

      {/* دوائر متحركة */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse delay-700"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* شعار */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="bg-gradient-to-br from-primary to-purple-600 rounded-2xl p-2.5 shadow-lg shadow-primary/20">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <span className="text-3xl font-bold text-white tracking-wider">
              Sa<span className="bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">Tool</span>
            </span>
          </div>
          <p className="text-muted-foreground text-sm">
            {isRegistering ? tLogin.welcome : tLogin.welcomeBack}
          </p>
        </div>

        {/* بطاقة تسجيل الدخول */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-3xl p-8 shadow-2xl shadow-primary/5">
          {!isRegistering ? (
            // ✅ تسجيل الدخول
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-foreground">{tLogin.title}</h2>
                <p className="text-sm text-muted-foreground mt-1">{tLogin.subtitle}</p>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-center gap-2 text-red-400 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  {tLogin.username}
                </label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                    placeholder="أدخل اسم المستخدم"
                    disabled={loading}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  {tLogin.password}
                </label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                    placeholder="أدخل كلمة المرور"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <Link href="/forgot-password" className="text-primary hover:text-primary/80 transition">
                  {tLogin.forgotPassword}
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-primary to-purple-600 text-white rounded-xl font-bold hover:from-primary/90 hover:to-purple-600/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    {tLogin.loginButton}
                  </>
                )}
              </button>

              {(providers.google || providers.github) && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="flex-1 h-px bg-border" />أو<span className="flex-1 h-px bg-border" /></div>
                  {providers.google && (
                    <a href={`${API_BASE}/api/auth/oauth/google/start`} className="w-full py-3 rounded-xl border border-border bg-secondary/30 hover:bg-secondary/60 text-white font-medium flex items-center justify-center gap-2 transition">
                      المتابعة عبر Google
                    </a>
                  )}
                  {providers.github && (
                    <a href={`${API_BASE}/api/auth/oauth/github/start`} className="w-full py-3 rounded-xl border border-border bg-secondary/30 hover:bg-secondary/60 text-white font-medium flex items-center justify-center gap-2 transition">
                      المتابعة عبر GitHub
                    </a>
                  )}
                </div>
              )}

              <div className="text-center text-sm text-muted-foreground">
                {tLogin.noAccount}{" "}
                <button
                  type="button"
                  onClick={() => { setIsRegistering(true); setError(""); }}
                  className="text-primary hover:text-primary/80 font-medium transition"
                >
                  {tLogin.createAccount}
                </button>
              </div>
            </form>
          ) : (
            // ✅ إنشاء حساب
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="text-center mb-4">
                <h2 className="text-2xl font-bold text-foreground">✨ {tLogin.register}</h2>
                <p className="text-sm text-muted-foreground mt-1">{tLogin.createAccount}</p>
              </div>

              {registerError && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-center gap-2 text-red-400 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {registerError}
                </div>
              )}

              {registerSuccess && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 flex items-center gap-2 text-green-400 text-sm">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  {tLogin.success} {tLogin.redirecting}
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  {tLogin.displayName}
                </label>
                <div className="relative">
                  <UserPlus className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <input
                    type="text"
                    value={registerData.displayName}
                    onChange={(e) => setRegisterData({ ...registerData, displayName: e.target.value })}
                    className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                    placeholder="الاسم الذي سيظهر للآخرين"
                    disabled={loading || registerSuccess}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  {tLogin.username}
                </label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <input
                    type="text"
                    value={registerData.username}
                    onChange={(e) => setRegisterData({ ...registerData, username: e.target.value })}
                    className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                    placeholder="اسم المستخدم للتسجيل"
                    disabled={loading || registerSuccess}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  {tLogin.email}
                </label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <input
                    type="email"
                    value={registerData.email}
                    onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                    className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                    placeholder="بريدك الإلكتروني (اختياري)"
                    disabled={loading || registerSuccess}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  {tLogin.password}
                </label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <input
                    type="password"
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                    placeholder="كلمة المرور (6 أحرف على الأقل)"
                    disabled={loading || registerSuccess}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                  {tLogin.confirmPassword}
                </label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <input
                    type="password"
                    value={registerData.confirmPassword}
                    onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                    className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                    placeholder="أعد كتابة كلمة المرور"
                    disabled={loading || registerSuccess}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || registerSuccess}
                className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:from-green-600 hover:to-emerald-700 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    {tLogin.registerButton}
                  </>
                )}
              </button>

              <div className="text-center text-sm text-muted-foreground">
                {tLogin.hasAccount}{" "}
                <button
                  type="button"
                  onClick={() => { setIsRegistering(false); setRegisterError(""); setRegisterSuccess(false); }}
                  className="text-primary hover:text-primary/80 font-medium transition"
                >
                  {tLogin.loginNow}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* روابط سريعة */}
        <div className="mt-6 flex justify-center gap-4 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-white transition">
            الرئيسية
          </Link>
          <span>•</span>
          <Link href="/about" className="hover:text-white transition">
            عن الموقع
          </Link>
          <span>•</span>
          <Link href="/support" className="hover:text-white transition">
            الدعم
          </Link>
        </div>
      </div>

      {/* أنماط CSS */}
      <style>{`
        @keyframes gradient-xy {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-xy {
          background-size: 400% 400%;
          animation: gradient-xy 15s ease infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.3; }
          50% { transform: translateY(-30px) scale(1.5); opacity: 0.8; }
        }
        .animate-float {
          animation: float linear infinite;
        }
      `}</style>
    </div>
  );
}