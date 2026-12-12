import WeeklyEvent from "@/components/WeeklyEvent";
import CyberCoderAnimation from "@/components/CyberCoderAnimation";
import { api } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import { useLanguage } from "@/components/Layout";
import { Search, Terminal, Activity, Globe, Shield, Zap, Users, Eye, ChevronLeft, Lock, Coins, TrendingUp, ShoppingCart, Copy, Download, CheckCircle, Calendar, Clock, AlertTriangle, Trophy, Star, Flame, Target, Rocket, Gamepad2, MessageSquare, ChevronRight, Sparkles, Gift, Award, BarChart3, Upload, FileCode, Send, Crown, X, FileText, User, Calendar as CalendarIcon, ChevronDown, Check, Plus, Minus, Wrench } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
import { whatsappLink, SUPPORT_WHATSAPP } from "@/lib/economy";
const getIcon = (name: string) => {
  const icons: Record<string, React.ElementType> = {
    Terminal, Activity, Globe, Shield, Zap, Search, Lock, TrendingUp, Users, ShoppingCart, Copy, Download, FileText, User, CalendarIcon, ChevronDown, Check, Plus, Minus, Wrench
  };
  const Icon = icons[name] || Globe;
  return <Icon className="w-5 h-5" />;
};

// جلب جميع الأدوات الأساسية
const safeParse = (key: string, fallback: any) => {
  try {
    const v = readJSON<any>(key, null);
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

const getAllTools = () => {
  const defaultTools = [
    { id: 1, name: "بحث IP", description: "اعرف معلومات أي عنوان IP", icon: "Globe", categoryName: "شبكات", isPremium: false, slug: "ip-lookup", pointsCost: 0, code: `import requests\n\ndef get_ip_info(ip):\n    try:\n        response = requests.get(f'http://ip-api.com/json/{ip}')\n        data = response.json()\n        return {\n            "IP": ip,\n            "الدولة": data.get('country'),\n            "المدينة": data.get('city'),\n            "مزود الخدمة": data.get('isp')\n        }\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    ip = input("أدخل IP: ")\n    print(get_ip_info(ip))` },
    { id: 2, name: "فحص DNS", description: "استعلم عن سجلات DNS", icon: "Activity", categoryName: "شبكات", isPremium: false, slug: "dns-lookup", pointsCost: 0, code: `import dns.resolver\n\ndef dns_lookup(domain, record_type='A'):\n    try:\n        answers = dns.resolver.resolve(domain, record_type)\n        return [str(rdata) for rdata in answers]\n    except:\n        return ["لم يتم العثور على سجلات"]\n\nif __name__ == "__main__":\n    domain = input("أدخل اسم النطاق: ")\n    record_type = input("نوع السجل (A, MX, TXT): ") or 'A'\n    print(dns_lookup(domain, record_type))` },
    { id: 3, name: "اختبار Ping", description: "اختبر سرعة الاستجابة", icon: "Zap", categoryName: "شبكات", isPremium: false, slug: "ping", pointsCost: 0, code: `import subprocess\nimport platform\n\ndef ping_host(host):\n    param = '-n' if platform.system().lower() == 'windows' else '-c'\n    command = ['ping', param, '4', host]\n    result = subprocess.run(command, capture_output=True, text=True)\n    return result.stdout\n\nif __name__ == "__main__":\n    host = input("أدخل العنوان: ")\n    print(ping_host(host))` },
    { id: 4, name: "HTTP Headers", description: "اعرض ترويسات HTTP", icon: "Globe", categoryName: "تطوير", isPremium: false, slug: "http-headers", pointsCost: 0, code: `import requests\n\ndef get_headers(url):\n    try:\n        response = requests.get(url, timeout=10)\n        return dict(response.headers)\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    url = input("أدخل الرابط: ")\n    print(get_headers(url))` },
    { id: 5, name: "مولد كلمة مرور", description: "أنشئ كلمات مرور قوية", icon: "Lock", categoryName: "أمان", isPremium: false, slug: "password-gen", pointsCost: 0, code: `import random\nimport string\n\ndef generate_password(length=16):\n    chars = string.ascii_letters + string.digits + "!@#$%^&*"\n    return ''.join(random.choice(chars) for _ in range(length))\n\nif __name__ == "__main__":\n    try:\n        length = int(input("أدخل طول كلمة المرور: ") or 16)\n        print(f"كلمة المرور: {generate_password(length)}")\n    except:\n        print(f"كلمة المرور: {generate_password()}")` },
    { id: 6, name: "محرر JSON", description: "تحقق من صحة JSON ونسّقه", icon: "Terminal", categoryName: "تطوير", isPremium: false, slug: "json-editor", pointsCost: 0, code: `import json\n\ndef format_json(json_string):\n    try:\n        parsed = json.loads(json_string)\n        return json.dumps(parsed, indent=2, ensure_ascii=False)\n    except json.JSONDecodeError as e:\n        return f"خطأ: {e}"\n\nif __name__ == "__main__":\n    print("أدخل JSON:")\n    lines = []\n    while True:\n        line = input()\n        if line:\n            lines.append(line)\n        else:\n            break\n    json_text = '\\n'.join(lines)\n    print(format_json(json_text))` },
  ];
  
  const adminTools = (() => {
    const uploaded = safeParse("satool_uploaded_tools", []);
    if (Array.isArray(uploaded)) {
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
  
  return [...defaultTools, ...adminTools];
};

// دالة لزيادة عدد المشتريات
const incrementToolPurchases = (toolId: number) => {
  const current = localStorage.getItem(`tool_purchases_${toolId}`);
  const newCount = (current ? parseInt(current) : 0) + 1;
  localStorage.setItem(`tool_purchases_${toolId}`, newCount.toString());
  
  const tools = safeParse("satool_uploaded_tools", []);
  if (Array.isArray(tools)) {
    const index = tools.findIndex((t: any) => t.id === toolId);
    if (index !== -1) {
      tools[index].purchases = (tools[index].purchases || 0) + 1;
      localStorage.setItem("satool_uploaded_tools", JSON.stringify(tools));
    }
  }
};

// إحصائيات الموقع: الأعضاء والزوار والمتصلون من الخادم، والأدوات من الكتالوج
const getRealStats = (server?: { members: number; visitors: number; online: number }) => ({
  totalVisitors: server?.visitors ?? 0,
  activeUsers: server?.online ?? 0,
  totalMembers: server?.members ?? 0,
  totalTools: getAllTools().length,
});

export default function Home() {
  const { user, removePoints, addPoints } = useAuth();
  const { language, t } = useLanguage();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [allTools, setAllTools] = useState<any[]>([]);
  const [latestTools, setLatestTools] = useState<any[]>([]);
  const [serverPurchases, setServerPurchases] = useState<Record<string, number>>({});
  const topTools = [...allTools].sort((a, b) => (serverPurchases[String(b.id)] ?? 0) - (serverPurchases[String(a.id)] ?? 0)).slice(0, 5);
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
    
  };

  const loadPurchasedTools = () => {
    if (!user) return;
    const parsed = safeParse(`satool_purchased_tools_${user.id}`, []);
    setPurchasedTools(Array.isArray(parsed) ? parsed : []);
  };

  useEffect(() => {
    let deviceId = localStorage.getItem("satool_device_id");
    if (!deviceId) {
      deviceId = Math.random().toString(36).substring(2) + Date.now().toString(36);
      localStorage.setItem("satool_device_id", deviceId);
    }
    const refreshServerStats = async () => {
      try {
        await api("POST", "/api/stats/ping", { deviceId });
        const sv = await api<{ members: number; visitors: number; online: number; toolPurchases?: Record<string, number> }>("GET", "/api/stats");
        setStats(getRealStats(sv));
        setServerPurchases(sv.toolPurchases || {});
      } catch { /* server asleep or offline: keep last numbers */ }
    };
    refreshServerStats();
    const statsTimer = setInterval(refreshServerStats, 30000);

    loadTools();
    loadPurchasedTools();
    
    const interval = statsTimer;
    
    const onToolsUpdated = () => {
      loadTools();
      loadPurchasedTools();
      setStats((prev: any) => ({ ...prev, totalTools: getAllTools().length }));
    };
    window.addEventListener("toolsUpdated", onToolsUpdated);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("toolsUpdated", onToolsUpdated);
    };
  }, [user]);

  const purchaseTool = async (tool: any) => {
    if (!user) {
      toast.warning("يجب تسجيل الدخول أولاً");
      return;
    }
    
    if (purchasing) return;
    if (purchasedTools.includes(tool.id)) {
      setSelectedTool(tool);
      return;
    }
    
    const userPoints = parseInt(localStorage.getItem(`user_points_${user.id}`) || user.points?.toString() || "0");
    if (tool.pointsCost > 0 && userPoints < tool.pointsCost) {
      toast.warning("رصيدك غير كافٍ", `تحتاج ${tool.pointsCost} نقطة`);
      return;
    }
    
    setPurchasing(true);
    
    if (tool.pointsCost > 0 && removePoints) {
      const charged = await removePoints(tool.pointsCost);
      if (!charged) {
        setPurchasing(false);
        toast.error("تعذر خصم النقاط", "تحقق من رصيدك وحاول مرة أخرى");
        return;
      }
    }
    
    const newPurchased = [...purchasedTools, tool.id];
    setPurchasedTools(newPurchased);
    localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify(newPurchased));
    logActivity(user.id, "tool", `فتحت الأداة "${tool.name}"`);
    
    incrementToolPurchases(tool.id);
    window.dispatchEvent(new Event("toolsUpdated"));
    
    setPurchasing(false);
    toast.success(`تم شراء "${tool.name}" بنجاح`);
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

  // ====== ترجمات ======
  const tHome = {
    heroTitle: language === 'ar' ? 'أدوات احترافية' : 'Professional Tools',
    heroDesc: language === 'ar' 
      ? 'مجموعة متكاملة من الأدوات التقنية للمطورين، مديري الأنظمة، ومحترفي الأمن السيبراني في مكان واحد.'
      : 'A comprehensive suite of technical tools for developers, system administrators, and cybersecurity professionals in one place.',
    searchPlaceholder: language === 'ar' ? 'ابحث عن أداة...' : 'Search for a tool...',
    visitors: language === 'ar' ? 'الزوار الفريدون' : 'Unique Visitors',
    activeNow: language === 'ar' ? 'النشطون الآن' : 'Active Now',
    members: language === 'ar' ? 'المشتركون' : 'Members',
    toolsAvailable: language === 'ar' ? 'الأدوات المتاحة' : 'Tools Available',
    latestTools: language === 'ar' ? '🆕 أحدث الأدوات' : '🆕 Latest Tools',
    latestToolsDesc: language === 'ar' ? 'آخر 5 أدوات تمت إضافتها' : 'Last 5 tools added',
    viewAll: language === 'ar' ? 'عرض الكل' : 'View All',
    bestSellers: language === 'ar' ? '🏆 أفضل المنتجات' : '🏆 Best Sellers',
    bestSellersDesc: language === 'ar' ? 'أكثر 5 أدوات مبيعاً (حسب عدد المشتريات الحقيقية) - يتم التحديث فوراً عند الشراء' : 'Top 5 best-selling tools (based on actual purchases) - updates instantly',
    userFavorites: language === 'ar' ? '🔥 الأدوات الأكثر شراءً' : '🔥 Most Purchased Tools',
    userFavoritesDesc: language === 'ar' ? 'حسب عمليات الشراء المسجّلة فعليًا' : 'Ranked by recorded purchases',
    startFree: language === 'ar' ? 'ابدأ مجاناً اليوم' : 'Start Free Today',
    startFreeDesc: language === 'ar' ? 'سجّل حسابك، أكمل المهام اليومية، واكسب نقاط لاستخدام الأدوات المميزة' : 'Sign up, complete daily tasks, and earn points to use premium tools',
    startTasks: language === 'ar' ? '📋 ابدأ المهام' : '📋 Start Tasks',
    createAccount: language === 'ar' ? '✨ إنشاء حساب مجاني' : '✨ Create Free Account',
    browseTasks: language === 'ar' ? '📋 تصفح المهام' : '📋 Browse Tasks',
    freeToolsNote: language === 'ar' ? 'الأدوات العادية مجانية تماماً. الأدوات المميزة 🔒 تحتاج نقاط لكل استخدام.' : 'Regular tools are completely free. Premium tools 🔒 require points per use.',
    
    // حدث الأسبوع
    eventTitle: language === 'ar' ? '🎯 حدث الأسبوع' : '🎯 Weekly Event',
    eventJoin: language === 'ar' ? 'انضم للحدث' : 'Join Event',
    eventParticipate: language === 'ar' ? 'شارك الآن' : 'Participate Now',
    eventReward: language === 'ar' ? 'المكافأة' : 'Reward',
    eventPoints: language === 'ar' ? 'نقطة' : 'Points',
    eventBadge: language === 'ar' ? 'شارة' : 'Badge',
    eventParticipants: language === 'ar' ? 'مشارك' : 'Participants',
    eventTimeLeft: language === 'ar' ? 'الوقت المتبقي' : 'Time Left',
    eventDays: language === 'ar' ? 'يوم' : 'Days',
    eventHours: language === 'ar' ? 'ساعة' : 'Hours',
    eventMinutes: language === 'ar' ? 'دقيقة' : 'Minutes',
    eventSeconds: language === 'ar' ? 'ثانية' : 'Seconds',
    eventNear: language === 'ar' ? '⏰ الحدث يقترب! استعد للتحدي النهائي' : '⏰ Event is near! Get ready for the final challenge',
    eventProgress: language === 'ar' ? 'تقدمك' : 'Your Progress',
    eventComplete: language === 'ar' ? 'مكتمل' : 'Completed',
    eventRemaining: language === 'ar' ? 'متبقي' : 'Remaining',
    submitCode: language === 'ar' ? '📤 تقديم مشاركة' : '📤 Submit Entry',
    submissionTitle: language === 'ar' ? 'تقديم مشاركتك' : 'Submit Your Entry',
    submissionDesc: language === 'ar' ? 'أدخل الكود الخاص بك أو ارفع ملف' : 'Enter your code or upload a file',
    codePlaceholder: language === 'ar' ? '# اكتب الكود هنا...' : '# Write your code here...',
    uploadFile: language === 'ar' ? '📎 رفع ملف' : '📎 Upload File',
    submit: language === 'ar' ? 'إرسال المشاركة' : 'Submit Entry',
    cancel: language === 'ar' ? 'إلغاء' : 'Cancel',
    submissionSuccess: language === 'ar' ? '✅ تم تقديم مشاركتك بنجاح! حصلت على 250 نقطة' : '✅ Submission successful! You earned 250 points',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول أولاً' : 'Please login first',
    enterCodeOrFile: language === 'ar' ? 'يرجى إدخال الكود أو رفع ملف' : 'Please enter code or upload a file',
    pointsEarned: language === 'ar' ? 'نقطة مكتسبة' : 'Points Earned',
    pendingReview: language === 'ar' ? 'قيد المراجعة' : 'Pending Review',
    approved: language === 'ar' ? '✅ مقبول' : '✅ Approved',
    rejected: language === 'ar' ? '❌ مرفوض' : '❌ Rejected',
    winner: language === 'ar' ? '🏆 الفائز' : '🏆 Winner',
    submitForReview: language === 'ar' ? 'أرسل للمراجعة' : 'Submit for Review',
    codeQuality: language === 'ar' ? 'جودة الكود' : 'Code Quality',
    speed: language === 'ar' ? 'السرعة' : 'Speed',
    efficiency: language === 'ar' ? 'الكفاءة' : 'Efficiency',
    step: language === 'ar' ? 'خطوة' : 'Step',
    of: language === 'ar' ? 'من' : 'of',
    next: language === 'ar' ? 'التالي' : 'Next',
    back: language === 'ar' ? 'السابق' : 'Back',
    start: language === 'ar' ? 'ابدأ' : 'Start',
    conditions: language === 'ar' ? 'الشروط' : 'Conditions',
  };

  if (selectedTool) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <button onClick={() => setSelectedTool(null)} className="text-muted-foreground hover:text-white mb-6 inline-block">
          ← {language === 'ar' ? 'العودة للرئيسية' : 'Back to Home'}
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold text-white">{selectedTool.name}</h1>
          <p className="text-muted-foreground mt-2">{selectedTool.description}</p>
          <div className="flex gap-2 mt-3">
            <span className="text-xs bg-secondary px-2 py-0.5 rounded">{selectedTool.categoryName}</span>
            {selectedTool.pointsCost > 0 ? (
              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {selectedTool.pointsCost}</span>
            ) : (
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">🎁 {language === 'ar' ? 'مجاني' : 'Free'}</span>
            )}
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 my-4">
            <p className="text-sm text-green-400">✅ {language === 'ar' ? 'تم الشراء! يمكنك نسخ الكود أو تحميله.' : 'Purchased! You can copy or download the code.'}</p>
          </div>
          <div className="flex gap-3 mb-4">
            <button onClick={copyCode} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2">
              {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? (language === 'ar' ? 'تم النسخ' : 'Copied') : (language === 'ar' ? 'نسخ الكود' : 'Copy Code')}
            </button>
            <button onClick={downloadCode} className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2">
              <Download className="w-4 h-4" /> {language === 'ar' ? 'تحميل الملف' : 'Download File'}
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
    <div className="satool-home-page flex flex-col gap-16 pb-16">
      {/* SaTool visual hero — restore original artwork, keep metrics in the stats strip below */}
      <section className="sat-hero force-dark relative isolate overflow-hidden border-y border-cyan-300/15 bg-[#06101d] text-white">
        <div className="sat-hero-grid absolute inset-0 pointer-events-none" />
        <div className="sat-hero-aurora absolute inset-0 pointer-events-none" />
        <div className="sat-hero-beam absolute inset-y-0 left-0 w-1/2 pointer-events-none" />
        <div className="absolute -left-28 top-16 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="relative mx-auto grid min-h-[620px] max-w-[1480px] items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.08fr_.92fr] md:gap-14 md:px-10 md:py-20">
          <div className="relative order-2 min-w-0 md:order-1">
            <div className="absolute -inset-4 rounded-[2rem] bg-cyan-400/10 blur-3xl" />
            <div className="sat-hero-art relative overflow-hidden rounded-[1.8rem] border border-cyan-200/25 bg-[#0b1b2b] shadow-2xl shadow-cyan-950/50">
              <img src="/hero.jpg" alt={language === "ar" ? "مشهد بصري لمنصة SaTool للأمن السيبراني" : "SaTool cybersecurity learning environment"} className="sat-hero-image block aspect-[5/4] w-full object-cover object-center md:aspect-[4/3]" />
              <div className="sat-hero-scan absolute inset-0 pointer-events-none" />
              <svg aria-hidden="true" viewBox="0 0 400 300" className="sat-net absolute inset-0 h-full w-full pointer-events-none" preserveAspectRatio="xMidYMid slice">
                <g className="sat-net-lines" stroke="#67e8f9" strokeWidth="1.2" fill="none">
                  <line x1="60" y1="70" x2="170" y2="130" /><line x1="170" y1="130" x2="300" y2="70" />
                  <line x1="170" y1="130" x2="120" y2="230" /><line x1="300" y1="70" x2="340" y2="200" />
                  <line x1="120" y1="230" x2="250" y2="250" /><line x1="250" y1="250" x2="340" y2="200" />
                </g>
                <g className="sat-net-nodes">
                  <circle cx="60" cy="70" r="4" /><circle cx="170" cy="130" r="5" /><circle cx="300" cy="70" r="4" />
                  <circle cx="120" cy="230" r="4" /><circle cx="340" cy="200" r="4" /><circle cx="250" cy="250" r="4" />
                </g>
              </svg>
              <div className="absolute inset-0 bg-gradient-to-t from-[#06111f]/90 via-transparent to-[#06111f]/10" />
              <div className="sat-hero-corner absolute left-4 top-4 rounded-lg border border-cyan-200/25 bg-[#06111f]/70 px-3 py-2 text-[11px] font-mono tracking-[.18em] text-cyan-100 backdrop-blur-md">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 mr-2 animate-pulse" />SYSTEM ONLINE
              </div>
              <div className="sat-hero-float absolute right-4 top-1/3 hidden rounded-xl border border-cyan-200/25 bg-[#071827]/75 p-3 text-xs text-cyan-100 shadow-xl backdrop-blur-md sm:block">
                <div className="flex items-center gap-2"><Shield className="h-4 w-4 text-cyan-300" /><span className="font-bold">DEFENSE LAYER</span></div>
                <div className="mt-2 h-1 w-28 overflow-hidden rounded-full bg-white/10"><div className="h-full w-4/5 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300" /></div>
                <div className="mt-1 text-[11px] text-slate-400">Learning environment</div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 flex flex-wrap items-end justify-between gap-3 p-4 md:p-6">
                <div>
                  <div className="text-[11px] font-bold tracking-[.28em] text-cyan-200">SATool / CYBER ACADEMY</div>
                  <div className="mt-1 text-lg font-black md:text-2xl">{language === "ar" ? "تعلّم. طبّق. تطوّر." : "Learn. Practice. Evolve."}</div>
                </div>
                <div className="rounded-xl border border-emerald-300/25 bg-emerald-300/10 px-3 py-2 text-xs font-semibold text-emerald-200 backdrop-blur">
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-400" />
                  {language === "ar" ? "بيئة تدريب آمنة" : "Safe practice environment"}
                </div>
              </div>
            </div>
            <div className="absolute -right-3 -top-3 hidden rounded-xl border border-cyan-300/20 bg-[#0b1b2b]/95 px-4 py-3 text-xs text-cyan-100 shadow-xl sm:block">
              <div className="font-bold tracking-widest text-cyan-300">MISSION / 001</div>
              <div className="mt-1">{language === "ar" ? "ابدأ من الأساسيات" : "Start with the fundamentals"}</div>
            </div>
          </div>
          <div className="sat-hero-copy relative order-1 text-center md:order-2 md:text-right">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-[11px] font-bold tracking-[.16em] text-cyan-200">
              <Shield className="h-4 w-4" /> CYBERSECURITY LEARNING PLATFORM
            </div>
            <h1 className="sat-hero-title text-4xl font-black leading-[1.15] tracking-tight md:text-6xl">
              Sa<span className="text-cyan-300">Tool</span>
              <span className="mt-4 block text-2xl leading-tight text-white md:text-3xl">
                {language === "ar" ? "طوّر مهاراتك في الأمن السيبراني بالتطبيق العملي." : "Build cybersecurity skills through hands-on practice."}
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-8 text-slate-300 md:mx-0 md:text-base">
              {language === "ar" ? "اكتشف مسارات تعليمية واضحة، مختبرات تدريب آمنة، أدوات تقنية، وتحديات تساعدك على الانتقال من المعرفة إلى التطبيق." : "Explore structured learning paths, safe practice labs, technical tools, and challenges that turn knowledge into practical skills."}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link href={user ? "/roadmap" : "/register"} className="sat-hero-primary inline-flex items-center gap-2 rounded-xl bg-cyan-300 px-6 py-3.5 font-black text-slate-950 shadow-lg shadow-cyan-950/30 transition hover:-translate-y-0.5 hover:bg-cyan-200">
                <Rocket className="h-5 w-5" />{language === "ar" ? "ابدأ التعلّم" : "Start learning"}
              </Link>
              <Link href="/bounty-lab" className="sat-hero-secondary inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[.06] px-6 py-3.5 font-bold text-white transition hover:bg-white/10">
                <Terminal className="h-5 w-5" /> Bounty Lab
              </Link>
            </div>
            <div className="relative mx-auto mt-7 max-w-xl md:mx-0">
              <Search className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-cyan-300" />
              <input type="text" className="w-full rounded-xl border border-cyan-300/20 bg-[#0d1b2b] py-4 pl-4 pr-12 text-white outline-none placeholder:text-slate-400 focus:border-cyan-300" placeholder={tHome.searchPlaceholder} value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-slate-400 md:justify-start">
              <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />{language === "ar" ? "مسارات منظّمة" : "Structured paths"}</span>
              <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />{language === "ar" ? "تدريب آمن" : "Safe practice"}</span>
              <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-violet-300" />{language === "ar" ? "أدوات ومشاريع" : "Tools & projects"}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive cybersecurity demo */}
      <CyberCoderAnimation language={language} />

      <section className="container mx-auto px-4 -mt-10 relative z-10">
        <div className="bg-card/80 border border-border rounded-2xl px-4 py-3 grid grid-cols-2 md:grid-cols-5 gap-3 text-sm text-white">
          {[
            { icon: Wrench, text: language === 'ar' ? 'أدوات احترافية' : 'Pro tools', color: 'text-sky-300' },
            { icon: Target, text: language === 'ar' ? 'مختبرات عملية' : 'Hands-on labs', color: 'text-fuchsia-300' },
            { icon: Award, text: language === 'ar' ? 'شهادات إتمام قابلة للتحقق' : 'Verifiable completion certificates', color: 'text-amber-300' },
            { icon: Users, text: language === 'ar' ? 'مجتمع نشط' : 'Active community', color: 'text-sky-300' },
            { icon: Star, text: language === 'ar' ? 'مسارات تعلم منظمة' : 'Structured paths', color: 'text-violet-300' },
          ].map((f) => (
            <div key={f.text} className="flex items-center justify-center gap-2 py-1">
              <f.icon className={`w-5 h-5 ${f.color}`} />{f.text}
            </div>
          ))}
        </div>
      </section>

      {/* ✅ أرقام حقيقية */}
      <section className="container mx-auto px-4 -mt-8 relative z-10">
        <div className="rounded-2xl border border-blue-400/30 bg-card/80 p-5 grid grid-cols-2 md:grid-cols-4 gap-5">
          {[
            { icon: Wrench, value: stats.totalTools, label: language === 'ar' ? 'أداة متاحة' : 'Tools', color: 'text-sky-300' },
            { icon: Users, value: stats.totalMembers, label: language === 'ar' ? 'عضو مسجّل' : 'Members', color: 'text-sky-300' },
            { icon: Activity, value: stats.activeUsers, label: language === 'ar' ? 'نشط الآن' : 'Active now', color: 'text-emerald-300' },
            { icon: Eye, value: stats.totalVisitors, label: language === 'ar' ? 'زائر' : 'Visitors', color: 'text-violet-300' },
          ].map((x) => (
            <div key={x.label} className="flex items-center justify-center gap-3">
              <x.icon className={`w-9 h-9 ${x.color}`} />
              <div className="text-right">
                <div className="text-2xl font-black text-white">{x.value.toLocaleString('en-US')}</div>
                <div className="text-sm text-muted-foreground">{x.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ✅ ماذا تريد أن تفعل اليوم */}
      <section className="container mx-auto px-4">
        <h2 className="text-2xl font-bold text-white mb-5 flex items-center gap-2"><Star className="w-6 h-6 text-amber-400" />{language === 'ar' ? 'ماذا تريد أن تفعل اليوم؟' : 'What do you want to do today?'}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { href: "/courses", icon: Star, title: language === 'ar' ? 'الأكاديمية' : 'Academy', desc: language === 'ar' ? 'دورات ومحتوى تعليمي' : 'Courses & lessons', tone: "from-blue-600/25 to-blue-900/10 border-blue-400/30 text-blue-300" },
            { href: "/cert-paths", icon: Trophy, title: language === 'ar' ? 'مسارات الشهادات' : 'Certifications', desc: language === 'ar' ? 'استعد للشهادات العالمية' : 'Prepare for certs', tone: "from-violet-600/25 to-violet-900/10 border-violet-400/30 text-violet-300" },
            { href: "/tools", icon: Wrench, title: language === 'ar' ? 'الأدوات' : 'Tools', desc: language === 'ar' ? 'أدوات جاهزة للاستخدام' : 'Ready-to-use tools', tone: "from-emerald-600/25 to-emerald-900/10 border-emerald-400/30 text-emerald-300" },
            { href: "/community-tools", icon: Users, title: language === 'ar' ? 'المجتمع' : 'Community', desc: language === 'ar' ? 'تواصل وشارك المعرفة' : 'Share knowledge', tone: "from-amber-600/25 to-amber-900/10 border-amber-400/30 text-amber-300" },
            { href: "/challenges", icon: Activity, title: language === 'ar' ? 'التحديات' : 'Challenges', desc: language === 'ar' ? 'اختبر مهاراتك' : 'Test your skills', tone: "from-rose-600/25 to-rose-900/10 border-rose-400/30 text-rose-300" },
            { href: "/roulette", icon: Zap, title: language === 'ar' ? 'عجلة الحظ' : 'Lucky wheel', desc: language === 'ar' ? 'دورة يومية بنقاط' : 'One spin a day', tone: "from-fuchsia-600/25 to-fuchsia-900/10 border-fuchsia-400/30 text-fuchsia-300" },
          ].map((c) => (
            <Link key={c.href} href={c.href} className={`group rounded-2xl border bg-gradient-to-br p-4 flex flex-col gap-3 hover:-translate-y-1 hover:shadow-[0_10px_30px_-12px_rgba(99,102,241,0.6)] transition ${c.tone}`}>
              <c.icon className="w-7 h-7" />
              <div>
                <div className="font-bold text-white">{c.title}</div>
                <div className="text-xs text-muted-foreground mt-1 leading-5">{c.desc}</div>
              </div>
              <ChevronLeft className="w-4 h-4 mt-auto opacity-60 group-hover:opacity-100" />
            </Link>
          ))}
        </div>
      </section>

      {/* بانر المسارات */}
      <section className="container mx-auto px-4">
        <div className="rounded-2xl border border-blue-400/30 bg-gradient-to-l from-blue-600/20 via-indigo-600/10 to-violet-600/20 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="text-center md:text-right">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              {language === 'ar' ? 'ابدأ مسارك في ' : 'Start your path in '}<span className="text-sky-400">{language === 'ar' ? 'الأمن السيبراني' : 'cybersecurity'}</span>{language === 'ar' ? ' الآن' : ' now'}
            </h2>
            <p className="text-muted-foreground mt-2">{language === 'ar' ? 'من الأساسيات حتى الاحتراف مع مسارات ومختبرات منظمة.' : 'From the basics to mastery with structured paths and labs.'}</p>
          </div>
          <Link href="/cert-paths" className="sat-cta px-6 py-3 rounded-xl font-bold flex items-center gap-2 whitespace-nowrap">
            <ChevronLeft className="w-5 h-5" />{language === 'ar' ? 'اكتشف المسارات' : 'Explore paths'}
          </Link>
        </div>
      </section>

      {/* ✅ شريط المنصات */}
      <section className="container mx-auto px-4">
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center justify-center gap-3 sm:gap-4 flex-wrap">
            {/* واتساب */}
            <a
              href={whatsappLink(SUPPORT_WHATSAPP, language === "ar" ? "مرحباً، أريد التواصل مع فريق SaTool." : "Hello, I would like to contact the SaTool team.")}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-5 py-2.5 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 hover:border-green-500/40 rounded-full transition-all duration-300"
            >
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg"
                alt="WhatsApp"
                className="w-9 h-9 p-1.5 bg-white rounded-full object-contain"
              />
              <span className="text-base font-medium text-green-400 group-hover:text-green-300">واتساب</span>
            </a>

            {/* ديسكورد */}
            <a
              href="https://discord.gg/bRfjPtp8ST"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-5 py-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 hover:border-indigo-500/40 rounded-full transition-all duration-300"
            >
              <img 
                src="https://upload.wikimedia.org/wikipedia/fr/4/4f/Discord_Logo_sans_texte.svg"
                alt="Discord"
                className="w-9 h-9 p-1.5 bg-white rounded-full object-contain"
              />
              <span className="text-base font-medium text-indigo-400 group-hover:text-indigo-300">ديسكورد</span>
            </a>

            {/* تيك توك */}
            <a
              href="https://www.tiktok.com/@satool.1?_r=1&_t=ZS-988yuimAFVZ"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-5 py-2.5 bg-black/50 hover:bg-black/70 border border-white/10 hover:border-white/30 rounded-full transition-all duration-300"
            >
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/a/a9/TikTok_logo.svg"
                alt="TikTok"
                className="w-9 h-9 p-1.5 bg-white rounded-full object-contain"
              />
              <span className="text-base font-medium text-white/70 group-hover:text-white">تيك توك</span>
            </a>

            {/* إكس (تويتر سابقاً) */}
            <a
              href="https://twitter.com/satool"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/30 rounded-full transition-all duration-300"
            >
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/5/53/X_logo_2023_original.svg"
                alt="X"
                className="w-9 h-9 p-1.5 bg-white rounded-full object-contain"
              />
              <span className="text-base font-medium text-white/70 group-hover:text-white">إكس</span>
            </a>
          </div>
        </div>
      </section>

      {/* ====== القسم الرئيسي من تحدي الأسبوع إلى نهاية الصفحة ====== */}
      <div className="relative overflow-hidden">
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

        <div className="relative z-10">
          {/* ====== حدث الأسبوع (من الخادم) ====== */}
          <section className="container mx-auto px-4">
            <WeeklyEvent variant="card" />
          </section>

          {/* أحدث 5 أدوات */}
          <section className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                  <span className="text-4xl">🆕</span> 
                  <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                    {tHome.latestTools}
                  </span>
                </h2>
                <p className="text-muted-foreground">{tHome.latestToolsDesc}</p>
              </div>
              <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-medium bg-primary/10 px-4 py-2 rounded-full border border-primary/20 hover:bg-primary/20 transition-all">
                {tHome.viewAll} <ChevronLeft className="w-4 h-4" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
              {latestTools.map((tool, index) => {
                const isPurchased = purchasedTools.includes(tool.id);
                const colors = [
                  'from-blue-500/20 to-blue-600/10 border-blue-500/30 hover:border-blue-400',
                  'from-purple-500/20 to-purple-600/10 border-purple-500/30 hover:border-purple-400',
                  'from-pink-500/20 to-pink-600/10 border-pink-500/30 hover:border-pink-400',
                  'from-green-500/20 to-green-600/10 border-green-500/30 hover:border-green-400',
                  'from-orange-500/20 to-orange-600/10 border-orange-500/30 hover:border-orange-400',
                ];
                const colorIndex = index % colors.length;
                const colorClass = colors[colorIndex];
                
                return (
                  <div 
                    key={tool.id} 
                    className={`group bg-gradient-to-br ${colorClass} rounded-2xl p-5 border transition-all duration-300 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2 backdrop-blur-sm relative overflow-hidden`}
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
                        {tool.name}
                      </h3>
                      
                      <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                        {tool.description}
                      </p>
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs bg-white/10 backdrop-blur-sm text-foreground/70 px-2.5 py-1 rounded-full border border-white/10">
                          {tool.categoryName}
                        </span>
                        {tool.pointsCost > 0 ? (
                          <span className="text-xs bg-amber-500/30 text-amber-300 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-500/30 backdrop-blur-sm">
                            <Lock className="w-3 h-3" /> {tool.pointsCost}
                          </span>
                        ) : (
                          <span className="text-xs bg-green-500/30 text-green-300 px-2.5 py-1 rounded-full border border-green-500/30 backdrop-blur-sm">
                            {language === 'ar' ? 'مجاني' : 'Free'}
                          </span>
                        )}
                      </div>
                      
                      <button 
                        onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} 
                        className="w-full py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-foreground rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 border border-white/10 hover:border-white/20 group-hover:shadow-lg"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {isPurchased ? (language === 'ar' ? 'عرض الكود' : 'View Code') : (tool.pointsCost > 0 ? `${language === 'ar' ? 'شراء' : 'Buy'} (${tool.pointsCost})` : (language === 'ar' ? 'احصل مجاناً' : 'Get free'))}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* أفضل 5 أدوات مبيعاً */}
          <section className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                  <span className="text-4xl">🏆</span>
                  <span className="bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 bg-clip-text text-transparent">
                    {tHome.bestSellers}
                  </span>
                </h2>
                <p className="text-muted-foreground">{tHome.bestSellersDesc}</p>
              </div>
              <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-medium bg-primary/10 px-4 py-2 rounded-full border border-primary/20 hover:bg-primary/20 transition-all">
                {tHome.viewAll} <ChevronLeft className="w-4 h-4" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
              {topTools.map((tool, index) => {
                const isPurchased = purchasedTools.includes(tool.id);
                const purchases = (serverPurchases[String(tool.id)] ?? 0);
                
                const rankColors = [
                  'from-yellow-400/30 to-yellow-500/20 border-yellow-400/50 shadow-yellow-500/20',
                  'from-gray-300/30 to-gray-400/20 border-gray-300/40 shadow-gray-400/20',
                  'from-amber-600/30 to-amber-700/20 border-amber-600/40 shadow-amber-700/20',
                  'from-blue-500/20 to-blue-600/10 border-blue-500/30 shadow-blue-500/20',
                  'from-purple-500/20 to-purple-600/10 border-purple-500/30 shadow-purple-500/20',
                ];
                const rankColors2 = [
                  'from-yellow-500/20 to-yellow-600/10 border-yellow-500/30 hover:border-yellow-400',
                  'from-gray-400/20 to-gray-500/10 border-gray-400/30 hover:border-gray-300',
                  'from-amber-700/20 to-amber-800/10 border-amber-700/30 hover:border-amber-600',
                  'from-blue-600/20 to-blue-700/10 border-blue-600/30 hover:border-blue-500',
                  'from-purple-600/20 to-purple-700/10 border-purple-600/30 hover:border-purple-500',
                ];
                const colorIndex = index % rankColors.length;
                const rankColor2 = rankColors2[colorIndex];
                
                const rankIcons = ['👑', '🥈', '🥉', '4️⃣', '5️⃣'];
                
                return (
                  <div 
                    key={tool.id} 
                    className={`group bg-gradient-to-br ${rankColor2} rounded-2xl p-5 border transition-all duration-300 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2 backdrop-blur-sm relative overflow-hidden`}
                  >
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-white/5 to-transparent"></div>
                    
                    <div className={`absolute -top-1 -right-1 w-12 h-12 rounded-full flex items-center justify-center text-2xl font-black shadow-lg ${
                      index === 0 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-white' :
                      index === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-500 text-white' :
                      index === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-800 text-white' :
                      'bg-white/10 text-white/50 backdrop-blur-sm border border-white/10'
                    }`}>
                      {rankIcons[index] || '#' + (index + 1)}
                    </div>
                    
                    <div className="relative z-10">
                      <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-primary/10">
                        {getIcon(tool.icon)}
                      </div>
                      
                      <h3 className="text-lg font-bold text-foreground mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                        {tool.name}
                      </h3>
                      
                      <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                        {tool.description}
                      </p>
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs bg-white/10 backdrop-blur-sm text-foreground/70 px-2.5 py-1 rounded-full border border-white/10">
                          {tool.categoryName}
                        </span>
                        {tool.pointsCost > 0 ? (
                          <span className="text-xs bg-amber-500/30 text-amber-300 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-500/30 backdrop-blur-sm">
                            <Lock className="w-3 h-3" /> {tool.pointsCost}
                          </span>
                        ) : (
                          <span className="text-xs bg-green-500/30 text-green-300 px-2.5 py-1 rounded-full border border-green-500/30 backdrop-blur-sm">
                            {language === 'ar' ? 'مجاني' : 'Free'}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-center gap-1 mb-3 text-xs text-muted-foreground bg-white/5 rounded-full py-1 px-3 border border-white/5">
                        <ShoppingCart className="w-3 h-3" />
                        <span>{purchases} {language === 'ar' ? 'مبيعات' : 'sales'}</span>
                        {purchases > 10 && (
                          <span className="text-yellow-400">🔥</span>
                        )}
                      </div>
                      
                      <button 
                        onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} 
                        className={`w-full py-2.5 backdrop-blur-sm text-foreground rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 border group-hover:shadow-lg ${
                          index === 0 
                            ? 'bg-gradient-to-r from-yellow-500/30 to-yellow-600/30 hover:from-yellow-500/50 hover:to-yellow-600/50 border-yellow-500/40 hover:border-yellow-400/60' 
                            : 'bg-white/10 hover:bg-white/20 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {isPurchased ? (language === 'ar' ? 'عرض الكود' : 'View Code') : (tool.pointsCost > 0 ? `${language === 'ar' ? 'شراء' : 'Buy'} (${tool.pointsCost})` : (language === 'ar' ? 'احصل مجاناً' : 'Get free'))}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* أفضل 5 أدوات للمستخدمين */}
          <section className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                  <span className="text-4xl animate-pulse">⭐</span>
                  <span className="bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
                    {tHome.userFavorites}
                  </span>
                </h2>
                <p className="text-muted-foreground">{tHome.userFavoritesDesc}</p>
              </div>
              <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-medium bg-primary/10 px-4 py-2 rounded-full border border-primary/20 hover:bg-primary/20 transition-all">
                {tHome.viewAll} <ChevronLeft className="w-4 h-4" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
              {topTools.slice(0, 5).map((tool, index) => {
                const isPurchased = purchasedTools.includes(tool.id);
                const purchases = (serverPurchases[String(tool.id)] ?? 0);
                
                const colors = [
                  'from-pink-500/30 to-rose-600/20 border-pink-500/40 shadow-pink-500/20',
                  'from-purple-500/30 to-violet-600/20 border-purple-500/40 shadow-purple-500/20',
                  'from-blue-500/30 to-cyan-600/20 border-blue-500/40 shadow-blue-500/20',
                  'from-emerald-500/30 to-teal-600/20 border-emerald-500/40 shadow-emerald-500/20',
                  'from-orange-500/30 to-amber-600/20 border-orange-500/40 shadow-orange-500/20',
                ];
                const colorIndex = index % colors.length;
                const colorClass = colors[colorIndex];
                
                const icons = ['👑', '🌟', '💎', '🔥', '✨'];
                
                return (
                  <div 
                    key={tool.id} 
                    className={`group bg-gradient-to-br ${colorClass} rounded-2xl p-5 border transition-all duration-500 hover:shadow-2xl hover:shadow-primary/30 hover:-translate-y-2 backdrop-blur-sm relative overflow-hidden`}
                  >
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-white/10 to-transparent"></div>
                    
                    <div className="absolute -top-1 -right-1 text-3xl animate-bounce">
                      {icons[index]}
                    </div>
                    
                    <div className="relative z-10">
                      <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-primary/10">
                        {getIcon(tool.icon)}
                      </div>
                      
                      <h3 className="text-lg font-bold text-foreground mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                        {tool.name}
                      </h3>
                      
                      <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                        {tool.description}
                      </p>
                      
                      <div className="mb-3 text-xs text-muted-foreground">{purchases} {language === 'ar' ? 'عملية شراء' : 'purchases'}</div><div className="flex items-center justify-between mb-3">
                        <span className="text-xs bg-white/10 backdrop-blur-sm text-foreground/70 px-2.5 py-1 rounded-full border border-white/10">
                          {tool.categoryName}
                        </span>
                        {tool.pointsCost > 0 ? (
                          <span className="text-xs bg-amber-500/30 text-amber-300 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-500/30 backdrop-blur-sm">
                            <Lock className="w-3 h-3" /> {tool.pointsCost}
                          </span>
                        ) : (
                          <span className="text-xs bg-green-500/30 text-green-300 px-2.5 py-1 rounded-full border border-green-500/30 backdrop-blur-sm">
                            {language === 'ar' ? 'مجاني' : 'Free'}
                          </span>
                        )}
                      </div>
                      
                      <button 
                        onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} 
                        disabled={purchasing}
                        className="w-full py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-foreground rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 border border-white/10 hover:border-white/20 group-hover:shadow-lg"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {isPurchased ? (language === 'ar' ? 'عرض الكود' : 'View Code') : (tool.pointsCost > 0 ? `${language === 'ar' ? 'شراء' : 'Buy'} (${tool.pointsCost})` : (language === 'ar' ? 'احصل مجاناً' : 'Get free'))}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* CTA Section */}
          <section className="container mx-auto px-4">
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-10 text-center">
              <h2 className="text-3xl font-black text-white mb-3">{tHome.startFree}</h2>
              <p className="text-muted-foreground mb-6">{tHome.startFreeDesc}</p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Link href={user ? "/tasks" : "/register"} className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition">
                  {user ? tHome.startTasks : tHome.createAccount}
                </Link>
                <Link href="/tasks" className="px-6 py-3 bg-secondary text-white rounded-xl font-bold border border-border hover:bg-secondary/80 transition">
                  {tHome.browseTasks}
                </Link>
              </div>
            </div>
          </section>

          <section className="container mx-auto px-4">
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex items-center gap-3 backdrop-blur-sm">
              <Coins className="w-5 h-5 text-amber-400 shrink-0" />
              <p className="text-sm text-amber-300">{tHome.freeToolsNote}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}