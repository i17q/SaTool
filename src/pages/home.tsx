import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { Search, Terminal, Activity, Globe, Shield, Zap, Users, Eye, ChevronLeft, Lock, Coins, TrendingUp, ShoppingCart, Copy, Download, CheckCircle } from "lucide-react";

const getIcon = (name: string) => {
  const icons: Record<string, React.ElementType> = {
    Terminal, Activity, Globe, Shield, Zap, Search, Lock, TrendingUp, Users, ShoppingCart, Copy, Download
  };
  const Icon = icons[name] || Globe;
  return <Icon className="w-5 h-5" />;
};

// جلب جميع الأدوات (العادية + مجتمع الأدوات)
const getAllTools = () => {
  // الأدوات الافتراضية
  const defaultTools = [
    { id: 1, name: "بحث IP", description: "اعرف معلومات أي عنوان IP", icon: "Globe", categoryName: "شبكات", isPremium: false, slug: "ip-lookup", pointsCost: 0, code: `import requests\n\ndef get_ip_info(ip):\n    try:\n        response = requests.get(f'http://ip-api.com/json/{ip}')\n        data = response.json()\n        return {\n            "IP": ip,\n            "الدولة": data.get('country'),\n            "المدينة": data.get('city'),\n            "مزود الخدمة": data.get('isp')\n        }\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    ip = input("أدخل IP: ")\n    print(get_ip_info(ip))` },
    { id: 2, name: "فحص DNS", description: "استعلم عن سجلات DNS", icon: "Activity", categoryName: "شبكات", isPremium: false, slug: "dns-lookup", pointsCost: 0, code: `import dns.resolver\n\ndef dns_lookup(domain, record_type='A'):\n    try:\n        answers = dns.resolver.resolve(domain, record_type)\n        return [str(rdata) for rdata in answers]\n    except:\n        return ["لم يتم العثور على سجلات"]\n\nif __name__ == "__main__":\n    domain = input("أدخل اسم النطاق: ")\n    record_type = input("نوع السجل (A, MX, TXT): ") or 'A'\n    print(dns_lookup(domain, record_type))` },
    { id: 3, name: "اختبار Ping", description: "اختبر سرعة الاستجابة", icon: "Zap", categoryName: "شبكات", isPremium: false, slug: "ping", pointsCost: 0, code: `import subprocess\nimport platform\n\ndef ping_host(host):\n    param = '-n' if platform.system().lower() == 'windows' else '-c'\n    command = ['ping', param, '4', host]\n    result = subprocess.run(command, capture_output=True, text=True)\n    return result.stdout\n\nif __name__ == "__main__":\n    host = input("أدخل العنوان: ")\n    print(ping_host(host))` },
    { id: 4, name: "HTTP Headers", description: "اعرض ترويسات HTTP", icon: "Globe", categoryName: "تطوير", isPremium: false, slug: "http-headers", pointsCost: 0, code: `import requests\n\ndef get_headers(url):\n    try:\n        response = requests.get(url, timeout=10)\n        return dict(response.headers)\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    url = input("أدخل الرابط: ")\n    print(get_headers(url))` },
    { id: 5, name: "مولد كلمة مرور", description: "أنشئ كلمات مرور قوية", icon: "Lock", categoryName: "أمان", isPremium: false, slug: "password-gen", pointsCost: 0, code: `import random\nimport string\n\ndef generate_password(length=16):\n    chars = string.ascii_letters + string.digits + "!@#$%^&*"\n    return ''.join(random.choice(chars) for _ in range(length))\n\nif __name__ == "__main__":\n    try:\n        length = int(input("أدخل طول كلمة المرور: ") or 16)\n        print(f"كلمة المرور: {generate_password(length)}")\n    except:\n        print(f"كلمة المرور: {generate_password()}")` },
    { id: 6, name: "محرر JSON", description: "تحقق من صحة JSON ونسّقه", icon: "Terminal", categoryName: "تطوير", isPremium: false, slug: "json-editor", pointsCost: 0, code: `import json\n\ndef format_json(json_string):\n    try:\n        parsed = json.loads(json_string)\n        return json.dumps(parsed, indent=2, ensure_ascii=False)\n    except json.JSONDecodeError as e:\n        return f"خطأ: {e}"\n\nif __name__ == "__main__":\n    print("أدخل JSON:")\n    lines = []\n    while True:\n        line = input()\n        if line:\n            lines.append(line)\n        else:\n            break\n    json_text = '\\n'.join(lines)\n    print(format_json(json_text))` },
  ];
  
  // الأدوات المرفوعة من المجتمع
  const communityTools = (() => {
    const stored = localStorage.getItem("community_tools");
    if (stored) {
      const tools = JSON.parse(stored);
      return tools.map((t: any) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        icon: "Terminal",
        categoryName: t.category,
        isPremium: t.price > 0,
        slug: `community_${t.id}`,
        pointsCost: t.price,
        code: t.code,
        sellerName: t.sellerName,
        purchasesCount: t.purchasedBy?.length || 0
      }));
    }
    return [];
  })();
  
  const adminTools = (() => {
    const stored = localStorage.getItem("satool_uploaded_tools");
    if (stored) {
      const uploaded = JSON.parse(stored);
      return uploaded.filter((t: any) => t.isActive === true).map((t: any) => ({
        id: t.id,
        name: t.name,
        description: t.description || "أداة مرفوعة",
        icon: "Terminal",
        categoryName: t.categoryName || "أدوات مرفوعة",
        isPremium: t.isPremium === true,
        slug: `admin_${t.id}`,
        pointsCost: t.pointsCost || 5,
        code: t.code || "# كود الأداة المرفوعة",
      }));
    }
    return [];
  })();
  
  return [...defaultTools, ...communityTools, ...adminTools];
};

// دالة لزيادة عدد المشتريات
const incrementToolPurchases = (toolId: number) => {
  const current = localStorage.getItem(`tool_purchases_${toolId}`);
  const newCount = (current ? parseInt(current) : 0) + 1;
  localStorage.setItem(`tool_purchases_${toolId}`, newCount.toString());
  
  // تحديث مجتمع الأدوات
  const communityTools = localStorage.getItem("community_tools");
  if (communityTools) {
    const tools = JSON.parse(communityTools);
    const index = tools.findIndex((t: any) => t.id === toolId);
    if (index !== -1) {
      tools[index].purchasedBy = tools[index].purchasedBy || [];
      tools[index].purchasedBy.push(Date.now());
      localStorage.setItem("community_tools", JSON.stringify(tools));
    }
  }
  
  const adminTools = localStorage.getItem("satool_uploaded_tools");
  if (adminTools) {
    const tools = JSON.parse(adminTools);
    const index = tools.findIndex((t: any) => t.id === toolId);
    if (index !== -1) {
      tools[index].purchases = (tools[index].purchases || 0) + 1;
      localStorage.setItem("satool_uploaded_tools", JSON.stringify(tools));
    }
  }
};

// إحصائيات تلقائية
const getRealStats = () => {
  const users = JSON.parse(localStorage.getItem("app_users") || "[]");
  const totalMembers = users.length;
  const allTools = getAllTools();
  const totalTools = allTools.length;
  
  let totalVisitors = localStorage.getItem("satool_total_visitors");
  if (!totalVisitors) totalVisitors = "0";
  
  let activeUsers = localStorage.getItem("satool_active_users");
  if (!activeUsers) activeUsers = "0";
  
  return { totalVisitors: parseInt(totalVisitors), activeUsers: parseInt(activeUsers), totalMembers, totalTools };
};

export default function Home() {
  const { user, removePoints, addPoints } = useAuth();
  const [search, setSearch] = useState("");
  const [allTools, setAllTools] = useState<any[]>([]);
  const [latestTools, setLatestTools] = useState<any[]>([]);
  const [topTools, setTopTools] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalVisitors: 0, activeUsers: 0, totalMembers: 0, totalTools: 0 });
  const [selectedTool, setSelectedTool] = useState<any>(null);
  const [purchasedTools, setPurchasedTools] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [purchasing, setPurchasing] = useState(false);

  const loadTools = () => {
    const tools = getAllTools();
    setAllTools(tools);
    
    const sortedByDate = [...tools].sort((a, b) => b.id - a.id);
    setLatestTools(sortedByDate.slice(0, 5));
    
    // ترتيب حسب عدد المشتريات (الأعلى أولاً)
    const sortedByPurchases = [...tools].sort((a, b) => {
      const purchasesA = parseInt(localStorage.getItem(`tool_purchases_${a.id}`) || "0");
      const purchasesB = parseInt(localStorage.getItem(`tool_purchases_${b.id}`) || "0");
      return purchasesB - purchasesA;
    });
    setTopTools(sortedByPurchases.slice(0, 5));
  };

  const loadPurchasedTools = () => {
    if (!user) return;
    const purchased = localStorage.getItem(`satool_purchased_tools_${user.id}`);
    setPurchasedTools(purchased ? JSON.parse(purchased) : []);
  };

  useEffect(() => {
    let deviceId = localStorage.getItem("satool_device_id");
    if (!deviceId) {
      deviceId = Math.random().toString(36).substring(2) + Date.now().toString();
      localStorage.setItem("satool_device_id", deviceId);
      let visitors = parseInt(localStorage.getItem("satool_total_visitors") || "0");
      visitors++;
      localStorage.setItem("satool_total_visitors", visitors.toString());
    }
    
    const now = Date.now();
    let activeCount = 0;
    const users = JSON.parse(localStorage.getItem("app_users") || "[]");
    users.forEach((user: any) => {
      const lastSeen = localStorage.getItem(`satool_last_seen_${user.id}`);
      if (lastSeen && (now - parseInt(lastSeen)) < 300000) activeCount++;
    });
    const currentUser = user;
    if (currentUser) {
      localStorage.setItem(`satool_last_seen_${currentUser.id}`, now.toString());
      activeCount = Math.max(activeCount, 1);
    }
    localStorage.setItem("satool_active_users", activeCount.toString());
    
    loadTools();
    loadPurchasedTools();
    setStats(getRealStats());
    
    const interval = setInterval(() => {
      setStats(getRealStats());
    }, 5000);
    
    window.addEventListener("toolsUpdated", () => {
      loadTools();
      loadPurchasedTools();
      setStats(getRealStats());
    });
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("toolsUpdated", () => {});
    };
  }, [user]);

  const purchaseTool = (tool: any) => {
    if (!user) {
      alert("يجب تسجيل الدخول أولاً");
      return;
    }
    
    if (purchasedTools.includes(tool.id)) {
      setSelectedTool(tool);
      return;
    }
    
    const userPoints = parseInt(localStorage.getItem(`user_points_${user.id}`) || user.points?.toString() || "0");
    if (tool.pointsCost > 0 && userPoints < tool.pointsCost) {
      alert(`⚠️ رصيدك غير كافٍ. تحتاج ${tool.pointsCost} نقطة`);
      return;
    }
    
    setPurchasing(true);
    
    if (tool.pointsCost > 0 && removePoints) {
      removePoints(tool.pointsCost);
    }
    
    const newPurchased = [...purchasedTools, tool.id];
    setPurchasedTools(newPurchased);
    localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify(newPurchased));
    
    incrementToolPurchases(tool.id);
    window.dispatchEvent(new Event("toolsUpdated"));
    
    setPurchasing(false);
    alert(`✅ تم شراء "${tool.name}" بنجاح!`);
    setSelectedTool(tool);
    loadTools();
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

  const filteredTools = allTools.filter(tool => 
    tool.name.toLowerCase().includes(search.toLowerCase()) ||
    tool.description.toLowerCase().includes(search.toLowerCase())
  );

  if (selectedTool) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <button onClick={() => setSelectedTool(null)} className="text-muted-foreground hover:text-white mb-6 inline-block">
          ← العودة للرئيسية
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold text-white">{selectedTool.name}</h1>
          <p className="text-muted-foreground mt-2">{selectedTool.description}</p>
          <div className="flex gap-2 mt-3">
            <span className="text-xs bg-secondary px-2 py-0.5 rounded">{selectedTool.categoryName}</span>
            {selectedTool.pointsCost > 0 ? (
              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {selectedTool.pointsCost}</span>
            ) : (
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">🎁 مجاني</span>
            )}
            {selectedTool.sellerName && (
              <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded">👤 {selectedTool.sellerName}</span>
            )}
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 my-4">
            <p className="text-sm text-green-400">✅ تم الشراء! يمكنك نسخ الكود أو تحميله.</p>
          </div>
          <div className="flex gap-3 mb-4">
            <button onClick={copyCode} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2">
              {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "تم النسخ" : "نسخ الكود"}
            </button>
            <button onClick={downloadCode} className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2">
              <Download className="w-4 h-4" /> تحميل الملف
            </button>
          </div>
          <pre className="bg-black p-4 rounded-lg overflow-x-auto text-sm text-green-400 whitespace-pre-wrap max-h-96">
            {selectedTool.code}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-card border-b border-border py-24">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#00ff0015_1px,transparent_1px),linear-gradient(to_bottom,#00ff0015_1px,transparent_1px)] bg-[size:50px_50px] animate-[moveGrid_20s_linear_infinite]"></div>
        <div className="absolute inset-0 bg-[linear-gradient(45deg,#00ff0010_1px,transparent_1px),linear-gradient(-45deg,#00ff0010_1px,transparent_1px)] bg-[size:60px_60px] animate-[moveGridReverse_25s_linear_infinite]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#00ff0015_1px,transparent_1px)] bg-[size:40px_40px] animate-[pulse_4s_ease-in-out_infinite]"></div>
        <style>{`
          @keyframes moveGrid { 0% { transform: translate(0, 0); } 100% { transform: translate(50px, 50px); } }
          @keyframes moveGridReverse { 0% { transform: translate(0, 0); } 100% { transform: translate(-50px, -50px); } }
          @keyframes pulse { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
        `}</style>
        <div className="container mx-auto px-4 relative z-10 flex flex-col items-center text-center gap-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-sm font-medium mb-4">
            <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-primary opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span></span>
            منصة الأدوات العربية الأولى 🇦🇪 | صنع في الإمارات
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white tracking-tight">أدوات <span className="text-primary">احترافية</span></h1>
          <p className="text-xl text-muted-foreground max-w-2xl">مجموعة متكاملة من الأدوات التقنية للمطورين، مديري الأنظمة، ومحترفي الأمن السيبراني في مكان واحد.</p>
          <div className="w-full max-w-xl mt-8 relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <input type="text" className="w-full pl-4 pr-12 py-6 text-lg bg-background border border-border rounded-xl shadow-2xl focus:outline-none focus:ring-2 focus:ring-primary text-white" placeholder="ابحث عن أداة..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="container mx-auto px-4 -mt-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-5"><div className="w-10 h-10 rounded-xl bg-blue-400/10 text-blue-400"><Eye className="w-5 h-5" /></div><div className="text-2xl font-black text-blue-400">{stats.totalVisitors.toLocaleString("ar-EG")}</div><p className="text-sm text-muted-foreground">الزوار الفريدون</p></div>
          <div className="bg-card border border-border rounded-2xl p-5"><div className="w-10 h-10 rounded-xl bg-green-400/10 text-green-400"><Activity className="w-5 h-5" /></div><div className="text-2xl font-black text-green-400 flex items-center gap-1">{stats.activeUsers}<span className="inline-flex h-2 w-2"><span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-green-400"></span></span></div><p className="text-sm text-muted-foreground">النشطون الآن</p></div>
          <div className="bg-card border border-border rounded-2xl p-5"><div className="w-10 h-10 rounded-xl bg-primary/10 text-primary"><Users className="w-5 h-5" /></div><div className="text-2xl font-black text-primary">{stats.totalMembers}</div><p className="text-sm text-muted-foreground">المشتركون</p></div>
          <div className="bg-card border border-border rounded-2xl p-5"><div className="w-10 h-10 rounded-xl bg-amber-400/10 text-amber-400"><Zap className="w-5 h-5" /></div><div className="text-2xl font-black text-amber-400">{stats.totalTools}</div><p className="text-sm text-muted-foreground">الأدوات المتاحة</p></div>
        </div>
      </section>

      {/* أحدث 5 أدوات */}
      <section className="container mx-auto px-4">
        <div className="flex justify-between items-end mb-8">
          <div><h2 className="text-2xl font-bold text-white mb-2">🆕 أحدث الأدوات</h2><p className="text-muted-foreground">آخر 5 أدوات تمت إضافتها (من الأدوات العادية ومجتمع الأدوات)</p></div>
          <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1"><ChevronLeft className="w-4 h-4" /> عرض الكل</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {latestTools.map(tool => {
            const isPurchased = purchasedTools.includes(tool.id);
            return (
              <div key={tool.id} className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 transition-all">
                <div className="w-12 h-12 bg-background border border-border rounded-lg flex items-center justify-center text-primary mb-4">{getIcon(tool.icon)}</div>
                <h3 className="text-lg font-bold text-white mb-2">{tool.name}</h3>
                <p className="text-muted-foreground text-sm line-clamp-2">{tool.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs bg-secondary px-2 py-1 rounded">{tool.categoryName}</span>
                  {tool.pointsCost > 0 ? <span className="text-xs bg-amber-500/10 text-amber-500 px-2 py-1 rounded flex items-center gap-1"><Lock className="w-3 h-3" /> {tool.pointsCost} نقاط</span> : <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">مجاني</span>}
                </div>
                <button onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} className="w-full mt-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 flex items-center justify-center gap-2">
                  <ShoppingCart className="w-4 h-4" />
                  {isPurchased ? "عرض الكود" : (tool.pointsCost > 0 ? `شراء (${tool.pointsCost} نقاط)` : "احصل عليها مجاناً")}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* أفضل 5 أدوات مبيعاً (من جميع الأدوات) */}
      <section className="container mx-auto px-4">
        <div className="mb-8"><h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">🏆 أفضل المنتجات مبيعاً</h2><p className="text-muted-foreground">أكثر 5 أدوات تحقيقاً للمبيعات (من الأدوات العادية ومجتمع الأدوات) - يتم التحديث فوراً عند الشراء</p></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {topTools.map((tool, index) => {
            const isPurchased = purchasedTools.includes(tool.id);
            const purchases = parseInt(localStorage.getItem(`tool_purchases_${tool.id}`) || "0");
            return (
              <div key={tool.id} className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 transition-all relative">
                <div className="absolute top-2 right-2 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">#{index + 1}</div>
                <div className="w-12 h-12 bg-background border border-border rounded-lg flex items-center justify-center text-primary mb-4">{getIcon(tool.icon)}</div>
                <h3 className="text-lg font-bold text-white mb-2">{tool.name}</h3>
                <p className="text-muted-foreground text-sm line-clamp-2">{tool.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs bg-secondary px-2 py-1 rounded">{tool.categoryName}</span>
                  {tool.pointsCost > 0 ? <span className="text-xs bg-amber-500/10 text-amber-500 px-2 py-1 rounded flex items-center gap-1"><Lock className="w-3 h-3" /> {tool.pointsCost} نقاط</span> : <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">مجاني</span>}
                </div>
                <div className="mt-2 text-center"><span className="text-xs text-muted-foreground flex items-center justify-center gap-1"><ShoppingCart className="w-3 h-3" /> {purchases} عملية شراء</span></div>
                {tool.sellerName && <div className="mt-1 text-center"><span className="text-xs text-purple-400">👤 بواسطة {tool.sellerName}</span></div>}
                <button onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} className="w-full mt-3 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 flex items-center justify-center gap-2">
                  <ShoppingCart className="w-4 h-4" />
                  {isPurchased ? "عرض الكود" : (tool.pointsCost > 0 ? `شراء (${tool.pointsCost} نقاط)` : "احصل عليها مجاناً")}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* أفضل 5 أدوات للمستخدمين - توصيات مخصصة */}
      <section className="container mx-auto px-4">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">⭐ أفضل 5 أدوات للمستخدمين</h2>
            <p className="text-muted-foreground">الأدوات الأكثر تفضيلاً وتقييماً من قبل المستخدمين (من جميع المصادر)</p>
          </div>
          <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm">
            عرض الكل <ChevronLeft className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {topTools.slice(0, 5).map((tool, index) => {
            const isPurchased = purchasedTools.includes(tool.id);
            const purchases = parseInt(localStorage.getItem(`tool_purchases_${tool.id}`) || "0");
            const rating = Math.min(5, Math.floor(purchases / 10) + 3);
            return (
              <div key={tool.id} className="bg-gradient-to-br from-primary/10 to-secondary/20 rounded-xl p-5 hover:scale-105 transition-all duration-300 relative border border-primary/30 shadow-lg">
                <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500 flex items-center justify-center text-white font-bold text-sm shadow-lg">
                  #{index + 1}
                </div>
                <div className="w-12 h-12 bg-background border border-border rounded-lg flex items-center justify-center text-primary mb-4">
                  {getIcon(tool.icon)}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{tool.name}</h3>
                <p className="text-muted-foreground text-sm line-clamp-2">{tool.description}</p>
                
                {/* التقييم بالنجوم */}
                <div className="flex items-center gap-0.5 mt-2">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className={`w-4 h-4 ${i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-500"}`} fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                  <span className="text-xs text-muted-foreground ml-1">({purchases} تقييم)</span>
                </div>
                
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs bg-secondary px-2 py-1 rounded">{tool.categoryName}</span>
                  {tool.pointsCost > 0 ? 
                    <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-1 rounded flex items-center gap-1"><Lock className="w-3 h-3" /> {tool.pointsCost}</span> : 
                    <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">🎁 مجاني</span>
                  }
                </div>
                
                <div className="mt-2 text-center">
                  <span className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <Users className="w-3 h-3" /> {purchases} مستخدم
                  </span>
                </div>
                
                <button 
                  onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} 
                  disabled={purchasing}
                  className="w-full mt-3 py-2 bg-gradient-to-r from-primary to-purple-600 text-white rounded-lg text-sm font-bold hover:opacity-90 transition flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {isPurchased ? "عرض الكود" : (tool.pointsCost > 0 ? `شراء (${tool.pointsCost})` : "احصل مجاناً")}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4">
        <div className="bg-card border border-primary/20 rounded-2xl p-10 text-center">
          <h2 className="text-3xl font-black text-white mb-3">ابدأ مجاناً اليوم</h2>
          <p className="text-muted-foreground mb-6">سجّل حسابك، أكمل المهام اليومية، واكسب نقاط لاستخدام الأدوات المميزة</p>
          <div className="flex gap-4 justify-center">
            <Link href={user ? "/tasks" : "/register"} className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition">
              {user ? "📋 ابدأ المهام" : "✨ إنشاء حساب مجاني"}
            </Link>
            <Link href="/tasks" className="px-6 py-3 bg-secondary text-white rounded-xl font-bold border border-border hover:bg-secondary/80 transition">
              📋 تصفح المهام
            </Link>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4">
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex items-center gap-3">
          <Coins className="w-5 h-5 text-amber-400 shrink-0" />
          <p className="text-sm text-amber-300">الأدوات العادية مجانية تماماً. الأدوات المميزة <span className="text-amber-400 font-bold">🔒</span> تحتاج نقاط لكل استخدام.</p>
        </div>
      </section>
    </div>
  );
}