import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  Gamepad2, 
  Shield, 
  Trophy, 
  Star, 
  Clock, 
  Users, 
  Zap,
  Target,
  Rocket,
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
  Calendar as CalendarIcon,
  Volume2,
  VolumeX,
  RefreshCw,
  Plus,
  Minus,
  Crown,
  Gem,
  Sparkles
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

// بيانات الألعاب
interface Game {
  id: string;
  title: string;
  description: string;
  icon: any;
  category: "educational" | "puzzle" | "strategy" | "memory" | "arcade";
  level: "beginner" | "intermediate" | "advanced" | "expert";
  points: number;
  duration: string;
  difficulty: number;
  players: number;
  underDevelopment?: boolean;
  features: string[];
  howToPlay: string[];
}

const gamesData: Game[] = [
  {
    id: "game-1",
    title: "🧠 تحدي الذاكرة الأمني",
    description: "اختبر ذاكرتك في تذكر المصطلحات الأمنية ومفاهيم الأمن السيبراني",
    icon: Brain,
    category: "memory",
    level: "beginner",
    points: 30,
    duration: "5 دقائق",
    difficulty: 2,
    players: 1247,
    underDevelopment: true,
    features: [
      "بطاقات تفاعلية",
      "تحدي الذاكرة",
      "مصطلحات أمنية",
      "نظام نقاط"
    ],
    howToPlay: [
      "اطلب البطاقات لتظهر",
      "ابحث عن الأزواج المتطابقة",
      "كل زوج صحيح يعطيك نقاط",
      "أكمل جميع الأزواج للفوز"
    ]
  },
  {
    id: "game-2",
    title: "🛡️ حماية القلعة",
    description: "دافع عن القلعة من الهجمات السيبرانية باستخدام أدوات الأمن المناسبة",
    icon: Shield,
    category: "strategy",
    level: "intermediate",
    points: 50,
    duration: "10 دقائق",
    difficulty: 3,
    players: 856,
    underDevelopment: true,
    features: [
      "ألعاب استراتيجية",
      "هجمات سيبرانية",
      "أدوات أمنية",
      "تحديات متزايدة"
    ],
    howToPlay: [
      "اختر الأدوات المناسبة للدفاع",
      "واجه أنواع مختلفة من الهجمات",
      "خطط استراتيجيتك بعناية",
      "نجح في صد جميع الهجمات"
    ]
  },
  {
    id: "game-3",
    title: "🔍 مطاردة الثغرات",
    description: "ابحث عن الثغرات الأمنية في الكود وحدد نقاط الضعف قبل المهاجمين",
    icon: Target,
    category: "educational",
    level: "advanced",
    points: 75,
    duration: "15 دقيقة",
    difficulty: 4,
    players: 523,
    underDevelopment: true,
    features: [
      "تحليل الكود",
      "اكتشاف الثغرات",
      "تحديات زمنية",
      "تقييم الأداء"
    ],
    howToPlay: [
      "اقرأ الكود المقدم بعناية",
      "حدد جميع الثغرات الأمنية",
      "اختر التصحيح المناسب",
      "أكمل المهمة في الوقت المحدد"
    ]
  },
  {
    id: "game-4",
    title: "⚡ سباق التشفير",
    description: "تنافس في فك تشفير الرسائل وحل ألغاز التشفير في أسرع وقت",
    icon: Lock,
    category: "puzzle",
    level: "expert",
    points: 100,
    duration: "20 دقيقة",
    difficulty: 5,
    players: 234,
    underDevelopment: true,
    features: [
      "ألغاز تشفير",
      "سباق زمني",
      "أنواع متعددة من التشفير",
      "لوحة المتصدرين"
    ],
    howToPlay: [
      "استلم الرسالة المشفرة",
      "استخدم المفاتيح لفك التشفير",
      "اكتب الرسالة الأصلية",
      "كل مستوى يزداد صعوبة"
    ]
  }
];

export default function GamesPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [showGameDetails, setShowGameDetails] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('games_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('games'));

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
      localStorage.setItem('games_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // تحميل أعلى نتيجة
  useEffect(() => {
    if (user) {
      const saved = localStorage.getItem(`games_highscore_${user.id}`);
      if (saved) {
        setHighScore(parseInt(saved));
      }
    }
  }, [user]);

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
      educational: language === 'ar' ? 'تعليمي' : 'Educational',
      puzzle: language === 'ar' ? 'ألغاز' : 'Puzzle',
      strategy: language === 'ar' ? 'استراتيجي' : 'Strategy',
      memory: language === 'ar' ? 'ذاكرة' : 'Memory',
      arcade: language === 'ar' ? 'آركيد' : 'Arcade'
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

  // تصفية الألعاب
  const filterGames = () => {
    return gamesData.filter(game => {
      const matchFilter = filter === "all" || game.category === filter;
      const matchSearch = game.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          game.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFilter && matchSearch;
    });
  };

  const filteredGames = filterGames();

  // ترجمات
  const tGames = {
    title: language === 'ar' ? '🎮 الألعاب' : '🎮 Games',
    description: language === 'ar' ? 'تعلم الأمن السيبراني من خلال الألعاب التفاعلية' : 'Learn cybersecurity through interactive games',
    allUnderDevelopment: language === 'ar' ? '🚧 جميع الألعاب قيد التطوير حالياً' : '🚧 All games are currently under development',
    comingSoon: language === 'ar' ? 'سيتم إطلاق الألعاب قريباً' : 'Games will be launched soon',
    level: language === 'ar' ? 'المستوى' : 'Level',
    points: language === 'ar' ? 'نقاط' : 'Points',
    duration: language === 'ar' ? 'المدة' : 'Duration',
    difficulty: language === 'ar' ? 'الصعوبة' : 'Difficulty',
    players: language === 'ar' ? 'لاعب' : 'Players',
    underDevelopment: language === 'ar' ? '🚧 قيد التطوير' : '🚧 Under Development',
    details: language === 'ar' ? 'تفاصيل اللعبة' : 'Game Details',
    features: language === 'ar' ? 'المميزات' : 'Features',
    howToPlay: language === 'ar' ? 'طريقة اللعب' : 'How to Play',
    search: language === 'ar' ? '🔍 ابحث عن لعبة...' : '🔍 Search games...',
    filter: language === 'ar' ? 'تصفية' : 'Filter',
    all: language === 'ar' ? 'الكل' : 'All',
    educational: language === 'ar' ? 'تعليمي' : 'Educational',
    puzzle: language === 'ar' ? 'ألغاز' : 'Puzzle',
    strategy: language === 'ar' ? 'استراتيجي' : 'Strategy',
    memory: language === 'ar' ? 'ذاكرة' : 'Memory',
    arcade: language === 'ar' ? 'آركيد' : 'Arcade',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول للعب' : 'Please login to play',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    noResults: language === 'ar' ? 'لا توجد نتائج' : 'No results found',
    close: language === 'ar' ? 'إغلاق' : 'Close',
    highScore: language === 'ar' ? 'أعلى نتيجة' : 'High Score',
    play: language === 'ar' ? 'العب الآن' : 'Play Now',
    score: language === 'ar' ? 'النتيجة' : 'Score',
    yourScore: language === 'ar' ? 'نتيجتك' : 'Your Score',
  };

  // ✅ إذا كانت الصيانة مفعلة على الألعاب
  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="games" />;
  }

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-green-900/20 animate-gradient-xy"></div>
      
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
              <Gamepad2 className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-green-400 bg-clip-text text-transparent">
                  {tGames.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tGames.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* أعلى نتيجة */}
            {user && highScore > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2">
                <span className="text-sm text-amber-400 flex items-center gap-1">
                  <Trophy className="w-4 h-4" /> {tGames.highScore}: {highScore}
                </span>
              </div>
            )}
            {/* زر الثيم */}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tGames.dark : theme === 'light' ? tGames.light : tGames.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tGames.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tGames.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tGames.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* إعلان قيد التطوير */}
        <div className="bg-green-500/10 border-2 border-green-500/30 rounded-2xl p-8 mb-8 text-center">
          <Gamepad2 className="w-16 h-16 text-green-400 mx-auto mb-4 animate-pulse" />
          <h2 className="text-2xl font-bold text-green-400 mb-2">{tGames.allUnderDevelopment}</h2>
          <p className="text-green-400/70">{tGames.comingSoon}</p>
          <div className="mt-4 flex justify-center gap-2">
            <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm">🚧 {language === 'ar' ? 'جاري التطوير' : 'In Development'}</span>
            <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm">⚡ {language === 'ar' ? 'قريباً' : 'Coming Soon'}</span>
          </div>
        </div>

        {/* البحث والتصفية */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input
              type="text"
              placeholder={tGames.search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {["all", "educational", "puzzle", "strategy", "memory", "arcade"].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm transition ${
                  filter === cat 
                    ? 'bg-primary/20 text-primary border border-primary/30' 
                    : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
                }`}
              >
                {cat === "all" ? tGames.all : 
                 cat === "educational" ? tGames.educational :
                 cat === "puzzle" ? tGames.puzzle :
                 cat === "strategy" ? tGames.strategy :
                 cat === "memory" ? tGames.memory :
                 tGames.arcade}
              </button>
            ))}
          </div>
        </div>

        {/* الألعاب - كلها قيد التطوير */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGames.length === 0 ? (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Gamepad2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-lg">{tGames.noResults}</p>
            </div>
          ) : (
            filteredGames.map((game) => {
              const Icon = game.icon;
              
              return (
                <div 
                  key={game.id}
                  className="bg-card/80 backdrop-blur-sm border border-green-500/30 rounded-2xl p-6 transition-all hover:scale-[1.02] hover:border-green-500/50"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-14 h-14 bg-green-500/20 rounded-xl flex items-center justify-center text-green-400">
                      <Icon className="w-7 h-7" />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full flex items-center gap-1 animate-pulse">
                        <Construction className="w-3 h-3" /> {tGames.underDevelopment}
                      </span>
                      {renderDifficulty(game.difficulty)}
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-foreground mb-2">{game.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4">{game.description}</p>

                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`text-xs px-2 py-1 rounded-full border ${getLevelColor(game.level)}`}>
                      {getLevelName(game.level)}
                    </span>
                    <span className="text-xs bg-secondary/20 text-muted-foreground px-2 py-1 rounded-full">
                      {getCategoryName(game.category)}
                    </span>
                    <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-1 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3" /> {game.points}
                    </span>
                    <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-1 rounded-full flex items-center gap-1">
                      <Users className="w-3 h-3" /> {game.players}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedGame(game);
                      setShowGameDetails(true);
                    }}
                    className="w-full py-2.5 bg-green-500/20 text-green-400 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 cursor-not-allowed opacity-80"
                    disabled
                  >
                    <Construction className="w-4 h-4" />
                    {tGames.underDevelopment}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* نافذة تفاصيل اللعبة */}
      {showGameDetails && selectedGame && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-green-500/30 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Gamepad2 className="w-6 h-6 text-primary" />
                {tGames.details}
              </h2>
              <button
                onClick={() => { setShowGameDetails(false); setSelectedGame(null); }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center text-green-400">
                  {selectedGame.icon && <selectedGame.icon className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold">{selectedGame.title}</h3>
                    <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                      <Construction className="w-3 h-3" /> {tGames.underDevelopment}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{selectedGame.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tGames.level}</p>
                  <p className="font-bold">{getLevelName(selectedGame.level)}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tGames.duration}</p>
                  <p className="font-bold">{selectedGame.duration}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tGames.difficulty}</p>
                  <div className="flex justify-center">{renderDifficulty(selectedGame.difficulty)}</div>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tGames.players}</p>
                  <p className="font-bold">{selectedGame.players}</p>
                </div>
              </div>

              {/* المميزات */}
              {selectedGame.features && selectedGame.features.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tGames.features}</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedGame.features.map((feature, index) => (
                      <span key={index} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* طريقة اللعب */}
              {selectedGame.howToPlay && selectedGame.howToPlay.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tGames.howToPlay}</p>
                  <ul className="space-y-1">
                    {selectedGame.howToPlay.map((step, index) => (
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

              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <Construction className="w-8 h-8 text-green-400 mx-auto mb-2 animate-pulse" />
                <p className="text-sm text-green-400 font-medium">{tGames.underDevelopment}</p>
                <p className="text-xs text-green-400/70 mt-1">{language === 'ar' ? 'سيتم إطلاق هذه اللعبة قريباً' : 'This game will be launched soon'}</p>
              </div>

              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => { setShowGameDetails(false); setSelectedGame(null); }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {tGames.close}
                </button>
                <button
                  disabled
                  className="flex-1 py-2 bg-green-500/20 text-green-400 rounded-xl flex items-center justify-center gap-2 cursor-not-allowed opacity-60"
                >
                  <Construction className="w-4 h-4" />
                  {tGames.underDevelopment}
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