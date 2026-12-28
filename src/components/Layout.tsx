import { setDomLanguage } from "@/lib/i18n-dom";
import { Link, useLocation } from "wouter";
import { Avatar } from "@/components/Avatar";
import { useAuth } from "@/lib/auth";
import Notifications from "@/components/Notifications";
import { 
  Shield, 
  LogOut, 
  User as UserIcon, 
  Trophy,
  Bot,
  Dices, 
  LayoutDashboard,
  Search, ShieldCheck,
  Home,
  Wrench,
  BookOpen,
  Award,
  Gamepad2,
  Target,
  Bug,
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
import { useState, useEffect, useRef, createContext, useContext } from "react";
import { createPortal } from "react-dom";
import { Grid2x2, X as CloseIcon } from "lucide-react";

// ✅ نظام الصيانة
import { useMaintenance, affectsRoute } from '@/lib/maintenance';
import { canOpenAdminPath, isStaffRole } from '@/lib/roles';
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
  const [location, setLocation] = useLocation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(() => window.location.pathname.startsWith('/admin'));
  const moreBtn = useRef<HTMLButtonElement>(null);
  const [morePos, setMorePos] = useState<{ top: number; left: number; width: number } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [language, setLanguage] = useState<"ar" | "en">(() => {
    // A shareable language query is useful for direct links and QA; otherwise restore the user's choice.
    const requested = new URLSearchParams(window.location.search).get("lang");
    if (requested === "ar" || requested === "en") {
      localStorage.setItem("site_language", requested);
      return requested;
    }
    return localStorage.getItem("site_language") === "en" ? "en" : "ar";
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const changeLanguage = (lang: "ar" | "en") => {
    setLanguage(lang);
    try { localStorage.setItem("site_language", lang); } catch { /* storage may be unavailable */ }
    // Keep direct-language links in sync so a refresh never overrides the user's latest choice.
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", lang);
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    } catch { /* URL history may be unavailable in an embedded browser */ }
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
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

  // صفحات أخرى (مثل الخطط) تختار الثيم عبر هذا الحدث
  useEffect(() => {
    const onChoose = (e: Event) => {
      const v = (e as CustomEvent).detail;
      if (v === 'light' || v === 'dark' || v === 'system') setTheme(v);
    };
    window.addEventListener('satool-theme', onChoose);
    return () => window.removeEventListener('satool-theme', onChoose);
  }, []);

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  // Translate in place so switching languages never interrupts an open lesson, form, or draft.
  useEffect(() => { void setDomLanguage(language).catch(() => {}); }, [language]);

  // Close transient navigation surfaces whenever the route changes, including browser back/forward.
  useEffect(() => {
    setIsMoreOpen(false);
    setSheetOpen(false);
    setIsUserMenuOpen(false);
  }, [location]);

  // The "More" panel is drawn on <body> so the scrolling nav bar can't clip it; it opens under its button.
  useEffect(() => {
    if (!isMoreOpen) return;
    const place = () => {
      const b = moreBtn.current?.getBoundingClientRect();
      if (!b) return;
      const width = Math.min(560, window.innerWidth - 24);
      const left = Math.min(Math.max(12, b.left + b.width / 2 - width / 2), window.innerWidth - width - 12);
      setMorePos({ top: b.bottom + 8, left, width });
    };
    place();
    const close = () => setIsMoreOpen(false);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('resize', place);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('keydown', key); };
  }, [isMoreOpen]);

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

  // Restore the original horizontal navigation; secondary destinations stay in More.
  const MORE = ['/plans', '/recharge', '/community-tools', '/support', '/tasks', '/file-creator', '/roulette'];
  const primaryLinks = navLinks.filter((l) => !MORE.includes(l.href));
  const navGroups = [
    { title: language === 'ar' ? 'الأكاديمية' : 'Academy', links: ['/roadmap', '/courses', '/cert-paths', '/certificates'] },
    { title: language === 'ar' ? 'ساحة التدريب' : 'Training Arena', links: ['/labs', '/python-lab', '/investigations', '/challenges'] },
    { title: language === 'ar' ? 'مركز الأدوات' : 'Tools Hub', links: ['/tools', '/community-tools', '/my-tools', '/file-creator'] },
    { title: language === 'ar' ? 'المنافسات والمهام' : 'Events & Tasks', links: ['/tasks', '/contests', '/roulette'] },
    { title: language === 'ar' ? 'الحساب والخطط' : 'Account & Plans', links: ['/plans', '/recharge', '/points', '/my-invoices', '/profile'] },
    { title: language === 'ar' ? 'المجتمع' : 'Community', links: ['/chat'] },
    { title: language === 'ar' ? 'المساعدة' : 'Help', links: ['/ai-bot', '/support'] },
  ].map(group => ({ ...group, items: group.links.map(href => navLinks.find(link => link.href === href) || (
    href === '/certificates' ? { href, icon: Award, label: language === 'ar' ? 'شهاداتي' : 'My Certificates' } :
    href === '/my-tools' ? { href, icon: Wrench, label: language === 'ar' ? 'أدواتي' : 'My Tools' } :
    href === '/my-invoices' ? { href, icon: Wrench, label: language === 'ar' ? 'فواتيري' : 'My Invoices' } :
    href === '/points' ? { href, icon: Coins, label: t.points } :
    href === '/profile' ? { href, icon: UserIcon, label: t.profile } :
    href === '/labs' ? { href, icon: Target, label: language === 'ar' ? 'المختبرات' : 'Labs' } :
    href === '/python-lab' ? { href, icon: Bot, label: language === 'ar' ? 'مختبر بايثون' : 'Python Lab' } :
    href === '/investigations' ? { href, icon: ShieldCheck, label: language === 'ar' ? 'التحقيقات' : 'Investigations' } : null
  )).filter(Boolean) as any[] }));

  const adminLinks: [string, string][] = [
    ['/admin', language === 'ar' ? 'لوحة الإدارة' : 'Admin dashboard'],
    ['/admin/users', language === 'ar' ? 'المستخدمون' : 'Users'],
    ['/admin/tools', language === 'ar' ? 'إدارة الأدوات' : 'Manage tools'],
    ['/admin/security', language === 'ar' ? 'فحوصات الأمان' : 'Security scans'],
    ['/admin/categories', language === 'ar' ? 'تصنيفات الأدوات' : 'Tool categories'],
    ['/admin/tickets', language === 'ar' ? 'تذاكر الدعم' : 'Support tickets'],
    ['/admin/chat', language === 'ar' ? 'إدارة المحادثات' : 'Chat moderation'],
    ['/admin/plans', language === 'ar' ? 'الخطط' : 'Plans'],
    ['/admin/points', language === 'ar' ? 'النقاط' : 'Points'],
    ['/admin/recharge-codes', language === 'ar' ? 'أكواد الشحن' : 'Recharge codes'],
    ['/admin/tool-restores', language === 'ar' ? 'استعادة الشراء' : 'Restore purchases'],
    ['/admin/invoices', language === 'ar' ? 'الفواتير' : 'Invoices'],
    ['/admin/bot', language === 'ar' ? 'إعدادات المساعد' : 'Assistant settings'],
    ['/admin/stats', language === 'ar' ? 'الإحصائيات' : 'Statistics'],
    ['/admin/2fa', language === 'ar' ? 'التحقق الثنائي' : 'Two-factor auth'],
    ['/admin/audit', language === 'ar' ? 'سجل التدقيق' : 'Audit log'],
    ['/admin/specializations', language === 'ar' ? 'التخصصات' : 'Specializations'],
    ['/admin/learning', language === 'ar' ? 'إدارة التعلم' : 'Learning management'],
    ['/admin/reports', language === 'ar' ? 'التقارير' : 'Reports'],
    ['/admin/database', language === 'ar' ? 'قاعدة البيانات' : 'Database'],
    ['/admin/settings', language === 'ar' ? 'الإعدادات' : 'Settings'],
    ['/admin/maintenance', language === 'ar' ? 'الصيانة' : 'Maintenance'],
    ['/admin/submissions', language === 'ar' ? 'المشاركات' : 'Submissions'],
    ['/admin/weekly-event', language === 'ar' ? 'الفعالية الأسبوعية' : 'Weekly event'],
    ['/admin/roulette', language === 'ar' ? 'إعدادات الروليت' : 'Roulette control'],
  ];

  // admin settings page: the name and description go on the browser tab
  useEffect(() => {
    try {
      const st = JSON.parse(localStorage.getItem('site_settings') || '{}');
      if (typeof st.siteName === 'string' && st.siteName.trim()) document.title = st.siteName.trim();
      if (typeof st.siteDescription === 'string' && st.siteDescription.trim()) document.querySelector('meta[name="description"]')?.setAttribute('content', st.siteDescription.trim());
    } catch { /* settings not readable: keep the page's own title */ }
  }, [location]);

  // the server decides; here we only choose what to show
  const { status: maint } = useMaintenance(user?.id ?? null);
  const section = location.split('/')[1] || 'home';
  const isLessonRoom = /^\/roadmap\/[^/]+\/[^/]+$/.test(location);
  const PUBLIC_ENTRY = ['login', 'register', 'forgot-password', 'reset-password', 'auth-callback'];
  if (maint && maint.active && !maint.bypass && !PUBLIC_ENTRY.includes(section) && affectsRoute(maint, section)) {
    return <MaintenanceScreen status={maint} section={section} />;
  }

  // switches from the admin settings page; the server refuses the calls as well, and admins are exempt
  const OFF: Record<string, [string, string]> = { chat: ['chatEnabled', 'الدردشة'], tools: ['toolsEnabled', 'الأدوات'], 'community-tools': ['toolsEnabled', 'الأدوات'], games: ['gamesEnabled', 'الألعاب'], challenges: ['challengesEnabled', 'التحديات'] };
  const off = OFF[section];
  let featureOff = false;
  if (off && user?.role !== 'admin') { try { featureOff = JSON.parse(localStorage.getItem('site_settings') || '{}')[off[0]] === false; } catch { featureOff = false; } }
  if (featureOff && off) {
    return (
      <div dir="rtl" className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <h1 className="text-2xl font-bold">{off[1]} متوقفة مؤقتاً</h1>
        <p className="max-w-md text-muted-foreground">أوقفت الإدارة هذا القسم حالياً. باقي الموقع يعمل بشكل طبيعي.</p>
        <Link href="/" className="rounded-lg bg-primary px-5 py-2 text-primary-foreground">العودة للرئيسية</Link>
      </div>
    );
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage: changeLanguage, t }}>
      <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-background text-foreground font-sans flex flex-col">
        <a href="#main" className="sat-skip">{language === 'ar' ? 'تخطَّ إلى المحتوى' : 'Skip to content'}</a>
        <header className="sat-header sticky top-0 z-50">
          <div className="container mx-auto px-3 md:px-4 py-3">
            <div className="flex flex-row flex-wrap lg:flex-nowrap justify-between items-center gap-2 lg:gap-3">
              <Link href="/" className="flex min-h-[44px] min-w-0 shrink-0 items-center gap-3 rounded-lg hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="sat-logo" aria-hidden="true">S</span>
                <span className="leading-tight">
                  <span className="flex items-center gap-2">
                    <span className="sat-brand-name font-extrabold text-xl tracking-wide text-foreground">{t.siteName}</span>
                    <span className="sat-badge hidden sm:inline-block">TOOL</span>
                  </span>
                  <span className="hidden sm:block text-[11px] text-muted-foreground">{language === 'ar' ? 'منصة الأدوات والتعلم التقني' : 'Tools & tech learning platform'}</span>
                </span>
              </Link>

              <form onSubmit={handleSearch} className={`relative flex-1 max-w-xl w-full order-last lg:order-none basis-full lg:basis-auto ${searchOpen ? "" : "hidden md:block"}`}>
                <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <input
                  ref={searchRef}
                  type="text"
                  placeholder={t.search}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="sat-search w-full pr-11 pl-16 py-2.5 rounded-full text-sm outline-none text-foreground"
                />
                <kbd className="hidden lg:block absolute left-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground border border-white/10 rounded-md px-1.5 py-0.5 bg-white/5">Ctrl K</kbd>
              </form>

              <div className="flex min-w-0 max-w-full flex-wrap justify-end gap-1.5 sm:gap-2 items-center">
                <div className="inline-flex items-center rounded-full border border-white/15 bg-white/5 p-1 gap-1" role="group" aria-label="Language / اللغة">
                  <button
                    type="button"
                    onClick={() => changeLanguage("ar")}
                    aria-pressed={language === "ar"}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${language === "ar" ? "bg-cyan-300 text-slate-950 shadow-sm" : "text-foreground hover:bg-white/10"}`}
                  ><span className="sm:hidden">ع</span><span className="hidden sm:inline">عربي</span></button>
                  <button
                    type="button"
                    onClick={() => changeLanguage("en")}
                    aria-pressed={language === "en"}
                    className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${language === "en" ? "bg-cyan-300 text-slate-950 shadow-sm" : "text-foreground hover:bg-white/10"}`}
                  ><span className="sm:hidden">EN</span><span className="hidden sm:inline">English</span></button>
                </div>
                <button type="button" onClick={() => { setSearchOpen((v) => !v); setTimeout(() => searchRef.current?.focus(), 50); }} className="md:hidden sat-chip min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={t.search}>
                  <Search className="w-4 h-4" />
                </button>
                {user ? (
                  <>
                    <Notifications />
                    <Link href="/points" className="sat-points flex min-h-[44px] items-center gap-1.5 px-3 rounded-full text-sm hover:brightness-110 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <Trophy className="w-4 h-4" />
                      <span className="font-bold">{user.points.toLocaleString()}</span>
                    </Link>
                    <div className="relative">
                      <button
                        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                        className="sat-chip flex min-h-[44px] items-center gap-2 pl-2 pr-1.5 rounded-full text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-expanded={isUserMenuOpen}
                        aria-haspopup="menu"
                        aria-label={language === 'ar' ? 'قائمة الحساب' : 'Account menu'}
                      >
                        <Avatar id={user.id} name={user.displayName || user.username || 'S'} size={32} />
                        <span className="hidden sm:inline text-foreground">{user.displayName || user.username}</span>
                        <ChevronDown className="w-3 h-3 text-muted-foreground" />
                      </button>
                      {isUserMenuOpen && (
                        <div role="menu" className={`sat-menu absolute top-full mt-2 min-w-[190px] overflow-hidden z-50 ${language === 'ar' ? 'left-0' : 'right-0'}`}>
                          <Link href="/profile" className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-white/5 transition text-foreground" onClick={() => setIsUserMenuOpen(false)}>
                            <UserIcon className="w-4 h-4" />{t.profile}
                          </Link>
                          <div className="border-t border-white/10 px-4 py-2 flex items-center gap-2">
                            <div className="flex w-full items-center gap-1">
                              {(['light','dark','system'] as const).map(option => <button key={option} type="button" onClick={() => setTheme(option)} aria-pressed={theme === option} className={`flex-1 rounded-lg px-2 py-2 text-[11px] font-semibold ${theme === option ? 'bg-cyan-300 text-slate-950' : 'bg-white/5 text-foreground hover:bg-white/10'}`}>{option === 'light' ? (language === 'ar' ? 'فاتح' : 'Light') : option === 'dark' ? (language === 'ar' ? 'داكن' : 'Dark') : (language === 'ar' ? 'النظام' : 'System')}</button>)}
                            </div>
                          </div>
                          <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-red-500/15 text-red-400 transition w-full text-right border-t border-white/10">
                            <LogOut className="w-4 h-4" />{t.logout}
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  (location === "/login" || location === "/register") ? null : <>
                    <Link href="/login" className="sat-chip px-4 py-2 rounded-full text-sm font-medium transition-colors">{t.login}</Link>
                    <Link href="/register" className="sat-cta px-4 py-2 rounded-full text-sm font-medium">{t.register}</Link>
                  </>
                )}
              </div>
            </div>

            <nav className="sat-nav hidden md:flex gap-1.5 mt-3 overflow-x-auto pb-1" aria-label={language === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
              {primaryLinks.map((link) => {
                const active = link.href === "/" ? location === "/" : location === link.href || location.startsWith(link.href + "/");
                const tone = (link as any).isSpecial ? "sat-pill-special" : (link as any).isChat ? "sat-pill-chat" : "";
                return (
                  <Link key={link.href} href={link.href} className={"sat-pill " + tone + (active ? " is-active" : "")}>
                    <link.icon className="w-4 h-4" /><span>{link.label}</span>
                  </Link>
                );
              })}
              <button ref={moreBtn} type="button" onClick={() => setIsMoreOpen(v => !v)} aria-expanded={isMoreOpen} className="sat-pill">
                <span>{language === "ar" ? "المزيد" : "More"}</span><ChevronDown className="w-3.5 h-3.5" />
              </button>
              {isStaffRole(user?.role) && (
                <Link href="/admin" className={"sat-pill sat-pill-admin" + (location.startsWith("/admin") ? " is-active" : "")}>
                  <Shield className="w-4 h-4" /><span>{t.admin}</span>
                </Link>
              )}
            </nav>
          </div>
        </header>

        {isMoreOpen && morePos && createPortal(
          <>
            <div className="fixed inset-0 z-[60]" onClick={() => setIsMoreOpen(false)} />
            <div
              className="sat-menu sat-more fixed z-[61] p-2 grid gap-1"
              style={{ top: morePos.top, left: morePos.left, width: morePos.width, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}
              dir={language === 'ar' ? 'rtl' : 'ltr'}
              role="menu"
            >
              {navGroups.map((group) => (
                <section key={group.title} className="min-w-0 rounded-xl border border-white/10 p-2">
                  <h3 className="px-2 py-1.5 text-xs font-bold text-primary">{group.title}</h3>
                  <div className="grid gap-1">
                    {group.items.map((link: any) => (
                      <Link key={link.href} href={link.href} onClick={() => setIsMoreOpen(false)} role="menuitem"
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition hover:bg-primary/10 ${location === link.href || location.startsWith(link.href + '/') ? 'bg-primary/10 text-primary' : 'text-foreground'}`}>
                        <link.icon className="w-4 h-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">{link.label}</span>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
              {isStaffRole(user?.role) && (
                <section className="rounded-xl border border-cyan-400/20 p-2">
                  <h3 className="px-2 py-1.5 text-xs font-bold text-primary">{t.admin}</h3>
                  <div className="grid gap-1">
                    {adminLinks.filter(([href]) => canOpenAdminPath(user?.role, href)).map(([href, label]) => (
                      <Link key={href} href={href} onClick={() => setIsMoreOpen(false)} role="menuitem" className={"flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition hover:bg-primary/10 " + (location === href ? "bg-primary/10 text-primary" : "text-foreground")}>
                        <Shield className="w-4 h-4 shrink-0 text-muted-foreground" /><span>{label}</span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </>,
          document.body,
        )}

        {maint?.active && maint.bypass && (
          <div role="status" className="border-b border-red-500/40 bg-red-500/15 px-4 py-2 text-center text-sm text-red-300">
            وضع الصيانة مفعّل. أنت ترى الموقع لأن حسابك إدارة، أما بقية المستخدمين فتظهر لهم صفحة الصيانة. <Link href="/admin/maintenance" className="underline">إعدادات الصيانة</Link>
          </div>
        )}
        {user && !user.email && (
          <div role="status" className="border-b border-sky-500/40 bg-sky-500/10 px-4 py-2 text-center text-sm text-sky-300">
            حسابك بلا بريد إلكتروني، وبدونه لا يمكنك استعادة كلمة المرور. <Link href="/profile" className="inline-flex min-h-[44px] items-center underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">أضف بريدك الآن</Link>
          </div>
        )}
        {maint?.upcoming && !maint.active && maint.startAt && (
          <div role="status" className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-300">
            صيانة مجدولة تبدأ {new Date(maint.startAt).toLocaleString('ar', { dateStyle: 'medium', timeStyle: 'short' })}. احفظ عملك قبل ذلك الوقت.
          </div>
        )}
        <div className={`flex-1 w-full ${user && location !== '/' ? 'sat-dashboard-shell' : ''} ${isLessonRoom ? 'sat-learning-shell' : ''}`}>
          <main id="main" tabIndex={-1} className="sat-dashboard-content min-w-0 outline-none">{children}</main>
        </div>
        <style>{`
          .sat-dashboard-shell { display:block; width:100%; max-width:1680px; margin:0 auto; padding:18px 20px; }
          .sat-learning-shell { width:100%; max-width:none; padding:8px 10px; }
          .sat-dashboard-rail { width:250px; flex:0 0 250px; flex-direction:column; gap:5px; align-self:flex-start; position:sticky; top:18px; max-height:calc(100dvh - 36px); overflow:auto; padding:14px; border:1px solid rgba(103,232,249,.14); border-radius:22px; background:linear-gradient(155deg,rgba(8,25,42,.96),rgba(7,15,29,.94)); box-shadow:0 18px 48px rgba(0,0,0,.18); }
          .sat-rail-group { display:grid; gap:3px; margin-top:12px; }
          .sat-rail-group h3 { padding:8px 10px 5px; color:#67e8f9; font-size:10px; font-weight:800; letter-spacing:.08em; }
          .sat-rail-link { display:flex; align-items:center; gap:10px; min-height:39px; padding:9px 10px; border-radius:11px; color:#9aafc4; font-size:12px; transition:background .18s,color .18s; }
          .sat-rail-link svg { width:16px; height:16px; flex:none; }
          .sat-rail-link:hover,.sat-rail-link.active { color:#d9fbff; background:rgba(34,211,238,.11); }
          .sat-dashboard-content { flex:1; min-width:0; }
          @media(max-width:1023px) { .sat-dashboard-shell { padding:10px 12px 84px; } }
          .satool-dashboard .satool-sidebar { display:none !important; }
        `}</style>

        {/* شريط التنقل السفلي للهاتف */}
        <nav className="sat-tabbar md:hidden" aria-label="mobile">
          {[
            { href: "/", icon: Home, label: t.home },
            { href: "/tools", icon: Wrench, label: t.tools },
            { href: "/roadmap", icon: Rocket, label: t.roadmap },
            { href: "/chat", icon: MessageSquare, label: t.chat },
          ].map((l) => {
            const active = l.href === "/" ? location === "/" : location === l.href || location.startsWith(l.href + "/");
            return (
              <Link key={l.href} href={l.href} className={`sat-tab ${active ? "is-active" : ""}`}>
                <l.icon className="w-5 h-5" /><span>{l.label}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setSheetOpen(true)} className={`sat-tab ${sheetOpen ? "is-active" : ""}`} aria-haspopup="dialog">
            <Grid2x2 className="w-5 h-5" /><span>{language === "ar" ? "المزيد" : "More"}</span>
          </button>
        </nav>

        {sheetOpen && createPortal(
          <div className="fixed inset-0 z-[70] md:hidden" dir={language === "ar" ? "rtl" : "ltr"}>
            <div className="absolute inset-0 bg-black/60" onClick={() => setSheetOpen(false)} />
            <div className="sat-menu sat-sheet absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-b-none p-3 pb-[calc(1rem+env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label={language === 'ar' ? 'كل أقسام الموقع' : 'All site sections'}>
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="font-bold">{language === "ar" ? "كل الأقسام" : "All sections"}</span>
                <button onClick={() => setSheetOpen(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5" aria-label="close"><CloseIcon className="w-5 h-5" /></button>
              </div>
              <div className="space-y-4">
                {navGroups.map((group) => (
                  <section key={group.title}>
                    <h3 className="text-xs font-bold text-primary px-1 mb-2">{group.title}</h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {group.items.map((l: any) => (
                        <Link key={l.href} href={l.href} onClick={() => setSheetOpen(false)}
                          className={`flex flex-col items-center justify-center gap-1.5 text-center p-2 min-h-[76px] rounded-xl border text-xs ${location === l.href || location.startsWith(l.href + '/') ? "border-primary/60 bg-primary/10 text-primary" : "border-white/10 bg-white/5"}`}>
                          <l.icon className="w-5 h-5" /><span className="leading-tight">{l.label}</span>
                        </Link>
                      ))}
                    </div>
                  </section>
                ))}
                {isStaffRole(user?.role) && (
                  <section className="rounded-xl border border-amber-400/25 overflow-hidden">
                    <button type="button" onClick={() => setAdminMenuOpen(v => !v)} aria-expanded={adminMenuOpen} className="flex w-full items-center gap-3 p-3 text-amber-700 dark:text-amber-200 font-bold">
                      <Shield className="w-5 h-5"/><span className="flex-1 text-start">{t.admin}</span><ChevronDown className={`w-4 h-4 transition-transform ${adminMenuOpen ? 'rotate-180' : ''}`}/>
                    </button>
                    {adminMenuOpen && <div className="grid grid-cols-2 gap-2 p-2 pt-0">{adminLinks.filter(([href]) => canOpenAdminPath(user?.role, href)).map(([href,label]) => <Link key={href} href={href} onClick={() => setSheetOpen(false)} className="rounded-lg border border-amber-400/15 px-3 py-2 text-sm text-foreground">{label}</Link>)}</div>}
                  </section>
                )}
              </div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => { setSheetOpen(false); changeLanguage(language === "ar" ? "en" : "ar"); }} className="flex-1 py-3 rounded-xl bg-white/5 text-sm flex items-center justify-center gap-2"><GlobeIcon className="w-4 h-4" />{language === "ar" ? "English" : "عربي"}</button>
                <div className="grid grid-cols-3 flex-1 gap-1 rounded-xl bg-white/5 p-1">{(['light','dark','system'] as const).map(option => <button key={option} type="button" onClick={() => setTheme(option)} aria-pressed={theme === option} className={`rounded-lg px-1 py-2 text-xs font-semibold ${theme === option ? 'bg-cyan-300 text-slate-950' : 'text-foreground'}`}>{option === 'light' ? (language === 'ar' ? 'فاتح' : 'Light') : option === 'dark' ? (language === 'ar' ? 'داكن' : 'Dark') : (language === 'ar' ? 'النظام' : 'System')}</button>)}</div>
              </div>
            </div>
          </div>,
          document.body,
        )}

        <footer className="mt-auto border-t border-border bg-card/80 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-10 backdrop-blur-sm md:pb-8">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid gap-8 md:grid-cols-[minmax(0,1.4fr)_minmax(260px,1fr)] md:items-start">
              <div className={language === "ar" ? "text-right" : "text-left"}>
                <Link href="/" aria-label="SaTool — الصفحة الرئيسية" className="inline-flex min-h-11 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
                  <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-lg font-black text-cyan-500 shadow-sm">S</span>
                  <span className="text-xl font-black tracking-tight text-foreground">SaTool</span>
                </Link>
                <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">
                  {language === "ar"
                    ? "منصة إماراتية مجانية للتعلّم والتطبيق في البرمجة والأمن السيبراني، بخطوات عملية تناسب المبتدئين."
                    : "A free UAE-based platform for learning and practicing programming and cybersecurity through practical, beginner-friendly paths."}
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/5 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                  <span aria-hidden="true">🇦🇪</span>
                  <span>{t.madeIn}</span>
                </div>
              </div>

              <nav aria-label={language === "ar" ? "روابط الموقع" : "Site links"} className="grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-3 md:justify-items-start">
                <Link href="/" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-cyan-500/10 hover:text-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">{t.home}</Link>
                <Link href="/about" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-cyan-500/10 hover:text-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">{t.about}</Link>
                <Link href="/privacy" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-cyan-500/10 hover:text-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">{t.privacy}</Link>
                <Link href="/terms" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-cyan-500/10 hover:text-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">{t.terms}</Link>
                <Link href="/support" className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-cyan-500/10 hover:text-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">{t.support}</Link>
              </nav>
            </div>

            <div className="mt-8 flex flex-col gap-2 border-t border-border/70 pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p>{t.allRightsReserved} © {new Date().getFullYear()} SaTool</p>
              <p>{language === "ar" ? "صُنع بفخر في الإمارات العربية المتحدة" : "Proudly made in the United Arab Emirates"} · 🇦🇪</p>
            </div>
          </div>
        </footer>
      </div>

      {/* ✅ زر المشاركة - يظهر فقط للمستخدمين المسجلين */}
    </LanguageContext.Provider>
  );
}