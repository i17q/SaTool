import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  Award, 
  Shield, 
  CheckCircle, 
  Clock, 
  Users, 
  Star, 
  Download, 
  Share2,
  Calendar,
  Trophy,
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
  Target,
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
  Award as AwardIcon
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

import { readJSON } from "@/lib/safe-storage";
// بيانات الشهادات
interface Certificate {
  id: string;
  title: string;
  description: string;
  icon: any;
  category: "basics" | "networking" | "security" | "advanced" | "specialized";
  level: "beginner" | "intermediate" | "advanced" | "expert";
  points: number;
  duration: string;
  lessons: number;
  requirements: string[];
  skills: string[];
  issued?: boolean;
  issuedDate?: string;
  certificateId?: string;
  underDevelopment?: boolean;
}

const certificatesData: Certificate[] = [
  {
    id: "cert-basics",
    title: "شهادة أساسيات الأمن السيبراني",
    description: "إثبات فهمك للمفاهيم الأساسية للأمن السيبراني",
    icon: Shield,
    category: "basics",
    level: "beginner",
    points: 100,
    duration: "2 ساعات",
    lessons: 8,
    underDevelopment: true,
    requirements: [
      "إكمال دورة أساسيات الأمن السيبراني",
      "اجتياز اختبار التقييم بنسبة 80%",
      "حل 3 تحديات عملية"
    ],
    skills: [
      "فهم مفاهيم الأمن الأساسية",
      "معرفة أنواع التهديدات",
      "مبادئ CIA Triad"
    ]
  },
  {
    id: "cert-networking",
    title: "شهادة أساسيات الشبكات",
    description: "إثبات فهمك لكيفية عمل الشبكات والبروتوكولات",
    icon: Network,
    category: "networking",
    level: "beginner",
    points: 120,
    duration: "3 ساعات",
    lessons: 10,
    underDevelopment: true,
    requirements: [
      "إكمال دورة أساسيات الشبكات",
      "اجتياز اختبار التقييم بنسبة 80%",
      "حل 3 تحديات عملية"
    ],
    skills: [
      "فهم بروتوكول TCP/IP",
      "معرفة عناوين IP والمنافذ",
      "أساسيات routing و switching"
    ]
  },
  {
    id: "cert-security",
    title: "شهادة أمن المعلومات",
    description: "إثبات قدرتك على حماية المعلومات والبيانات",
    icon: Lock,
    category: "security",
    level: "intermediate",
    points: 150,
    duration: "4 ساعات",
    lessons: 12,
    underDevelopment: true,
    requirements: [
      "إكمال دورة أمن المعلومات",
      "اجتياز اختبار التقييم بنسبة 85%",
      "حل 5 تحديات عملية"
    ],
    skills: [
      "معرفة التشفير وفك التشفير",
      "إدارة الهوية والوصول",
      "أمن التطبيقات"
    ]
  },
  {
    id: "cert-advanced",
    title: "شهادة الاختراق الأخلاقي",
    description: "إثبات مهاراتك في الاختراق الأخلاقي واكتشاف الثغرات",
    icon: Target,
    category: "advanced",
    level: "advanced",
    points: 200,
    duration: "6 ساعات",
    lessons: 15,
    underDevelopment: true,
    requirements: [
      "إكمال دورة الاختراق الأخلاقي",
      "اجتياز اختبار التقييم بنسبة 90%",
      "حل 7 تحديات عملية"
    ],
    skills: [
      "جمع المعلومات والاستخبارات",
      "استغلال الثغرات الأمنية",
      "اختبار الاختراق المتقدم"
    ]
  },
  {
    id: "cert-cloud",
    title: "شهادة الأمن السحابي",
    description: "إثبات قدرتك على تأمين البيئات السحابية والخدمات",
    icon: Cloud,
    category: "specialized",
    level: "expert",
    points: 250,
    duration: "8 ساعات",
    lessons: 20,
    underDevelopment: true,
    requirements: [
      "إكمال دورة الأمن السحابي",
      "اجتياز اختبار التقييم بنسبة 90%",
      "حل 10 تحديات عملية"
    ],
    skills: [
      "فهم مفاهيم الأمن السحابي",
      "تأمين AWS و Azure",
      "أمن الحاويات و Kubernetes"
    ]
  }
];

export default function CertificatePage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [showCertDetails, setShowCertDetails] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('certificates_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [userCertificates, setUserCertificates] = useState<string[]>([]);

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('certificates'));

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
      localStorage.setItem('certificates_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // تحميل شهادات المستخدم
  useEffect(() => {
    if (!user) return;
    
    const loadCertificates = () => {
      const certs = readJSON<any>(`user_certificates_${user.id}`, []);
      setUserCertificates(certs);
    };
    
    loadCertificates();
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
      basics: language === 'ar' ? 'أساسيات' : 'Basics',
      networking: language === 'ar' ? 'شبكات' : 'Networking',
      security: language === 'ar' ? 'أمن' : 'Security',
      advanced: language === 'ar' ? 'متقدم' : 'Advanced',
      specialized: language === 'ar' ? 'تخصصي' : 'Specialized'
    };
    return names[category as keyof typeof names] || category;
  };

  // تصفية الشهادات
  const filterCertificates = (certs: Certificate[]) => {
    return certs.filter(cert => {
      const matchFilter = filter === "all" || cert.category === filter;
      const matchSearch = cert.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          cert.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFilter && matchSearch;
    });
  };

  const filteredCertificates = filterCertificates(certificatesData);

  // ترجمات
  const tCert = {
    title: language === 'ar' ? '🎓 الشهادات' : '🎓 Certificates',
    description: language === 'ar' ? 'احصل على شهادات معتمدة في الأمن السيبراني' : 'Get certified in cybersecurity',
    myCertificates: language === 'ar' ? 'شهاداتي' : 'My Certificates',
    noCertificates: language === 'ar' ? 'لا توجد شهادات' : 'No certificates',
    getStarted: language === 'ar' ? 'ابدأ رحلتك للحصول على الشهادات' : 'Start your certification journey',
    level: language === 'ar' ? 'المستوى' : 'Level',
    points: language === 'ar' ? 'نقاط' : 'Points',
    duration: language === 'ar' ? 'المدة' : 'Duration',
    lessons: language === 'ar' ? 'دروس' : 'Lessons',
    requirements: language === 'ar' ? 'المتطلبات' : 'Requirements',
    skills: language === 'ar' ? 'المهارات' : 'Skills',
    viewDetails: language === 'ar' ? 'عرض التفاصيل' : 'View Details',
    start: language === 'ar' ? 'ابدأ' : 'Start',
    download: language === 'ar' ? 'تحميل الشهادة' : 'Download Certificate',
    share: language === 'ar' ? 'مشاركة' : 'Share',
    issued: language === 'ar' ? 'صدرت في' : 'Issued on',
    certificateId: language === 'ar' ? 'رقم الشهادة' : 'Certificate ID',
    underDevelopment: language === 'ar' ? '🚧 قيد التطوير' : '🚧 Under Development',
    search: language === 'ar' ? '🔍 ابحث عن شهادة...' : '🔍 Search certificates...',
    filter: language === 'ar' ? 'تصفية' : 'Filter',
    all: language === 'ar' ? 'الكل' : 'All',
    basics: language === 'ar' ? 'أساسيات' : 'Basics',
    networking: language === 'ar' ? 'شبكات' : 'Networking',
    security: language === 'ar' ? 'أمن' : 'Security',
    advanced: language === 'ar' ? 'متقدم' : 'Advanced',
    specialized: language === 'ar' ? 'تخصصي' : 'Specialized',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول لعرض شهاداتك' : 'Please login to view your certificates',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    noResults: language === 'ar' ? 'لا توجد نتائج' : 'No results found',
  };

  // ✅ إذا كانت الصيانة مفعلة على الشهادات
  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="certificates" />;
  }

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-amber-900/20 animate-gradient-xy"></div>
      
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
              <Award className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-amber-400 bg-clip-text text-transparent">
                  {tCert.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tCert.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* زر الثيم */}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tCert.dark : theme === 'light' ? tCert.light : tCert.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tCert.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tCert.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tCert.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* شهادات المستخدم */}
        {user && userCertificates.length > 0 && (
          <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 mb-8">
            <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
              <Trophy className="w-5 h-5 text-amber-400" />
              {tCert.myCertificates} ({userCertificates.length})
            </h3>
            <div className="flex flex-wrap gap-3">
              {userCertificates.map((certId) => {
                const cert = certificatesData.find(c => c.id === certId);
                if (!cert) return null;
                const Icon = cert.icon;
                return (
                  <div key={certId} className="bg-green-500/10 border border-green-500/30 rounded-xl px-4 py-2 flex items-center gap-2">
                    <Icon className="w-4 h-4 text-green-400" />
                    <span className="text-sm">{cert.title}</span>
                    <CheckCircle className="w-3 h-3 text-green-400" />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* البحث والتصفية */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input
              type="text"
              placeholder={tCert.search}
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
                {cat === "all" ? tCert.all : 
                 cat === "basics" ? tCert.basics :
                 cat === "networking" ? tCert.networking :
                 cat === "security" ? tCert.security :
                 cat === "advanced" ? tCert.advanced :
                 tCert.specialized}
              </button>
            ))}
          </div>
        </div>

        {/* الشهادات */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCertificates.length === 0 ? (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Award className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-lg">{tCert.noResults}</p>
            </div>
          ) : (
            filteredCertificates.map((cert) => {
              const Icon = cert.icon;
              const isIssued = userCertificates.includes(cert.id);
              const isUnderDevelopment = cert.underDevelopment || false;
              
              return (
                <div 
                  key={cert.id}
                  className={`bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 transition-all hover:scale-[1.02] hover:border-primary/50 ${
                    isIssued ? 'border-green-500/30 bg-green-500/5' : ''
                  } ${isUnderDevelopment ? 'border-amber-500/30' : ''}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                      <Icon className="w-7 h-7" />
                    </div>
                    {isIssued && (
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> {language === 'ar' ? 'مكتمل' : 'Completed'}
                      </span>
                    )}
                    {isUnderDevelopment && !isIssued && (
                      <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded-full flex items-center gap-1 animate-pulse">
                        <Construction className="w-3 h-3" /> {tCert.underDevelopment}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-foreground mb-2">{cert.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4">{cert.description}</p>

                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`text-xs px-2 py-1 rounded-full border ${getLevelColor(cert.level)}`}>
                      {getLevelName(cert.level)}
                    </span>
                    <span className="text-xs bg-secondary/20 text-muted-foreground px-2 py-1 rounded-full">
                      {getCategoryName(cert.category)}
                    </span>
                    <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-1 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3" /> {cert.points}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedCert(cert);
                      setShowCertDetails(true);
                    }}
                    className="w-full py-2.5 bg-primary/20 hover:bg-primary/30 text-primary rounded-xl text-sm font-medium transition flex items-center justify-center gap-2"
                  >
                    {isIssued ? (
                      <>
                        <Eye className="w-4 h-4" />
                        {language === 'ar' ? 'عرض الشهادة' : 'View Certificate'}
                      </>
                    ) : isUnderDevelopment ? (
                      <>
                        <Construction className="w-4 h-4" />
                        {language === 'ar' ? 'قيد التطوير' : 'In Development'}
                      </>
                    ) : (
                      <>
                        <Rocket className="w-4 h-4" />
                        {tCert.start}
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* نافذة تفاصيل الشهادة */}
      {showCertDetails && selectedCert && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Award className="w-6 h-6 text-primary" />
                {tCert.viewDetails}
              </h2>
              <button
                onClick={() => { setShowCertDetails(false); setSelectedCert(null); }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                  {selectedCert.icon && <selectedCert.icon className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold">{selectedCert.title}</h3>
                    {selectedCert.underDevelopment && (
                      <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                        <Construction className="w-3 h-3" /> {tCert.underDevelopment}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{selectedCert.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tCert.level}</p>
                  <p className="font-bold">{getLevelName(selectedCert.level)}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tCert.duration}</p>
                  <p className="font-bold">{selectedCert.duration}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tCert.lessons}</p>
                  <p className="font-bold">{selectedCert.lessons} {tCert.lessons}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tCert.points}</p>
                  <p className="font-bold text-amber-400">+{selectedCert.points}</p>
                </div>
              </div>

              {selectedCert.requirements && selectedCert.requirements.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tCert.requirements}</p>
                  <ul className="space-y-1">
                    {selectedCert.requirements.map((req, index) => (
                      <li key={index} className="text-sm flex items-center gap-2">
                        <Check className="w-4 h-4 text-green-400" />
                        {req}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedCert.skills && selectedCert.skills.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tCert.skills}</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedCert.skills.map((skill, index) => (
                      <span key={index} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedCert.underDevelopment && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center">
                  <Construction className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <p className="text-sm text-amber-400 font-medium">{tCert.underDevelopment}</p>
                  <p className="text-xs text-amber-400/70 mt-1">{language === 'ar' ? 'سيتم إطلاق هذه الشهادة قريباً' : 'This certificate will be launched soon'}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => { setShowCertDetails(false); setSelectedCert(null); }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {language === 'ar' ? 'إغلاق' : 'Close'}
                </button>
                {!selectedCert.underDevelopment && (
                  <button
                    className="flex-1 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition flex items-center justify-center gap-2"
                  >
                    <Rocket className="w-4 h-4" />
                    {tCert.start}
                  </button>
                )}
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