import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { setBalance } from "@/lib/server-sync";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  Coins, 
  Wallet, 
  CreditCard, 
  Shield, 
  Check, 
  Star, 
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
  Smartphone,
  Monitor,
  Cpu,
  HardDrive,
  Network,
  Globe,
  MessageCircle,
  Crown,
  Gem,
  Sparkles,
  ShoppingBag,
  ChevronUp,
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

import { readJSON } from "@/lib/safe-storage";
// بيانات باقات الشحن
interface RechargePackage {
  id: string;
  name: string;
  points: number;
  price: number;
  icon: any;
  color: string;
  bonus?: number;
  popular?: boolean;
  discount?: number;
}

// 1000 points = $6.99 is the undiscounted rate; the badge shows how much cheaper each bigger pack is.
const BASE = 6.99 / 1000;
const pct = (points: number, price: number) => Math.max(0, Math.round((1 - price / (points * BASE)) * 100));
const rechargePackages: RechargePackage[] = [
  { id: "pkg-1", name: "حزمة برونزية", points: 1000, price: 6.99, icon: Coins, color: "from-amber-600 to-amber-700" },
  { id: "pkg-2", name: "حزمة فضية", points: 5500, price: 13.99, icon: Coins, color: "from-gray-400 to-gray-500", discount: pct(5500, 13.99), popular: true },
  { id: "pkg-3", name: "حزمة ذهبية", points: 11500, price: 23.99, icon: Coins, color: "from-yellow-500 to-yellow-600", discount: pct(11500, 23.99) },
  { id: "pkg-4", name: "حزمة ألماسية", points: 25000, price: 30, icon: Coins, color: "from-cyan-500 to-blue-600", discount: pct(25000, 30), popular: true },
];

export default function RechargePage() {
  const { user, addPoints, removePoints } = useAuth();
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('recharge_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<RechargePackage | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [redeemInput, setRedeemInput] = useState("");
  const [redeemMessage, setRedeemMessage] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userPoints, setUserPoints] = useState(0);
  const [rechargeHistory, setRechargeHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('recharge'));

  // تطبيق الثيم
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(prefersDark ? 'dark' : 'light');
        root.style.colorScheme = prefersDark ? 'dark' : 'light';
        root.style.backgroundColor = prefersDark ? '#0a0a0a' : '#f5f5f5';
        root.style.color = prefersDark ? '#ffffff' : '#1a1a1a';
      } else if (theme === 'dark') {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
        root.style.backgroundColor = '#0a0a0a';
        root.style.color = '#ffffff';
      } else if (theme === 'light') {
        root.classList.add('light');
        root.style.colorScheme = 'light';
        root.style.backgroundColor = '#f5f5f5';
        root.style.color = '#1a1a1a';
      }
      localStorage.setItem('recharge_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // تحميل نقاط المستخدم وسجل الشحن
  useEffect(() => {
    if (user) {
      const points = parseInt(localStorage.getItem(`user_points_${user.id}`) || user.points?.toString() || "0");
      setUserPoints(points);
      
      try {
        const history = readJSON<any>(`recharge_history_${user.id}`, []);
        setRechargeHistory(Array.isArray(history) ? history : []);
      } catch {
        setRechargeHistory([]);
      }
    }
  }, [user]);

  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="recharge" />;
  }

  // شحن النقاط
  const handleRecharge = (pkg: RechargePackage) => {
    if (!user) {
      alert(language === 'ar' ? '⚠️ يرجى تسجيل الدخول أولاً' : '⚠️ Please login first');
      return;
    }

    setSelectedPackage(pkg);
    setShowConfirm(true);
  };

  // الباقات تُدفع عبر واتساب؛ النقاط تصل بكود شحن يرسله المتجر ويُفعَّل هنا
  const confirmRecharge = () => {
    if (!selectedPackage || !user) return;

    const totalPoints = selectedPackage.points + (selectedPackage.bonus || 0);
    const whatsappLink = `https://wa.me/584262704288?text=${encodeURIComponent(
      language === 'ar'
        ? `مرحباً، أريد شراء باقة ${selectedPackage.name} (${totalPoints} نقطة) - اسم المستخدم: ${user.username}`
        : `Hello, I want to purchase the ${selectedPackage.name} package (${totalPoints} points) - username: ${user.username}`
    )}`;

    setShowConfirm(false);
    setSelectedPackage(null);
    window.open(whatsappLink, '_blank');

    alert(language === 'ar'
      ? '📱 أكمل الدفع عبر واتساب. بعد التأكيد ستستلم كود شحن، أدخله في خانة "كود الشحن" لإضافة النقاط.'
      : '📱 Complete the payment on WhatsApp. You will receive a recharge code to enter in the "Recharge code" box.');
  };

  // تفعيل كود الشحن (يتحقق منه الخادم)
  const redeemCode = async () => {
    if (!user || !redeemInput.trim() || redeeming) return;
    setRedeeming(true);
    setRedeemMessage("");
    try {
      const r = await api<{ added: number; points: number }>("POST", "/api/recharge/redeem", { code: redeemInput });
      setUserPoints(r.points);
      setBalance(r.points);
      setRedeemInput("");
      setRedeemMessage(language === 'ar' ? `✅ تمت إضافة ${r.added} نقطة` : `✅ ${r.added} points added`);
      let history: any[] = [];
      try {
        const parsedHistory = readJSON<any>(`recharge_history_${user.id}`, []);
        if (Array.isArray(parsedHistory)) history = parsedHistory;
      } catch { /* ignore */ }
      history.unshift({ id: Date.now(), package: language === 'ar' ? 'كود شحن' : 'Recharge code', points: r.added, bonus: 0, total: r.added, price: 0, date: new Date().toISOString() });
      localStorage.setItem(`recharge_history_${user.id}`, JSON.stringify(history));
      setRechargeHistory(history);
    } catch {
      setRedeemMessage(language === 'ar' ? '❌ الكود غير صالح أو مستخدم أو منتهي' : '❌ Invalid, used or expired code');
    } finally {
      setRedeeming(false);
    }
  };

  // ترجمات
  const tRecharge = {
    title: language === 'ar' ? '💰 شحن النقاط' : '💰 Recharge Points',
    description: language === 'ar' ? 'قم بشحن نقاطك للاستفادة من الميزات المدفوعة' : 'Recharge your points to use premium features',
    yourBalance: language === 'ar' ? 'رصيدك الحالي' : 'Your Balance',
    points: language === 'ar' ? 'نقطة' : 'points',
    rechargePackages: language === 'ar' ? 'باقات الشحن' : 'Recharge Packages',
    recharge: language === 'ar' ? 'شحن' : 'Recharge',
    bonus: language === 'ar' ? '🎁 بونص' : '🎁 Bonus',
    discount: language === 'ar' ? 'خصم' : 'Discount',
    totalPoints: language === 'ar' ? 'إجمالي النقاط' : 'Total Points',
    price: language === 'ar' ? 'السعر' : 'Price',
    popular: language === 'ar' ? 'الأكثر طلباً' : 'Most Popular',
    bestValue: language === 'ar' ? 'أفضل قيمة' : 'Best Value',
    confirm: language === 'ar' ? 'تأكيد الشحن' : 'Confirm Recharge',
    cancel: language === 'ar' ? 'إلغاء' : 'Cancel',
    history: language === 'ar' ? '📋 سجل الشحن' : '📋 Recharge History',
    noHistory: language === 'ar' ? 'لا يوجد سجل شحن' : 'No recharge history',
    date: language === 'ar' ? 'التاريخ' : 'Date',
    packageLabel: language === 'ar' ? 'الباقة' : 'Package',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول للشحن' : 'Please login to recharge',
    contactWhatsApp: language === 'ar' ? '📱 تواصل معنا عبر واتساب' : '📱 Contact us via WhatsApp',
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
              <Coins className="w-8 h-8 text-amber-400" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 bg-clip-text text-transparent">
                  {tRecharge.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tRecharge.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {user && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2">
                <span className="text-sm text-amber-400 flex items-center gap-1">
                  <Wallet className="w-4 h-4" /> {tRecharge.yourBalance}: <span className="font-bold">{userPoints}</span> {tRecharge.points}
                </span>
              </div>
            )}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tRecharge.dark : theme === 'light' ? tRecharge.light : tRecharge.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tRecharge.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tRecharge.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tRecharge.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* باقات الشحن */}
        <div className="mb-8">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            {tRecharge.rechargePackages}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {rechargePackages.map((pkg) => {
              const Icon = pkg.icon;
              const totalPoints = pkg.points + (pkg.bonus || 0);
              const discountText = pkg.discount ? `-${pkg.discount}%` : '';
              
              return (
                <div
                  key={pkg.id}
                  onClick={() => handleRecharge(pkg)}
                  className={`bg-card/80 backdrop-blur-sm border rounded-2xl p-4 cursor-pointer transition-all hover:scale-105 ${
                    pkg.popular 
                      ? 'border-primary/50 shadow-lg shadow-primary/10' 
                      : 'border-border/50 hover:border-primary/30'
                  }`}
                >
                  {pkg.popular && (
                    <div className="text-center text-xs bg-primary text-white px-2 py-0.5 rounded-full mb-2">
                      {tRecharge.popular}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white bg-gradient-to-r ${pkg.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium">{pkg.name}</span>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-amber-400">{totalPoints.toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground">{tRecharge.points}</div>
                    {pkg.bonus && (
                      <div className="text-xs text-green-400">+{pkg.bonus.toLocaleString()} {tRecharge.bonus}</div>
                    )}
                    {discountText && (
                      <div className="text-xs text-red-400">{discountText}</div>
                    )}
                    <div className="text-sm font-bold mt-1">${pkg.price}</div>
                    {pkg.discount ? <div className="mt-1 inline-block rounded-full bg-red-500/20 text-red-400 text-xs px-2 py-0.5">خصم {pkg.discount}%</div> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mb-6 text-sm text-muted-foreground text-center">أقصى باقة شحن 25,000 نقطة. شحن النقاط لا تُخصم منه أي رسوم؛ الرسوم تُطبّق فقط عند شراء الأدوات بالنقاط (90% لصاحب الأداة، 5% للإدارة، 5% لخزنة المنصة).</p>

        {/* كود الشحن */}
        <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 mb-8">
          <h3 className="text-lg font-bold mb-3">{language === 'ar' ? 'كود الشحن' : 'Recharge code'}</h3>
          <div className="flex gap-3">
            <input
              value={redeemInput}
              onChange={(e) => setRedeemInput(e.target.value)}
              placeholder={language === 'ar' ? 'أدخل الكود' : 'Enter code'}
              dir="ltr"
              className="flex-1 px-4 py-3 bg-background border border-border rounded-xl"
            />
            <button
              onClick={redeemCode}
              disabled={redeeming || !redeemInput.trim()}
              className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90 disabled:opacity-50"
            >
              {language === 'ar' ? 'تفعيل' : 'Redeem'}
            </button>
          </div>
          {redeemMessage && <p className="mt-3 text-sm">{redeemMessage}</p>}
        </div>

        {/* زر التواصل مع المتجر */}
        <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-6 mb-8 text-center">
          <div className="flex flex-col items-center gap-3">
            <ShoppingBag className="w-12 h-12 text-green-400" />
            <h3 className="text-xl font-bold text-green-400">{tRecharge.contactWhatsApp}</h3>
            <p className="text-muted-foreground">
              {language === 'ar' 
                ? 'تواصل معنا عبر واتساب لشراء الباقات والاستفسار عن العروض' 
                : 'Contact us via WhatsApp to purchase packages and inquire about offers'}
            </p>
            <a
              href="https://wa.me/584262704288"
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition flex items-center gap-2 text-lg font-medium"
            >
              <MessageCircle className="w-5 h-5" />
              +58 426-2704288
            </a>
          </div>
        </div>

        {/* سجل الشحن */}
        <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="w-full flex items-center justify-between text-left"
          >
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              {tRecharge.history}
            </h3>
            <span className="text-muted-foreground">
              {showHistory ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </span>
          </button>
          
          {showHistory && (
            <div className="mt-4">
              {rechargeHistory.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <Wallet className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>{tRecharge.noHistory}</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {rechargeHistory.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between p-3 bg-secondary/10 rounded-xl">
                      <div>
                        <p className="font-medium">{entry.package}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(entry.date).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-amber-400 font-bold">+{entry.total.toLocaleString()} {tRecharge.points}</p>
                        {entry.bonus > 0 && (
                          <p className="text-xs text-green-400">+{entry.bonus.toLocaleString()} {tRecharge.bonus}</p>
                        )}
                        <p className="text-xs text-muted-foreground">${entry.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* مودال تأكيد الشحن */}
      {showConfirm && selectedPackage && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <CreditCard className="w-6 h-6 text-primary" />
                {tRecharge.confirm}
              </h2>
              <button
                onClick={() => { setShowConfirm(false); setSelectedPackage(null); }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-secondary/10 rounded-xl p-4 text-center">
                <p className="text-sm text-muted-foreground">{selectedPackage.name}</p>
                <div className="text-3xl font-bold text-amber-400">
                  {(selectedPackage.points + (selectedPackage.bonus || 0)).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">{tRecharge.points}</p>
                {selectedPackage.bonus && (
                  <p className="text-xs text-green-400">+{selectedPackage.bonus.toLocaleString()} {tRecharge.bonus}</p>
                )}
                <p className="text-sm font-bold mt-2">${selectedPackage.price}</p>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 text-center">
                <p className="text-sm text-blue-400 flex items-center justify-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  {language === 'ar' 
                    ? 'سيتم توجيهك إلى واتساب لإتمام الدفع' 
                    : 'You will be redirected to WhatsApp to complete payment'}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => { setShowConfirm(false); setSelectedPackage(null); }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {tRecharge.cancel}
                </button>
                <button
                  onClick={confirmRecharge}
                  disabled={loading}
                  className="flex-1 py-2 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Coins className="w-4 h-4" />
                      {tRecharge.recharge}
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
    </div>
  );
}