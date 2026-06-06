import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Check, Coins, Star, Crown } from "lucide-react";

interface Plan {
  id: number;
  name: string;
  points: number;
  period: "monthly" | "yearly" | "lifetime";
  features: string[];
  isActive: boolean;
  isPopular: boolean;
  isPro: boolean;
}

export default function Plans() {
  const { user, removePoints, addPoints } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState<string>("");

  useEffect(() => {
    const stored = localStorage.getItem("satool_plans");
    if (stored) {
      setPlans(JSON.parse(stored));
    } else {
      const defaultPlans: Plan[] = [
        { id: 1, name: "مجاني", points: 0, period: "monthly", features: ["5 أدوات يومياً", "دعم أساسي", "شات عام", "مشاهدة الأدوات"], isActive: true, isPopular: false, isPro: false },
        { id: 2, name: "احترافي", points: 5000, period: "monthly", features: ["أدوات غير محدودة", "دعم أولوية", "شات خاص", "إحصائيات متقدمة", "🌍 نشر أدوات في المجتمع", "💰 ربح 90% من مبيعات أدواتك", "👑 رمز مميز بجانب اسمك"], isActive: true, isPopular: true, isPro: true },
        { id: 3, name: "مدى الحياة", points: 30000, period: "lifetime", features: ["جميع الميزات مدى الحياة", "دعم VIP", "تحديثات مجانية", "🌍 نشر أدوات في المجتمع", "💰 ربح 100% من مبيعات أدواتك", "👑 شارة خاصة"], isActive: true, isPopular: false, isPro: true },
      ];
      setPlans(defaultPlans);
      localStorage.setItem("satool_plans", JSON.stringify(defaultPlans));
    }
    loadCurrentSubscription();
  }, [user]);

  useEffect(() => {
    const interval = setInterval(() => {
      updateTimeLeft();
    }, 1000);
    return () => clearInterval(interval);
  }, [currentSubscription]);

  const loadCurrentSubscription = () => {
    if (!user) return;
    const planKey = `satool_user_plan_${user.id}`;
    const saved = localStorage.getItem(planKey);
    if (saved) {
      setCurrentSubscription(JSON.parse(saved));
    }
  };

  const updateTimeLeft = () => {
    if (!currentSubscription || !currentSubscription.expiresAt) {
      setTimeLeft("");
      return;
    }
    const expiry = new Date(currentSubscription.expiresAt).getTime();
    const now = new Date().getTime();
    const diff = expiry - now;
    if (diff <= 0) {
      if (currentSubscription.planName === "pro") {
        localStorage.setItem(`satool_user_plan_${user?.id}`, JSON.stringify({
          planName: "free",
          isPro: false,
          subscribedAt: new Date().toISOString(),
          expiresAt: null
        }));
        localStorage.setItem("pro_subscription", "false");
        setCurrentSubscription({ planName: "free", isPro: false });
        setTimeLeft("");
      }
      return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    if (days > 0) setTimeLeft(`${days} يوم ${hours} ساعة`);
    else if (hours > 0) setTimeLeft(`${hours} ساعة ${minutes} دقيقة`);
    else if (minutes > 0) setTimeLeft(`${minutes} دقيقة ${seconds} ثانية`);
    else setTimeLeft(`${seconds} ثانية`);
  };

  const saveUserPlan = (planName: string, planPoints: number, period: string) => {
    if (!user) return;
    const isPro = planName === "احترافي" || planName === "مدى الحياة";
    const planKey = `satool_user_plan_${user.id}`;
    let expiresAt = null;
    if (period === "monthly" && planName === "احترافي") {
      expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    }
    const subscription = {
      planName: planName === "احترافي" ? "pro" : planName === "مدى الحياة" ? "lifetime" : "free",
      isPro: isPro,
      subscribedAt: new Date().toISOString(),
      expiresAt: expiresAt
    };
    localStorage.setItem(planKey, JSON.stringify(subscription));
    localStorage.setItem("pro_subscription", isPro ? "true" : "false");
    setCurrentSubscription(subscription);
    if (planPoints > 0 && addPoints) addPoints(100);
  };

  const handleSubscribe = (plan: Plan) => {
    if (!user) {
      setMessage({ text: "⚠️ يجب تسجيل الدخول أولاً", type: "error" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    
    // ✅ منع شراء الخطة أكثر من مرة
    if (currentSubscription && currentSubscription.planName !== "free") {
      setMessage({ text: "❌ أنت مشترك بالفعل! لا يمكنك شراء خطة أخرى.", type: "error" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    
    if (currentSubscription && currentSubscription.planName === "lifetime") {
      setMessage({ text: "❌ لديك اشتراك مدى الحياة! لا يمكنك تغيير خطتك.", type: "error" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    
    if (currentSubscription && currentSubscription.planName === "pro" && currentSubscription.expiresAt) {
      const expiry = new Date(currentSubscription.expiresAt).getTime();
      const now = new Date().getTime();
      if (expiry > now) {
        setMessage({ text: `❌ لا يمكنك تغيير خطتك قبل انتهاء الاشتراك الحالي! الوقت المتبقي: ${timeLeft}`, type: "error" });
        setTimeout(() => setMessage(null), 5000);
        return;
      }
    }
    
    const currentPlanName = currentSubscription?.planName === "pro" ? "احترافي" : currentSubscription?.planName === "lifetime" ? "مدى الحياة" : "مجاني";
    if (currentPlanName === plan.name) {
      setMessage({ text: `❌ أنت مشترك بالفعل في خطة ${plan.name}!`, type: "error" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    
    if (plan.points === 0) {
      saveUserPlan("مجاني", 0, plan.period);
      setMessage({ text: "✅ تم تفعيل الخطة المجانية", type: "success" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    
    if ((user.points || 0) >= plan.points) {
      if (removePoints) removePoints(plan.points);
      saveUserPlan(plan.name, plan.points, plan.period);
      setMessage({ text: `✅ تم الاشتراك في ${plan.name} مقابل ${plan.points} نقطة! ✨ حصلت على 100 نقطة إضافية`, type: "success" });
      setTimeout(() => setMessage(null), 4000);
    } else {
      setMessage({ text: `❌ رصيدك غير كافٍ! تحتاج ${plan.points} نقطة`, type: "error" });
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const activePlans = plans.filter(p => p.isActive);
  const userPoints = user?.points || 0;
  const getCurrentPlanName = () => {
    if (!currentSubscription) return "مجاني";
    if (currentSubscription.planName === "pro") return "احترافي";
    if (currentSubscription.planName === "lifetime") return "مدى الحياة";
    return "مجاني";
  };

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-black text-white mb-4"><Crown className="inline-block w-10 h-10 text-yellow-500 mr-2" />خطط الاشتراك</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">اختر الخطة المناسبة لاحتياجاتك</p>
        {user && (
          <div className="mt-4 inline-flex flex-col items-center gap-2">
            <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2">
              <Coins className="w-5 h-5 text-amber-400" />
              <span className="text-white">رصيدك: <span className="text-amber-400 font-bold">{userPoints}</span> نقطة</span>
              <span className="ml-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-3 py-0.5 rounded-full text-xs font-bold">{getCurrentPlanName()}</span>
            </div>
            {currentSubscription && currentSubscription.planName === "pro" && currentSubscription.expiresAt && timeLeft && (
              <div className="inline-flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/20 rounded-full px-4 py-2">
                <span className="text-yellow-400 text-sm">⏳ متبقي على الاشتراك: {timeLeft}</span>
              </div>
            )}
            {currentSubscription && currentSubscription.planName === "lifetime" && (
              <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-4 py-2">
                <span className="text-green-400 text-sm">♾️ اشتراك مدى الحياة - غير قابل للتغيير</span>
              </div>
            )}
          </div>
        )}
      </div>
      {message && (
        <div className={`fixed top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-lg animate-bounce ${message.type === "success" ? "bg-green-500/90 text-white" : "bg-red-500/90 text-white"}`}>
          {message.text}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {activePlans.map(plan => {
          const isDisabled = (currentSubscription?.planName === "lifetime") ||
            (currentSubscription?.planName === "pro" && currentSubscription?.expiresAt && new Date(currentSubscription.expiresAt).getTime() > new Date().getTime() && plan.name !== getCurrentPlanName()) ||
            (currentSubscription?.planName === "pro" && plan.name === "احترافي") ||
            (currentSubscription && currentSubscription.planName !== "free");
          return (
            <div key={plan.id} className={"relative flex flex-col bg-card rounded-2xl border " + (plan.isPopular ? "border-primary shadow-lg shadow-primary/10" : "border-border") + " p-8 transition-all hover:scale-105 duration-300 " + (isDisabled ? "opacity-60" : "")}>
              {plan.isPopular && (<div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1"><Star className="w-4 h-4 fill-current" /> الأكثر شعبية</div>)}
              {plan.isPro && (<div className="absolute top-4 right-4"><Crown className="w-6 h-6 text-yellow-500" /></div>)}
              <div className="mb-8">
                <h3 className="text-2xl font-bold text-white mb-2">{plan.name}{plan.isPro && <span className="text-xs bg-gradient-to-r from-yellow-500 to-orange-500 text-white ml-2 px-2 py-0.5 rounded-full">PRO</span>}</h3>
                <div className="flex items-baseline gap-1"><span className="text-4xl font-black text-amber-400">{plan.points}</span><span className="text-muted-foreground">نقطة</span></div>
                <p className="text-xs text-muted-foreground mt-1">{plan.period === "monthly" ? "🔁 شهرياً" : plan.period === "yearly" ? "📅 سنوياً" : "♾️ مدى الحياة"}</p>
              </div>
              <ul className="space-y-4 mb-8 flex-1">{plan.features.map((feature, i) => (<li key={i} className="flex items-start gap-3"><Check className="w-5 h-5 text-primary shrink-0 mt-0.5" /><span className="text-foreground/90 text-sm">{feature}</span></li>))}</ul>
              <button onClick={() => handleSubscribe(plan)} disabled={isDisabled || (user && userPoints < plan.points && plan.points > 0)} className={"w-full py-3 rounded-xl font-bold transition-colors " + (plan.isPopular ? "bg-gradient-to-r from-primary to-purple-600 text-white hover:opacity-90" : "bg-secondary text-secondary-foreground border border-border hover:bg-secondary/80") + (isDisabled || (user && userPoints < plan.points && plan.points > 0) ? " opacity-50 cursor-not-allowed" : "")}>
                {plan.points === 0 ? "🎁 تفعيل مجاني" : `💰 اشتراك بـ ${plan.points} نقطة`}
              </button>
            </div>
          );
        })}
      </div>
      {!user && (<div className="text-center mt-12"><p className="text-muted-foreground mb-4">ليس لديك حساب؟</p><Link href="/register" className="inline-block px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90">✨ إنشاء حساب مجاني</Link></div>)}
    </div>
  );
}