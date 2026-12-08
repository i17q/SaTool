import { logActivity } from "@/lib/activity";
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useLanguage } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import { 
  Search, Terminal, Activity, Globe, Shield, Zap, Lock, 
  Coins, ShoppingCart, Copy, Download, CheckCircle, Users, 
  Eye, TrendingUp, Filter, ChevronDown, Wifi, Database, Code, Key, Wrench
} from "lucide-react";

// ✅ استيراد نظام الصيانة

import { parseOr } from "@/lib/safe-storage";
import { toolCategories, catalogTools, LEGACY_CATEGORY } from "@/data/tools-catalog";
import { api } from "@/lib/api";
const getIcon = (name: string) => {
  const icons: Record<string, React.ElementType> = {
    Terminal, Activity, Globe, Shield, Zap, Search, Lock, 
    TrendingUp, Users, ShoppingCart, Copy, Download, Wifi, 
    Database, Code, Key
  };
  const Icon = icons[name] || Globe;
  return <Icon className="w-5 h-5" />;
};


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

// Old category ids used by uploaded tools and earlier versions.
const OLD_CAT: Record<string, string> = { networks: "network", security: "defense", development: "dev", encryption: "crypto", database: "dev" };
const normCat = (c: string) => OLD_CAT[c] || c;

const getAllTools = (uploadedTools: any[] = []) => {
  const legacy = defaultTools.map((t: any) => {
    const cat = LEGACY_CATEGORY[t.id];
    const meta = toolCategories.find((c) => c.id === cat);
    return cat && meta ? { ...t, category: cat, categoryName: meta.nameAr, categoryNameEn: meta.nameEn } : t;
  });
  return [...legacy, ...catalogTools, ...uploadedTools.filter((tool) => tool && tool.isActive !== false)];
};

export default function ToolsPage() {
  const { user, addPoints, removePoints } = useAuth();
  const { language, t } = useLanguage();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedTool, setSelectedTool] = useState<any>(null);
  const [purchasedTools, setPurchasedTools] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [tools, setTools] = useState<any[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // ✅ التحقق من الصيانة

  useEffect(() => {
    loadTools();
    loadPurchasedTools();
  }, [user]);

  const loadTools = async () => {
    try {
      const response = await api<{ config: Record<string, any> }>("GET", "/api/config");
      const uploaded = Array.isArray(response.config?.satool_uploaded_tools) ? response.config.satool_uploaded_tools : [];
      setTools(getAllTools(uploaded));
    } catch {
      // Keep the built-in catalog available if the configuration service is temporarily unavailable.
      setTools(getAllTools());
    }
  };

  const loadPurchasedTools = () => {
    if (!user) return;
    const purchased = localStorage.getItem(`satool_purchased_tools_${user.id}`);
    setPurchasedTools(purchased ? parseOr<any>(purchased, []) : []);
  };

  const purchaseTool = async (tool: any) => {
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
      const charged = await removePoints(tool.pointsCost);
      if (!charged) {
        setPurchasing(false);
        alert(language === 'ar' ? '⚠️ تعذر خصم النقاط. تحقق من رصيدك وحاول مرة أخرى' : '⚠️ Could not charge points. Check your balance and try again');
        return;
      }
    }
    
    const newPurchased = [...purchasedTools, tool.id];
    setPurchasedTools(newPurchased);
    localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify(newPurchased));
    logActivity(user.id, "tool", `فتحت الأداة "${tool.name}"`);
    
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
    const matchesCategory = selectedCategory === "all" || (selectedCategory === "premium" ? tool.isPremium : normCat(tool.category) === selectedCategory);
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

  // ✅ إذا كانت الصيانة مفعلة على الأدوات

  return (
    <div className="satool-tools-page relative overflow-hidden">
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

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        {/* Technical tools workspace */}
        <section className="relative overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-[#071321] text-white p-6 md:p-9 mb-7">
          <div className="absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(rgba(34,211,238,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(34,211,238,.07) 1px,transparent 1px)",backgroundSize:"34px 34px"}}/>
          <div className="relative z-10 grid lg:grid-cols-[1fr_260px] gap-7 items-center">
            <div><div className="text-xs tracking-[.25em] text-cyan-300 font-bold">SATOOL / TOOLKIT</div><div className="flex items-center gap-3 mt-4"><div className="rounded-2xl bg-cyan-300 text-slate-950 p-3"><Wrench className="w-7 h-7"/></div><h1 className="text-3xl md:text-5xl font-black">{tTools.title}</h1></div><p className="text-slate-300 mt-4 leading-7 max-w-2xl">{tTools.description}</p><div className="flex flex-wrap gap-2 mt-5"><span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-xs text-cyan-100">{tools.length} {language==='ar'?'أداة في المكتبة':'tools in library'}</span><span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs text-emerald-100">{language==='ar'?'أدوات مجانية ومدفوعة':'Free and premium tools'}</span></div></div>
            <div className="rounded-2xl border border-white/10 bg-white/[.04] p-5"><div className="text-xs text-slate-400 tracking-widest">YOUR WORKSPACE</div><div className="text-4xl font-black text-cyan-300 mt-2">{user?.points ?? 0}</div><div className="text-sm text-slate-400">{language==='ar'?'رصيد النقاط':'Points balance'}</div><div className="h-px bg-white/10 my-4"/><Link href="/my-tools" className="flex items-center justify-between text-sm text-cyan-200 hover:text-white"><span>{language==='ar'?'أدواتي المحفوظة':'My tools'}</span><span aria-hidden="true">←</span></Link></div>
          </div>
        </section>
        {/* شريط البحث والتصفية */}
        <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-4 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <input
                type="text"
                placeholder={tTools.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pr-12 pl-4 py-3 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div className="flex items-center text-sm text-muted-foreground px-2">
              {filteredTools.length} {language === 'ar' ? 'أدوات' : 'tools'}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            {toolCategories.map((category) => {
              const count = category.id === "all" ? tools.length
                : category.id === "premium" ? tools.filter((x: any) => x.isPremium).length
                : tools.filter((x: any) => normCat(x.category) === category.id).length;
              if (count === 0 && category.id !== "all") return null;
              const active = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition ${active ? 'bg-primary/20 border-primary text-primary' : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'}`}
                >
                  {language === 'ar' ? category.nameAr : category.nameEn} <span className="opacity-60">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* شبكة الأدوات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {filteredTools.map((tool, index) => {
            const isPurchased = purchasedTools.includes(tool.id);
            const displayName = language === 'ar' ? tool.name : (tool.nameEn || tool.name);
            const displayDesc = language === 'ar' ? tool.description : (tool.descriptionEn || tool.description);
            
            // ألوان متعددة لكل أداة
            const colors = [
              'from-blue-500/20 to-blue-600/10 border-blue-500/30 hover:border-blue-400',
              'from-purple-500/20 to-purple-600/10 border-purple-500/30 hover:border-purple-400',
              'from-pink-500/20 to-pink-600/10 border-pink-500/30 hover:border-pink-400',
              'from-green-500/20 to-green-600/10 border-green-500/30 hover:border-green-400',
              'from-orange-500/20 to-orange-600/10 border-orange-500/30 hover:border-orange-400',
              'from-cyan-500/20 to-cyan-600/10 border-cyan-500/30 hover:border-cyan-400',
              'from-red-500/20 to-red-600/10 border-red-500/30 hover:border-red-400',
              'from-indigo-500/20 to-indigo-600/10 border-indigo-500/30 hover:border-indigo-400',
              'from-teal-500/20 to-teal-600/10 border-teal-500/30 hover:border-teal-400',
              'from-amber-500/20 to-amber-600/10 border-amber-500/30 hover:border-amber-400',
            ];
            const colorIndex = index % colors.length;
            const colorClass = colors[colorIndex];
            
            return (
              <div 
                key={tool.id} 
                className={`group bg-gradient-to-br ${colorClass} rounded-2xl p-5 border transition-all duration-300 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2 backdrop-blur-sm relative overflow-hidden cursor-pointer`}
                onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)}
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-white/5 to-transparent"></div>
                
                <div className="absolute top-3 right-3 text-2xl font-black text-white/10 group-hover:text-white/20 transition-colors">
                  #{index + 1}
                </div>
                
                <div className="relative z-10">
                  <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-primary/10">
                    {getIcon(tool.icon)}
                  </div>
                  
                  <h3 className="text-lg font-bold text-foreground mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                    {displayName}
                  </h3>
                  
                  <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                    {displayDesc}
                  </p>
                  
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs bg-white/10 backdrop-blur-sm text-foreground/70 px-2.5 py-1 rounded-full border border-white/10">
                      {language === 'ar' ? tool.categoryName : (tool.categoryNameEn || tool.categoryName)}
                    </span>
                    {tool.pointsCost > 0 ? (
                      <span className="text-xs bg-amber-500/30 text-amber-300 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-500/30 backdrop-blur-sm">
                        <Coins className="w-3 h-3" /> {tool.pointsCost}
                      </span>
                    ) : (
                      <span className="text-xs bg-green-500/30 text-green-300 px-2.5 py-1 rounded-full border border-green-500/30 backdrop-blur-sm">
                        {language === 'ar' ? 'مجاني' : 'Free'}
                      </span>
                    )}
                  </div>
                  
                  <button 
                    className={`w-full py-2.5 backdrop-blur-sm text-foreground rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 border group-hover:shadow-lg ${
                      isPurchased 
                        ? 'bg-primary/20 hover:bg-primary/30 border-primary/30 hover:border-primary/50' 
                        : 'bg-white/10 hover:bg-white/20 border-white/10 hover:border-white/20'
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    {isPurchased 
                      ? tTools.viewCode
                      : (tool.pointsCost > 0 ? `${tTools.purchaseWith} (${tool.pointsCost})` : tTools.getFree)
                    }
                  </button>
                </div>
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
    </div>
  );
}