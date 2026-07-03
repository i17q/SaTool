import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { 
  Award, 
  BookOpen, 
  Wrench, 
  Bot, 
  TrendingUp,
  Star,
  Calendar,
  BadgeCheck,
  Flame,
  Target,
  Rocket,
  CheckCircle,
  Clock,
  Lock,
  Users,
  Zap,
  Medal,
  Gift,
  Sparkles,
  BarChart3
} from "lucide-react";
import { useState, useEffect } from "react";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    points: 0,
    level: 1,
    badges: 0,
    coursesCompleted: 0,
    toolsUsed: 0,
    streak: 0,
    challengesCompleted: 0,
    rank: "مبتدئ"
  });

  const [recentAchievements, setRecentAchievements] = useState([
    { id: 1, title: "أول اختبار", description: "أكملت أول اختبار في Security+", icon: <Award className="w-5 h-5 text-yellow-500" />, date: "2026-07-01" },
    { id: 2, title: "خبير Python", description: "أكملت 10 تمارين بايثون", icon: <Star className="w-5 h-5 text-blue-500" />, date: "2026-06-28" },
    { id: 3, title: "متعلم نشط", description: "دخلت الموقع 7 أيام متتالية", icon: <Flame className="w-5 h-5 text-orange-500" />, date: "2026-06-25" },
    { id: 4, title: "مكتشف الأدوات", description: "استخدمت 5 أدوات مختلفة", icon: <Wrench className="w-5 h-5 text-green-500" />, date: "2026-06-20" },
    { id: 5, title: "بطل التحديات", description: "أكملت أول تحدي صعب", icon: <Target className="w-5 h-5 text-purple-500" />, date: "2026-06-15" },
  ]);

  const [weeklyRecommendations, setWeeklyRecommendations] = useState([
    { id: 1, title: "دورة: أساسيات الأمن السيبراني", description: "تعلم مفاهيم الأمن السيبراني من الصفر", type: "course", priority: "عالية", icon: <BookOpen className="w-4 h-4" /> },
    { id: 2, title: "أداة: Nmap - مسح الشبكات", description: "تعلم استخدام أداة Nmap لمسح الشبكات", type: "tool", priority: "متوسطة", icon: <Wrench className="w-4 h-4" /> },
    { id: 3, title: "شهادة: Security+ (الجزء الثاني)", description: "استكمل تحضيرك لشهادة Security+", type: "cert", priority: "عالية", icon: <Award className="w-4 h-4" /> },
    { id: 4, title: "تحدي: اختراق تطبيق ويب", description: "تحدي عملي في اختبار الاختراق", type: "challenge", priority: "متوسطة", icon: <Target className="w-4 h-4" /> },
    { id: 5, title: "مختبر: بايثون للأمن", description: "جرب كتابة سكريبتات بايثون أمنية", type: "lab", priority: "منخفضة", icon: <Bot className="w-4 h-4" /> },
  ]);

  const [allBadges, setAllBadges] = useState([
    { id: 1, name: "المتعلم الجديد", icon: "🌟", description: "أكملت أول دورة", earned: true },
    { id: 2, name: "صائد الأدوات", icon: "🔧", description: "استخدمت 5 أدوات", earned: true },
    { id: 3, name: "محارب التحديات", icon: "⚔️", description: "أكملت 3 تحديات", earned: true },
    { id: 4, name: "خبير بايثون", icon: "🐍", description: "أكملت 10 تمارين بايثون", earned: false },
    { id: 5, name: "أستاذ الأمن", icon: "🛡️", description: "أكملت شهادة Security+", earned: false },
    { id: 6, name: "المبرمج الذهبي", icon: "💻", description: "1000 نقطة مكتسبة", earned: false },
    { id: 7, name: "المتعلم المستمر", icon: "📚", description: "30 يوم متتالي", earned: false },
    { id: 8, name: "قائد المجتمع", icon: "👑", description: "شاركت 5 أدوات", earned: false },
  ]);

  // محاكاة تحميل البيانات
  useEffect(() => {
    if (user) {
      setStats(prev => ({
        ...prev,
        points: user.points || 0,
        level: Math.floor((user.points || 0) / 100) + 1,
        badges: allBadges.filter(b => b.earned).length,
        coursesCompleted: 3,
        toolsUsed: 7,
        streak: 12,
        challengesCompleted: 4,
        rank: (user.points || 0) > 500 ? "متقدم" : (user.points || 0) > 200 ? "متوسط" : "مبتدئ"
      }));
    }
  }, [user]);

  const roadmapData = [
    { level: "مبتدئ", status: "completed", tasks: ["أساسيات البرمجة", "مقدمة في الشبكات", "مبادئ الأمن السيبراني"], progress: 100 },
    { level: "متوسط", status: "in-progress", tasks: ["أدوات الاختراق", "تحليل الثغرات", "أساسيات اختبار الاختراق"], progress: 65 },
    { level: "متقدم", status: "locked", tasks: ["اختبار الاختراق المتقدم", "تحليل البرمجيات الخبيثة", "الهندسة العكسية"], progress: 0 },
  ];

  const labs = [
    { id: 1, title: "مختبر بايثون", description: "جرب كود Python مباشرة في المتصفح", icon: "🐍", level: "مبتدئ", color: "from-green-500/20 to-green-600/20" },
    { id: 2, title: "محاكي الشبكات", description: "تعلم أساسيات الشبكات والأمان", icon: "🌐", level: "متوسط", color: "from-blue-500/20 to-blue-600/20" },
    { id: 3, title: "تحليل الثغرات", description: "اكتشف الثغرات الأمنية في تطبيقات وهمية", icon: "🔍", level: "متقدم", color: "from-red-500/20 to-red-600/20" },
    { id: 4, title: "تشفير وفك تشفير", description: "جرب خوارزميات التشفير المختلفة", icon: "🔐", level: "مبتدئ", color: "from-purple-500/20 to-purple-600/20" },
  ];

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <LayoutDashboard className="w-8 h-8 text-primary" />
            Dashboard
          </h1>
          <p className="text-muted-foreground">
            مرحباً {user?.displayName || "مستخدم"}! 👋 إليك ملخص تقدمك وإنجازاتك
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-4 py-2 bg-primary/10 border border-primary/20 rounded-xl text-sm">
            <span className="text-muted-foreground">رتبتك: </span>
            <span className="font-bold text-primary">{stats.rank}</span>
          </span>
          <span className="px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-sm">
            <span className="text-muted-foreground">المستوى: </span>
            <span className="font-bold text-amber-400">Lv.{stats.level}</span>
          </span>
        </div>
      </div>

      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4 mb-8">
        <StatCard icon={<Star className="w-5 h-5 text-yellow-500" />} label="النقاط" value={stats.points} color="yellow" />
        <StatCard icon={<TrendingUp className="w-5 h-5 text-green-500" />} label="المستوى" value={stats.level} color="green" />
        <StatCard icon={<BadgeCheck className="w-5 h-5 text-purple-500" />} label="الشارات" value={stats.badges} color="purple" />
        <StatCard icon={<CheckCircle className="w-5 h-5 text-blue-500" />} label="دورات مكتملة" value={stats.coursesCompleted} color="blue" />
        <StatCard icon={<Wrench className="w-5 h-5 text-orange-500" />} label="أدوات مستخدمة" value={stats.toolsUsed} color="orange" />
        <StatCard icon={<Flame className="w-5 h-5 text-red-500" />} label="أيام متتالية" value={stats.streak} color="red" />
        <StatCard icon={<Target className="w-5 h-5 text-cyan-500" />} label="تحديات مكتملة" value={stats.challengesCompleted} color="cyan" />
      </div>

      {/* المحتوى الرئيسي */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* العمود الأيسر (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Roadmap */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Rocket className="w-5 h-5 text-primary" />
                خريطة الطريق (Roadmap)
              </h2>
              <Link href="/roadmap" className="text-sm text-primary hover:underline flex items-center gap-1">
                عرض الكل <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
            <div className="space-y-3">
              {roadmapData.map((item, index) => (
                <RoadmapItem 
                  key={index}
                  level={item.level}
                  status={item.status as "completed" | "in-progress" | "locked"}
                  tasks={item.tasks}
                  progress={item.progress}
                />
              ))}
            </div>
          </div>

          {/* المختبرات التعليمية */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                مختبرات تعليمية
              </h2>
              <Link href="/labs" className="text-sm text-primary hover:underline flex items-center gap-1">
                ابدأ التجربة <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {labs.map((lab) => (
                <LabCard key={lab.id} {...lab} />
              ))}
            </div>
          </div>
        </div>

        {/* العمود الأيمن (1/3) */}
        <div className="space-y-6">
          {/* توصيات أسبوعية */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold">توصيات هذا الأسبوع</h2>
              <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full">جديد</span>
            </div>
            <div className="space-y-3">
              {weeklyRecommendations.map((rec) => (
                <div key={rec.id} className="p-3 bg-secondary/20 rounded-lg hover:bg-secondary/30 transition cursor-pointer">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">{rec.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{rec.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{rec.description}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          rec.priority === "عالية" 
                            ? "bg-red-500/20 text-red-400" 
                            : rec.priority === "متوسطة"
                            ? "bg-yellow-500/20 text-yellow-400"
                            : "bg-green-500/20 text-green-400"
                        }`}>
                          {rec.priority}
                        </span>
                        <span className="text-xs text-muted-foreground">{rec.type}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* الإنجازات الحديثة */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-primary" />
              أحدث الإنجازات
            </h2>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {recentAchievements.map((ach) => (
                <div key={ach.id} className="flex items-center gap-3 p-2 bg-secondary/10 rounded-lg hover:bg-secondary/20 transition">
                  {ach.icon}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{ach.title}</p>
                    <p className="text-xs text-muted-foreground">{ach.description}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{ach.date}</span>
                </div>
              ))}
            </div>
          </div>

          {/* الشارات */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
              <Medal className="w-5 h-5 text-primary" />
              شاراتي
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {allBadges.slice(0, 8).map((badge) => (
                <div 
                  key={badge.id} 
                  className={`p-2 rounded-lg text-center transition ${
                    badge.earned 
                      ? "bg-primary/20 border border-primary/30" 
                      : "bg-secondary/20 border border-border opacity-50"
                  }`}
                  title={badge.description}
                >
                  <div className="text-2xl">{badge.icon}</div>
                  <p className="text-[10px] mt-1 truncate">{badge.name}</p>
                </div>
              ))}
            </div>
            <Link href="/badges" className="text-xs text-primary hover:underline block text-center mt-3">
              عرض جميع الشارات →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ======== مكونات مساعدة ========

function StatCard({ icon, label, value, color }: any) {
  const colors: Record<string, string> = {
    yellow: "from-yellow-500/20 to-yellow-600/20 border-yellow-500/20",
    green: "from-green-500/20 to-green-600/20 border-green-500/20",
    purple: "from-purple-500/20 to-purple-600/20 border-purple-500/20",
    blue: "from-blue-500/20 to-blue-600/20 border-blue-500/20",
    orange: "from-orange-500/20 to-orange-600/20 border-orange-500/20",
    red: "from-red-500/20 to-red-600/20 border-red-500/20",
    cyan: "from-cyan-500/20 to-cyan-600/20 border-cyan-500/20",
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color] || colors.blue} border rounded-xl p-3 text-center`}>
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-xl font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

function RoadmapItem({ level, status, tasks, progress }: any) {
  const statusConfig = {
    completed: { color: "text-green-500 border-green-500/30 bg-green-500/10", icon: <CheckCircle className="w-4 h-4" />, label: "✅ مكتمل" },
    "in-progress": { color: "text-yellow-500 border-yellow-500/30 bg-yellow-500/10", icon: <Clock className="w-4 h-4" />, label: "⏳ جاري" },
    locked: { color: "text-gray-500 border-gray-500/30 bg-gray-500/10", icon: <Lock className="w-4 h-4" />, label: "🔒 مغلق" },
  };

  const config = statusConfig[status];

  return (
    <div className={`p-3 border rounded-lg ${config.color}`}>
      <div className="flex items-center gap-2 mb-2">
        {config.icon}
        <span className="font-bold">{level}</span>
        <span className="text-xs opacity-60">{config.label}</span>
        {status === "in-progress" && (
          <span className="text-xs mr-auto">{progress}%</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {tasks.map((task: string, i: number) => (
          <span key={i} className="text-xs px-2 py-1 bg-background/50 rounded-full">{task}</span>
        ))}
      </div>
      {status === "in-progress" && (
        <div className="w-full bg-background/30 rounded-full h-1.5 mt-2">
          <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: `${progress}%` }}></div>
        </div>
      )}
    </div>
  );
}

function LabCard({ title, description, icon, level, color }: any) {
  const levelColors = {
    مبتدئ: "bg-green-500/20 text-green-400",
    متوسط: "bg-yellow-500/20 text-yellow-400",
    متقدم: "bg-red-500/20 text-red-400",
  };

  return (
    <div className={`p-4 bg-gradient-to-br ${color} rounded-lg hover:scale-[1.02] transition cursor-pointer border border-border`}>
      <div className="flex items-start gap-3">
        <span className="text-2xl">{icon}</span>
        <div>
          <h3 className="font-medium text-sm">{title}</h3>
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full mt-2 inline-block ${levelColors[level as keyof typeof levelColors]}`}>
            {level}
          </span>
        </div>
      </div>
    </div>
  );
}

// استيرادات إضافية
import { LayoutDashboard, ArrowLeft } from "lucide-react";