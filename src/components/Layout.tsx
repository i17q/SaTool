import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import Notifications from "@/components/Notifications";
import ShareButton from "@/components/ShareButton";
import { 
  Shield, 
  LogOut, 
  User as UserIcon, 
  Trophy,
  Bot,
  Dices, 
  LayoutDashboard,
  Search,
  Home,
  Wrench,
  BookOpen,
  Award,
  Gamepad2,
  Target,
  Globe,
  FileText,
  ClipboardList,
  Coins,
  LifeBuoy,
  Rocket,
  MessageSquare,
  Sun,
  Moon,
  Laptop,
  Globe as GlobeIcon,
  ChevronDown,
  Bell,
  UserCircle
} from "lucide-react";
import { useState, useEffect, createContext, useContext } from "react";

// ✅ نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

// ✅ إنشاء Context للغة
interface LanguageContextType {
  language: "ar" | "en";
  setLanguage: (lang: "ar" | "en") => void;
  t: any;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
};

// ✅ الترجمات
const translations = {
  ar: {
    siteName: "SaTool",
    search: "🔍 بحث سريع في الموقع...",
    points: "نقاطي",
    logout: "تسجيل الخروج",
    login: "دخول",
    register: "إنشاء حساب",
    profile: "الملف الشخصي",
    dashboard: "لوحة التحكم",
    languageLabel: "اللغة",
    themeLabel: "المظهر",
    light: "فاتح",
    dark: "داكن",
    system: "النظام",
    notifications: "الإشعارات",
    admin: "الإدارة",
    home: "الرئيسية",
    tools: "الأدوات",
    courses: "دورات",
    certifications: "الشهادات",
    challenges: "تحديات",
    games: "ألعاب",
    fileCreator: "منشئ الملفات",
    plans: "الخطط",
    recharge: "شحن نقاط",
    communityTools: "أدوات المجتمع",
    support: "الدعم",
    tasks: "المهام",
    about: "عن الموقع",
    privacy: "سياسة الخصوصية",
    terms: "الشروط والأحكام",
    allRightsReserved: "جميع الحقوق محفوظة",
    madeIn: "صنع في الإمارات",
    chat: "الدردشة العامة",
    roadmap: "خريطة التعلم",
  },
  en: {
    siteName: "SaTool",
    search: "🔍 Quick site search...",
    points: "My Points",
    logout: "Logout",
    login: "Login",
    register: "Register",
    profile: "Profile",
    dashboard: "Dashboard",
    languageLabel: "Language",
    themeLabel: "Theme",
    light: "Light",
    dark: "Dark",
    system: "System",
    notifications: "Notifications",
    admin: "Admin",
    home: "Home",
    tools: "Tools",
    courses: "Courses",
    certifications: "Certifications",
    challenges: "Challenges",
    games: "Games",
    fileCreator: "File Creator",
    plans: "Plans",
    recharge: "Recharge",
    communityTools: "Community Tools",
    support: "Support",
    tasks: "Tasks",
    about: "About",
    privacy: "Privacy Policy",
    terms: "Terms & Conditions",
    allRightsReserved: "All rights reserved",
    madeIn: "Made in UAE",
    chat: "Public Chat",
    roadmap: "Learning Path",
  }
};

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [language, setLanguage] = useState<"ar" | "en">(() => {
    return (localStorage.getItem('site_language') as "ar" | "en") || "ar";
  });
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('site_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // ✅ نظام الصيانة
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // تحديث المسار عند التغيير
  useEffect(() => {
    const handlePathChange = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePathChange);
    return () => window.removeEventListener('popstate', handlePathChange);
  }, []);

  const t = translations[language];

  const changeLanguage = (lang: "ar" | "en") => {
    setLanguage(lang);
    localStorage.setItem('site_language', lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    window.location.reload();
  };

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
      localStorage.setItem('site_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, []);

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchQuery("");
    }
  };

  const navLinks = [
    { href: "/", icon: Home, label: t.home },
    { href: "/dashboard", icon: LayoutDashboard, label: t.dashboard, isPrimary: true },
    { href: "/tools", icon: Wrench, label: t.tools },
    { href: "/chat", icon: MessageSquare, label: t.chat, isChat: true },
    { href: "/roadmap", icon: Rocket, label: t.roadmap, isSpecial: true },
    { href: "/courses", icon: BookOpen, label: t.courses },
    { href: "/cert-paths", icon: Award, label: t.certifications },
    { href: "/challenges", icon: Target, label: t.challenges },
    { href: "/games", icon: Gamepad2, label: t.games },
    { href: "/roulette", icon: Dices, label: language === "ar" ? "الروليت" : "Roulette" },
    { href: "/contests", icon: Trophy, label: language === "ar" ? "المسابقات" : "Contests" },
    { href: "/ai-bot", icon: Bot, label: language === "ar" ? "المساعد الذكي" : "AI Assistant" },
    { href: "/file-creator", icon: FileText, label: t.fileCreator },
    { href: "/plans", icon: ClipboardList, label: t.plans },
    { href: "/recharge", icon: Coins, label: t.recharge },
    { href: "/community-tools", icon: Globe, label: t.communityTools },
    { href: "/support", icon: LifeBuoy, label: t.support },
    { href: "/tasks", icon: Target, label: t.tasks },
  ];

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const section = currentPath.split('/')[1] || 'home';
  
  // إذا كانت الصيانة مفعلة
  if (maintenanceSettings.isActive) {
    const isFullMode = maintenanceSettings.mode === 'full';
    const isUnderMaintenance = isFullMode || maintenanceSettings.sections.includes(section);
    
    if (isUnderMaintenance) {
      return <MaintenanceScreen settings={maintenanceSettings} section={section} />;
    }
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>
      <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-background text-foreground font-sans flex flex-col">
        <header className="border-b border-border bg-card p-4 sticky top-0 z-50">
          <div className="container mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-center gap-3">
              <Link href="/" className="font-bold text-xl flex items-center gap-2 hover:opacity-80 transition-opacity flex-shrink-0">
                <span className="bg-primary text-primary-foreground px-2 py-1 rounded text-sm font-black">TOOL</span>
                <span className="text-white tracking-wider">{t.siteName}</span>
              </Link>

              <form onSubmit={handleSearch} className="relative flex-1 max-w-md w-full">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  type="text"
                  placeholder={t.search}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pr-10 pl-4 py-2 bg-secondary/30 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none text-foreground"
                />
              </form>

              <div className="flex gap-2 items-center flex-shrink-0">
                {user ? (
                  <>
                    <Link href="/points" className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2.5 py-1.5 rounded-lg text-sm hover:bg-amber-500/20 transition-colors">
                      <Trophy className="w-4 h-4" />
                      <span className="font-bold">{user.points}</span>
                    </Link>
                    <Notifications />
                    <div className="relative">
                      <button
                        onClick={() => setIsLanguageOpen(!isLanguageOpen)}
                        className="px-2.5 py-1.5 bg-secondary/20 text-muted-foreground rounded-lg text-sm hover:bg-secondary/30 transition flex items-center gap-1"
                      >
                        <GlobeIcon className="w-4 h-4" />
                        <span className="hidden sm:inline">{language === 'ar' ? 'عربي' : 'EN'}</span>
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      {isLanguageOpen && (
                        <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                          <button onClick={() => changeLanguage('ar')} className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${language === 'ar' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}>🇸🇦 العربية</button>
                          <button onClick={() => changeLanguage('en')} className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${language === 'en' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}>🇬🇧 English</button>
                        </div>
                      )}
                    </div>
                    <div className="relative">
                      <button
                        onClick={() => setIsThemeOpen(!isThemeOpen)}
                        className="px-2.5 py-1.5 bg-secondary/20 text-muted-foreground rounded-lg text-sm hover:bg-secondary/30 transition flex items-center gap-1"
                      >
                        {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      {isThemeOpen && (
                        <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                          <button onClick={() => { setTheme('light'); setIsThemeOpen(false); }} className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}><Sun className="w-4 h-4" /> {t.light}</button>
                          <button onClick={() => { setTheme('dark'); setIsThemeOpen(false); }} className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}><Moon className="w-4 h-4" /> {t.dark}</button>
                          <button onClick={() => { setTheme('system'); setIsThemeOpen(false); }} className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}><Laptop className="w-4 h-4" /> {t.system}</button>
                        </div>
                      )}
                    </div>
                    <div className="relative">
                      <button
                        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                        className="px-2.5 py-1.5 bg-secondary/20 text-muted-foreground rounded-lg text-sm hover:bg-secondary/30 transition flex items-center gap-1"
                      >
                        <UserCircle className="w-4 h-4" />
                        <span className="hidden sm:inline">{user.displayName || user.username}</span>
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      {isUserMenuOpen && (
                        <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[160px] overflow-hidden z-50">
                          <Link href="/profile" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-secondary/30 transition text-foreground" onClick={() => setIsUserMenuOpen(false)}><UserIcon className="w-4 h-4" /> {t.profile}</Link>
                          <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-red-500/20 text-red-400 transition w-full text-right"><LogOut className="w-4 h-4" /> {t.logout}</button>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="px-3 py-1.5 bg-secondary text-secondary-foreground rounded-lg text-sm font-medium hover:bg-secondary/80 transition-colors">{t.login}</Link>
                    <Link href="/register" className="px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">{t.register}</Link>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1 mt-3 overflow-x-auto pb-1">
              {navLinks.map((link) => {
                if (link.isPrimary) {
                  return <Link key={link.href} href={link.href} className="px-3 py-1.5 text-xs md:text-sm text-primary hover:text-primary/80 hover:bg-primary/10 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 font-bold"><link.icon className="w-4 h-4" /> {link.label}</Link>;
                }
                if (link.isSpecial) {
                  return <Link key={link.href} href={link.href} className="px-3 py-1.5 text-xs md:text-sm text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5"><link.icon className="w-4 h-4" /> {link.label}</Link>;
                }
                if (link.isChat) {
                  return <Link key={link.href} href={link.href} className="px-3 py-1.5 text-xs md:text-sm text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5"><link.icon className="w-4 h-4" /> {link.label}</Link>;
                }
                return <Link key={link.href} href={link.href} className="px-3 py-1.5 text-xs md:text-sm text-muted-foreground hover:text-white hover:bg-secondary/30 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5"><link.icon className="w-4 h-4" /> {link.label}</Link>;
              })}
              {user?.role === 'admin' && (
                <Link href="/admin" className="px-3 py-1.5 text-xs md:text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5"><Shield className="w-4 h-4" /> {t.admin}</Link>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-border bg-card mt-auto py-8">
          <div className="container mx-auto text-center text-muted-foreground text-sm">
            {t.allRightsReserved} &copy; {new Date().getFullYear()} {t.siteName} | 🇦🇪 {t.madeIn}
            <div className="flex justify-center gap-6 mt-3 text-xs">
              <Link href="/" className="hover:text-white transition-colors">{t.home}</Link>
              <Link href="/about" className="hover:text-white transition-colors">{t.about}</Link>
              <Link href="/privacy" className="hover:text-white transition-colors">{t.privacy}</Link>
              <Link href="/terms" className="hover:text-white transition-colors">{t.terms}</Link>
              <Link href="/support" className="hover:text-white transition-colors">{t.support}</Link>
            </div>
          </div>
        </footer>
      </div>

      {/* ✅ زر المشاركة - يظهر فقط للمستخدمين المسجلين */}
      {user && <ShareButton />}
    </LanguageContext.Provider>
  );
}