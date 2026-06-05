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

  useEffect(() => {
    const stored = localStorage.getItem("satool_plans");
    if (stored) {
      setPlans(JSON.parse(stored));
    } else {
      const defaultPlans: Plan[] = [
        { id: 1, name: "مجاني", points: 0, period: "monthly", features: ["5 أدوات يومياً", "دعم أساسي", "شات عام"], isActive: true, isPopular: false, isPro: false },
        { id: 2, name: "احترافي", points: 5000, period: "monthly", features: ["أدوات غير محدودة", "دعم أولوية", "شات خاص", "إحصائيات متقدمة", "نشر أدوات في المجتمع"], isActive: true, isPopular: true, isPro: true },
        { id: 3, name: "مدى الحياة", points: 30000, period: "lifetime", features: ["جميع الميزات مدى الحياة", "دعم VIP", "تحديثات مجانية"], isActive: true, isPopular: false, isPro: true },
      ];
      setPlans(defaultPlans);
      localStorage.setItem("satool_plans", JSON.stringify(defaultPlans));
    }
  }, []);

  const handleSubscribe = (plan: Plan) => {
    if (!user) {
      setMessage({ text: "⚠️ يجب تسجيل الدخول أولاً", type: "error" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    
    if (plan.points === 0) {
      setMessage({ text: "✅ تم تفعيل الخطة المجانية", type: "success" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    
    if ((user.points || 0) >= plan.points) {
      if (removePoints) removePoints(plan.points);
      setMessage({ text: `✅ تم الاشتراك في ${plan.name} مقابل ${plan.points} نقطة!`, type: "success" });
      setTimeout(() => setMessage(null), 4000);
    } else {
      setMessage({ text: `❌ رصيدك غير كافٍ! تحتاج ${plan.points} نقطة`, type: "error" });
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const activePlans = plans.filter(p => p.isActive);
  const userPoints = user?.points || 0;

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-black text-white mb-4">
          <Crown className="inline-block w-10 h-10 text-yellow-500 mr-2" />
          خطط الاشتراك
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">اختر الخطة المناسبة لاحتياجاتك</p>
        {user && (
          <div className="mt-4 inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <span className="text-white">رصيدك: <span className="text-amber-400 font-bold">{userPoints}</span> نقطة</span>
          </div>
        )}
      </div>
      
      {message && (
        <div className={`fixed top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-lg ${
          message.type === "success" ? "bg-green-500/90 text-white" : "bg-red-500/90 text-white"
        }`}>
          {message.text}
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {activePlans.map(plan => (
          <div key={plan.id} className={"relative flex flex-col bg-card rounded-2xl border " + (plan.isPopular ? "border-primary shadow-lg shadow-primary/10" : "border-border") + " p-8 transition-all hover:scale-105 duration-300"}>
            {plan.isPopular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1">
                <Star className="w-4 h-4 fill-current" /> الأكثر شعبية
              </div>
            )}
            <div className="mb-8">
              <h3 className="text-2xl font-bold text-white mb-2">{plan.name}{plan.isPro && <span className="text-xs bg-gradient-to-r from-yellow-500 to-orange-500 text-white ml-2 px-2 py-0.5 rounded-full">PRO</span>}</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black text-amber-400">{plan.points}</span>
                <span className="text-muted-foreground">نقطة</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{plan.period === "monthly" ? "🔁 شهرياً" : "♾️ مدى الحياة"}</p>
            </div>
            <ul className="space-y-4 mb-8 flex-1">
              {plan.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <span className="text-foreground/90 text-sm">{feature}</span>
                </li>
              ))}
            </ul>
            <button 
              onClick={() => handleSubscribe(plan)} 
              disabled={user && userPoints < plan.points && plan.points > 0}
              className={"w-full py-3 rounded-xl font-bold transition-colors " + 
                (plan.isPopular ? "bg-gradient-to-r from-primary to-purple-600 text-white hover:opacity-90" : "bg-secondary text-secondary-foreground border border-border hover:bg-secondary/80") +
                (user && userPoints < plan.points && plan.points > 0 ? " opacity-50 cursor-not-allowed" : "")}
            >
              {plan.points === 0 ? "🎁 تفعيل مجاني" : `💰 اشتراك بـ ${plan.points} نقطة`}
            </button>
          </div>
        ))}
      </div>
      
      {!user && (
        <div className="text-center mt-12">
          <p className="text-muted-foreground mb-4">ليس لديك حساب؟</p>
          <Link href="/register" className="inline-block px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90">✨ إنشاء حساب مجاني</Link>
        </div>
      )}
    </div>
  );
}