import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  Shield, 
  ArrowRight,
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
  ChevronRight,
  Zap
} from "lucide-react";

export default function RegisterPage() {
  const { login, user } = useAuth();
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    displayName: "",
    email: ""
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [passwordStrengthText, setPasswordStrengthText] = useState("");

  // ✅ إذا كان المستخدم مسجل الدخول، نوجهه للرئيسية
  useEffect(() => {
    if (user) {
      setLocation("/");
    }
  }, [user, setLocation]);

  // حساب قوة كلمة المرور
  const checkPasswordStrength = (password: string) => {
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 10) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    setPasswordStrength(strength);
    
    if (strength === 0) setPasswordStrengthText("ضعيفة جداً");
    else if (strength <= 2) setPasswordStrengthText("ضعيفة");
    else if (strength === 3) setPasswordStrengthText("متوسطة");
    else if (strength === 4) setPasswordStrengthText("قوية");
    else if (strength === 5) setPasswordStrengthText("قوية جداً");
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const { username, password, confirmPassword, displayName, email } = formData;
    
    if (!username.trim() || !password.trim() || !displayName.trim()) {
      setError("⚠️ يرجى ملء جميع الحقول المطلوبة");
      return;
    }
    
    if (password.length < 6) {
      setError("⚠️ كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }
    
    if (password !== confirmPassword) {
      setError("⚠️ كلمتا المرور غير متطابقتين");
      return;
    }
    
    setLoading(true);
    setError("");
    
    // محاكاة التسجيل
    setTimeout(() => {
      const users = JSON.parse(localStorage.getItem('app_users') || '[]');
      
      if (users.find((u: any) => u.username === username)) {
        setError("❌ اسم المستخدم موجود بالفعل");
        setLoading(false);
        return;
      }
      
      if (email && users.find((u: any) => u.email === email)) {
        setError("❌ البريد الإلكتروني مستخدم بالفعل");
        setLoading(false);
        return;
      }
      
      const newUser = {
        id: Date.now(),
        username,
        password,
        displayName: displayName || username,
        email: email || "",
        role: "user",
        points: 100,
        createdAt: new Date().toISOString()
      };
      
      users.push(newUser);
      localStorage.setItem('app_users', JSON.stringify(users));
      localStorage.setItem(`user_points_${newUser.id}`, "100");
      
      setSuccess(true);
      setLoading(false);
      
      setTimeout(() => {
        login(username, password);
        setLocation("/");
      }, 1500);
    }, 800);
  };

  // ترجمات
  const tRegister = {
    title: "✨ إنشاء حساب جديد",
    subtitle: "انضم إلى منصة SaTool وابدأ رحلتك في الأمن السيبراني",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    confirmPassword: "تأكيد كلمة المرور",
    displayName: "الاسم الظاهر",
    email: "البريد الإلكتروني (اختياري)",
    register: "إنشاء حساب",
    loginButton: "دخول",
    registerButton: "إنشاء حساب",
    hasAccount: "لديك حساب بالفعل؟",
    loginNow: "تسجيل الدخول الآن",
    welcome: "مرحباً بك في SaTool",
    error: "حدث خطأ، يرجى المحاولة مرة أخرى",
    success: "✅ تم إنشاء الحساب بنجاح!",
    redirecting: "جاري التوجيه...",
    passwordStrength: "قوة كلمة المرور",
    weak: "ضعيفة",
    medium: "متوسطة",
    strong: "قوية",
    veryStrong: "قوية جداً",
    benefits: {
      title: "ماذا ستحصل عند التسجيل؟",
      points: "💎 100 نقطة مجانية",
      tools: "🛠️ استخدام الأدوات المجانية",
      courses: "📚 الوصول إلى الدورات",
      community: "👥 الانضمام إلى المجتمع"
    }
  };

  return (
    <div className="relative overflow-hidden min-h-screen flex items-center justify-center p-4">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-blue-900/30 to-emerald-900/30 animate-gradient-xy"></div>
      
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
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl animate-pulse delay-700"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 w-full max-w-lg">
        {/* شعار */}
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="bg-gradient-to-br from-primary to-purple-600 rounded-2xl p-2.5 shadow-lg shadow-primary/20">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <span className="text-3xl font-bold text-white tracking-wider">
              Sa<span className="bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">Tool</span>
            </span>
          </div>
          <p className="text-muted-foreground text-sm">{tRegister.welcome}</p>
        </div>

        {/* بطاقة إنشاء الحساب */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-3xl p-8 shadow-2xl shadow-primary/5">
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-2xl font-bold text-foreground flex items-center justify-center gap-2">
                <Sparkles className="w-6 h-6 text-primary" />
                {tRegister.title}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">{tRegister.subtitle}</p>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-center gap-2 text-red-400 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 flex items-center gap-2 text-green-400 text-sm">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                {tRegister.success} {tRegister.redirecting}
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                {tRegister.displayName}
              </label>
              <div className="relative">
                <UserPlus className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type="text"
                  value={formData.displayName}
                  onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                  className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                  placeholder="الاسم الذي سيظهر للآخرين"
                  disabled={loading || success}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                {tRegister.username}
              </label>
              <div className="relative">
                <User className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                  placeholder="اسم المستخدم للتسجيل"
                  disabled={loading || success}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                {tRegister.email}
              </label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                  placeholder="بريدك الإلكتروني (اختياري)"
                  disabled={loading || success}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                {tRegister.password}
              </label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => {
                    setFormData({ ...formData, password: e.target.value });
                    checkPasswordStrength(e.target.value);
                  }}
                  className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                  placeholder="كلمة المرور (6 أحرف على الأقل)"
                  disabled={loading || success}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              
              {/* مؤشر قوة كلمة المرور */}
              {formData.password && (
                <div className="mt-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-secondary/30 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          passwordStrength <= 2 ? 'bg-red-500' :
                          passwordStrength === 3 ? 'bg-yellow-500' :
                          passwordStrength === 4 ? 'bg-green-500' :
                          'bg-emerald-500'
                        }`}
                        style={{ width: `${(passwordStrength / 5) * 100}%` }}
                      />
                    </div>
                    <span className={`text-xs font-medium ${
                      passwordStrength <= 2 ? 'text-red-400' :
                      passwordStrength === 3 ? 'text-yellow-400' :
                      passwordStrength === 4 ? 'text-green-400' :
                      'text-emerald-400'
                    }`}>
                      {passwordStrengthText}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                {tRegister.confirmPassword}
              </label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full px-4 pr-10 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary transition"
                  placeholder="أعد كتابة كلمة المرور"
                  disabled={loading || success}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {formData.confirmPassword && formData.password && formData.confirmPassword !== formData.password && (
                <p className="text-xs text-red-400 mt-1">⚠️ كلمتا المرور غير متطابقتين</p>
              )}
              {formData.confirmPassword && formData.password && formData.confirmPassword === formData.password && (
                <p className="text-xs text-green-400 mt-1">✅ كلمتا المرور متطابقتين</p>
              )}
            </div>

            {/* فوائد التسجيل */}
            <div className="bg-primary/5 border border-primary/10 rounded-xl p-3">
              <p className="text-xs font-medium text-primary mb-2">{tRegister.benefits.title}</p>
              <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">💎 {tRegister.benefits.points}</span>
                <span className="flex items-center gap-1">🛠️ {tRegister.benefits.tools}</span>
                <span className="flex items-center gap-1">📚 {tRegister.benefits.courses}</span>
                <span className="flex items-center gap-1">👥 {tRegister.benefits.community}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full py-3 bg-gradient-to-r from-primary to-purple-600 text-white rounded-xl font-bold hover:from-primary/90 hover:to-purple-600/90 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  {tRegister.registerButton}
                </>
              )}
            </button>

            <div className="text-center text-sm text-muted-foreground">
              {tRegister.hasAccount}{" "}
              <Link href="/login" className="text-primary hover:text-primary/80 font-medium transition">
                {tRegister.loginNow}
              </Link>
            </div>
          </form>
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