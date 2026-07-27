import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  Target, Shield, CheckCircle, Clock, Users, Star, Trophy,
  Calendar, Sparkles, Crown, Gem, Brain, Code, Database,
  Server, Cloud, Wifi, Lock, Key, Fingerprint, Smartphone,
  Monitor, Cpu, HardDrive, Network, Globe, BookOpen, Rocket,
  Zap, Eye, Activity, BarChart3, PieChart, TrendingUp,
  ArrowUp, ArrowDown, ChevronRight, ChevronLeft, X, Check,
  AlertTriangle, Info, HelpCircle, Settings, User, LogOut,
  Sun, Moon, Laptop, ChevronDown, Search, Construction,
  Medal, Award, Flame, Timer, Play, Pause, RotateCcw,
  Upload, Download, Share2, Flag, MapPin, Compass, Navigation,
  Clock as ClockIcon, Calendar as CalendarIcon, Swords, UsersRound,
  Crown as CrownIcon, Gift, Trophy as TrophyIcon,
  Medal as MedalIcon, Gem as GemIcon, Sparkle, Bug, 
  Shield as ShieldIcon, Sword, Terminal, Layers
} from "lucide-react";

// ====== بيانات المهام ======
const ALL_TASKS = {
  // 🛡️ مهام الدفاع (الفريق الأزرق)
  defense: [
    {
      id: 'def-1',
      title: 'فحص الثغرات الأساسية',
      description: 'استخدم أداة Nmap لفحص الخادم وتحديد المنافذ المفتوحة والخدمات المشغلة',
      icon: Shield,
      type: 'individual',
      points: 15,
      teamPoints: 10,
      category: 'defense',
      difficulty: 2,
      completed: false,
      steps: [
        'قم بتثبيت أداة Nmap على جهازك',
        'شغل الأمر: nmap -sV -p- target-server.com',
        'حدد المنافذ المفتوحة والخدمات',
        'اكتب تقريراً بالنتائج'
      ],
      hints: ['استخدم -sV للحصول على إصدار الخدمات', 'المنافذ الشائعة: 22 SSH, 80 HTTP, 443 HTTPS']
    },
    {
      id: 'def-2',
      title: 'تحليل سجلات الخادم',
      description: 'حلل سجلات الوصول للخادم وحدد أي محاولات اختراق أو أنشطة مشبوهة',
      icon: Eye,
      type: 'individual',
      points: 20,
      teamPoints: 12,
      category: 'defense',
      difficulty: 3,
      completed: false,
      steps: [
        'حمّل ملف السجلات (access.log)',
        'ابحث عن محاولات تسجيل دخول فاشلة',
        'حدد عناوين IP المشبوهة',
        'اكتب تقريراً بالنتائج'
      ],
      hints: ['ابحث عن "Failed password" في السجلات', 'استخدم grep لتصفية النتائج']
    },
    {
      id: 'def-3',
      title: 'إعداد جدار ناري',
      description: 'قم بإعداد قواعد جدار ناري بسيطة لحماية الخادم من الهجمات الشائعة',
      icon: Lock,
      type: 'team',
      points: 25,
      teamPoints: 15,
      category: 'defense',
      difficulty: 3,
      completed: false,
      steps: [
        'افتح ملف تكوين الجدار الناري',
        'أضف قاعدة لمنع الوصول إلى المنفذ 22 من الخارج',
        'أضف قاعدة للسماح فقط بعناوين IP محددة',
        'طبّق القواعد واختبرها'
      ],
      hints: ['استخدم iptables على Linux', 'اختبر القواعد باستخدام nmap']
    },
    {
      id: 'def-4',
      title: 'تشفير البيانات الحساسة',
      description: 'قم بتشفير ملف حساس باستخدام GPG وأرسله بشكل آمن',
      icon: Key,
      type: 'individual',
      points: 20,
      teamPoints: 10,
      category: 'defense',
      difficulty: 3,
      completed: false,
      steps: [
        'قم بتثبيت GPG على جهازك',
        'أنشئ مفتاح GPG جديد',
        'قم بتشفير ملف نصي',
        'أرسل الملف المشفر للفريق'
      ],
      hints: ['استخدم gpg --gen-key لإنشاء مفتاح', 'gpg -c file.txt لتشفير الملف']
    },
    {
      id: 'def-5',
      title: 'تحدي الفريق: حماية الشبكة',
      description: 'بالتعاون مع فريقك، قوموا بتطبيق إجراءات أمنية شاملة للشبكة',
      icon: ShieldIcon,
      type: 'team',
      points: 35,
      teamPoints: 25,
      category: 'defense',
      difficulty: 4,
      completed: false,
      steps: [
        'قسّموا المهام بين أعضاء الفريق',
        'طبّقوا جداراً نارياً على الخادم',
        'فعّلوا نظام كشف التسلل (IDS)',
        'وثقوا الإجراءات المتخذة'
      ],
      hints: ['استخدم Snort كـ IDS', 'تأكد من تحديث جميع الأنظمة']
    }
  ],
  
  // ⚔️ مهام الهجوم (الفريق الأحمر)
  attack: [
    {
      id: 'att-1',
      title: 'مسح المنافذ المتقدم',
      description: 'استخدم تقنيات مسح متقدمة لتجاوز الجدران النارية واكتشاف الخدمات المخفية',
      icon: Swords,
      type: 'individual',
      points: 15,
      teamPoints: 10,
      category: 'attack',
      difficulty: 2,
      completed: false,
      steps: [
        'استخدم Nmap مع خيارات متقدمة',
        'شغل: nmap -sS -sV -p- --fragment target.com',
        'حلل النتائج وحدد الخدمات المخفية',
        'سجل المنافذ والخدمات المكتشفة'
      ],
      hints: ['استخدم -f لتجزئة الحزم', 'جرب -sS للمسح الخفي']
    },
    {
      id: 'att-2',
      title: 'اختبار اختراق التطبيق',
      description: 'قم باختبار اختراق تطبيق ويب بسيط وابحث عن ثغرات XSS و SQL Injection',
      icon: Bug,
      type: 'individual',
      points: 20,
      teamPoints: 12,
      category: 'attack',
      difficulty: 3,
      completed: false,
      steps: [
        'افتح تطبيق الويب المستهدف',
        'جرب إدخال <script>alert(1)</script> في حقول الإدخال',
        'جرب إدخال \' OR 1=1-- في حقول البحث',
        'سجل الثغرات المكتشفة'
      ],
      hints: ['جرب حقول البحث والتعليقات', 'استخدم أدوات مثل Burp Suite']
    },
    {
      id: 'att-3',
      title: 'هجوم الهندسة الاجتماعية',
      description: 'قم بإنشاء حملة فيشينغ وهمية لاختبار وعي الفريق الآخر',
      icon: Brain,
      type: 'team',
      points: 25,
      teamPoints: 15,
      category: 'attack',
      difficulty: 3,
      completed: false,
      steps: [
        'أنشئ بريداً إلكترونياً وهمياً احترافياً',
        'أرسله لأعضاء الفريق الآخر',
        'تتبع من وقع في الفخ',
        'حلل النتائج وقدم تقريراً'
      ],
      hints: ['استخدم موضوعاً مقنعاً مثل "تحديث أمني"', 'لا ترسل روابط ضارة حقيقية']
    },
    {
      id: 'att-4',
      title: 'تحليل الثغرات الأمنية',
      description: 'استخدم أدوات تحليل الثغرات لتحديد نقاط الضعف في نظام مستهدف',
      icon: AlertTriangle,
      type: 'individual',
      points: 20,
      teamPoints: 10,
      category: 'attack',
      difficulty: 3,
      completed: false,
      steps: [
        'حمّل أداة OpenVAS أو Nessus',
        'قم بمسح النظام المستهدف',
        'حلل التقرير وحدد الثغرات الحرجة',
        'اكتب ملخصاً للثغرات'
      ],
      hints: ['الثغرات الحرجة تكون بدرجة 9.0+', 'ركز على الثغرات القابلة للاستغلال']
    },
    {
      id: 'att-5',
      title: 'تحدي الفريق: اختراق آمن',
      description: 'قم بمحاكاة هجوم اختراق كامل على بيئة اختبارية آمنة مع فريقك',
      icon: Sword,
      type: 'team',
      points: 35,
      teamPoints: 25,
      category: 'attack',
      difficulty: 4,
      completed: false,
      steps: [
        'خططوا لاستراتيجية الهجوم',
        'نفذوا الهجوم على البيئة الاختبارية',
        'وثقوا جميع الخطوات المتخذة',
        'قدموا تقريراً مفصلاً للفريق الآخر'
      ],
      hints: ['استخدموا أدوات مثل Metasploit', 'تأكدوا من أنها بيئة اختبارية آمنة']
    }
  ]
};

// ====== بيانات المواسم ======
const seasonsData = [
  {
    id: 'season-1',
    name: 'الموسم الأول',
    nameEn: 'Season 1',
    startDate: new Date('2026-07-01'),
    endDate: new Date('2026-08-31'),
    isActive: true,
    challenges: []
  }
];

export default function ChallengesPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  
  // ====== حالة المستخدم ======
  const [userTeam, setUserTeam] = useState<string | null>(() => {
    return localStorage.getItem('user_team');
  });
  const [hasJoined, setHasJoined] = useState(() => {
    return localStorage.getItem('has_joined_team') === 'true';
  });
  
  // ====== حالة الفرق ======
  const [teamScores, setTeamScores] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('team_scores');
    return saved ? JSON.parse(saved) : { blue: 0, red: 0 };
  });
  
  // ====== حالة اللاعبين ======
  const [players, setPlayers] = useState<any[]>(() => {
    const saved = localStorage.getItem('season_players');
    return saved ? JSON.parse(saved) : [];
  });
  
  // ====== حالة المهام ======
  const [tasks, setTasks] = useState<any[]>(() => {
    const saved = localStorage.getItem('season_tasks');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.length > 0) return parsed;
    }
    // دمج مهام الدفاع والهجوم
    return [...ALL_TASKS.defense, ...ALL_TASKS.attack];
  });
  
  // ====== حالة الموسم ======
  const [currentSeason] = useState(seasonsData[0]);
  const [timeRemaining, setTimeRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [showTaskDetails, setShowTaskDetails] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('challenges_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  
  // ====== حساب الوقت المتبقي ======
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const diff = currentSeason.endDate.getTime() - now.getTime();
      
      if (diff <= 0) {
        setTimeRemaining({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        clearInterval(interval);
        return;
      }
      
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      setTimeRemaining({ days, hours, minutes, seconds });
    }, 1000);
    
    return () => clearInterval(interval);
  }, [currentSeason]);
  
  // ====== حفظ المهام في localStorage ======
  useEffect(() => {
    localStorage.setItem('season_tasks', JSON.stringify(tasks));
  }, [tasks]);
  
  // ====== اختيار الفريق ======
  const joinTeam = (teamId: string) => {
    if (hasJoined) {
      alert(language === 'ar' ? '⚠️ لا يمكنك تغيير فريقك بعد الانضمام!' : '⚠️ You cannot change your team after joining!');
      return;
    }
    
    setUserTeam(teamId);
    setHasJoined(true);
    localStorage.setItem('user_team', teamId);
    localStorage.setItem('has_joined_team', 'true');
    
    const newPlayer = {
      id: user?.id || Date.now(),
      username: user?.username || 'مستخدم',
      team: teamId,
      points: 0,
      tasksCompleted: 0,
      badges: [],
      joinDate: new Date()
    };
    
    const updatedPlayers = [...players, newPlayer];
    setPlayers(updatedPlayers);
    localStorage.setItem('season_players', JSON.stringify(updatedPlayers));
  };
  
  // ====== إكمال مهمة ======
  const completeTask = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.completed) return;
    
    const points = task.points;
    const teamPoints = task.teamPoints;
    
    const updatedTasks = tasks.map(t => 
      t.id === taskId ? { ...t, completed: true } : t
    );
    setTasks(updatedTasks);
    localStorage.setItem('season_tasks', JSON.stringify(updatedTasks));
    
    const updatedPlayers = players.map(p => {
      if (p.id === (user?.id || p.id)) {
        return {
          ...p,
          points: p.points + points,
          tasksCompleted: p.tasksCompleted + 1
        };
      }
      return p;
    });
    setPlayers(updatedPlayers);
    localStorage.setItem('season_players', JSON.stringify(updatedPlayers));
    
    if (userTeam) {
      const newScores = {
        ...teamScores,
        [userTeam]: (teamScores[userTeam] || 0) + teamPoints
      };
      setTeamScores(newScores);
      localStorage.setItem('team_scores', JSON.stringify(newScores));
    }
    
    alert(`✅ ${language === 'ar' ? 'تم إكمال المهمة!' : 'Task completed!'} 
    ${language === 'ar' ? `+${points} نقطة فردية، +${teamPoints} للفريق` : `+${points} personal points, +${teamPoints} for team`}`);
  };
  
  // ====== الحصول على لون الفريق ======
  const getTeamColor = (teamId: string) => {
    return teamId === 'blue' ? 'text-blue-400' : 'text-red-400';
  };
  
  const getTeamBorder = (teamId: string) => {
    return teamId === 'blue' ? 'border-blue-500/30' : 'border-red-500/30';
  };
  
  const getTeamName = (teamId: string) => {
    return teamId === 'blue' ? '🛡️ الفريق الأزرق (دفاع)' : '⚔️ الفريق الأحمر (هجوم)';
  };
  
  // ====== أفضل اللاعبين ======
  const topPlayers = [...players]
    .sort((a, b) => b.points - a.points)
    .slice(0, 10);
  
  const topBluePlayers = players
    .filter(p => p.team === 'blue')
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);
    
  const topRedPlayers = players
    .filter(p => p.team === 'red')
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);
  
  // ====== ترجمات ======
  const tChallenges = {
    title: language === 'ar' ? '🏆 موسم التحديات' : '🏆 Challenge Season',
    description: language === 'ar' ? 'تنافس مع فريقك في موسم التحديات' : 'Compete with your team in the challenge season',
    chooseTeam: language === 'ar' ? 'اختر فريقك' : 'Choose Your Team',
    teamBlue: language === 'ar' ? '🛡️ الفريق الأزرق (دفاع)' : '🛡️ Blue Team (Defense)',
    teamRed: language === 'ar' ? '⚔️ الفريق الأحمر (هجوم)' : '⚔️ Red Team (Attack)',
    timeLeft: language === 'ar' ? 'الوقت المتبقي' : 'Time Left',
    days: language === 'ar' ? 'يوم' : 'Days',
    hours: language === 'ar' ? 'ساعة' : 'Hours',
    minutes: language === 'ar' ? 'دقيقة' : 'Minutes',
    seconds: language === 'ar' ? 'ثانية' : 'Seconds',
    teamPoints: language === 'ar' ? 'نقاط الفريق' : 'Team Points',
    blueTeam: language === 'ar' ? '🛡️ الدفاع' : '🛡️ Defense',
    redTeam: language === 'ar' ? '⚔️ الهجوم' : '⚔️ Attack',
    leaderboard: language === 'ar' ? '🏆 لوحة الشرف' : '🏆 Leaderboard',
    topPlayers: language === 'ar' ? 'أفضل اللاعبين' : 'Top Players',
    tasks: language === 'ar' ? '📋 المهام' : '📋 Tasks',
    individual: language === 'ar' ? 'فردية' : 'Individual',
    team: language === 'ar' ? 'جماعية' : 'Team',
    defense: language === 'ar' ? '🛡️ دفاع' : '🛡️ Defense',
    attack: language === 'ar' ? '⚔️ هجوم' : '⚔️ Attack',
    complete: language === 'ar' ? 'إكمال' : 'Complete',
    completed: language === 'ar' ? '✅ مكتمل' : '✅ Completed',
    points: language === 'ar' ? 'نقاط' : 'Points',
    teamPointsLabel: language === 'ar' ? 'نقاط الفريق' : 'Team Points',
    difficulty: language === 'ar' ? 'الصعوبة' : 'Difficulty',
    details: language === 'ar' ? 'تفاصيل المهمة' : 'Task Details',
    close: language === 'ar' ? 'إغلاق' : 'Close',
    search: language === 'ar' ? '🔍 ابحث عن مهمة...' : '🔍 Search tasks...',
    filter: language === 'ar' ? 'تصفية' : 'Filter',
    all: language === 'ar' ? 'الكل' : 'All',
    noResults: language === 'ar' ? 'لا توجد نتائج' : 'No results found',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول للمشاركة' : 'Please login to participate',
    steps: language === 'ar' ? 'الخطوات' : 'Steps',
    hints: language === 'ar' ? 'تلميحات' : 'Hints',
    showHint: language === 'ar' ? 'عرض التلميح' : 'Show Hint',
    hideHint: language === 'ar' ? 'إخفاء التلميح' : 'Hide Hint',
    topBluePlayers: language === 'ar' ? 'أفضل لاعبي الدفاع' : 'Top Defense Players',
    topRedPlayers: language === 'ar' ? 'أفضل لاعبي الهجوم' : 'Top Attack Players',
  };
  
  // ====== تطبيق الثيم ======
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(prefersDark ? 'dark' : 'light');
      } else if (theme === 'dark') {
        root.classList.add('dark');
      } else if (theme === 'light') {
        root.classList.add('light');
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
  
  // ====== تصفية المهام ======
  const filteredTasks = tasks.filter(task => {
    const matchFilter = filter === "all" || task.category === filter;
    const matchSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        task.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFilter && matchSearch;
  });
  
  // ====== إذا لم يسجل الدخول ======
  if (!user) {
    return (
      <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-red-900/20 animate-gradient-xy"></div>
        <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
          <div className="bg-card/80 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-12 text-center">
            <Target className="w-16 h-16 text-amber-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-amber-400 mb-2">{tChallenges.loginRequired}</h2>
            <Link href="/login" className="inline-block mt-4 px-6 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition">
              {language === 'ar' ? 'تسجيل الدخول' : 'Login'}
            </Link>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      {/* خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-red-900/20 animate-gradient-xy"></div>
      
      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        {/* رأس الصفحة */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <Target className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold">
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
                  <button onClick={() => { setTheme('light'); setIsThemeOpen(false); }} className="w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2"><Sun className="w-4 h-4" /> {tChallenges.light}</button>
                  <button onClick={() => { setTheme('dark'); setIsThemeOpen(false); }} className="w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2"><Moon className="w-4 h-4" /> {tChallenges.dark}</button>
                  <button onClick={() => { setTheme('system'); setIsThemeOpen(false); }} className="w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2"><Laptop className="w-4 h-4" /> {tChallenges.system}</button>
                </div>
              )}
            </div>
            
            {/* زر لوحة الشرف */}
            <button
              onClick={() => setShowLeaderboard(!showLeaderboard)}
              className={`px-3 py-2 rounded-xl text-sm transition flex items-center gap-2 ${
                showLeaderboard ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
              }`}
            >
              <Trophy className="w-4 h-4" />
              {tChallenges.leaderboard}
            </button>
          </div>
        </div>
        
        {/* ════════════════════════════════════ */}
        {/* ✅ اختيار الفريق */}
        {/* ════════════════════════════════════ */}
        {!hasJoined && (
          <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-8 mb-8 text-center">
            <h2 className="text-2xl font-bold mb-4">{tChallenges.chooseTeam}</h2>
            <div className="flex justify-center gap-6 flex-wrap">
              <button onClick={() => joinTeam('blue')} className="px-8 py-6 bg-blue-500/10 hover:bg-blue-500/20 border-2 border-blue-500/30 hover:border-blue-500/60 rounded-2xl transition-all duration-300 min-w-[200px]">
                <div className="text-4xl mb-2">🛡️</div>
                <div className="font-bold text-blue-400">{tChallenges.teamBlue}</div>
                <div className="text-sm text-muted-foreground">{language === 'ar' ? 'مهام الدفاع' : 'Defense Tasks'}</div>
              </button>
              <button onClick={() => joinTeam('red')} className="px-8 py-6 bg-red-500/10 hover:bg-red-500/20 border-2 border-red-500/30 hover:border-red-500/60 rounded-2xl transition-all duration-300 min-w-[200px]">
                <div className="text-4xl mb-2">⚔️</div>
                <div className="font-bold text-red-400">{tChallenges.teamRed}</div>
                <div className="text-sm text-muted-foreground">{language === 'ar' ? 'مهام الهجوم' : 'Attack Tasks'}</div>
              </button>
            </div>
          </div>
        )}
        
        {/* ════════════════════════════════════ */}
        {/* ✅ لوحة المعلومات */}
        {/* ════════════════════════════════════ */}
        {hasJoined && userTeam && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className={`bg-card/80 backdrop-blur-sm border ${getTeamBorder(userTeam)} rounded-2xl p-6 text-center`}>
              <div className={`text-4xl mb-2 ${getTeamColor(userTeam)}`}>{userTeam === 'blue' ? '🛡️' : '⚔️'}</div>
              <div className={`font-bold ${getTeamColor(userTeam)}`}>{getTeamName(userTeam)}</div>
              <div className="text-sm text-muted-foreground">{language === 'ar' ? 'فريقك الحالي' : 'Your Team'}</div>
            </div>
            
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-6 text-center">
              <div className="flex items-center justify-center gap-2 text-amber-400 mb-2"><Clock className="w-5 h-5" /><span className="font-bold">{tChallenges.timeLeft}</span></div>
              <div className="flex justify-center gap-4 text-2xl font-mono">
                <div><span className="text-amber-400">{String(timeRemaining.days).padStart(2, '0')}</span><span className="text-xs text-muted-foreground block">{tChallenges.days}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.hours).padStart(2, '0')}</span><span className="text-xs text-muted-foreground block">{tChallenges.hours}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.minutes).padStart(2, '0')}</span><span className="text-xs text-muted-foreground block">{tChallenges.minutes}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.seconds).padStart(2, '0')}</span><span className="text-xs text-muted-foreground block">{tChallenges.seconds}</span></div>
              </div>
            </div>
            
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-6">
              <div className="text-center mb-2"><span className="font-bold">{tChallenges.teamPoints}</span></div>
              <div className="flex justify-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-400">{teamScores.blue || 0}</div>
                  <div className="text-xs text-muted-foreground">{tChallenges.blueTeam}</div>
                </div>
                <div className="text-2xl text-muted-foreground">vs</div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-400">{teamScores.red || 0}</div>
                  <div className="text-xs text-muted-foreground">{tChallenges.redTeam}</div>
                </div>
              </div>
              <div className="mt-2 text-center text-sm">
                {teamScores.blue > teamScores.red && <span className="text-blue-400">🛡️ {language === 'ar' ? 'الدفاع يتقدم!' : 'Defense is leading!'}</span>}
                {teamScores.red > teamScores.blue && <span className="text-red-400">⚔️ {language === 'ar' ? 'الهجوم يتقدم!' : 'Attack is leading!'}</span>}
                {teamScores.blue === teamScores.red && <span className="text-muted-foreground">⚖️ {language === 'ar' ? 'تعادل!' : 'Tie!'}</span>}
              </div>
            </div>
          </div>
        )}
        
        {/* ════════════════════════════════════ */}
        {/* ✅ لوحة الشرف */}
        {/* ════════════════════════════════════ */}
        {showLeaderboard && (
          <div className="bg-card/80 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-6 mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2"><Trophy className="w-5 h-5 text-amber-400" /> {tChallenges.leaderboard}</h2>
              <button onClick={() => setShowLeaderboard(false)} className="text-muted-foreground hover:text-white transition"><X className="w-5 h-5" /></button>
            </div>
            
            {topPlayers.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{language === 'ar' ? 'لا يوجد لاعبين بعد' : 'No players yet'}</p>
            ) : (
              <>
                <div className="mb-6">
                  <h3 className="font-bold text-amber-400 mb-3">{tChallenges.topPlayers}</h3>
                  <div className="space-y-2">
                    {topPlayers.map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between p-3 bg-secondary/10 rounded-xl">
                        <div className="flex items-center gap-3">
                          <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${index === 0 ? 'bg-amber-500/30 text-amber-400' : index === 1 ? 'bg-gray-400/30 text-gray-400' : index === 2 ? 'bg-amber-700/30 text-amber-600' : 'bg-secondary/20 text-muted-foreground'}`}>{index + 1}</span>
                          <span className="font-medium">{player.username}</span>
                          <span className={`text-xs ${getTeamColor(player.team)}`}>{player.team === 'blue' ? '🛡️' : '⚔️'}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-muted-foreground">{player.tasksCompleted || 0} {language === 'ar' ? 'مهمة' : 'tasks'}</span>
                          <span className="font-bold text-amber-400">{player.points} {tChallenges.points}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-bold text-blue-400 mb-2">{tChallenges.topBluePlayers}</h4>
                    {topBluePlayers.length === 0 ? <p className="text-sm text-muted-foreground">{language === 'ar' ? 'لا يوجد لاعبين' : 'No players'}</p> : topBluePlayers.map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between p-2 bg-blue-500/5 rounded-lg text-sm"><span>#{index + 1} {player.username}</span><span className="text-blue-400">{player.points}</span></div>
                    ))}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-red-400 mb-2">{tChallenges.topRedPlayers}</h4>
                    {topRedPlayers.length === 0 ? <p className="text-sm text-muted-foreground">{language === 'ar' ? 'لا يوجد لاعبين' : 'No players'}</p> : topRedPlayers.map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between p-2 bg-red-500/5 rounded-lg text-sm"><span>#{index + 1} {player.username}</span><span className="text-red-400">{player.points}</span></div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
        
        {/* ════════════════════════════════════ */}
        {/* ✅ البحث والتصفية */}
        {/* ════════════════════════════════════ */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input type="text" placeholder={tChallenges.search} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pr-10 pl-4 py-2.5 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <div className="flex gap-2 flex-wrap">
            {["all", "defense", "attack"].map((cat) => (
              <button key={cat} onClick={() => setFilter(cat)} className={`px-3 py-1.5 rounded-lg text-sm transition ${filter === cat ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'}`}>
                {cat === "all" ? tChallenges.all : cat === "defense" ? tChallenges.defense : tChallenges.attack}
              </button>
            ))}
          </div>
        </div>
        
        {/* ════════════════════════════════════ */}
        {/* ✅ قائمة المهام */}
        {/* ════════════════════════════════════ */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTasks.length === 0 ? (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Target className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-lg">{tChallenges.noResults}</p>
            </div>
          ) : (
            filteredTasks.map((task) => {
              const Icon = typeof task.icon === 'function' ? task.icon : Target;
              const isCompleted = task.completed;
              const isTeam = task.type === 'team';
              const isDefense = task.category === 'defense';
              
              return (
                <div key={task.id} className={`group bg-card/80 backdrop-blur-sm border rounded-2xl p-6 transition-all hover:scale-[1.02] ${isCompleted ? 'border-green-500/30 bg-green-500/5' : isDefense ? 'border-blue-500/30 hover:border-blue-500/50' : 'border-red-500/30 hover:border-red-500/50'}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isCompleted ? 'bg-green-500/20 text-green-400' : isDefense ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {isTeam && <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full flex items-center gap-1"><Users className="w-3 h-3" /> {tChallenges.team}</span>}
                      {!isTeam && <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">{tChallenges.individual}</span>}
                      {isCompleted && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">{tChallenges.completed}</span>}
                    </div>
                  </div>
                  
                  <h3 className="text-lg font-bold text-foreground mb-2">{task.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{task.description}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${isDefense ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                      {isDefense ? tChallenges.defense : tChallenges.attack}
                    </span>
                    <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3" /> {task.points} {tChallenges.points}
                    </span>
                    {task.teamPoints && (
                      <span className="text-xs bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Users className="w-3 h-3" /> +{task.teamPoints}
                      </span>
                    )}
                  </div>
                  
                  <button onClick={() => { if (isCompleted) { setSelectedTask(task); setShowTaskDetails(true); } else { completeTask(task.id); } }} disabled={isCompleted} className={`w-full py-2.5 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 ${isCompleted ? 'bg-green-500/20 text-green-400 cursor-default' : isDefense ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30' : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'}`}>
                    {isCompleted ? <><CheckCircle className="w-4 h-4" /> {tChallenges.completed}</> : <><Check className="w-4 h-4" /> {tChallenges.complete}</>}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
      
      {/* ════════════════════════════════════ */}
      {/* ✅ نافذة تفاصيل المهمة */}
      {/* ════════════════════════════════════ */}
      {showTaskDetails && selectedTask && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2"><Target className="w-6 h-6 text-primary" /> {tChallenges.details}</h2>
              <button onClick={() => { setShowTaskDetails(false); setSelectedTask(null); setShowHint(false); }} className="text-muted-foreground hover:text-white transition"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${selectedTask.category === 'defense' ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                  {typeof selectedTask.icon === 'function' ? <selectedTask.icon className="w-6 h-6" /> : <Target className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{selectedTask.title}</h3>
                  <p className="text-sm text-muted-foreground">{selectedTask.description}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.difficulty}</p>
                  <p className="font-bold">{'⭐'.repeat(selectedTask.difficulty || 2)}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.points}</p>
                  <p className="font-bold">{selectedTask.points}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.teamPointsLabel}</p>
                  <p className="font-bold text-purple-400">+{selectedTask.teamPoints}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'النوع' : 'Type'}</p>
                  <p className="font-bold">{selectedTask.type === 'team' ? tChallenges.team : tChallenges.individual}</p>
                </div>
              </div>
              
              {/* الخطوات */}
              {selectedTask.steps && selectedTask.steps.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-muted-foreground mb-2">{tChallenges.steps}</p>
                  <ul className="space-y-2">
                    {selectedTask.steps.map((step: string, index: number) => (
                      <li key={index} className="text-sm flex items-start gap-2 p-2 bg-secondary/10 rounded-lg">
                        <span className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">{index + 1}</span>
                        {step}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* التلميحات */}
              {selectedTask.hints && selectedTask.hints.length > 0 && (
                <div>
                  <button onClick={() => setShowHint(!showHint)} className="text-sm text-primary hover:text-primary/80 transition flex items-center gap-2">
                    {showHint ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    {showHint ? tChallenges.hideHint : tChallenges.showHint}
                  </button>
                  {showHint && (
                    <ul className="mt-2 space-y-1">
                      {selectedTask.hints.map((hint: string, index: number) => (
                        <li key={index} className="text-sm text-muted-foreground flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded-lg p-2">
                          <span className="text-amber-400">💡</span> {hint}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              
              <div className="flex gap-3 pt-4 border-t border-border">
                <button onClick={() => { setShowTaskDetails(false); setSelectedTask(null); setShowHint(false); }} className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition">{tChallenges.close}</button>
                {!selectedTask.completed && (
                  <button onClick={() => { completeTask(selectedTask.id); setShowTaskDetails(false); setSelectedTask(null); }} className="flex-1 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition">{tChallenges.complete}</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes gradient-xy { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        .animate-gradient-xy { background-size: 400% 400%; animation: gradient-xy 15s ease infinite; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </div>
  );
}