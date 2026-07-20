import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  Target, 
  Shield, 
  CheckCircle, 
  Clock, 
  Users, 
  Star, 
  Trophy,
  Calendar,
  Sparkles,
  Crown,
  Gem,
  Brain,
  Code,
  Database,
  Server,
  Cloud,
  Wifi,
  Lock,
  Key,
  Fingerprint,
  Smartphone,
  Monitor,
  Cpu,
  HardDrive,
  Network,
  Globe,
  BookOpen,
  Rocket,
  Zap,
  Eye,
  Activity,
  BarChart3,
  PieChart,
  TrendingUp,
  ArrowUp,
  ArrowDown,
  ChevronRight,
  ChevronLeft,
  X,
  Check,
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
  Award,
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
  Calendar as CalendarIcon
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

// بيانات التحديات - كلها قيد التطوير
const challengesData = [
  {
    id: "challenge-1",
    title: "تحدي فتح المنافذ",
    description: "اكتشف المنافذ المفتوحة على خادم معين باستخدام أدوات المسح",
    icon: Network,
    category: "networking",
    level: "beginner",
    points: 50,
    duration: "30 دقيقة",
    difficulty: 2,
    participants: 1247,
    completed: false,
    underDevelopment: true,
    requirements: ["معرفة أساسية بالشبكات", "فهم المنافذ والبروتوكولات"],
    steps: [
      "قم بتحميل أداة Nmap",
      "استخدم الأمر nmap -p- target.com",
      "حدد المنافذ المفتوحة",
      "اكتب تقريراً بالمنافذ المكتشفة"
    ],
    hints: [
      "استخدم الخيار -sV للحصول على معلومات إضافية",
      "يمكنك تحديد نطاق منافذ معين باستخدام -p 1-1000"
    ],
    reward: {
      points: 50,
      badge: "🕵️ مستكشف المنافذ",
      title: "مستكشف المنافذ"
    }
  },
  {
    id: "challenge-2",
    title: "تحدي تحليل الحزم",
    description: "قم بتحليل حزم الشبكة وتحديد الأنشطة المشبوهة",
    icon: Eye,
    category: "security",
    level: "intermediate",
    points: 75,
    duration: "45 دقيقة",
    difficulty: 3,
    participants: 856,
    completed: false,
    underDevelopment: true,
    requirements: ["معرفة بـ Wireshark", "فهم بروتوكولات الشبكة"],
    steps: [
      "قم بتحميل ملف الـ PCAP",
      "افتح الملف في Wireshark",
      "حدد الحزم المشبوهة",
      "اكتب تقريراً بالنتائج"
    ],
    hints: [
      "ابحث عن حزم SYN غير المكتملة",
      "استخدم فلتر http للحصول على نتائج أسرع"
    ],
    reward: {
      points: 75,
      badge: "🔍 محلل الحزم",
      title: "محلل الحزم"
    }
  },
  {
    id: "challenge-3",
    title: "تحدي اختراق كلمة المرور",
    description: "استخدم أدوات اختراق كلمات المرور لكسر كلمة مرور ضعيفة",
    icon: Lock,
    category: "security",
    level: "advanced",
    points: 100,
    duration: "1 ساعة",
    difficulty: 4,
    participants: 523,
    completed: false,
    underDevelopment: true,
    requirements: ["معرفة بـ Hydra", "فهم أنظمة المصادقة"],
    steps: [
      "قم بتحميل كلمة المرور المستهدفة",
      "استخدم أداة Hydra للهجوم",
      "حدد كلمة المرور الصحيحة",
      "اكتب تقريراً بالنتائج"
    ],
    hints: [
      "استخدم قاموس كلمات المرور الشائعة",
      "جرب هجمات القاموس أولاً"
    ],
    reward: {
      points: 100,
      badge: "🔓 فاتح الأقفال",
      title: "فاتح الأقفال"
    }
  },
  {
    id: "challenge-4",
    title: "تحدي بناء أداة أمنية",
    description: "قم ببناء أداة أمنية بسيطة باستخدام بايثون",
    icon: Code,
    category: "advanced",
    level: "expert",
    points: 150,
    duration: "2 ساعات",
    difficulty: 5,
    participants: 234,
    completed: false,
    underDevelopment: true,
    requirements: ["معرفة بـ بايثون", "فهم أساسيات الأمن"],
    steps: [
      "قم بكتابة سكربت بايثون",
      "أضف وظائف الأمان الأساسية",
      "اختبر الأداة على بيئة آمنة",
      "قدم الكود النهائي"
    ],
    hints: [
      "استخدم مكتبة socket للاتصال بالشبكة",
      "أضف معالجة للأخطاء"
    ],
    reward: {
      points: 150,
      badge: "🛠️ صانع الأدوات",
      title: "صانع الأدوات"
    }
  }
];

export default function ChallengesPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [selectedChallenge, setSelectedChallenge] = useState<any>(null);
  const [showChallengeDetails, setShowChallengeDetails] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('challenges_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showHint, setShowHint] = useState(false);

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('challenges'));

  // ✅ إذا كانت الصيانة مفعلة على التحديات
  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="challenges" />;
  }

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
      localStorage.setItem('challenges_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // الحصول على لون المستوى
  const getLevelColor = (level: string) => {
    const colors = {
      beginner: "text-green-400 bg-green-500/10 border-green-500/20",
      intermediate: "text-blue-400 bg-blue-500/10 border-blue-500/20",
      advanced: "text-purple-400 bg-purple-500/10 border-purple-500/20",
      expert: "text-amber-400 bg-amber-500/10 border-amber-500/20"
    };
    return colors[level as keyof typeof colors] || colors.beginner;
  };

  // الحصول على اسم المستوى
  const getLevelName = (level: string) => {
    const names = {
      beginner: language === 'ar' ? 'مبتدئ' : 'Beginner',
      intermediate: language === 'ar' ? 'متوسط' : 'Intermediate',
      advanced: language === 'ar' ? 'متقدم' : 'Advanced',
      expert: language === 'ar' ? 'خبير' : 'Expert'
    };
    return names[level as keyof typeof names] || names.beginner;
  };

  // الحصول على اسم التصنيف
  const getCategoryName = (category: string) => {
    const names = {
      basics: language === 'ar' ? 'أساسيات' : 'Basics',
      networking: language === 'ar' ? 'شبكات' : 'Networking',
      security: language === 'ar' ? 'أمن' : 'Security',
      advanced: language === 'ar' ? 'متقدم' : 'Advanced',
      specialized: language === 'ar' ? 'تخصصي' : 'Specialized'
    };
    return names[category as keyof typeof names] || category;
  };

  // عرض النجوم للصعوبة
  const renderDifficulty = (difficulty: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star 
            key={i} 
            className={`w-3 h-3 ${i < difficulty ? 'text-yellow-400 fill-yellow-400' : 'text-gray-500'}`} 
          />
        ))}
      </div>
    );
  };

  // تصفية التحديات
  const filterChallenges = () => {
    return challengesData.filter(challenge => {
      const matchFilter = filter === "all" || challenge.category === filter;
      const matchSearch = challenge.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          challenge.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFilter && matchSearch;
    });
  };

  const filteredChallenges = filterChallenges();

  // ترجمات
  const tChallenges = {
    title: language === 'ar' ? '🎯 التحديات' : '🎯 Challenges',
    description: language === 'ar' ? 'اختبر مهاراتك في الأمن السيبراني من خلال التحديات العملية' : 'Test your cybersecurity skills through practical challenges',
    allUnderDevelopment: language === 'ar' ? '🚧 جميع التحديات قيد التطوير حالياً' : '🚧 All challenges are currently under development',
    comingSoon: language === 'ar' ? 'سيتم إطلاق التحديات قريباً' : 'Challenges will be launched soon',
    level: language === 'ar' ? 'المستوى' : 'Level',
    points: language === 'ar' ? 'نقاط' : 'Points',
    duration: language === 'ar' ? 'المدة' : 'Duration',
    difficulty: language === 'ar' ? 'الصعوبة' : 'Difficulty',
    participants: language === 'ar' ? 'مشارك' : 'Participants',
    underDevelopment: language === 'ar' ? '🚧 قيد التطوير' : '🚧 Under Development',
    details: language === 'ar' ? 'تفاصيل التحدي' : 'Challenge Details',
    steps: language === 'ar' ? 'الخطوات' : 'Steps',
    hints: language === 'ar' ? 'تلميحات' : 'Hints',
    reward: language === 'ar' ? 'المكافأة' : 'Reward',
    badge: language === 'ar' ? 'شارة' : 'Badge',
    requirements: language === 'ar' ? 'المتطلبات' : 'Requirements',
    search: language === 'ar' ? '🔍 ابحث عن تحدي...' : '🔍 Search challenges...',
    filter: language === 'ar' ? 'تصفية' : 'Filter',
    all: language === 'ar' ? 'الكل' : 'All',
    basics: language === 'ar' ? 'أساسيات' : 'Basics',
    networking: language === 'ar' ? 'شبكات' : 'Networking',
    security: language === 'ar' ? 'أمن' : 'Security',
    advanced: language === 'ar' ? 'متقدم' : 'Advanced',
    specialized: language === 'ar' ? 'تخصصي' : 'Specialized',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول للمشاركة في التحديات' : 'Please login to participate in challenges',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    noResults: language === 'ar' ? 'لا توجد نتائج' : 'No results found',
    close: language === 'ar' ? 'إغلاق' : 'Close',
    showHint: language === 'ar' ? 'عرض تلميح' : 'Show Hint',
    hideHint: language === 'ar' ? 'إخفاء التلميح' : 'Hide Hint',
  };

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-red-900/20 animate-gradient-xy"></div>
      
      {/* جسيمات متحركة */}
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
        {/* رأس الصفحة */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <Target className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-red-400 bg-clip-text text-transparent">
                  {tChallenges.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tChallenges.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* زر الثيم */}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tChallenges.dark : theme === 'light' ? tChallenges.light : tChallenges.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tChallenges.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tChallenges.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tChallenges.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* إعلان قيد التطوير */}
        <div className="bg-amber-500/10 border-2 border-amber-500/30 rounded-2xl p-8 mb-8 text-center">
          <Construction className="w-16 h-16 text-amber-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-2xl font-bold text-amber-400 mb-2">{tChallenges.allUnderDevelopment}</h2>
          <p className="text-amber-400/70">{tChallenges.comingSoon}</p>
          <div className="mt-4 flex justify-center gap-2">
            <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-sm">🚧 {language === 'ar' ? 'جاري التطوير' : 'In Development'}</span>
            <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-sm">⚡ {language === 'ar' ? 'قريباً' : 'Coming Soon'}</span>
          </div>
        </div>

        {/* البحث والتصفية */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input
              type="text"
              placeholder={tChallenges.search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {["all", "basics", "networking", "security", "advanced", "specialized"].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm transition ${
                  filter === cat 
                    ? 'bg-primary/20 text-primary border border-primary/30' 
                    : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
                }`}
              >
                {cat === "all" ? tChallenges.all : 
                 cat === "basics" ? tChallenges.basics :
                 cat === "networking" ? tChallenges.networking :
                 cat === "security" ? tChallenges.security :
                 cat === "advanced" ? tChallenges.advanced :
                 tChallenges.specialized}
              </button>
            ))}
          </div>
        </div>

        {/* التحديات - كلها قيد التطوير */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChallenges.length === 0 ? (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Target className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-lg">{tChallenges.noResults}</p>
            </div>
          ) : (
            filteredChallenges.map((challenge) => {
              const Icon = challenge.icon;
              
              return (
                <div 
                  key={challenge.id}
                  className="bg-card/80 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-6 transition-all hover:scale-[1.02] hover:border-amber-500/50"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-14 h-14 bg-amber-500/20 rounded-xl flex items-center justify-center text-amber-400">
                      <Icon className="w-7 h-7" />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded-full flex items-center gap-1 animate-pulse">
                        <Construction className="w-3 h-3" /> {tChallenges.underDevelopment}
                      </span>
                      {renderDifficulty(challenge.difficulty)}
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-foreground mb-2">{challenge.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4">{challenge.description}</p>

                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`text-xs px-2 py-1 rounded-full border ${getLevelColor(challenge.level)}`}>
                      {getLevelName(challenge.level)}
                    </span>
                    <span className="text-xs bg-secondary/20 text-muted-foreground px-2 py-1 rounded-full">
                      {getCategoryName(challenge.category)}
                    </span>
                    <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-1 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3" /> {challenge.points}
                    </span>
                    <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-1 rounded-full flex items-center gap-1">
                      <Users className="w-3 h-3" /> {challenge.participants}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedChallenge(challenge);
                      setShowChallengeDetails(true);
                    }}
                    className="w-full py-2.5 bg-amber-500/20 text-amber-400 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 cursor-not-allowed opacity-80"
                    disabled
                  >
                    <Construction className="w-4 h-4" />
                    {tChallenges.underDevelopment}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* نافذة تفاصيل التحدي */}
      {showChallengeDetails && selectedChallenge && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-amber-500/30 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Target className="w-6 h-6 text-primary" />
                {tChallenges.details}
              </h2>
              <button
                onClick={() => { setShowChallengeDetails(false); setSelectedChallenge(null); }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center text-amber-400">
                  {selectedChallenge.icon && <selectedChallenge.icon className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold">{selectedChallenge.title}</h3>
                    <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                      <Construction className="w-3 h-3" /> {tChallenges.underDevelopment}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{selectedChallenge.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.level}</p>
                  <p className="font-bold">{getLevelName(selectedChallenge.level)}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.duration}</p>
                  <p className="font-bold">{selectedChallenge.duration}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.difficulty}</p>
                  <div className="flex justify-center">{renderDifficulty(selectedChallenge.difficulty)}</div>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.participants}</p>
                  <p className="font-bold">{selectedChallenge.participants}</p>
                </div>
              </div>

              {selectedChallenge.requirements && selectedChallenge.requirements.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tChallenges.requirements}</p>
                  <ul className="space-y-1">
                    {selectedChallenge.requirements.map((req: string, index: number) => (
                      <li key={index} className="text-sm flex items-center gap-2">
                        <Check className="w-4 h-4 text-green-400" />
                        {req}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* المكافأة */}
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
                <p className="text-sm font-bold text-amber-400 mb-2">{tChallenges.reward}</p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <span className="flex items-center gap-1">
                    <Star className="w-4 h-4 text-amber-400" /> {selectedChallenge.reward.points} {tChallenges.points}
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="w-4 h-4 text-amber-400" /> {selectedChallenge.reward.badge}
                  </span>
                  <span className="flex items-center gap-1">
                    <Trophy className="w-4 h-4 text-amber-400" /> {selectedChallenge.reward.title}
                  </span>
                </div>
              </div>

              {/* الخطوات */}
              {selectedChallenge.steps && selectedChallenge.steps.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tChallenges.steps}</p>
                  <ul className="space-y-2">
                    {selectedChallenge.steps.map((step: string, index: number) => (
                      <li key={index} className="text-sm flex items-start gap-2 p-2 bg-secondary/10 rounded-lg">
                        <span className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                          {index + 1}
                        </span>
                        {step}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* التلميحات */}
              {selectedChallenge.hints && selectedChallenge.hints.length > 0 && (
                <div>
                  <button
                    onClick={() => setShowHint(!showHint)}
                    className="text-sm text-primary hover:text-primary/80 transition flex items-center gap-2"
                  >
                    {showHint ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    {showHint ? tChallenges.hideHint : tChallenges.showHint}
                  </button>
                  {showHint && (
                    <ul className="mt-2 space-y-1">
                      {selectedChallenge.hints.map((hint: string, index: number) => (
                        <li key={index} className="text-sm text-muted-foreground flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded-lg p-2">
                          <span className="text-amber-400">💡</span>
                          {hint}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center">
                <Construction className="w-8 h-8 text-amber-400 mx-auto mb-2 animate-pulse" />
                <p className="text-sm text-amber-400 font-medium">{tChallenges.underDevelopment}</p>
                <p className="text-xs text-amber-400/70 mt-1">{language === 'ar' ? 'سيتم إطلاق هذا التحدي قريباً' : 'This challenge will be launched soon'}</p>
              </div>

              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => { setShowChallengeDetails(false); setSelectedChallenge(null); }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {tChallenges.close}
                </button>
                <button
                  disabled
                  className="flex-1 py-2 bg-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center gap-2 cursor-not-allowed opacity-60"
                >
                  <Construction className="w-4 h-4" />
                  {tChallenges.underDevelopment}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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