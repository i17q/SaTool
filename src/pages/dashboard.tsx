import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  Award, 
  BookOpen, 
  Wrench, 
  Bot, 
  TrendingUp,
  Star,
  Calendar,
  BadgeCheck,
  Flame,
  Target,
  Rocket,
  CheckCircle,
  Clock,
  Lock,
  Users,
  Zap,
  Medal,
  Gift,
  Sparkles,
  BarChart3,
  LayoutDashboard,
  ArrowLeft,
  User,
  Edit2,
  Save,
  X,
  Camera,
  MapPin,
  Mail,
  Calendar as CalendarIcon,
  UserCheck,
  UserPlus,
  Settings,
  LogOut,
  Globe,
  Sun,
  Moon,
  Laptop,
  ChevronDown
} from "lucide-react";
import { useState, useEffect, useRef } from "react";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { language, t, setLanguage } = useLanguage();
  const [, setLocation] = useLocation();
  const [isEditing, setIsEditing] = useState(false);
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('dashboard_theme') as "light" | "dark" | "system") || "dark";
  });
  const [profileData, setProfileData] = useState({
    displayName: "",
    username: "",
    bio: "",
    location: "",
    avatar: "",
    email: "",
    joinedDate: "",
    website: "",
    github: "",
    twitter: ""
  });
  const [tempData, setTempData] = useState(profileData);
  const [stats, setStats] = useState({
    points: 0,
    level: 1,
    badges: 0,
    coursesCompleted: 0,
    toolsUsed: 0,
    streak: 0,
    challengesCompleted: 0,
    rank: "مبتدئ"
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ====== تطبيق الثيم ======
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
      localStorage.setItem('dashboard_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // ====== تحميل بيانات المستخدم ======
  useEffect(() => {
    if (user) {
      const savedProfile = localStorage.getItem(`user_profile_${user.id}`);
      if (savedProfile) {
        try {
          const parsed = JSON.parse(savedProfile);
          setProfileData(parsed);
          setTempData(parsed);
        } catch (e) {
          console.error("Error parsing profile:", e);
          setDefaultProfile();
        }
      } else {
        setDefaultProfile();
      }
      loadStats();
    }
  }, [user]);

  const setDefaultProfile = () => {
    if (!user) return;
    const defaultProfile = {
      displayName: user.displayName || user.username,
      username: user.username,
      bio: language === 'ar' ? "مرحباً! أنا جديد في SaTool 🚀" : "Hello! I'm new to SaTool 🚀",
      location: "",
      avatar: "",
      email: user.email || "",
      joinedDate: new Date().toISOString().split('T')[0],
      website: "",
      github: "",
      twitter: ""
    };
    setProfileData(defaultProfile);
    setTempData(defaultProfile);
    localStorage.setItem(`user_profile_${user.id}`, JSON.stringify(defaultProfile));
  };

  const loadStats = () => {
    if (!user) return;
    const userId = user.id;
    
    try {
      const points = parseInt(localStorage.getItem(`user_points_${userId}`) || "0");
      const completedChallenges = JSON.parse(localStorage.getItem(`completed_challenges_${userId}`) || "[]");
      const completedCourses = JSON.parse(localStorage.getItem(`completed_courses_${userId}`) || "[]");
      const usedTools = JSON.parse(localStorage.getItem(`used_tools_${userId}`) || "[]");
      const streak = parseInt(localStorage.getItem(`streak_${userId}`) || "0");

      const level = Math.floor(points / 100) + 1;
      let rank = language === 'ar' ? "مبتدئ" : "Beginner";
      if (points >= 10000) rank = language === 'ar' ? "أسطوري" : "Legendary";
      else if (points >= 5000) rank = language === 'ar' ? "خبير" : "Expert";
      else if (points >= 2000) rank = language === 'ar' ? "متقدم" : "Advanced";
      else if (points >= 500) rank = language === 'ar' ? "متوسط" : "Intermediate";

      let badges = 0;
      if (completedCourses.length > 0) badges++;
      if (usedTools.length >= 5) badges++;
      if (completedChallenges.length >= 3) badges++;
      if (points >= 500) badges++;
      if (points >= 1000) badges++;
      if (streak >= 30) badges++;

      setStats({
        points,
        level,
        badges,
        coursesCompleted: completedCourses.length,
        toolsUsed: usedTools.length,
        streak,
        challengesCompleted: completedChallenges.length,
        rank
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const handleEdit = () => {
    setTempData(profileData);
    setIsEditing(true);
  };

  const handleSave = () => {
    if (!user) return;
    
    if (tempData.username !== profileData.username) {
      const users = JSON.parse(localStorage.getItem('app_users') || '[]');
      const exists = users.some((u: any) => 
        u.username.toLowerCase() === tempData.username.toLowerCase() && 
        u.id !== user.id
      );
      if (exists) {
        alert(language === 'ar' ? '❌ اسم المستخدم مستخدم بالفعل' : '❌ Username already taken');
        return;
      }
    }

    setProfileData(tempData);
    localStorage.setItem(`user_profile_${user.id}`, JSON.stringify(tempData));
    setIsEditing(false);

    const users = JSON.parse(localStorage.getItem('app_users') || '[]');
    const userIndex = users.findIndex((u: any) => u.id === user.id);
    if (userIndex !== -1) {
      users[userIndex].username = tempData.username;
      users[userIndex].displayName = tempData.displayName;
      users[userIndex].email = tempData.email;
      localStorage.setItem('app_users', JSON.stringify(users));
    }

    alert(language === 'ar' ? '✅ تم تحديث الملف الشخصي بنجاح!' : '✅ Profile updated successfully!');
    loadStats();
  };

  const handleCancel = () => {
    setTempData(profileData);
    setIsEditing(false);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempData({ ...tempData, avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  // ====== الترجمات ======
  const tDashboard = {
    title: language === 'ar' ? 'Dashboard' : 'Dashboard',
    welcome: language === 'ar' ? 'مرحباً' : 'Welcome',
    yourProgress: language === 'ar' ? 'إليك ملخص تقدمك وإنجازاتك' : 'Here\'s your progress and achievements summary',
    rank: language === 'ar' ? 'رتبتك' : 'Your Rank',
    level: language === 'ar' ? 'المستوى' : 'Level',
    points: language === 'ar' ? 'النقاط' : 'Points',
    levelShort: language === 'ar' ? 'المستوى' : 'Level',
    badges: language === 'ar' ? 'الشارات' : 'Badges',
    coursesCompleted: language === 'ar' ? 'دورات مكتملة' : 'Courses Completed',
    toolsUsed: language === 'ar' ? 'أدوات مستخدمة' : 'Tools Used',
    streak: language === 'ar' ? 'أيام متتالية' : 'Day Streak',
    challengesCompleted: language === 'ar' ? 'تحديات مكتملة' : 'Challenges Completed',
    profile: language === 'ar' ? 'الملف الشخصي' : 'Profile',
    logout: language === 'ar' ? 'تسجيل الخروج' : 'Logout',
    languageLabel: language === 'ar' ? 'اللغة' : 'Language',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    arabic: language === 'ar' ? '🇸🇦 العربية' : '🇸🇦 Arabic',
    english: language === 'ar' ? '🇬🇧 الإنجليزية' : '🇬🇧 English',
    displayName: language === 'ar' ? 'الاسم المعروض' : 'Display Name',
    username: language === 'ar' ? 'اسم المستخدم' : 'Username',
    email: language === 'ar' ? 'البريد الإلكتروني' : 'Email',
    bioLabel: language === 'ar' ? 'نبذة عنك' : 'Bio',
    locationLabel: language === 'ar' ? 'الموقع (اختياري)' : 'Location (Optional)',
    websiteLabel: language === 'ar' ? 'الموقع الإلكتروني' : 'Website',
    githubLabel: language === 'ar' ? 'GitHub' : 'GitHub',
    joinedDate: language === 'ar' ? 'انضم في' : 'Joined on',
    badgeLabel: language === 'ar' ? 'شارة' : 'Badge',
    save: language === 'ar' ? 'حفظ' : 'Save',
    cancel: language === 'ar' ? 'إلغاء' : 'Cancel',
    editProfile: language === 'ar' ? 'تعديل الملف الشخصي' : 'Edit Profile',
    rankBeginner: language === 'ar' ? 'مبتدئ' : 'Beginner',
    rankIntermediate: language === 'ar' ? 'متوسط' : 'Intermediate',
    rankAdvanced: language === 'ar' ? 'متقدم' : 'Advanced',
    rankExpert: language === 'ar' ? 'خبير' : 'Expert',
    rankLegendary: language === 'ar' ? 'أسطوري' : 'Legendary',
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center py-12">
          <p className="text-muted-foreground">{language === 'ar' ? 'يرجى تسجيل الدخول أولاً' : 'Please login first'}</p>
          <Link href="/login" className="text-primary hover:underline">{language === 'ar' ? 'تسجيل الدخول' : 'Login'}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <LayoutDashboard className="w-8 h-8 text-primary" />
            {tDashboard.title}
          </h1>
          <p className="text-muted-foreground">
            {tDashboard.welcome} {profileData.displayName}! 👋 {tDashboard.yourProgress}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* زر اللغة */}
          <div className="relative">
            <button
              onClick={() => setIsLanguageOpen(!isLanguageOpen)}
              className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
            >
              <Globe className="w-4 h-4" />
              {language === 'ar' ? '🇸🇦 عربي' : '🇬🇧 English'}
              <ChevronDown className="w-3 h-3" />
            </button>
            {isLanguageOpen && (
              <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                <button
                  onClick={() => { setLanguage('ar'); setIsLanguageOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${language === 'ar' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  🇸🇦 العربية
                </button>
                <button
                  onClick={() => { setLanguage('en'); setIsLanguageOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${language === 'en' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  🇬🇧 English
                </button>
              </div>
            )}
          </div>

          {/* زر الثيم */}
          <div className="relative">
            <button
              onClick={() => setIsThemeOpen(!isThemeOpen)}
              className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
            >
              {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
              {theme === 'dark' ? tDashboard.dark : theme === 'light' ? tDashboard.light : tDashboard.system}
              <ChevronDown className="w-3 h-3" />
            </button>
            {isThemeOpen && (
              <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                <button
                  onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  <Sun className="w-4 h-4" /> {tDashboard.light}
                </button>
                <button
                  onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  <Moon className="w-4 h-4" /> {tDashboard.dark}
                </button>
                <button
                  onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  <Laptop className="w-4 h-4" /> {tDashboard.system}
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setLocation('/profile')}
            className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
          >
            <User className="w-4 h-4" />
            {tDashboard.profile}
          </button>

          <button
            onClick={logout}
            className="px-4 py-2 bg-red-500/20 text-red-400 rounded-xl text-sm hover:bg-red-500/30 transition flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            {tDashboard.logout}
          </button>
        </div>
      </div>

      {/* الملف الشخصي */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-8">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          {/* الصورة */}
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center text-3xl overflow-hidden border-2 border-primary/30">
              {profileData.avatar ? (
                <img src={profileData.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl">{profileData.displayName?.[0]?.toUpperCase() || "👤"}</span>
              )}
            </div>
            {isEditing && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-1.5 bg-primary rounded-full hover:bg-primary/90 transition"
              >
                <Camera className="w-3 h-3" />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </button>
            )}
          </div>

          {/* المعلومات */}
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-muted-foreground">{tDashboard.displayName}</label>
                    <input
                      type="text"
                      value={tempData.displayName}
                      onChange={(e) => setTempData({ ...tempData, displayName: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">{tDashboard.username}</label>
                    <input
                      type="text"
                      value={tempData.username}
                      onChange={(e) => setTempData({ ...tempData, username: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">{tDashboard.email}</label>
                    <input
                      type="email"
                      value={tempData.email}
                      onChange={(e) => setTempData({ ...tempData, email: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">{tDashboard.locationLabel}</label>
                    <input
                      type="text"
                      value={tempData.location}
                      onChange={(e) => setTempData({ ...tempData, location: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                      placeholder={language === 'ar' ? 'مدينتك، دولتك...' : 'Your city, country...'}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">{tDashboard.bioLabel}</label>
                  <textarea
                    value={tempData.bio}
                    onChange={(e) => setTempData({ ...tempData, bio: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary resize-none"
                    placeholder={language === 'ar' ? 'اكتب نبذة عنك...' : 'Write a bio...'}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-muted-foreground">{tDashboard.websiteLabel}</label>
                    <input
                      type="text"
                      value={tempData.website}
                      onChange={(e) => setTempData({ ...tempData, website: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                      placeholder="https://example.com"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">{tDashboard.githubLabel}</label>
                    <input
                      type="text"
                      value={tempData.github}
                      onChange={(e) => setTempData({ ...tempData, github: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                      placeholder="username"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {tDashboard.save}
                  </button>
                  <button
                    onClick={handleCancel}
                    className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-lg text-sm hover:bg-secondary/30 transition flex items-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    {tDashboard.cancel}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-xl font-bold">{profileData.displayName}</h2>
                  <span className="text-sm text-muted-foreground">@{profileData.username}</span>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    stats.rank === (language === 'ar' ? 'أسطوري' : 'Legendary') ? "bg-purple-500/20 text-purple-400" :
                    stats.rank === (language === 'ar' ? 'خبير' : 'Expert') ? "bg-amber-500/20 text-amber-400" :
                    stats.rank === (language === 'ar' ? 'متقدم' : 'Advanced') ? "bg-blue-500/20 text-blue-400" :
                    stats.rank === (language === 'ar' ? 'متوسط' : 'Intermediate') ? "bg-green-500/20 text-green-400" :
                    "bg-gray-500/20 text-gray-400"
                  }`}>
                    {stats.rank}
                  </span>
                  <button
                    onClick={handleEdit}
                    className="text-muted-foreground hover:text-white transition p-1 hover:bg-secondary/20 rounded"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                {profileData.bio && (
                  <p className="text-sm text-muted-foreground mt-1">{profileData.bio}</p>
                )}
                <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                  {profileData.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {profileData.location}
                    </span>
                  )}
                  {profileData.website && (
                    <a href={profileData.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                      <Globe className="w-3 h-3" />
                      {language === 'ar' ? 'موقعي' : 'My Site'}
                    </a>
                  )}
                  {profileData.github && (
                    <a href={`https://github.com/${profileData.github}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.205 11.387.6.113.82-.26.82-.58 0-.287-.01-1.05-.015-2.06-3.338.726-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.838 1.237 1.838 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.468-2.38 1.235-3.22-.123-.3-.535-1.52.117-3.16 0 0 1.008-.322 3.3 1.23.96-.267 1.98-.4 3-.405 1.02.005 2.04.138 3 .405 2.29-1.552 3.297-1.23 3.297-1.23.653 1.64.24 2.86.118 3.16.768.84 1.233 1.91 1.233 3.22 0 4.61-2.804 5.62-5.476 5.92.43.37.824 1.102.824 2.22 0 1.602-.015 2.894-.015 3.287 0 .322.216.698.825.58 4.766-1.588 8.2-6.086 8.2-11.386 0-6.627-5.373-12-12-12z"/></svg>
                      {profileData.github}
                    </a>
                  )}
                  <span className="flex items-center gap-1">
                    <CalendarIcon className="w-3 h-3" />
                    {tDashboard.joinedDate} {profileData.joinedDate}
                  </span>
                  <span className="flex items-center gap-1">
                    <BadgeCheck className="w-3 h-3 text-amber-400" />
                    {stats.badges} {tDashboard.badgeLabel}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* رتبة + مستوى */}
          <div className="flex flex-col items-center gap-1 bg-secondary/10 px-6 py-3 rounded-xl flex-shrink-0">
            <span className="text-2xl font-bold text-amber-400">Lv.{stats.level}</span>
            <span className="text-xs text-muted-foreground">{tDashboard.level}</span>
            <div className="w-32 h-1.5 bg-secondary/30 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
                style={{ width: `${(stats.points % 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-muted-foreground">{stats.points} {tDashboard.points}</span>
          </div>
        </div>
      </div>

      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
        <StatCard icon={<Star className="w-5 h-5 text-yellow-500" />} label={tDashboard.points} value={stats.points} color="yellow" />
        <StatCard icon={<TrendingUp className="w-5 h-5 text-green-500" />} label={tDashboard.levelShort} value={stats.level} color="green" />
        <StatCard icon={<BadgeCheck className="w-5 h-5 text-purple-500" />} label={tDashboard.badges} value={stats.badges} color="purple" />
        <StatCard icon={<CheckCircle className="w-5 h-5 text-blue-500" />} label={tDashboard.coursesCompleted} value={stats.coursesCompleted} color="blue" />
        <StatCard icon={<Wrench className="w-5 h-5 text-orange-500" />} label={tDashboard.toolsUsed} value={stats.toolsUsed} color="orange" />
        <StatCard icon={<Flame className="w-5 h-5 text-red-500" />} label={tDashboard.streak} value={stats.streak} color="red" />
        <StatCard icon={<Target className="w-5 h-5 text-cyan-500" />} label={tDashboard.challengesCompleted} value={stats.challengesCompleted} color="cyan" />
      </div>
    </div>
  );
}

// ======== مكونات مساعدة ========

function StatCard({ icon, label, value, color }: any) {
  const colors: Record<string, string> = {
    yellow: "from-yellow-500/20 to-yellow-600/20 border-yellow-500/20",
    green: "from-green-500/20 to-green-600/20 border-green-500/20",
    purple: "from-purple-500/20 to-purple-600/20 border-purple-500/20",
    blue: "from-blue-500/20 to-blue-600/20 border-blue-500/20",
    orange: "from-orange-500/20 to-orange-600/20 border-orange-500/20",
    red: "from-red-500/20 to-red-600/20 border-red-500/20",
    cyan: "from-cyan-500/20 to-cyan-600/20 border-cyan-500/20",
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color] || colors.blue} border rounded-xl p-3 text-center`}>
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-xl font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

// استيراد useLocation
import { useLocation } from "wouter";
