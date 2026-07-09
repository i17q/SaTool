import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { 
  Search, Terminal, Activity, Globe, Shield, Zap, Lock, 
  Coins, ShoppingCart, Copy, Download, CheckCircle, Users, 
  Eye, TrendingUp, Filter, ChevronDown, Wifi, Database, Code, Key,
  Sun, Moon, Laptop, ChevronDown as ChevronDownIcon
} from "lucide-react";

const getIcon = (name: string) => {
  const icons: Record<string, React.ElementType> = {
    Terminal, Activity, Globe, Shield, Zap, Search, Lock, 
    TrendingUp, Users, ShoppingCart, Copy, Download, Wifi, 
    Database, Code, Key
  };
  const Icon = icons[name] || Globe;
  return <Icon className="w-5 h-5" />;
};

// تصنيفات الأدوات
const toolCategories = [
  { id: "all", nameAr: "📋 الكل", nameEn: "📋 All", icon: "Globe" },
  { id: "networks", nameAr: "🌐 الشبكات", nameEn: "🌐 Networks", icon: "Wifi" },
  { id: "security", nameAr: "🔒 الأمان", nameEn: "🔒 Security", icon: "Shield" },
  { id: "development", nameAr: "💻 التطوير", nameEn: "💻 Development", icon: "Code" },
  { id: "database", nameAr: "🗄️ قواعد البيانات", nameEn: "🗄️ Databases", icon: "Database" },
  { id: "encryption", nameAr: "🔐 التشفير", nameEn: "🔐 Encryption", icon: "Lock" },
  { id: "premium", nameAr: "⭐ المميزة", nameEn: "⭐ Premium", icon: "TrendingUp" },
];

// الأدوات الافتراضية
const defaultTools = [
  { 
    id: 1, 
    name: "بحث IP", 
    nameEn: "IP Lookup",
    description: "اعرف معلومات أي عنوان IP",
    descriptionEn: "Get information about any IP address",
    icon: "Globe", 
    category: "networks",
    categoryName: "شبكات",
    categoryNameEn: "Networks",
    isPremium: false, 
    slug: "ip-lookup", 
    pointsCost: 0, 
    code: `import requests\n\ndef get_ip_info(ip):\n    try:\n        response = requests.get(f'http://ip-api.com/json/{ip}')\n        data = response.json()\n        return {\n            "IP": ip,\n            "الدولة": data.get('country'),\n            "المدينة": data.get('city'),\n            "مزود الخدمة": data.get('isp')\n        }\n    except:\n        return {"error": "حدث خطأ"}` 
  },
  { 
    id: 2, 
    name: "فحص DNS", 
    nameEn: "DNS Lookup",
    description: "استعلم عن سجلات DNS",
    descriptionEn: "Query DNS records",
    icon: "Activity", 
    category: "networks",
    categoryName: "شبكات",
    categoryNameEn: "Networks",
    isPremium: false, 
    slug: "dns-lookup", 
    pointsCost: 0, 
    code: `import dns.resolver\n\ndef dns_lookup(domain, record_type='A'):\n    try:\n        answers = dns.resolver.resolve(domain, record_type)\n        return [str(rdata) for rdata in answers]\n    except:\n        return ["لم يتم العثور على سجلات"]` 
  },
  { 
    id: 3, 
    name: "اختبار Ping", 
    nameEn: "Ping Test",
    description: "اختبر سرعة الاستجابة",
    descriptionEn: "Test response speed",
    icon: "Zap", 
    category: "networks",
    categoryName: "شبكات",
    categoryNameEn: "Networks",
    isPremium: false, 
    slug: "ping", 
    pointsCost: 0, 
    code: `import subprocess\nimport platform\n\ndef ping_host(host):\n    param = '-n' if platform.system().lower() == 'windows' else '-c'\n    command = ['ping', param, '4', host]\n    result = subprocess.run(command, capture_output=True, text=True)\n    return result.stdout` 
  },
  { 
    id: 4, 
    name: "HTTP Headers", 
    nameEn: "HTTP Headers",
    description: "اعرض ترويسات HTTP",
    descriptionEn: "View HTTP headers",
    icon: "Globe", 
    category: "development",
    categoryName: "تطوير",
    categoryNameEn: "Development",
    isPremium: false, 
    slug: "http-headers", 
    pointsCost: 0, 
    code: `import requests\n\ndef get_headers(url):\n    try:\n        response = requests.get(url, timeout=10)\n        return dict(response.headers)\n    except:\n        return {"error": "حدث خطأ"}` 
  },
  { 
    id: 5, 
    name: "مولد كلمة مرور", 
    nameEn: "Password Generator",
    description: "أنشئ كلمات مرور قوية",
    descriptionEn: "Generate strong passwords",
    icon: "Lock", 
    category: "encryption",
    categoryName: "تشفير",
    categoryNameEn: "Encryption",
    isPremium: false, 
    slug: "password-gen", 
    pointsCost: 0, 
    code: `import random\nimport string\n\ndef generate_password(length=16):\n    chars = string.ascii_letters + string.digits + "!@#$%^&*"\n    return ''.join(random.choice(chars) for _ in range(length))` 
  },
  { 
    id: 6, 
    name: "محرر JSON", 
    nameEn: "JSON Editor",
    description: "تحقق من صحة JSON ونسّقه",
    descriptionEn: "Validate and format JSON",
    icon: "Terminal", 
    category: "development",
    categoryName: "تطوير",
    categoryNameEn: "Development",
    isPremium: false, 
    slug: "json-editor", 
    pointsCost: 0, 
    code: `import json\n\ndef format_json(json_string):\n    try:\n        parsed = json.loads(json_string)\n        return json.dumps(parsed, indent=2, ensure_ascii=False)\n    except json.JSONDecodeError as e:\n        return f"خطأ: {e}"` 
  },
  { 
    id: 7, 
    name: "مسح المنافذ", 
    nameEn: "Port Scanner",
    description: "اكتشف المنافذ المفتوحة على جهاز",
    descriptionEn: "Discover open ports on a device",
    icon: "Shield", 
    category: "security",
    categoryName: "أمان",
    categoryNameEn: "Security",
    isPremium: true, 
    slug: "port-scanner", 
    pointsCost: 50, 
    code: `import socket\n\ndef scan_ports(host, start_port=1, end_port=1024):\n    open_ports = []\n    for port in range(start_port, end_port + 1):\n        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)\n        sock.settimeout(0.5)\n        result = sock.connect_ex((host, port))\n        if result == 0:\n            open_ports.append(port)\n        sock.close()\n    return open_ports` 
  },
  { 
    id: 8, 
    name: "تشفير الملفات", 
    nameEn: "File Encryptor",
    description: "تشفير وفك تشفير الملفات بـ AES",
    descriptionEn: "Encrypt and decrypt files with AES",
    icon: "Key", 
    category: "encryption",
    categoryName: "تشفير",
    categoryNameEn: "Encryption",
    isPremium: true, 
    slug: "file-encryptor", 
    pointsCost: 75, 
    code: `from Crypto.Cipher import AES\nimport base64\n\ndef encrypt_file(data, key):\n    cipher = AES.new(key.encode(), AES.MODE_EAX)\n    ciphertext, tag = cipher.encrypt_and_digest(data.encode())\n    return base64.b64encode(cipher.nonce + ciphertext).decode()` 
  },
];

const getAllTools = () => {
  const stored = localStorage.getItem("satool_uploaded_tools");
  const uploadedTools = stored ? JSON.parse(stored) : [];
  return [...defaultTools, ...uploadedTools];
};

export default function ToolsPage() {
  const { user, addPoints, removePoints } = useAuth();
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('tools_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedTool, setSelectedTool] = useState<any>(null);
  const [purchasedTools, setPurchasedTools] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [tools, setTools] = useState<any[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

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
      localStorage.setItem('tools_theme', theme);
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
    loadTools();
    loadPurchasedTools();
  }, [user]);

  const loadTools = () => {
    const allTools = getAllTools();
    setTools(allTools);
  };

  const loadPurchasedTools = () => {
    if (!user) return;
    const purchased = localStorage.getItem(`satool_purchased_tools_${user.id}`);
    setPurchasedTools(purchased ? JSON.parse(purchased) : []);
  };

  const purchaseTool = (tool: any) => {
    if (!user) {
      alert(language === 'ar' ? 'يجب تسجيل الدخول أولاً' : 'Please login first');
      return;
    }
    
    if (purchasedTools.includes(tool.id)) {
      setSelectedTool(tool);
      return;
    }
    
    const userPoints = parseInt(localStorage.getItem(`user_points_${user.id}`) || user.points?.toString() || "0");
    if (tool.pointsCost > 0 && userPoints < tool.pointsCost) {
      alert(`⚠️ ${language === 'ar' ? 'رصيدك غير كافٍ. تحتاج' : 'Insufficient balance. You need'} ${tool.pointsCost} ${language === 'ar' ? 'نقطة' : 'points'}`);
      return;
    }
    
    setPurchasing(true);
    
    if (tool.pointsCost > 0 && removePoints) {
      removePoints(tool.pointsCost);
    }
    
    const newPurchased = [...purchasedTools, tool.id];
    setPurchasedTools(newPurchased);
    localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify(newPurchased));
    
    setPurchasing(false);
    alert(`✅ ${language === 'ar' ? 'تم شراء' : 'Purchased'} "${tool.name}" ${language === 'ar' ? 'بنجاح!' : 'successfully!'}`);
    setSelectedTool(tool);
  };

  const copyCode = () => {
    if (selectedTool) {
      navigator.clipboard.writeText(selectedTool.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadCode = () => {
    if (selectedTool) {
      const blob = new Blob([selectedTool.code], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selectedTool.name.replace(/\s+/g, "_")}.py`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // تصفية الأدوات
  const filteredTools = tools.filter(tool => {
    const searchTerm = search.toLowerCase();
    const nameMatch = tool.name.toLowerCase().includes(searchTerm) || 
                      (tool.nameEn && tool.nameEn.toLowerCase().includes(searchTerm));
    const descMatch = tool.description.toLowerCase().includes(searchTerm) ||
                      (tool.descriptionEn && tool.descriptionEn.toLowerCase().includes(searchTerm));
    const matchesSearch = nameMatch || descMatch;
    const matchesCategory = selectedCategory === "all" || tool.category === selectedCategory;
    const matchesPremium = selectedCategory === "premium" ? tool.isPremium : true;
    return matchesSearch && matchesCategory && matchesPremium;
  });

  // ترجمات
  const tTools = {
    title: language === 'ar' ? '🔧 الأدوات' : '🔧 Tools',
    description: language === 'ar' ? 'مجموعة من الأدوات التقنية الجاهزة للاستخدام' : 'A collection of ready-to-use technical tools',
    welcome: language === 'ar' ? 'مرحباً' : 'Welcome',
    points: language === 'ar' ? 'نقطة' : 'points',
    searchPlaceholder: language === 'ar' ? '🔍 ابحث عن أداة...' : '🔍 Search for a tool...',
    free: language === 'ar' ? '🎁 مجاني' : '🎁 Free',
    premium: language === 'ar' ? '⭐ مميزة' : '⭐ Premium',
    buy: language === 'ar' ? 'شراء' : 'Buy',
    viewCode: language === 'ar' ? 'عرض الكود' : 'View Code',
    getFree: language === 'ar' ? 'احصل عليها مجاناً' : 'Get for free',
    purchaseWith: language === 'ar' ? 'شراء' : 'Purchase with',
    pointsCost: language === 'ar' ? 'نقاط' : 'points',
    copyCode: language === 'ar' ? 'نسخ الكود' : 'Copy Code',
    download: language === 'ar' ? 'تحميل الملف' : 'Download File',
    copied: language === 'ar' ? 'تم النسخ' : 'Copied',
    back: language === 'ar' ? '← العودة للأدوات' : '← Back to tools',
    purchased: language === 'ar' ? '✅ تم الشراء! يمكنك نسخ الكود أو تحميله.' : '✅ Purchased! You can copy or download the code.',
    noTools: language === 'ar' ? 'لا توجد أدوات مطابقة للبحث' : 'No tools match your search',
    resetFilters: language === 'ar' ? 'إعادة تعيين الفلتر' : 'Reset filters',
    allCategories: language === 'ar' ? '📋 الكل' : '📋 All',
    networks: language === 'ar' ? '🌐 الشبكات' : '🌐 Networks',
    security: language === 'ar' ? '🔒 الأمان' : '🔒 Security',
    development: language === 'ar' ? '💻 التطوير' : '💻 Development',
    databases: language === 'ar' ? '🗄️ قواعد البيانات' : '🗄️ Databases',
    encryption: language === 'ar' ? '🔐 التشفير' : '🔐 Encryption',
    premiumLabel: language === 'ar' ? '⭐ المميزة' : '⭐ Premium',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
  };

  if (selectedTool) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <button onClick={() => setSelectedTool(null)} className="text-muted-foreground hover:text-white mb-6 inline-block">
          {tTools.back}
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold text-white mb-2">{selectedTool.name}</h1>
          <p className="text-muted-foreground mb-2">{selectedTool.description}</p>
          <div className="flex gap-2 mb-4 flex-wrap">
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">{selectedTool.categoryName}</span>
            {selectedTool.isPremium && (
              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded flex items-center gap-1">⭐ {language === 'ar' ? 'مميزة' : 'Premium'}</span>
            )}
            {selectedTool.pointsCost > 0 ? (
              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {selectedTool.pointsCost}</span>
            ) : (
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">🎁 {language === 'ar' ? 'مجاني' : 'Free'}</span>
            )}
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 my-4">
            <p className="text-sm text-green-400">{tTools.purchased}</p>
          </div>
          <div className="flex flex-wrap gap-3 mb-4">
            <button onClick={copyCode} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 hover:bg-blue-700 transition">
              {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? tTools.copied : tTools.copyCode}
            </button>
            <button onClick={downloadCode} className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2 hover:bg-green-700 transition">
              <Download className="w-4 h-4" /> {tTools.download}
            </button>
          </div>
          <pre className="bg-black p-4 rounded-lg overflow-x-auto text-sm text-green-400 whitespace-pre-wrap max-h-96 border border-gray-800">
            {selectedTool.code}
          </pre>
        </div>
      </div>
    );
  }

  // الحصول على اسم التصنيف المحدد
  const getSelectedCategoryName = () => {
    const cat = toolCategories.find(c => c.id === selectedCategory);
    if (!cat) return language === 'ar' ? '📋 الكل' : '📋 All';
    return language === 'ar' ? cat.nameAr : cat.nameEn;
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">{tTools.title}</h1>
            <p className="text-muted-foreground">{tTools.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {user && (
              <div className="bg-primary/10 border border-primary/20 rounded-xl px-4 py-2">
                <p className="text-sm text-primary">✨ {tTools.welcome} {user.displayName} | {language === 'ar' ? 'رصيدك' : 'Balance'}: <span className="font-bold">{user.points}</span> {tTools.points}</p>
              </div>
            )}
            
            {/* زر الثيم */}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tTools.dark : theme === 'light' ? tTools.light : tTools.system}
                <ChevronDownIcon className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tTools.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tTools.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tTools.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* البحث والتصفية */}
      <div className="mb-8 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input
            type="text"
            placeholder={tTools.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary transition"
          />
        </div>

        {/* Dropdown للتصنيفات */}
        <div className="relative md:w-64">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="w-full px-4 py-2.5 bg-card border border-border rounded-xl text-white flex items-center justify-between hover:border-primary/50 transition"
          >
            <span className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              {getSelectedCategoryName()}
            </span>
            <ChevronDown className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isDropdownOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
              {toolCategories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => {
                    setSelectedCategory(category.id);
                    setIsDropdownOpen(false);
                  }}
                  className={`w-full px-4 py-2.5 text-right text-sm hover:bg-secondary/30 transition flex items-center gap-2 ${
                    selectedCategory === category.id ? 'bg-primary/20 text-primary' : 'text-foreground'
                  }`}
                >
                  <span className="text-lg">{language === 'ar' ? category.nameAr : category.nameEn}</span>
                  {selectedCategory === category.id && (
                    <span className="mr-auto text-primary">✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center text-sm text-muted-foreground px-2">
          {filteredTools.length} {language === 'ar' ? 'أدوات' : 'tools'}
        </div>
      </div>

      {/* شبكة الأدوات */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredTools.map((tool) => {
          const isPurchased = purchasedTools.includes(tool.id);
          const categoryInfo = toolCategories.find(c => c.id === tool.category);
          const displayName = language === 'ar' ? tool.name : (tool.nameEn || tool.name);
          const displayDesc = language === 'ar' ? tool.description : (tool.descriptionEn || tool.description);
          
          return (
            <div key={tool.id} className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 transition-all hover:shadow-lg hover:shadow-primary/5 group">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 bg-background border border-border rounded-lg flex items-center justify-center text-primary group-hover:border-primary/50 transition">
                  {getIcon(tool.icon)}
                </div>
                {tool.isPremium && (
                  <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded flex items-center gap-1">
                    ⭐ {language === 'ar' ? 'مميزة' : 'Premium'}
                  </span>
                )}
              </div>
              
              <h3 className="text-lg font-bold text-white mb-1">{displayName}</h3>
              <p className="text-muted-foreground text-sm line-clamp-2">{displayDesc}</p>
              
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs bg-secondary/50 px-2 py-1 rounded flex items-center gap-1">
                  {language === 'ar' ? tool.categoryName : (tool.categoryNameEn || tool.categoryName)}
                </span>
                {tool.pointsCost > 0 ? (
                  <span className="text-xs bg-amber-500/10 text-amber-500 px-2 py-1 rounded flex items-center gap-1">
                    <Coins className="w-3 h-3" /> {tool.pointsCost}
                  </span>
                ) : (
                  <span className="text-xs bg-green-500/10 text-green-400 px-2 py-1 rounded">{language === 'ar' ? 'مجاني' : 'Free'}</span>
                )}
              </div>

              <button
                onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)}
                disabled={purchasing}
                className={`w-full mt-4 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition ${
                  isPurchased 
                    ? 'bg-primary/20 text-primary hover:bg-primary/30' 
                    : 'bg-primary text-white hover:bg-primary/90'
                } disabled:opacity-50`}
              >
                <ShoppingCart className="w-4 h-4" />
                {isPurchased 
                  ? tTools.viewCode
                  : (tool.pointsCost > 0 ? `${tTools.purchaseWith} (${tool.pointsCost} ${tTools.pointsCost})` : tTools.getFree)
                }
              </button>
            </div>
          );
        })}
      </div>

      {filteredTools.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <div className="text-4xl mb-4">🔍</div>
          <p className="text-lg">{tTools.noTools}</p>
          <p className="text-sm mt-1">{language === 'ar' ? 'جرب تغيير كلمات البحث أو اختيار تصنيف آخر' : 'Try changing your search or selecting a different category'}</p>
          <button 
            onClick={() => { setSearch(""); setSelectedCategory("all"); }}
            className="mt-4 px-4 py-2 bg-primary/20 text-primary rounded-lg text-sm hover:bg-primary/30 transition"
          >
            {tTools.resetFilters}
          </button>
        </div>
      )}
    </div>
  );
}
