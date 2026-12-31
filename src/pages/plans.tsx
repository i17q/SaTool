import PlanLimits from "@/components/PlanLimits";
﻿import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { setBalance } from "@/lib/server-sync";
import { loadEconomy, syncPlan, whatsappLink, SUPPORT_WHATSAPP, type EconomyConfig } from "@/lib/economy";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  CreditCard, 
  Shield, 
  Check, 
  Star, 
  Crown, 
  Gem,
  Sparkles,
  Zap,
  Rocket,
  Target,
  BookOpen,
  Award,
  Trophy,
  Users,
  Clock,
  Calendar,
  ChevronRight,
  ChevronLeft,
  X,
  AlertTriangle,
  Info,
  HelpCircle,
  Settings,
  User,
  LogOut,
  Sun,
  Moon,
  Laptop,
  ChevronDown,
  Search,
  Construction,
  Medal,
  Flame,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Upload,
  Download,
  Share2,
  Flag,
  MapPin,
  Compass,
  Navigation,
  Clock as ClockIcon,
  Calendar as CalendarIcon,
  Volume2,
  VolumeX,
  RefreshCw,
  Plus,
  Minus,
  Wallet,
  Coins,
  Gift,
  Package,
  Box,
  Layers,
  Grid,
  List,
  ThumbsUp,
  ThumbsDown,
  TrendingUp,
  ArrowUp,
  ArrowDown,
  BarChart3,
  PieChart,
  Activity,
  Eye,
  MessageCircle
} from "lucide-react";

// ✅ استيراد نظام الصيانة

import { readJSON } from "@/lib/safe-storage";
import BankTransferPanel from "@/components/BankTransferPanel";
import { Landmark } from "lucide-react";
// بيانات الخطط
interface Plan {
  id: string;
  name: string;
  description: string;
  icon: any;
  price: number;
  pricePoints: number;
  features: string[];
  popular?: boolean;
  recommended?: boolean;
  color: string;
  badge?: string;
  canGift?: boolean;
}

const plansData: Plan[] = [
  {
    id: "free",
    name: "مجاني",
    description: "للبدء والتعلم الأساسي",
    icon: Star,
    price: 0,
    pricePoints: 0,
    color: "from-gray-500 to-gray-600",
    features: [
      "الدروس الأساسية والاختبارات النهائية للمسارات",
      "10 كورسات مجانية",
      "5 أسئلة يومياً للمساعد التعليمي",
      "مختبر متزامن واحد و5 تشغيلات يومياً",
      "20 محاولة اختبار و10 محاولات قضايا يومياً",
      "تخصصان إضافيان",
      "15 ملفاً و100 MB لملفات الأدوات",
      "نشر أداة مجتمع واحدة كل 3 أيام"
    ]
  },
  {
    id: "basic",
    name: "أساسي",
    description: "للمتعلمين الجادين",
    icon: Shield,
    price: 4.99,
    pricePoints: 5000,
    color: "from-blue-500 to-blue-600",
    popular: true,
    canGift: true,
    features: [
      "مدة الاشتراك 30 يوماً",
      "كل مزايا المجاني",
      "الدروس المتقدمة",
      "28 كورساً (10 مجانية + 18 مدفوعة)",
      "القضايا المدفوعة بحد 60 محاولة يومياً",
      "50 سؤالاً يومياً للمساعد التعليمي",
      "مختبران متزامنان و30 تشغيلاً يومياً",
      "10 مشتريات أدوات شهرياً و20 فحصاً أمنياً يومياً",
      "50 ملفاً و250 MB لملفات الأدوات",
      "تخصصان إضافيان",
      "نشر أداة مجتمع واحدة كل 3 أيام"
    ]
  },
  {
    id: "pro",
    name: "احترافي",
    description: "للمحترفين: أغلب مزايا المنصة بحدود أعلى",
    icon: Crown,
    price: 9.99,
    pricePoints: 15000,
    color: "from-purple-500 to-purple-600",
    recommended: true,
    canGift: true,
    features: [
      "مدة الاشتراك 30 يوماً",
      "كل مزايا الأساسي",
      "150 سؤالاً يومياً للمساعد التعليمي",
      "5 مختبرات متزامنة و80 تشغيلاً يومياً",
      "150 محاولة اختبار و150 محاولة قضايا يومياً",
      "30 مشتريات أدوات شهرياً و60 فحصاً أمنياً يومياً",
      "200 ملف و500 MB لملفات الأدوات",
      "3 تخصصات إضافية",
      "نشر أدوات المجتمع بلا انتظار"
    ]
  },
  {
    id: "elite",
    name: "النخبة",
    description: "كل مزايا المنصة للمشترك، مع المختبرات والكورسات المتقدمة",
    icon: Gem,
    price: 19.99,
    pricePoints: 25000,
    color: "from-amber-500 to-orange-600",
    canGift: true,
    features: [
      "مدة الاشتراك شهران",
      "كل مزايا الاحترافي",
      "المختبرات المتقدمة (حصرية لـ Elite)",
      "4 كورسات متقدمة (حصرية لـ Elite)",
      "500 سؤال يومياً للمساعد التعليمي",
      "10 مختبرات متزامنة و200 تشغيل يومياً",
      "400 محاولة اختبار و400 محاولة قضايا يومياً",
      "100 مشتريات أدوات شهرياً و150 فحصاً أمنياً يومياً",
      "500 ملف و1000 MB لملفات الأدوات",
      "5 تخصصات إضافية",
      "نشر أدوات المجتمع بلا انتظار"
    ]
  }
];

export default function PlansPage() {
  const { user, addPoints, removePoints, refreshUser } = useAuth();
  const { language, t } = useLanguage();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [bankPlanId, setBankPlanId] = useState<string | null>(null);
  const [showPlanDetails, setShowPlanDetails] = useState(false);
  const [expandedPlans, setExpandedPlans] = useState<Record<string, boolean>>({});
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftUsername, setGiftUsername] = useState("");
  const [giftLoading, setGiftLoading] = useState(false);
  // الثيم مملوك من Layout؛ هذه الصفحة تكتب الاختيار عبر الحدث المشترك
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('site_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);
  const [eco, setEco] = useState<EconomyConfig | null>(null);
  const [userPoints, setUserPoints] = useState(0);

  // ✅ التحقق من الصيانة

  const purchasingRef = useRef(false);

  // اختيار الثيم يُرسل إلى Layout، وهو المالك الوحيد لكلاس الجذر
  const chooseTheme = (t: "light" | "dark" | "system") => {
    setTheme(t);
    window.dispatchEvent(new CustomEvent('satool-theme', { detail: t }));
  };

  // تحميل الخطة الحالية ونقاط المستخدم
  useEffect(() => {
    if (user) {
      const saved = localStorage.getItem(`user_plan_${user.id}`);
      if (saved) setCurrentPlan(saved);
      syncPlan(user.id).then((r) => { if (r) setCurrentPlan(r.plan); });
      loadEconomy().then(setEco).catch(() => {});
      setUserPoints(user.points ?? 0);
    }
  }, [user]);


  // شراء الخطة بالنقاط
  const purchasePlan = async (plan: Plan) => {
    if (!user) {
      alert(language === 'ar' ? '⚠️ يرجى تسجيل الدخول أولاً' : '⚠️ Please login first');
      return;
    }

    if (currentPlan === plan.id) {
      alert(language === 'ar' ? '⚠️ هذه هي خطتك الحالية' : '⚠️ This is your current plan');
      return;
    }

    if (plan.pricePoints === 0) {
      alert(language === 'ar' ? 'الخطة المجانية تبقى معك دائماً، وتعود إليها تلقائياً عند انتهاء اشتراكك.' : 'The free plan is always yours and applies automatically when a subscription ends.');
      return;
    }

    if (userPoints < plan.pricePoints) {
      alert(language === 'ar' ? `⚠️ رصيدك غير كافٍ. تحتاج ${plan.pricePoints} نقطة` : `⚠️ Insufficient balance. You need ${plan.pricePoints} points`);
      return;
    }

    if (!confirm(language === 'ar' 
      ? `هل أنت متأكد من شراء خطة "${plan.name}" بـ ${plan.pricePoints} نقطة؟` 
      : `Are you sure you want to purchase "${plan.name}" for ${plan.pricePoints} points?`
    )) return;

    if (purchasingRef.current) return;
    purchasingRef.current = true;
    try {
      const r = await api<{ plan: string; points: number }>("POST", "/api/plans/buy", { plan: plan.id });
      setUserPoints(r.points); setBalance(r.points);
      await syncPlan(user.id);
      setCurrentPlan(plan.id);
    } catch {
      alert(language === 'ar' ? '⚠️ تعذر الشراء. تحقق من رصيدك وحاول مرة أخرى' : '⚠️ Could not purchase. Check your balance and try again');
      return;
    } finally {
      purchasingRef.current = false;
    }

    alert(language === 'ar' 
      ? `✅ تم شراء خطة "${plan.name}" بنجاح!` 
      : `✅ "${plan.name}" plan purchased successfully!`
    );
    setShowPlanDetails(false);
    setSelectedPlan(null);
  };

  // ✅ إهداء خطة لشخص آخر (يخصم من رصيد المرسل)
  const giftPlan = async (plan: Plan) => {
    if (!user) {
      alert(language === 'ar' ? '⚠️ يرجى تسجيل الدخول أولاً' : '⚠️ Please login first');
      return;
    }

    if (!giftUsername.trim()) {
      alert(language === 'ar' ? '⚠️ يرجى إدخال اسم المستخدم' : '⚠️ Please enter username');
      return;
    }

    // ✅ التحقق من أن المستخدم لا يهدي نفسه
    if (giftUsername.trim() === user.username) {
      alert(language === 'ar' ? '⚠️ لا يمكنك إهداء نفسك!' : '⚠️ You cannot gift yourself!');
      return;
    }

    // ✅ التحقق من أن المستخدم لديه نقاط كافية للإهداء
    if (userPoints < plan.pricePoints) {
      alert(language === 'ar' ? `⚠️ رصيدك غير كافٍ للإهداء. تحتاج ${plan.pricePoints} نقطة` : `⚠️ Insufficient balance to gift. You need ${plan.pricePoints} points`);
      return;
    }

    if (!confirm(language === 'ar' 
      ? `هل أنت متأكد من إهداء خطة "${plan.name}" لـ ${giftUsername} بـ ${plan.pricePoints} نقطة؟` 
      : `Are you sure you want to gift "${plan.name}" to ${giftUsername} for ${plan.pricePoints} points?`
    )) return;

    if (giftLoading) return;
    setGiftLoading(true);

    try {
      // ✅ الخادم يخصم من المرسل ويوصل الهدية للمستلم
      const r = await api<{ points: number }>("POST", "/api/plans/gift", { toUsername: giftUsername.trim(), plan: plan.id });
      setUserPoints(r.points);
      setBalance(r.points);

      alert(language === 'ar' 
        ? `✅ تم إهداء خطة "${plan.name}" لـ ${giftUsername} بنجاح!` 
        : `✅ "${plan.name}" plan gifted to ${giftUsername} successfully!`
      );
      
    } catch (error) {
      alert(language === 'ar' ? '❌ تعذر الإهداء. تحقق من رصيدك واسم المستخدم' : '❌ Could not send the gift. Check your balance and the username');
    }

    setGiftLoading(false);
    setShowGiftModal(false);
    setGiftUsername("");
    setShowPlanDetails(false);
    setSelectedPlan(null);
  };

  // ترجمات
  const tPlans = {
    title: language === 'ar' ? '📦 الخطط والاشتراكات' : '📦 Plans & Subscriptions',
    description: language === 'ar' ? 'اختر الخطة المناسبة لك وابدأ رحلتك في الأمن السيبراني' : 'Choose the right plan for you and start your cybersecurity journey',
    currentPlan: language === 'ar' ? '✅ خطتك الحالية' : '✅ Your Current Plan',
    popular: language === 'ar' ? 'الأكثر شيوعاً' : 'Most Popular',
    recommended: language === 'ar' ? 'موصى به' : 'Recommended',
    choose: language === 'ar' ? 'اختر الخطة' : 'Choose Plan',
    current: language === 'ar' ? 'خطتك الحالية' : 'Your Plan',
    features: language === 'ar' ? 'المميزات' : 'Features',
    points: language === 'ar' ? 'نقاط' : 'Points',
    tools: language === 'ar' ? 'أدوات' : 'Tools',
    courses: language === 'ar' ? 'دورات' : 'Courses',
    support: language === 'ar' ? 'الدعم' : 'Support',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول لاختيار خطة' : 'Please login to choose a plan',
    selectPlan: language === 'ar' ? 'اختر هذه الخطة' : 'Select this plan',
    free: language === 'ar' ? 'مجاني' : 'Free',
    purchase: language === 'ar' ? 'شراء' : 'Purchase',
    gift: language === 'ar' ? '🎁 إهداء' : '🎁 Gift',
    giftTo: language === 'ar' ? 'إهداء لـ' : 'Gift to',
    enterUsername: language === 'ar' ? 'أدخل اسم المستخدم' : 'Enter username',
    yourBalance: language === 'ar' ? 'رصيدك' : 'Your Balance',
    pointsNeeded: language === 'ar' ? 'النقاط المطلوبة' : 'Points Needed',
    remaining: language === 'ar' ? 'المتبقي' : 'Remaining',
    confirmPurchase: language === 'ar' ? 'تأكيد الشراء' : 'Confirm Purchase',
    cancel: language === 'ar' ? 'إلغاء' : 'Cancel',
    sendGift: language === 'ar' ? 'إرسال الهدية' : 'Send Gift',
  };

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-amber-900/20 animate-gradient-xy"></div>
      
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(30)].map((_, i) => (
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

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <CreditCard className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="sat-gradient-title">
                  {tPlans.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tPlans.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {user && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2">
                <span className="text-sm text-amber-400 flex items-center gap-1">
                  <Coins className="w-4 h-4" /> {tPlans.yourBalance}: {userPoints}
                </span>
              </div>
            )}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tPlans.dark : theme === 'light' ? tPlans.light : tPlans.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { chooseTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tPlans.light}
                  </button>
                  <button
                    onClick={() => { chooseTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tPlans.dark}
                  </button>
                  <button
                    onClick={() => { chooseTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tPlans.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {user && currentPlan && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-4 mb-8">
            <p className="text-green-400 flex items-center gap-2">
              <Check className="w-5 h-5" />
              {tPlans.currentPlan}: {plansData.find(p => p.id === currentPlan)?.name || currentPlan}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plansData
            .filter(plan => plan.id !== "free")
            .map((plan) => {
              const Icon = plan.icon;
              const isCurrent = currentPlan === plan.id;
              const canAfford = userPoints >= plan.pricePoints;
              const isGiftable = plan.canGift || false;
              
              return (
                <div 
                  key={plan.id}
                  className={`relative bg-card/80 backdrop-blur-sm border rounded-2xl p-6 transition-all hover:scale-[1.02] ${
                    plan.popular 
                      ? 'border-primary/50 shadow-lg shadow-primary/10' 
                      : plan.recommended
                      ? 'border-amber-500/50 shadow-lg shadow-amber-500/10'
                      : 'border-border/50 hover:border-primary/30'
                  } ${isCurrent ? 'border-green-500/50 bg-green-500/5' : ''}`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs px-3 py-0.5 rounded-full">
                      {tPlans.popular}
                    </div>
                  )}
                  {plan.recommended && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-xs px-3 py-0.5 rounded-full">
                      {tPlans.recommended}
                    </div>
                  )}

                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white bg-gradient-to-r ${plan.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{plan.name}</h3>
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex items-end gap-1">
                      <span className="text-3xl font-bold text-amber-400">
                        {plan.pricePoints} 
                      </span>
                      <span className="text-sm text-muted-foreground mb-1">{tPlans.points}</span>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    {(expandedPlans[plan.id] ? plan.features : plan.features.slice(0, 4)).map((feature, index) => (
                      <div key={index} className="flex items-start gap-2 text-sm">
                        {expandedPlans[plan.id] && <span className="text-xs text-muted-foreground w-5 flex-shrink-0 pt-0.5 text-left">{index + 1}.</span>}
                        <Check className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </div>
                    ))}
                    {plan.features.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setExpandedPlans((prev) => ({ ...prev, [plan.id]: !prev[plan.id] }))}
                        aria-expanded={Boolean(expandedPlans[plan.id])}
                        className="w-full pt-1 text-xs font-medium text-primary hover:underline"
                      >
                        {expandedPlans[plan.id]
                          ? (language === 'ar' ? 'إخفاء التفاصيل' : 'Hide details')
                          : (language === 'ar' ? `عرض المزيد (${plan.features.length} ميزة)` : `Show more (${plan.features.length} features)`)}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => {
                        setSelectedPlan(plan);
                        setShowPlanDetails(true);
                      }}
                      disabled={isCurrent}
                      className={`w-full py-2.5 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 ${
                        isCurrent
                          ? 'bg-green-500/20 text-green-400 cursor-default'
                          : !canAfford
                          ? 'bg-red-500/20 text-red-400 cursor-not-allowed opacity-60'
                          : 'bg-primary text-white hover:bg-primary/90'
                      }`}
                    >
                      {isCurrent ? (
                        <>
                          <Check className="w-4 h-4" />
                          {tPlans.current}
                        </>
                      ) : !canAfford ? (
                        <>
                          <AlertTriangle className="w-4 h-4" />
                          {language === 'ar' ? 'رصيد غير كافٍ' : 'Insufficient balance'}
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          {tPlans.purchase} ({plan.pricePoints} {tPlans.points})
                        </>
                      )}
                    </button>
                    
                    {plan.price > 0 && (
                      <button onClick={() => setBankPlanId(bankPlanId === plan.id ? null : plan.id)}
                        className="mt-2 w-full min-h-[44px] py-2.5 rounded-xl text-sm font-bold bg-primary text-primary-foreground flex items-center justify-center gap-2">
                        <Landmark className="w-4 h-4" aria-hidden="true" />
                        {language === 'ar' ? `الدفع بتحويل بنكي ($${plan.price})` : `Pay by bank transfer ($${plan.price})`}
                      </button>
                    )}
                    {plan.price > 0 && bankPlanId === plan.id && (
                      <div className="mt-2">
                        <BankTransferPanel kind="plan" id={plan.id} title={plan.name} usd={plan.price} onClose={() => setBankPlanId(null)} onApproved={() => { if (user) syncPlan(user.id).then((r) => { if (r) setCurrentPlan(r.plan); }); refreshUser(); }} />
                      </div>
                    )}

                    {plan.price > 0 && (
                      <a href={whatsappLink(eco?.whatsapp || SUPPORT_WHATSAPP, language === "ar" ? `مرحباً، أريد الاشتراك في خطة ${plan.name} بسعر ${plan.price}. اسم المستخدم: ${user?.username ?? "غير مسجل"}` : `Hello, I want the ${plan.name} plan for ${plan.price}. Username: ${user?.username ?? "guest"}`)} target="_blank" rel="noreferrer"
                        className="mt-2 w-full min-h-[44px] py-2.5 rounded-xl text-sm font-medium border border-green-500/50 text-green-400 hover:bg-green-500/10 flex items-center justify-center gap-2">
                        {language === 'ar' ? `للضرورة فقط: تواصل عبر واتساب` : `Only if needed: contact us on WhatsApp`}
                      </a>
                    )}

                    {isGiftable && !isCurrent && canAfford && (
                      <button
                        onClick={() => {
                          setSelectedPlan(plan);
                          setShowGiftModal(true);
                        }}
                        className="w-full py-2 bg-purple-500/20 text-purple-400 rounded-xl text-sm font-medium hover:bg-purple-500/30 transition flex items-center justify-center gap-2"
                      >
                        <Gift className="w-4 h-4" />
                        {tPlans.gift}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>

        <div className="mt-6 bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 text-center">
          <h3 className="text-lg font-bold mb-2">{language === 'ar' ? '📌 خطة مجانية' : '📌 Free Plan'}</h3>
          <p className="text-muted-foreground text-sm">{language === 'ar' ? 'ابدأ مجاناً واستكشف المنصة' : 'Start for free and explore the platform'}</p>
          <button
            onClick={() => {
              if (!user) {
                alert(language === 'ar' ? '⚠️ يرجى تسجيل الدخول أولاً' : '⚠️ Please login first');
                return;
              }
              alert(language === 'ar' ? 'الخطة المجانية تبقى معك دائماً وتعود إليها تلقائياً عند انتهاء اشتراكك.' : 'The free plan applies automatically when a subscription ends.');
            }}
            className={`mt-3 px-6 py-2 rounded-xl text-sm font-medium transition ${
              currentPlan === "free"
                ? 'bg-green-500/20 text-green-400 cursor-default'
                : 'bg-secondary/20 text-foreground hover:bg-secondary/30'
            }`}
            disabled={currentPlan === "free"}
          >
            {currentPlan === "free" ? (
              <>
                <Check className="w-4 h-4 inline mr-1" />
                {tPlans.current}
              </>
            ) : (
              tPlans.free
            )}
          </button>
        </div>
      </div>

      {showPlanDetails && selectedPlan && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <CreditCard className="w-6 h-6 text-primary" />
                {selectedPlan.name}
              </h2>
              <button
                onClick={() => { setShowPlanDetails(false); setSelectedPlan(null); }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white bg-gradient-to-r ${selectedPlan.color}`}>
                  {selectedPlan.icon && <selectedPlan.icon className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{selectedPlan.name}</h3>
                  <p className="text-sm text-muted-foreground">{selectedPlan.description}</p>
                </div>
              </div>

              <div className="bg-amber-500/10 rounded-xl p-4 text-center">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-3xl font-bold text-amber-400">{selectedPlan.pricePoints}</span>
                  <span className="text-sm text-amber-400">{tPlans.points}</span>
                </div>
              </div>

              <div>
                <p className="text-sm font-bold mb-2">{tPlans.features}</p>
                <ul className="space-y-2">
                  {selectedPlan.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-secondary/10 rounded-xl p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">{tPlans.yourBalance}</span>
                <span className="font-bold text-amber-400">{userPoints} {tPlans.points}</span>
              </div>

              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => { setShowPlanDetails(false); setSelectedPlan(null); }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {tPlans.cancel}
                </button>
                <button
                  onClick={() => purchasePlan(selectedPlan)}
                  disabled={currentPlan === selectedPlan.id || userPoints < selectedPlan.pricePoints}
                  className={`flex-1 py-2 rounded-xl font-medium transition flex items-center justify-center gap-2 ${
                    currentPlan === selectedPlan.id
                      ? 'bg-green-500/20 text-green-400 cursor-default'
                      : userPoints < selectedPlan.pricePoints
                      ? 'bg-red-500/20 text-red-400 cursor-not-allowed opacity-60'
                      : 'bg-primary text-white hover:bg-primary/90'
                  }`}
                >
                  {currentPlan === selectedPlan.id ? (
                    <>
                      <Check className="w-4 h-4" />
                      {tPlans.current}
                    </>
                  ) : userPoints < selectedPlan.pricePoints ? (
                    <>
                      <AlertTriangle className="w-4 h-4" />
                      {language === 'ar' ? 'رصيد غير كافٍ' : 'Insufficient balance'}
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      {tPlans.confirmPurchase}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showGiftModal && selectedPlan && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Gift className="w-6 h-6 text-purple-400" />
                {tPlans.gift} {selectedPlan.name}
              </h2>
              <button
                onClick={() => { setShowGiftModal(false); setSelectedPlan(null); setGiftUsername(""); }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-secondary/10 rounded-xl p-3">
                <p className="text-sm text-muted-foreground">{tPlans.giftTo}</p>
                <input
                  type="text"
                  value={giftUsername}
                  onChange={(e) => setGiftUsername(e.target.value)}
                  placeholder={tPlans.enterUsername}
                  className="w-full mt-2 px-4 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  ⚠️ {language === 'ar' ? 'سيتم خصم النقاط من رصيدك' : 'Points will be deducted from your balance'}
                </p>
              </div>

              <div className="bg-amber-500/10 rounded-xl p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">{tPlans.pointsNeeded}</span>
                <span className="font-bold text-amber-400">{selectedPlan.pricePoints} {tPlans.points}</span>
              </div>

              <div className="bg-secondary/10 rounded-xl p-3 flex justify-between text-sm">
                <span className="text-muted-foreground">{tPlans.yourBalance}</span>
                <span className="font-bold text-amber-400">{userPoints} {tPlans.points}</span>
              </div>

              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => { setShowGiftModal(false); setSelectedPlan(null); setGiftUsername(""); }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {tPlans.cancel}
                </button>
                <button
                  onClick={() => giftPlan(selectedPlan)}
                  disabled={giftLoading || !giftUsername.trim() || userPoints < selectedPlan.pricePoints}
                  className="flex-1 py-2 bg-purple-500 text-white rounded-xl font-medium hover:bg-purple-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {giftLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Gift className="w-4 h-4" />
                      {tPlans.sendGift}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
      <PlanLimits />
    </div>
  );
}