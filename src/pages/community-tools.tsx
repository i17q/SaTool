import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  Globe, 
  Users, 
  Wrench, 
  Shield, 
  Star, 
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
  MessageCircle,
  Crown,
  Gem,
  Sparkles,
  Zap,
  Rocket,
  Target,
  BookOpen,
  Award,
  Trophy,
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
  Network
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

// بيانات الأدوات المجتمعية
interface CommunityTool {
  id: string;
  title: string;
  description: string;
  icon: any;
  category: "security" | "networking" | "development" | "automation" | "analysis";
  level: "beginner" | "intermediate" | "advanced" | "expert";
  points: number;
  downloads: number;
  rating: number;
  author: string;
  authorId: number;
  createdAt: string;
  updatedAt: string;
  verified: boolean;
  featured?: boolean;
  tags: string[];
  code: string;
  usage: string;
  underDevelopment?: boolean;
}

const communityToolsData: CommunityTool[] = [
  {
    id: "tool-1",
    title: "ماسح المنافذ المتقدم",
    description: "أداة لمسح المنافذ المفتوحة وتحديد الخدمات العاملة عليها",
    icon: Network,
    category: "networking",
    level: "intermediate",
    points: 50,
    downloads: 1247,
    rating: 4.8,
    author: "أحمد محمد",
    authorId: 1,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    verified: true,
    featured: true,
    tags: ["nmap", "ports", "scanning"],
    code: `import socket\nimport threading\n\ndef scan_port(host, port):\n    try:\n        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\n        sock.settimeout(1)\n        result = sock.connect_ex((host, port))\n        if result == 0:\n            return True\n        return False\n    except:\n        return False\n\ndef scan_ports(host, start_port, end_port):\n    open_ports = []\n    for port in range(start_port, end_port + 1):\n        if scan_port(host, port):\n            open_ports.append(port)\n    return open_ports`,
    usage: "scan_ports('192.168.1.1', 1, 1024)",
    underDevelopment: true
  },
  {
    id: "tool-2",
    title: "محلل الحزم الذكي",
    description: "أداة لتحليل حزم الشبكة واكتشاف الأنشطة المشبوهة",
    icon: Eye,
    category: "analysis",
    level: "advanced",
    points: 75,
    downloads: 856,
    rating: 4.6,
    author: "سارة أحمد",
    authorId: 2,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(),
    verified: true,
    tags: ["packet", "analysis", "wireshark"],
    code: `import pyshark\n\ndef analyze_packets(interface='eth0', count=100):\n    capture = pyshark.LiveCapture(interface=interface)\n    packets = []\n    for packet in capture.sniff_continuously(packet_count=count):\n        packets.append({\n            'src': packet.ip.src,\n            'dst': packet.ip.dst,\n            'protocol': packet.transport_layer,\n            'length': packet.length\n        })\n    return packets`,
    usage: "analyze_packets('eth0', 50)",
    underDevelopment: true
  },
  {
    id: "tool-3",
    title: "مولد كلمات مرور قوية",
    description: "أداة لإنشاء كلمات مرور عشوائية وآمنة بمستويات مختلفة",
    icon: Lock,
    category: "security",
    level: "beginner",
    points: 25,
    downloads: 2341,
    rating: 4.9,
    author: "خالد علي",
    authorId: 3,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    verified: true,
    featured: true,
    tags: ["password", "generator", "security"],
    code: `import random\nimport string\n\ndef generate_password(length=16, use_special=True):\n    chars = string.ascii_letters + string.digits\n    if use_special:\n        chars += "!@#$%^&*"\n    return ''.join(random.choice(chars) for _ in range(length))`,
    usage: "generate_password(20, True)",
    underDevelopment: true
  },
  {
    id: "tool-4",
    title: "محلل الثغرات السريع",
    description: "أداة لاكتشاف الثغرات الأمنية الشائعة في تطبيقات الويب",
    icon: Shield,
    category: "security",
    level: "advanced",
    points: 100,
    downloads: 523,
    rating: 4.5,
    author: "نورة سعيد",
    authorId: 4,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    verified: true,
    tags: ["vulnerability", "web", "scanning"],
    code: `import requests\n\ndef check_vulnerabilities(url):\n    vulnerabilities = []\n    # فحص SQL Injection\n    payloads = ["' OR '1'='1", "' OR 1=1--", "'; DROP TABLE users--"]\n    for payload in payloads:\n        try:\n            response = requests.get(f"{url}?id={payload}", timeout=5)\n            if "sql" in response.text.lower() or "error" in response.text.lower():\n                vulnerabilities.append(f"SQL Injection: {payload}")\n        except:\n            pass\n    return vulnerabilities`,
    usage: "check_vulnerabilities('https://example.com/page')",
    underDevelopment: true
  },
  {
    id: "tool-5",
    title: "أتمتة المهام الأمنية",
    description: "أداة لأتمتة المهام الأمنية المتكررة باستخدام بايثون",
    icon: Zap,
    category: "automation",
    level: "intermediate",
    points: 60,
    downloads: 312,
    rating: 4.3,
    author: "محمد حسن",
    authorId: 5,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 8).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    verified: false,
    tags: ["automation", "python", "security"],
    code: `import subprocess\nimport time\n\ndef security_automation():\n    tasks = [\n        ("فحص المنافذ المفتوحة", "nmap -p 1-1024 localhost"),\n        ("فحص التحديثات", "apt list --upgradable"),\n        ("فحص السجلات", "tail -n 50 /var/log/syslog")\n    ]\n    results = []\n    for name, command in tasks:\n        try:\n            output = subprocess.check_output(command.split(), text=True)\n            results.append({name: output})\n        except:\n            results.append({name: "فشل التنفيذ"})\n        time.sleep(1)\n    return results`,
    usage: "security_automation()",
    underDevelopment: true
  }
];

export default function CommunityToolsPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('community_tools_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [selectedTool, setSelectedTool] = useState<CommunityTool | null>(null);
  const [showToolDetails, setShowToolDetails] = useState(false);
  const [sortBy, setSortBy] = useState<"rating" | "downloads" | "newest">("rating");

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('community-tools'));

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
      localStorage.setItem('community_tools_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // ترشيح الأدوات
  const filteredTools = communityToolsData
    .filter(tool => {
      const matchSearch = tool.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          tool.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchCategory = filter === "all" || tool.category === filter;
      return matchSearch && matchCategory;
    })
    .sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "downloads") return b.downloads - a.downloads;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  // ترجمات
  const tCommunityTools = {
    title: language === 'ar' ? '🌐 أدوات المجتمع' : '🌐 Community Tools',
    description: language === 'ar' ? 'اكتشف الأدوات التي صنعها مجتمع SaTool' : 'Discover tools made by the SaTool community',
    search: language === 'ar' ? '🔍 ابحث عن أداة...' : '🔍 Search for a tool...',
    filter: language === 'ar' ? 'تصفية' : 'Filter',
    all: language === 'ar' ? 'الكل' : 'All',
    security: language === 'ar' ? '🔒 أمن' : '🔒 Security',
    networking: language === 'ar' ? '🌐 شبكات' : '🌐 Networks',
    development: language === 'ar' ? '💻 تطوير' : '💻 Development',
    automation: language === 'ar' ? '⚡ أتمتة' : '⚡ Automation',
    analysis: language === 'ar' ? '📊 تحليل' : '📊 Analysis',
    sortBy: language === 'ar' ? 'ترتيب حسب' : 'Sort by',
    rating: language === 'ar' ? '⭐ التقييم' : '⭐ Rating',
    downloads: language === 'ar' ? '📥 التحميلات' : '📥 Downloads',
    newest: language === 'ar' ? '🆕 الأحدث' : '🆕 Newest',
    details: language === 'ar' ? 'تفاصيل الأداة' : 'Tool Details',
    author: language === 'ar' ? 'المطور' : 'Developer',
    category: language === 'ar' ? 'التصنيف' : 'Category',
    level: language === 'ar' ? 'المستوى' : 'Level',
    points: language === 'ar' ? 'نقاط' : 'Points',
    downloadsCount: language === 'ar' ? 'تحميل' : 'downloads',
    ratingValue: language === 'ar' ? 'تقييم' : 'rating',
    verified: language === 'ar' ? '✅ موثوق' : '✅ Verified',
    notVerified: language === 'ar' ? '❌ غير موثوق' : '❌ Not Verified',
    featured: language === 'ar' ? '🌟 مميز' : '🌟 Featured',
    tags: language === 'ar' ? '🏷️ الوسوم' : '🏷️ Tags',
    code: language === 'ar' ? '💻 الكود' : '💻 Code',
    usage: language === 'ar' ? '📖 طريقة الاستخدام' : '📖 Usage',
    download: language === 'ar' ? '📥 تحميل' : '📥 Download',
    copyCode: language === 'ar' ? '📋 نسخ الكود' : '📋 Copy Code',
    close: language === 'ar' ? 'إغلاق' : 'Close',
    noTools: language === 'ar' ? 'لا توجد أدوات' : 'No tools found',
    underDevelopment: language === 'ar' ? '🚧 قيد التطوير' : '🚧 Under Development',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول لتحميل الأدوات' : 'Please login to download tools',
  };

  // عرض النجوم للتقييم
  const renderRating = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star 
            key={i} 
            className={`w-4 h-4 ${i < Math.floor(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-500'}`} 
          />
        ))}
        <span className="text-xs text-muted-foreground ml-1">({rating})</span>
      </div>
    );
  };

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

  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="community-tools" />;
  }

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-cyan-900/20 animate-gradient-xy"></div>
      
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
              <Globe className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
                  {tCommunityTools.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tCommunityTools.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tCommunityTools.dark : theme === 'light' ? tCommunityTools.light : tCommunityTools.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tCommunityTools.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tCommunityTools.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tCommunityTools.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* البحث والتصفية */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input
              type="text"
              placeholder={tCommunityTools.search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {["all", "security", "networking", "development", "automation", "analysis"].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm transition ${
                  filter === cat 
                    ? 'bg-primary/20 text-primary border border-primary/30' 
                    : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
                }`}
              >
                {cat === "all" ? tCommunityTools.all : 
                 cat === "security" ? tCommunityTools.security :
                 cat === "networking" ? tCommunityTools.networking :
                 cat === "development" ? tCommunityTools.development :
                 cat === "automation" ? tCommunityTools.automation :
                 tCommunityTools.analysis}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary text-sm"
            >
              <option value="rating">{tCommunityTools.rating}</option>
              <option value="downloads">{tCommunityTools.downloads}</option>
              <option value="newest">{tCommunityTools.newest}</option>
            </select>
          </div>
        </div>

        {/* قائمة الأدوات */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTools.length === 0 ? (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Globe className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-lg">{tCommunityTools.noTools}</p>
            </div>
          ) : (
            filteredTools.map((tool) => {
              const Icon = tool.icon;
              const isUnderDevelopment = tool.underDevelopment || false;
              
              return (
                <div 
                  key={tool.id}
                  className={`bg-card/80 backdrop-blur-sm border rounded-2xl p-6 transition-all hover:scale-[1.02] ${
                    tool.featured 
                      ? 'border-primary/50 shadow-lg shadow-primary/10' 
                      : 'border-border/50 hover:border-primary/30'
                  } ${isUnderDevelopment ? 'border-amber-500/30' : ''}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                      <Icon className="w-7 h-7" />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {tool.verified && (
                        <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                          {tCommunityTools.verified}
                        </span>
                      )}
                      {tool.featured && (
                        <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full">
                          {tCommunityTools.featured}
                        </span>
                      )}
                      {isUnderDevelopment && (
                        <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full animate-pulse">
                          {tCommunityTools.underDevelopment}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-foreground mb-2">{tool.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{tool.description}</p>

                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`text-xs px-2 py-1 rounded-full border ${getLevelColor(tool.level)}`}>
                      {getLevelName(tool.level)}
                    </span>
                    <span className="text-xs bg-secondary/20 text-muted-foreground px-2 py-1 rounded-full">
                      {language === 'ar' ? 
                        tool.category === "security" ? tCommunityTools.security :
                        tool.category === "networking" ? tCommunityTools.networking :
                        tool.category === "development" ? tCommunityTools.development :
                        tool.category === "automation" ? tCommunityTools.automation :
                        tCommunityTools.analysis
                        : tool.category}
                    </span>
                    <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-1 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3" /> {tool.points}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Users className="w-3 h-3" />
                      {tool.author}
                    </div>
                    {renderRating(tool.rating)}
                  </div>

                  <button
                    onClick={() => {
                      setSelectedTool(tool);
                      setShowToolDetails(true);
                    }}
                    className="w-full py-2.5 bg-primary/20 hover:bg-primary/30 text-primary rounded-xl text-sm font-medium transition flex items-center justify-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    {tCommunityTools.details}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* نافذة تفاصيل الأداة */}
      {showToolDetails && selectedTool && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Wrench className="w-6 h-6 text-primary" />
                {tCommunityTools.details}
              </h2>
              <button
                onClick={() => { setShowToolDetails(false); setSelectedTool(null); }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                  {selectedTool.icon && <selectedTool.icon className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold">{selectedTool.title}</h3>
                    {selectedTool.verified && (
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                        {tCommunityTools.verified}
                      </span>
                    )}
                    {selectedTool.featured && (
                      <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full">
                        {tCommunityTools.featured}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{selectedTool.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tCommunityTools.author}</p>
                  <p className="font-bold">{selectedTool.author}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tCommunityTools.level}</p>
                  <p className="font-bold">{getLevelName(selectedTool.level)}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tCommunityTools.downloadsCount}</p>
                  <p className="font-bold">{selectedTool.downloads}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tCommunityTools.ratingValue}</p>
                  <div>{renderRating(selectedTool.rating)}</div>
                </div>
              </div>

              {selectedTool.tags && selectedTool.tags.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tCommunityTools.tags}</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedTool.tags.map((tag, index) => (
                      <span key={index} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedTool.code && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tCommunityTools.code}</p>
                  <pre className="bg-black p-4 rounded-xl text-sm text-green-400 overflow-x-auto max-h-48">
                    {selectedTool.code}
                  </pre>
                </div>
              )}

              {selectedTool.usage && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tCommunityTools.usage}</p>
                  <div className="bg-secondary/10 rounded-xl p-3 text-sm font-mono">
                    {selectedTool.usage}
                  </div>
                </div>
              )}

              {selectedTool.underDevelopment && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center">
                  <Construction className="w-8 h-8 text-amber-400 mx-auto mb-2 animate-pulse" />
                  <p className="text-sm text-amber-400 font-medium">{tCommunityTools.underDevelopment}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => { setShowToolDetails(false); setSelectedTool(null); }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {tCommunityTools.close}
                </button>
                <button
                  onClick={() => {
                    if (!user) {
                      alert(tCommunityTools.loginRequired);
                      return;
                    }
                    alert(language === 'ar' ? '📥 جاري تحميل الأداة...' : '📥 Downloading tool...');
                  }}
                  className="flex-1 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  {tCommunityTools.download}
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