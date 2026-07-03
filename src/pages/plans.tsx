import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { 
  Check, 
  Star, 
  Crown, 
  Zap, 
  Users, 
  MessageCircle, 
  BarChart3, 
  Globe, 
  Coins, 
  BadgeCheck,
  Sparkles,
  Rocket,
  Infinity,
  Gift,
  Shield,
  Award,
  TrendingUp,
  Gift as GiftIcon,
  User,
  Send
} from "lucide-react";

export default function PlansPage() {
  const { user, addPoints, removePoints } = useAuth();
  const [loading, setLoading] = useState<string | null>(null);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [selectedPlanForGift, setSelectedPlanForGift] = useState<any>(null);
  const [giftUsername, setGiftUsername] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [giftLoading, setGiftLoading] = useState(false);

  const plans = [
    {
      id: "free",
      name: "مجاني",
      icon: <Gift className="w-6 h-6" />,
      price: 0,
      period: "شهرياً",
      description: "خطة مجانية للمبتدئين",
      badge: null,
      features: [
        "5 أدوات يومياً",
        "دعم أساسي",
        "شات عام",
        "مشاهدة الأدوات"
      ],
      buttonText: "تفعيل مجاني",
      color: "from-gray-500/20 to-gray-600/20",
      borderColor: "border-gray-500/30",
      textColor: "text-gray-300"
    },
    {
      id: "pro",
      name: "احترافي PRO",
      icon: <Crown className="w-6 h-6 text-amber-400" />,
      price: 5000,
      period: "شهرياً",
      description: "خطة احترافية للمحترفين",
      badge: "الأكثر شعبية",
      features: [
        "أدوات غير محدودة",
        "دعم أولوية",
        "شات خاص",
        "إحصائيات متقدمة",
        "🌍 نشر أدوات في المجتمع",
        "💰 ربح 90% من مبيعات أدواتك",
        "👑 رمز مميز بجانب اسمك"
      ],
      buttonText: "اشتراك بـ 5000 نقطة",
      color: "from-amber-500/20 to-amber-600/20",
      borderColor: "border-amber-500/50",
      textColor: "text-amber-400"
    },
    {
      id: "lifetime",
      name: "مدى الحياة",
      icon: <Infinity className="w-6 h-6 text-purple-400" />,
      price: 30000,
      period: "مدى الحياة",
      description: "جميع الميزات مدى الحياة",
      badge: "أفضل قيمة",
      features: [
        "جميع الميزات مدى الحياة",
        "دعم VIP",
        "تحديثات مجانية",
        "🌍 نشر أدوات في المجتمع",
        "💰 ربح 100% من مبيعات أدواتك",
        "👑 شارة خاصة"
      ],
      buttonText: "اشتراك بـ 30000 نقطة",
      color: "from-purple-500/20 to-purple-600/20",
      borderColor: "border-purple-500/50",
      textColor: "text-purple-400"
    }
  ];

  const handleSubscribe = async (plan: any) => {
    if (!user) {
      alert("يجب تسجيل الدخول أولاً");
      return;
    }

    if (plan.price === 0) {
      // خطة مجانية
      const currentPlan = localStorage.getItem(`user_plan_${user.id}`);
      if (currentPlan === 'free') {
        alert("أنت مشترك بالفعل في الخطة المجانية");
        return;
      }
      localStorage.setItem(`user_plan_${user.id}`, 'free');
      alert("✅ تم تفعيل الخطة المجانية بنجاح!");
      return;
    }

    if (user.points < plan.price) {
      alert(`⚠️ رصيدك غير كافٍ. تحتاج ${plan.price} نقطة`);
      return;
    }

    setLoading(plan.id);

    // خصم النقاط
    if (removePoints) {
      await removePoints(plan.price);
    }

    // حفظ الخطة
    localStorage.setItem(`user_plan_${user.id}`, plan.id);
    localStorage.setItem(`user_plan_expiry_${user.id}`, 
      plan.id === 'lifetime' 
        ? 'lifetime' 
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    );

    setLoading(null);
    alert(`✅ تم الاشتراك في خطة "${plan.name}" بنجاح!`);
  };

  const handleGift = (plan: any) => {
    if (!user) {
      alert("يجب تسجيل الدخول أولاً");
      return;
    }
    setSelectedPlanForGift(plan);
    setShowGiftModal(true);
  };

  const sendGift = async () => {
    if (!giftUsername.trim()) {
      alert("❌ الرجاء إدخال اسم المستخدم");
      return;
    }

    setGiftLoading(true);

    // البحث عن المستخدم
    const users = JSON.parse(localStorage.getItem('app_users') || '[]');
    const targetUser = users.find((u: any) => 
      u.username.toLowerCase() === giftUsername.toLowerCase()
    );

    if (!targetUser) {
      alert(`❌ لا يوجد مستخدم باسم "${giftUsername}"`);
      setGiftLoading(false);
      return;
    }

    if (targetUser.id === user?.id) {
      alert("❌ لا يمكنك إهداء نفسك");
      setGiftLoading(false);
      return;
    }

    // التحقق من الرصيد
    if (selectedPlanForGift.price > 0 && user.points < selectedPlanForGift.price) {
      alert(`⚠️ رصيدك غير كافٍ. تحتاج ${selectedPlanForGift.price} نقطة`);
      setGiftLoading(false);
      return;
    }

    // خصم النقاط من المرسل
    if (selectedPlanForGift.price > 0 && removePoints) {
      await removePoints(selectedPlanForGift.price);
    }

    // إضافة الخطة للمستلم
    const userPlanKey = `user_plan_${targetUser.id}`;
    localStorage.setItem(userPlanKey, selectedPlanForGift.id);
    
    if (selectedPlanForGift.id === 'lifetime') {
      localStorage.setItem(`user_plan_expiry_${targetUser.id}`, 'lifetime');
    } else {
      localStorage.setItem(`user_plan_expiry_${targetUser.id}`, 
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      );
    }

    // تسجيل الهدية
    const gifts = JSON.parse(localStorage.getItem('gifts') || '[]');
    gifts.push({
      id: Date.now(),
      from: user.username,
      to: targetUser.username,
      plan: selectedPlanForGift.name,
      message: giftMessage || `🎁 أهديك خطة "${selectedPlanForGift.name}"`,
      date: new Date().toISOString()
    });
    localStorage.setItem('gifts', JSON.stringify(gifts));

    setGiftLoading(false);
    setShowGiftModal(false);
    setGiftUsername("");
    setGiftMessage("");
    
    alert(`✅ تم إهداء خطة "${selectedPlanForGift.name}" إلى ${targetUser.username} بنجاح! 🎁`);
  };

  // معرفة الخطة الحالية للمستخدم
  const currentPlan = localStorage.getItem(`user_plan_${user?.id}`);

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* رأس الصفحة */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-amber-400 bg-clip-text text-transparent">
          خطط الاشتراك
        </h1>
        <p className="text-muted-foreground text-lg">
          اختر الخطة المناسبة لاحتياجاتك
        </p>
        {user && (
          <div className="mt-4 inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-4 py-2 rounded-xl">
            <Coins className="w-5 h-5" />
            <span className="font-bold">{user.points}</span>
            <span className="text-sm">نقطة</span>
          </div>
        )}
      </div>

      {/* البطاقات */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isCurrentPlan = currentPlan === plan.id;
          const isFree = plan.price === 0;
          const canAfford = user && user.points >= plan.price;

          return (
            <div
              key={plan.id}
              className={`bg-gradient-to-br ${plan.color} border ${plan.borderColor} rounded-2xl p-6 transition-all hover:scale-[1.02] hover:shadow-xl relative`}
            >
              {/* شارة */}
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs px-4 py-1 rounded-full font-bold">
                  {plan.badge}
                </div>
              )}

              {/* أيقونة */}
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-background/30 rounded-2xl">
                  {plan.icon}
                </div>
              </div>

              {/* الاسم */}
              <h2 className="text-2xl font-bold text-center">{plan.name}</h2>
              <p className="text-center text-muted-foreground text-sm mt-1">{plan.description}</p>

              {/* السعر */}
              <div className="text-center my-4">
                <span className="text-4xl font-bold">
                  {plan.price === 0 ? 'مجاني' : plan.price.toLocaleString()}
                </span>
                {plan.price > 0 && (
                  <span className="text-sm text-muted-foreground block">
                    {plan.period}
                  </span>
                )}
              </div>

              {/* المميزات */}
              <ul className="space-y-2 mb-6">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {/* أزرار */}
              <div className="space-y-2">
                {isCurrentPlan ? (
                  <button className="w-full py-3 bg-green-500/20 text-green-400 rounded-xl font-bold cursor-default">
                    ✅ مشترك حالياً
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => handleSubscribe(plan)}
                      disabled={loading === plan.id || (!isFree && !canAfford)}
                      className={`w-full py-3 rounded-xl font-bold transition flex items-center justify-center gap-2 ${
                        isFree
                          ? "bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white"
                          : canAfford
                          ? "bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white"
                          : "bg-gray-500/20 text-gray-400 cursor-not-allowed"
                      }`}
                    >
                      {loading === plan.id ? (
                        "جاري..."
                      ) : (
                        <>
                          {isFree ? '🎁 تفعيل مجاني' : `💰 ${plan.buttonText}`}
                        </>
                      )}
                    </button>

                    {/* زر الإهداء */}
                    {!isFree && (
                      <button
                        onClick={() => handleGift(plan)}
                        className="w-full py-2.5 bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded-xl font-medium hover:bg-purple-500/30 transition flex items-center justify-center gap-2 text-sm"
                      >
                        <GiftIcon className="w-4 h-4" />
                        🎁 إهداء هذه الخطة
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ========== مودال الإهداء ========== */}
      {showGiftModal && selectedPlanForGift && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <GiftIcon className="w-6 h-6 text-purple-400" />
                🎁 إهداء خطة
              </h2>
              <button
                onClick={() => setShowGiftModal(false)}
                className="text-muted-foreground hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <p className="text-muted-foreground text-sm mb-4">
              إهداء خطة <span className="text-amber-400 font-bold">{selectedPlanForGift.name}</span>
              {selectedPlanForGift.price > 0 && (
                <span className="text-amber-400 font-bold"> ({selectedPlanForGift.price.toLocaleString()} نقطة)</span>
              )}
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">
                  اسم المستخدم المستلم <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <User className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <input
                    type="text"
                    value={giftUsername}
                    onChange={(e) => setGiftUsername(e.target.value)}
                    placeholder="أدخل اسم المستخدم"
                    className="w-full pr-10 pl-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">
                  رسالة (اختياري)
                </label>
                <textarea
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="🎁 اكتب رسالتك هنا..."
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary resize-none h-20"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowGiftModal(false)}
                  className="flex-1 py-2.5 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  إلغاء
                </button>
                <button
                  onClick={sendGift}
                  disabled={giftLoading || !giftUsername.trim()}
                  className="flex-1 py-2.5 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl font-bold hover:from-purple-600 hover:to-purple-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {giftLoading ? (
                    "جاري..."
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      إرسال الهدية
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}