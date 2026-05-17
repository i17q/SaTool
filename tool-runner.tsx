import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Search, Terminal, Activity, Globe, Shield, Zap, Users, Eye, ChevronLeft, Lock, Coins, Gift, TrendingUp } from "lucide-react";

const getIcon = (name: string) => {
  const icons: Record<string, React.ElementType> = {
    Terminal, Activity, Globe, Shield, Zap, Search, Lock, TrendingUp
  };
  const Icon = icons[name] || Globe;
  return <Icon className="w-5 h-5" />;
};

// جلب الأدوات المرفوعة من localStorage (من صفحة الأدمن)
const getUploadedTools = () => {
  const stored = localStorage.getItem("satool_uploaded_tools");
  if (stored) {
    const uploaded = JSON.parse(stored);
    return uploaded.filter((t: any) => t.isActive === true).map((t: any) => {
      const uses = parseInt(localStorage.getItem(`tool_uses_${t.id}`) || "0");
      return {
        id: t.id,
        name: t.name,
        description: t.description || "أداة مرفوعة",
        icon: "Terminal",
        categoryName: t.categoryName || "أدوات مرفوعة",
        isPremium: t.isPremium === true,
        slug: `uploaded_${t.id}`,
        pointsCost: t.pointsCost || 5,
        uses: uses,
      };
    });
  }
  return [];
};

// جلب أدوات المستخدمين من satool_user_tools
const getCommunityTools = () => {
  const stored = localStorage.getItem("satool_user_tools");
  if (stored) {
    const tools = JSON.parse(stored);
    return tools.filter((t: any) => t.isPublic === true).map((t: any) => {
      const uses = parseInt(localStorage.getItem(`tool_uses_${t.id}`) || "0");
      return {
        id: t.id,
        name: t.name,
        description: t.description || "أداة مجتمع",
        icon: "Users",
        categoryName: "أدوات المجتمع",
        isPremium: t.price > 0,
        slug: `community_${t.id}`,
        pointsCost: t.price || 0,
        uses: uses,
      };
    });
  }
  return [];
};

// الأدوات الافتراضية (تبدأ بـ 0 استخدام)
const defaultTools = [
  { id: 1, name: "بحث IP", description: "اعرف معلومات أي عنوان IP", icon: "Globe", categoryName: "شبكات", isPremium: false, slug: "ip-lookup", pointsCost: 0, uses: 0 },
  { id: 2, name: "فحص DNS", description: "استعلم عن سجلات DNS", icon: "Activity", categoryName: "شبكات", isPremium: false, slug: "dns-lookup", pointsCost: 0, uses: 0 },
  { id: 3, name: "اختبار Ping", description: "اختبر سرعة الاستجابة", icon: "Zap", categoryName: "شبكات", isPremium: false, slug: "ping", pointsCost: 0, uses: 0 },
  { id: 4, name: "HTTP Headers", description: "اعرض ترويسات HTTP", icon: "Globe", categoryName: "تطوير", isPremium: false, slug: "http-headers", pointsCost: 0, uses: 0 },
  { id: 5, name: "مولد كلمة مرور", description: "أنشئ كلمات مرور قوية", icon: "Lock", categoryName: "أمان", isPremium: false, slug: "password-gen", pointsCost: 0, uses: 0 },
  { id: 6, name: "محرر JSON", description: "تحقق من صحة JSON ونسّقه", icon: "Terminal", categoryName: "تطوير", isPremium: false, slug: "json-editor", pointsCost: 0, uses: 0 },
];

// حساب إحصائيات حقيقية
const getRealStats = () => {
  const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
  const totalMembers = users.length;
  
  const uploadedTools = getUploadedTools();
  const communityTools = getCommunityTools();
  const totalTools = defaultTools.length + uploadedTools.length + communityTools.length;
  
  const totalVisitors = parseInt(localStorage.getItem("satool_total_visitors") || "0");
  const activeUsers = parseInt(localStorage.getItem("satool_active_users") || "0");
  
  return {
    totalVisitors,
    activeUsers,
    totalMembers,
    totalTools,
  };
};

// جلب أفضل 5 أدوات حسب الاستخدامات الحقيقية
const getTopTools = () => {
  const uploadedTools = getUploadedTools();
  const communityTools = getCommunityTools();
  
  // إضافة استخدامات الأدوات الافتراضية من localStorage
  const defaultToolsWithUses = defaultTools.map(tool => {
    const uses = parseInt(localStorage.getItem(`tool_uses_${tool.id}`) || "0");
    return { ...tool, uses };
  });
  
  const allTools = [...defaultToolsWithUses, ...uploadedTools, ...communityTools];
  
  // ترتيب حسب عدد الاستخدامات (uses) تنازلياً
  const sorted = [...allTools].sort((a, b) => (b.uses || 0) - (a.uses || 0));
  
  // إرجاع أفضل 5 أدوات (اللي استخداماتها أكبر من 0)
  return sorted.filter(t => t.uses > 0).slice(0, 5);
};

export default function Home() {
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState({ totalVisitors: 0, activeUsers: 0, totalMembers: 0, totalTools: 0 });
  const [topTools, setTopTools] = useState<any[]>([]);
  const [rouletteData, setRouletteData] = useState<any>(null);
  const [lastUpdate, setLastUpdate] = useState(Date.now());

  const refreshData = () => {
    setStats(getRealStats());
    setTopTools(getTopTools());
    const saved = localStorage.getItem("satool_roulette_data");
    if (saved) setRouletteData(JSON.parse(saved));
  };

  useEffect(() => {
    refreshData();
    
    // الاستماع لتغيرات localStorage (تحديث فوري)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "satool_tools_updated" || e.key?.startsWith("tool_uses_")) {
        console.log("🔄 تحديث فوري للأدوات");
        refreshData();
      }
    };
    
    window.addEventListener("storage", handleStorageChange);
    
    // تحديث دوري كل 2 ثانية (احتياطي)
    const interval = setInterval(refreshData, 2000);
    
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  const filteredTools = topTools.filter(tool => 
    tool.name.toLowerCase().includes(search.toLowerCase()) ||
    tool.description.toLowerCase().includes(search.toLowerCase())
  );

  const isRouletteActive = rouletteData?.isActive && !rouletteData?.winner;

  return (
    <div className="flex flex-col gap-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-card border-b border-border py-24">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        <div className="container mx-auto px-4 relative z-10 flex flex-col items-center text-center gap-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-sm font-medium mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            منصة الأدوات العربية الأولى 🇦🇪 | صنع في الإمارات
          </div>
          <h1 className="text-5xl md:text-7xl font-black text-white tracking-tight">
            50+ أداة <span className="text-primary">احترافية</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl">
            مجموعة متكاملة من الأدوات التقنية للمطورين، مديري الأنظمة، ومحترفي الأمن السيبراني في مكان واحد.
          </p>

          <div className="w-full max-w-xl mt-8 relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <input
              type="text"
              className="w-full pl-4 pr-12 py-6 text-lg bg-background border border-border rounded-xl shadow-2xl focus:outline-none focus:ring-2 focus:ring-primary text-white placeholder:text-muted-foreground"
              placeholder="ابحث عن أداة (مثال: فحص البورتات)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="container mx-auto px-4 -mt-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-400/10 flex items-center justify-center text-blue-400">
              <Eye className="w-5 h-5" />
            </div>
            <div className="text-2xl font-black text-blue-400">{stats.totalVisitors.toLocaleString("ar-EG")}</div>
            <p className="text-sm text-muted-foreground">إجمالي الزيارات</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-400/10 flex items-center justify-center text-green-400">
              <Activity className="w-5 h-5" />
            </div>
            <div className="text-2xl font-black text-green-400 flex items-center gap-1">
              {stats.activeUsers}
              <span className="inline-flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400"></span>
              </span>
            </div>
            <p className="text-sm text-muted-foreground">النشطون الآن</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-2xl font-black text-primary">{stats.totalMembers}</div>
            <p className="text-sm text-muted-foreground">المشتركون</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/10 flex items-center justify-center text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div className="text-2xl font-black text-amber-400">{stats.totalTools}</div>
            <p className="text-sm text-muted-foreground">الأدوات المتاحة</p>
          </div>
        </div>
      </section>

      {/* أفضل 5 أدوات */}
      <section className="container mx-auto px-4">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-primary" /> أفضل الأدوات
            </h2>
            <p className="text-muted-foreground">تصفح أكثر 5 أدوات استخداماً في المنصة</p>
          </div>
          <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1 font-medium transition-colors">
            عرض الكل <ChevronLeft className="w-4 h-4" />
          </Link>
        </div>

        {topTools.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground bg-card rounded-xl border border-border">
            <p>📊 لا توجد أدوات مستخدمة بعد</p>
            <p className="text-sm mt-2">قم باستخدام أي أداة وستظهر هنا!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {filteredTools.map((tool, index) => (
              <Link
                key={tool.id}
                href={`/tool/${tool.slug}`}
                className="group bg-card border border-border rounded-xl p-5 hover:border-primary/50 hover:bg-secondary/50 transition-all duration-300 cursor-pointer block relative overflow-hidden"
              >
                <div className="absolute top-2 right-2 w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                  #{index + 1}
                </div>
                <div className="w-12 h-12 bg-background border border-border rounded-lg flex items-center justify-center text-primary mb-4 group-hover:scale-110 group-hover:bg-primary/10 transition-transform">
                  {getIcon(tool.icon)}
                </div>
                <h3 className="text-lg font-bold text-white mb-2 group-hover:text-primary transition-colors">{tool.name}</h3>
                <p className="text-muted-foreground text-sm line-clamp-2">{tool.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs bg-secondary px-2 py-1 rounded text-muted-foreground">{tool.categoryName}</span>
                  {tool.isPremium ? (
                    <span className="text-xs bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-1 rounded flex items-center gap-1">
                      <Lock className="w-3 h-3" /> {tool.pointsCost} نقاط
                    </span>
                  ) : (
                    <span className="text-xs bg-primary/10 text-primary border border-primary/20 px-2 py-1 rounded">مجاني</span>
                  )}
                </div>
                <div className="mt-2 text-center">
                  <span className="text-xs text-muted-foreground">📊 {tool.uses?.toLocaleString() || 0} استخدام</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* إعلان الروليت العام */}
      {isRouletteActive && (
        <section className="container mx-auto px-4">
          <Link href="/roulette" className="block group">
            <div className="bg-gradient-to-r from-primary/30 to-amber-500/30 border border-primary/30 rounded-2xl p-6 text-center relative overflow-hidden hover:scale-[1.02] transition-transform cursor-pointer">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent pointer-events-none" />
              <div className="relative flex items-center justify-center gap-4 flex-wrap">
                <Gift className="w-12 h-12 text-amber-400 animate-bounce" />
                <div>
                  <h3 className="text-2xl font-black text-white mb-1">🎰 الروليت العام نشط!</h3>
                  <p className="text-muted-foreground">
                    الجائزة: {rouletteData?.prizePoints || 1000} نقطة | 
                    المشاركون: {rouletteData?.participants?.length || 0} | 
                    الوقت المتبقي: <span className="text-amber-400 font-bold">{rouletteData?.timeLeft || "جاري..."}</span>
                  </p>
                </div>
                <div className="px-6 py-2 bg-primary text-white rounded-full font-bold">
                  اشترك الآن →
                </div>
              </div>
            </div>
          </Link>
        </section>
      )}

      {/* CTA Section */}
      <section className="container mx-auto px-4">
        <div className="bg-card border border-primary/20 rounded-2xl p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />
          <h2 className="text-3xl font-black text-white mb-3 relative">ابدأ مجاناً اليوم</h2>
          <p className="text-muted-foreground mb-6 relative">سجّل حسابك، أكمل المهام اليومية، واكسب نقاط لاستخدام الأدوات المميزة</p>
          <div className="flex gap-4 justify-center flex-wrap relative">
            <Link href="/plans" className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-colors">
              إنشاء حساب مجاني
            </Link>
            <Link href="/tasks" className="px-6 py-3 bg-secondary text-secondary-foreground rounded-xl font-bold hover:bg-secondary/80 transition-colors border border-border">
              تصفح المهام
            </Link>
          </div>
        </div>
      </section>

      {/* Points Hint */}
      <section className="container mx-auto px-4">
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex items-center gap-3">
          <Coins className="w-5 h-5 text-amber-400 shrink-0" />
          <p className="text-sm text-amber-300">
            الأدوات العادية مجانية تماماً. الأدوات المميزة <span className="text-amber-400 font-bold">(🔒)</span> تحتاج نقاط لكل استخدام.
          </p>
        </div>
      </section>
    </div>
  );
}