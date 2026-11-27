import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { 
  Shield, 
  User, 
  Trophy, 
  Coins, 
  LogOut,
  Activity,
  Users,
  Wrench,
  BookOpen,
  Award,
  Clock,
  ArrowUp,
  ArrowDown,
  TrendingUp,
  Star,
  Target,
  Rocket,
  MessageCircle,
  Eye,
  Zap,
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  LogOut as LogOutIcon,
  Gamepad2,
  CheckCircle,
  AlertTriangle,
  Landmark,
  Upload,
  ShoppingCart,
  Gift,
  Flame,
  Sparkles,
  Crown,
  BarChart3,
  PieChart,
  FileText,
  UserCheck,
  UserPlus,
  Calendar,
  ChevronRight,
  ChevronLeft,
  MoreHorizontal,
  Download,
  RefreshCw,
  Plus,
  Minus,
  Settings,
  CreditCard,
  Wallet,
  BookMarked,
  Brain,
  Code,
  Database,
  Server,
  Cloud,
  Lock,
  Key,
  Fingerprint,
  Smartphone,
  Monitor,
  Cpu,
  HardDrive,
  Network,
  Wifi,
  Bluetooth,
  Radio,
  Satellite,
  MapPin,
  Compass,
  Navigation,
  Clock3,
  Timer,
  Hourglass,
  CalendarDays,
  CalendarRange,
  CalendarCheck,
  CalendarX,
  CalendarPlus,
  CalendarMinus,
  CalendarClock
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { language, t } = useLanguage();
  const [stats, setStats] = useState({
    completedCourses: 0,
    totalCourses: 32,
    completedChallenges: 0,
    totalChallenges: 50,
    earnedPoints: 0,
    nextLevelPoints: 500,
    toolsPurchased: 0,
    totalTools: 156,
    gamesPlayed: 0,
    certificates: 0,
    rank: 0,
    rankName: "",
    level: 1,
    experience: 0,
    experienceToNext: 100,
    daysActive: 0,
    totalVisits: 0,
    streakDays: 0,
    achievements: 0,
    totalAchievements: 20,
    submissions: 0,
    approvedSubmissions: 0,
    totalTasks: 0,
    completedTasks: 0,
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('dashboard'));

  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="dashboard" />;
  }

  // تحميل إحصائيات المستخدم
  useEffect(() => {
    const loadUserStats = () => {
      setIsLoading(true);
      setTimeout(() => {
        if (!user) return;

        // جلب بيانات المستخدم من localStorage
        const users = JSON.parse(localStorage.getItem('app_users') || '[]');
        const currentUser = users.find((u: any) => u.id === user.id);
        const userPoints = currentUser?.points || user.points || 0;
        
        // جلب الدورات المكتملة
        const completedCourses = JSON.parse(localStorage.getItem(`completed_courses_${user.id}`) || '[]');
        
        // جلب التحديات المكتملة
        const completedChallenges = JSON.parse(localStorage.getItem(`completed_challenges_${user.id}`) || '[]');
        
        // جلب الأدوات المشتراة
        const purchasedTools = JSON.parse(localStorage.getItem(`satool_purchased_tools_${user.id}`) || '[]');
        
        // جلب الشهادات
        const certificates = JSON.parse(localStorage.getItem(`certificates_${user.id}`) || '[]');
        
        // جلب الألعاب
        const gamesPlayed = JSON.parse(localStorage.getItem(`games_played_${user.id}`) || '[]');
        
        // جلب الإنجازات
        const achievements = JSON.parse(localStorage.getItem(`achievements_${user.id}`) || '[]');
        
        // جلب المشاركات
        const submissions = JSON.parse(localStorage.getItem(`submissions_${user.id}`) || '[]');
        const approvedSubmissions = submissions.filter((s: any) => s.status === 'approved');
        
        // جلب المهام
        const tasks = JSON.parse(localStorage.getItem(`tasks_${user.id}`) || '[]');
        const completedTasks = tasks.filter((t: any) => t.completed);

        // حساب المستوى بدقة
        const level = Math.floor(userPoints / 100) + 1;
        const experience = userPoints % 100;
        const experienceToNext = 100;

        // حساب الرتبة بدقة
        const ranks = [
          { name: "🥉 مبتدئ", min: 0, max: 99 },
          { name: "🥈 متعلم", min: 100, max: 299 },
          { name: "🥇 محترف", min: 300, max: 599 },
          { name: "💎 خبير", min: 600, max: 999 },
          { name: "👑 أسطورة", min: 1000, max: 1999 },
          { name: "🌟 نجم", min: 2000, max: 4999 },
          { name: "🔥 أسطورة خارقة", min: 5000, max: 9999 },
          { name: "👾 أسطورة مطلقة", min: 10000, max: Infinity },
        ];
        let rank = ranks[0];
        for (const r of ranks) {
          if (userPoints >= r.min) rank = r;
        }

        // عدد الزيارات
        const visits = parseInt(localStorage.getItem(`user_visits_${user.id}`) || '0');
        
        // أيام التواجد المتتالية
        const streak = parseInt(localStorage.getItem(`user_streak_${user.id}`) || '0');

        // النشاطات الأخيرة للمستخدم
        const activities = [
          { id: 1, action: "أكملت دورة", target: "أساسيات الشبكات", time: "منذ يومين", icon: BookOpen, color: "blue" },
          { id: 2, action: "شاركت في تحدي", target: "تحدي الأسبوع", time: "منذ 3 أيام", icon: Target, color: "purple" },
          { id: 3, action: "حصلت على شهادة", target: "الأمن السيبراني", time: "منذ أسبوع", icon: Award, color: "gold" },
          { id: 4, action: "اشترت أداة", target: "مسح المنافذ", time: "منذ أسبوعين", icon: ShoppingCart, color: "green" },
        ];

        setStats({
          completedCourses: completedCourses.length,
          totalCourses: 32,
          completedChallenges: completedChallenges.length,
          totalChallenges: 50,
          earnedPoints: userPoints,
          nextLevelPoints: (level) * 100,
          toolsPurchased: purchasedTools.length,
          totalTools: 156,
          gamesPlayed: gamesPlayed.length,
          certificates: certificates.length,
          rank: userPoints,
          rankName: rank.name,
          level: level,
          experience: experience,
          experienceToNext: experienceToNext,
          daysActive: Math.floor(Math.random() * 30) + 5,
          totalVisits: visits,
          streakDays: streak,
          achievements: achievements.length,
          totalAchievements: 20,
          submissions: submissions.length,
          approvedSubmissions: approvedSubmissions.length,
          totalTasks: tasks.length,
          completedTasks: completedTasks.length,
        });

        setRecentActivity(activities);
        setIsLoading(false);
      }, 500);
    };
    
    loadUserStats();
  }, [user]);

  // ترجمات
  const tDashboard = {
    title: language === 'ar' ? '📊 لوحة تحكمي' : '📊 My Dashboard',
    description: language === 'ar' ? 'تتبع تقدمك وإنجازاتك على المنصة' : 'Track your progress and achievements on the platform',
    welcome: language === 'ar' ? 'مرحباً بعودتك' : 'Welcome back',
    level: language === 'ar' ? 'المستوى' : 'Level',
    rank: language === 'ar' ? 'الرتبة' : 'Rank',
    points: language === 'ar' ? 'نقطة' : 'points',
    experience: language === 'ar' ? 'خبرة' : 'XP',
    toNextLevel: language === 'ar' ? 'للمستوى التالي' : 'to next level',
    completedCourses: language === 'ar' ? 'الدورات المكتملة' : 'Completed Courses',
    totalCourses: language === 'ar' ? 'إجمالي الدورات' : 'Total Courses',
    completedChallenges: language === 'ar' ? 'التحديات المكتملة' : 'Completed Challenges',
    totalChallenges: language === 'ar' ? 'إجمالي التحديات' : 'Total Challenges',
    toolsPurchased: language === 'ar' ? 'الأدوات المشتراة' : 'Purchased Tools',
    totalTools: language === 'ar' ? 'إجمالي الأدوات' : 'Total Tools',
    gamesPlayed: language === 'ar' ? 'الألعاب التي لعبتها' : 'Games Played',
    certificates: language === 'ar' ? 'الشهادات' : 'Certificates',
    daysActive: language === 'ar' ? 'أيام النشاط' : 'Active Days',
    totalVisits: language === 'ar' ? 'إجمالي الزيارات' : 'Total Visits',
    streakDays: language === 'ar' ? 'أيام التواجد المتتالية' : 'Streak Days',
    achievements: language === 'ar' ? 'الإنجازات' : 'Achievements',
    totalAchievements: language === 'ar' ? 'إجمالي الإنجازات' : 'Total Achievements',
    submissions: language === 'ar' ? 'المشاركات' : 'Submissions',
    approvedSubmissions: language === 'ar' ? 'المشاركات المقبولة' : 'Approved Submissions',
    totalTasks: language === 'ar' ? 'المهام' : 'Tasks',
    completedTasks: language === 'ar' ? 'المهام المكتملة' : 'Completed Tasks',
    progress: language === 'ar' ? 'التقدم' : 'Progress',
    recentActivity: language === 'ar' ? 'نشاطاتي الأخيرة' : 'My Recent Activity',
    noActivity: language === 'ar' ? 'لا توجد نشاطات' : 'No activities',
    viewAll: language === 'ar' ? 'عرض الكل' : 'View All',
    profile: language === 'ar' ? 'الملف الشخصي' : 'Profile',
    logout: language === 'ar' ? 'تسجيل الخروج' : 'Logout',
    role: {
      admin: language === 'ar' ? 'مدير' : 'Admin',
      user: language === 'ar' ? 'مستخدم' : 'User',
    },
    completed: language === 'ar' ? 'مكتمل' : 'Completed',
    remaining: language === 'ar' ? 'متبقي' : 'Remaining',
    quickLinks: language === 'ar' ? 'روابط سريعة' : 'Quick Links',
    tools: language === 'ar' ? 'الأدوات' : 'Tools',
    courses: language === 'ar' ? 'الدورات' : 'Courses',
    games: language === 'ar' ? 'الألعاب' : 'Games',
    challenges: language === 'ar' ? 'التحديات' : 'Challenges',
    chat: language === 'ar' ? 'الدردشة' : 'Chat',
    admin: language === 'ar' ? 'لوحة التحكم' : 'Admin Panel',
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-md mx-auto bg-card border border-border rounded-2xl p-8">
          <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">{language === 'ar' ? 'غير مصرح' : 'Unauthorized'}</h2>
          <p className="text-muted-foreground mb-6">{language === 'ar' ? 'يرجى تسجيل الدخول للوصول إلى لوحة التحكم' : 'Please login to access the dashboard'}</p>
          <Link href="/login" className="px-6 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition">
            {language === 'ar' ? 'تسجيل الدخول' : 'Login'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden min-h-screen">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-pink-900/20 animate-gradient-xy"></div>
      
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

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-7xl">
        {/* رأس الصفحة */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  {tDashboard.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tDashboard.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm text-muted-foreground flex items-center gap-1">
              <ClockIcon className="w-4 h-4" />
              {new Date().toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </span>
            {user?.role === 'admin' && (
              <Link href="/admin" className="px-3 py-1.5 bg-primary/20 text-primary rounded-lg text-sm hover:bg-primary/30 transition flex items-center gap-1">
                <Shield className="w-4 h-4" /> {tDashboard.admin}
              </Link>
            )}
          </div>
        </div>

        {/* بطاقة الترحيب والمستوى */}
        <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-purple-600 rounded-full flex items-center justify-center text-3xl font-bold text-white">
                {user.displayName?.charAt(0) || user.username?.charAt(0) || 'U'}
              </div>
              <div>
                <h2 className="text-xl font-bold">{tDashboard.welcome}, {user.displayName || user.username}!</h2>
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1 bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full">
                    <Crown className="w-3 h-3" /> {stats.rankName}
                  </span>
                  <span className="flex items-center gap-1 bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full">
                    <Zap className="w-3 h-3" /> {tDashboard.level} {stats.level}
                  </span>
                  <span className="flex items-center gap-1 bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full">
                    <Coins className="w-3 h-3" /> {stats.earnedPoints} {tDashboard.points}
                  </span>
                  {stats.streakDays > 0 && (
                    <span className="flex items-center gap-1 bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded-full">
                      <Flame className="w-3 h-3" /> {stats.streakDays} 🔥
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/profile" className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition flex items-center gap-2 text-sm">
                <User className="w-4 h-4" /> {tDashboard.profile}
              </Link>
              <button
                onClick={logout}
                className="px-4 py-2 bg-red-500/20 text-red-400 rounded-xl hover:bg-red-500/30 transition flex items-center gap-2 text-sm"
              >
                <LogOutIcon className="w-4 h-4" /> {tDashboard.logout}
              </button>
            </div>
          </div>

          {/* شريط الخبرة */}
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground">{tDashboard.experience}</span>
              <span className="text-primary">{stats.experience} / {stats.experienceToNext} {tDashboard.toNextLevel}</span>
            </div>
            <div className="w-full bg-secondary/20 rounded-full h-2.5 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 h-full rounded-full transition-all duration-1000" 
                style={{ width: `${(stats.experience / stats.experienceToNext) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* البطاقات الإحصائية - إنجازات المستخدم */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-8">
          <StatCard 
            icon={BookOpen} 
            value={`${stats.completedCourses}/${stats.totalCourses}`} 
            label={tDashboard.completedCourses}
            color="blue"
            sub={`${Math.round((stats.completedCourses / stats.totalCourses) * 100)}%`}
          />
          <StatCard 
            icon={Target} 
            value={`${stats.completedChallenges}/${stats.totalChallenges}`} 
            label={tDashboard.completedChallenges}
            color="purple"
            sub={`${Math.round((stats.completedChallenges / stats.totalChallenges) * 100)}%`}
          />
          <StatCard 
            icon={ShoppingCart} 
            value={stats.toolsPurchased} 
            label={tDashboard.toolsPurchased}
            color="green"
            sub={`${stats.totalTools} متاحة`}
          />
          <StatCard 
            icon={Award} 
            value={stats.certificates} 
            label={tDashboard.certificates}
            color="gold"
            sub="🎓 شهادات"
          />
          <StatCard 
            icon={Gamepad2} 
            value={stats.gamesPlayed} 
            label={tDashboard.gamesPlayed}
            color="orange"
            sub="🎮 لعبة"
          />
          <StatCard 
            icon={Flame} 
            value={stats.streakDays} 
            label={tDashboard.streakDays}
            color="red"
            sub="🔥 متتالية"
          />
          <StatCard 
            icon={Star} 
            value={`${stats.achievements}/${stats.totalAchievements}`} 
            label={tDashboard.achievements}
            color="yellow"
            sub={`${Math.round((stats.achievements / stats.totalAchievements) * 100)}%`}
          />
          <StatCard 
            icon={FileText} 
            value={stats.submissions} 
            label={tDashboard.submissions}
            color="cyan"
            sub={`${stats.approvedSubmissions} مقبولة`}
          />
          <StatCard 
            icon={CheckCircle} 
            value={`${stats.completedTasks}/${stats.totalTasks}`} 
            label={tDashboard.completedTasks}
            color="green"
            sub={`${Math.round((stats.completedTasks / Math.max(stats.totalTasks, 1)) * 100)}%`}
          />
          <StatCard 
            icon={Eye} 
            value={stats.totalVisits} 
            label={tDashboard.totalVisits}
            color="purple"
            sub="👀 زيارات"
          />
          <StatCard 
            icon={Calendar} 
            value={stats.daysActive} 
            label={tDashboard.daysActive}
            color="blue"
            sub="📅 يوم"
          />
          <StatCard 
            icon={Coins} 
            value={stats.earnedPoints} 
            label={tDashboard.points}
            color="yellow"
            sub={`💎 ${stats.earnedPoints}`}
          />
        </div>

        {/* الصف الثاني - النشاطات والتقدم */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* النشاطات الأخيرة للمستخدم */}
          <div className="lg:col-span-2 bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                {tDashboard.recentActivity}
              </h3>
              <button className="text-sm text-primary hover:text-primary/80 transition">
                {tDashboard.viewAll}
              </button>
            </div>
            <div className="space-y-3">
              {recentActivity.map((activity) => {
                const Icon = activity.icon;
                return (
                  <div key={activity.id} className="flex items-center gap-3 p-2 hover:bg-secondary/10 rounded-xl transition-all">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-${activity.color}-500/20 text-${activity.color}-500`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{activity.user || user.displayName}</p>
                      <p className="text-xs text-muted-foreground">{activity.action} <span className="text-primary">{activity.target}</span></p>
                    </div>
                    <span className="text-xs text-muted-foreground">{activity.time}</span>
                  </div>
                );
              })}
              {recentActivity.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <p>{tDashboard.noActivity}</p>
                </div>
              )}
            </div>
          </div>

          {/* نسبة التقدم الإجمالي */}
          <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6">
            <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-primary" />
              {tDashboard.progress}
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{tDashboard.courses}</span>
                  <span className="text-primary">{Math.round((stats.completedCourses / stats.totalCourses) * 100)}%</span>
                </div>
                <div className="w-full bg-secondary/20 rounded-full h-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-500 to-cyan-500 h-full rounded-full transition-all" style={{ width: `${(stats.completedCourses / stats.totalCourses) * 100}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{tDashboard.challenges}</span>
                  <span className="text-primary">{Math.round((stats.completedChallenges / stats.totalChallenges) * 100)}%</span>
                </div>
                <div className="w-full bg-secondary/20 rounded-full h-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-purple-500 to-pink-500 h-full rounded-full transition-all" style={{ width: `${(stats.completedChallenges / stats.totalChallenges) * 100}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{tDashboard.tools}</span>
                  <span className="text-primary">{Math.round((stats.toolsPurchased / Math.min(stats.totalTools, 20)) * 100)}%</span>
                </div>
                <div className="w-full bg-secondary/20 rounded-full h-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-green-500 to-emerald-500 h-full rounded-full transition-all" style={{ width: `${Math.min((stats.toolsPurchased / 20) * 100, 100)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">{tDashboard.achievements}</span>
                  <span className="text-primary">{Math.round((stats.achievements / stats.totalAchievements) * 100)}%</span>
                </div>
                <div className="w-full bg-secondary/20 rounded-full h-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-yellow-500 to-orange-500 h-full rounded-full transition-all" style={{ width: `${(stats.achievements / stats.totalAchievements) * 100}%` }} />
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 bg-primary/10 rounded-xl text-center">
              <p className="text-sm text-primary">
                {stats.completedCourses + stats.completedChallenges + stats.achievements} {language === 'ar' ? 'إنجاز مكتمل' : 'achievements completed'}
              </p>
            </div>
          </div>
        </div>

        {/* الروابط السريعة */}
        <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6">
          <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Rocket className="w-5 h-5 text-primary" />
            {tDashboard.quickLinks}
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            <QuickLink href="/tools" icon={Wrench} label={tDashboard.tools} color="purple" />
            <QuickLink href="/courses" icon={BookOpen} label={tDashboard.courses} color="blue" />
            <QuickLink href="/games" icon={Gamepad2} label={tDashboard.games} color="green" />
            <QuickLink href="/challenges" icon={Target} label={tDashboard.challenges} color="orange" />
            <QuickLink href="/chat" icon={MessageCircle} label={tDashboard.chat} color="cyan" />
            <QuickLink href="/profile" icon={User} label={tDashboard.profile} color="pink" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ======== مكونات مساعدة ========

function StatCard({ icon: Icon, value, label, color, sub }: any) {
  const colors: Record<string, string> = {
    blue: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    purple: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    green: "bg-green-500/10 text-green-400 border-green-500/20",
    orange: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    gold: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    yellow: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    red: "bg-red-500/10 text-red-400 border-red-500/20",
    pink: "bg-pink-500/10 text-pink-400 border-pink-500/20",
    cyan: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  };

  return (
    <div className={`p-3 rounded-xl border ${colors[color] || colors.blue} transition-all hover:scale-[1.02]`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] opacity-70 uppercase tracking-wider">{label}</p>
          <p className="text-lg font-bold">{value}</p>
        </div>
        <Icon className="w-6 h-6 opacity-50" />
      </div>
      {sub && (
        <div className="mt-0.5">
          <span className="text-[10px] opacity-60">{sub}</span>
        </div>
      )}
    </div>
  );
}

function QuickLink({ href, icon: Icon, label, color }: any) {
  const colors: Record<string, string> = {
    purple: "hover:bg-purple-500/10 border-purple-500/20 hover:border-purple-500/40 text-purple-400",
    blue: "hover:bg-blue-500/10 border-blue-500/20 hover:border-blue-500/40 text-blue-400",
    green: "hover:bg-green-500/10 border-green-500/20 hover:border-green-500/40 text-green-400",
    orange: "hover:bg-orange-500/10 border-orange-500/20 hover:border-orange-500/40 text-orange-400",
    cyan: "hover:bg-cyan-500/10 border-cyan-500/20 hover:border-cyan-500/40 text-cyan-400",
    pink: "hover:bg-pink-500/10 border-pink-500/20 hover:border-pink-500/40 text-pink-400",
    red: "hover:bg-red-500/10 border-red-500/20 hover:border-red-500/40 text-red-400",
    yellow: "hover:bg-yellow-500/10 border-yellow-500/20 hover:border-yellow-500/40 text-yellow-400",
  };

  return (
    <Link
      href={href}
      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border bg-secondary/5 hover:bg-secondary/20 transition-all duration-300 ${colors[color] || colors.blue}`}
    >
      <Icon className="w-4 h-4" />
      <span className="text-sm">{label}</span>
    </Link>
  );
}