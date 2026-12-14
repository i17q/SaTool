import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { Search, Wrench, BookOpen, Award, Bot, Home, FileText, Code, Target, Shield, Globe, Gamepad2, ArrowLeft } from "lucide-react";

interface SearchResult {
  id: string;
  type: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  url: string;
  category?: string;
}

export default function SearchPage() {
  const [location] = useLocation();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState("all");

  useEffect(() => {
    // wouter's location has no query string; read it from window.location
    const params = new URLSearchParams(window.location.search);
    const q = (params.get("q") || "").trim();
    setQuery(q);
    if (!q) { setResults([]); setLoading(false); return; }
    return performSearch(q);
  }, [location, filterType]);

  const performSearch = (searchQuery: string) => {
    setLoading(true);
    
    // محاكاة قاعدة بيانات البحث
    const allResults: SearchResult[] = [
      // الصفحات الرئيسية
      { id: "home", type: "page", title: "الرئيسية", description: "الصفحة الرئيسية لموقع SaTool", icon: <Home className="w-4 h-4" />, url: "/" },
      { id: "tools", type: "tool", title: "🔧 الأدوات", description: "جميع الأدوات التقنية المتاحة", icon: <Wrench className="w-4 h-4" />, url: "/tools", category: "أدوات" },
      { id: "courses", type: "course", title: "📚 دورات", description: "دورات تعليمية في البرمجة والأمن", icon: <BookOpen className="w-4 h-4" />, url: "/courses", category: "تعليم" },
      { id: "ai-bot", type: "ai", title: "🤖 AI مساعد", description: "مساعد ذكي للإجابة عن أسئلتك", icon: <Bot className="w-4 h-4" />, url: "/ai-bot", category: "ذكاء اصطناعي" },
      { id: "cert-paths", type: "cert", title: "🗺️ مسارات الشهادات", description: "خطط لشهاداتك المهنية", icon: <Award className="w-4 h-4" />, url: "/cert-paths", category: "شهادات" },
      { id: "games", type: "game", title: "🎲 ألعاب", description: "ألعاب وتحديات تفاعلية", icon: <Gamepad2 className="w-4 h-4" />, url: "/games", category: "ترفيه" },
      { id: "challenges", type: "challenge", title: "🎯 تحديات", description: "تحديات عملية في الأمن السيبراني", icon: <Target className="w-4 h-4" />, url: "/challenges", category: "تحديات" },
      { id: "community-tools", type: "community", title: "🌍 أدوات المجتمع", description: "أدوات مشاركة من المستخدمين", icon: <Globe className="w-4 h-4" />, url: "/community-tools", category: "مجتمع" },
      { id: "file-creator", type: "file", title: "📄 منشئ الملفات", description: "أنشئ ملفات HTML و CSS", icon: <FileText className="w-4 h-4" />, url: "/file-creator", category: "إبداع" },
      { id: "code-editor", type: "code", title: "✏️ محرر الأكواد", description: "محرر أكواد متقدم", icon: <Code className="w-4 h-4" />, url: "/code-editor", category: "برمجة" },
      
      // أدوات محددة (محاكاة)
      { id: "tool-ip", type: "tool", title: "بحث IP", description: "اعرف معلومات أي عنوان IP", icon: <Wrench className="w-4 h-4" />, url: "/tools", category: "شبكات" },
      { id: "tool-dns", type: "tool", title: "فحص DNS", description: "استعلم عن سجلات DNS", icon: <Wrench className="w-4 h-4" />, url: "/tools", category: "شبكات" },
      { id: "tool-ping", type: "tool", title: "اختبار Ping", description: "اختبر سرعة الاستجابة", icon: <Wrench className="w-4 h-4" />, url: "/tools", category: "شبكات" },
      { id: "tool-password", type: "tool", title: "مولد كلمة مرور", description: "أنشئ كلمات مرور قوية", icon: <Shield className="w-4 h-4" />, url: "/tools", category: "أمان" },
      { id: "tool-json", type: "tool", title: "محرر JSON", description: "تحقق من صحة JSON ونسّقه", icon: <Code className="w-4 h-4" />, url: "/tools", category: "تطوير" },
    ];

    // تصفية النتائج
    const needle = searchQuery.toLowerCase();
    const filtered = allResults.filter(item => 
      item.title.toLowerCase().includes(needle) || 
      item.description.toLowerCase().includes(needle)
    );

    // إذا كان هناك فلتر نوع
    const finalResults = filterType === "all" 
      ? filtered 
      : filtered.filter(item => item.type === filterType);

    const timer = setTimeout(() => {
      setResults(finalResults);
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  };

  const typeFilters = [
    { id: "all", label: "الكل" },
    { id: "page", label: "صفحات" },
    { id: "tool", label: "أدوات" },
    { id: "course", label: "دورات" },
    { id: "cert", label: "شهادات" },
    { id: "ai", label: "AI" },
    { id: "challenge", label: "تحديات" },
  ];

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      page: "bg-blue-500/20 text-blue-400",
      tool: "bg-orange-500/20 text-orange-400",
      course: "bg-green-500/20 text-green-400",
      cert: "bg-purple-500/20 text-purple-400",
      ai: "bg-cyan-500/20 text-cyan-400",
      challenge: "bg-red-500/20 text-red-400",
      game: "bg-pink-500/20 text-pink-400",
      community: "bg-teal-500/20 text-teal-400",
      file: "bg-yellow-500/20 text-yellow-400",
      code: "bg-indigo-500/20 text-indigo-400",
    };
    return colors[type] || "bg-gray-500/20 text-gray-400";
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      page: "صفحة",
      tool: "أداة",
      course: "دورة",
      cert: "شهادة",
      ai: "AI",
      challenge: "تحدي",
      game: "لعبة",
      community: "مجتمع",
      file: "ملف",
      code: "برمجة",
    };
    return labels[type] || type;
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* رأس الصفحة */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-muted-foreground hover:text-white transition">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Search className="w-8 h-8 text-primary" />
            نتائج البحث
          </h1>
          {query && (
            <p className="text-muted-foreground mt-1">
              نتائج لـ: <span className="text-primary font-bold">"{query}"</span>
            </p>
          )}
        </div>
        <div className="text-sm text-muted-foreground">
          {results.length} نتيجة
        </div>
      </div>

      {/* فلتر الأنواع */}
      <div className="flex flex-wrap gap-2 mb-6">
        {typeFilters.map((filter) => (
          <button
            key={filter.id}
            onClick={() => setFilterType(filter.id)}
            className={`px-4 py-2 rounded-lg text-sm transition ${
              filterType === filter.id
                ? "bg-primary text-primary-foreground"
                : "bg-secondary/20 text-muted-foreground hover:bg-secondary/30"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* النتائج */}
      {loading ? (
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">جاري البحث...</p>
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-4">
          {results.map((result) => (
            <Link
              key={result.id}
              href={result.url}
              className="block bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition group"
            >
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-lg ${getTypeColor(result.type)} flex-shrink-0`}>
                  {result.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-lg group-hover:text-primary transition">
                      {result.title}
                    </h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getTypeColor(result.type)}`}>
                      {getTypeLabel(result.type)}
                    </span>
                    {result.category && (
                      <span className="text-xs text-muted-foreground">
                        {result.category}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{result.description}</p>
                </div>
                <div className="text-muted-foreground group-hover:text-primary transition flex-shrink-0">
                  →
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : query ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🔍</div>
          <p className="text-xl text-muted-foreground">لا توجد نتائج للبحث عن "{query}"</p>
          <p className="text-sm text-muted-foreground mt-2">
            جرب كلمات أخرى أو ابحث عن أداة، دورة، أو شهادة
          </p>
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-muted-foreground">🔍 اكتب شيئاً للبحث...</p>
        </div>
      )}
    </div>
  );
}