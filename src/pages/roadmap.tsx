import { Link } from "wouter";
import { ArrowLeft, CheckCircle, Clock, Lock, Rocket, BookOpen, Wrench, Award, Target, Shield, Code, Database, Globe, Zap, Users } from "lucide-react";

export default function RoadmapPage() {
  const roadmapData = [
    {
      level: "مبتدئ",
      status: "completed",
      progress: 100,
      description: "أساسيات البرمجة والأمن السيبراني",
      icon: <BookOpen className="w-5 h-5" />,
      tasks: [
        { name: "أساسيات البرمجة", completed: true, icon: <Code className="w-4 h-4" /> },
        { name: "مقدمة في الشبكات", completed: true, icon: <Globe className="w-4 h-4" /> },
        { name: "مبادئ الأمن السيبراني", completed: true, icon: <Shield className="w-4 h-4" /> },
        { name: "استخدام الأوامر الأساسية", completed: true, icon: <Terminal className="w-4 h-4" /> },
        { name: "مقدمة في Linux", completed: false, icon: <Database className="w-4 h-4" /> },
      ]
    },
    {
      level: "متوسط",
      status: "in-progress",
      progress: 65,
      description: "أدوات الاختراق وتحليل الثغرات",
      icon: <Wrench className="w-5 h-5" />,
      tasks: [
        { name: "أدوات الاختراق الأساسية", completed: true, icon: <Wrench className="w-4 h-4" /> },
        { name: "تحليل الثغرات", completed: true, icon: <Target className="w-4 h-4" /> },
        { name: "أساسيات اختبار الاختراق", completed: true, icon: <Shield className="w-4 h-4" /> },
        { name: "استخدام Nmap", completed: false, icon: <Zap className="w-4 h-4" /> },
        { name: "تحليل السجلات", completed: false, icon: <Database className="w-4 h-4" /> },
      ]
    },
    {
      level: "متقدم",
      status: "locked",
      progress: 0,
      description: "اختبار الاختراق المتقدم والهندسة العكسية",
      icon: <Award className="w-5 h-5" />,
      tasks: [
        { name: "اختبار الاختراق المتقدم", completed: false, icon: <Target className="w-4 h-4" /> },
        { name: "تحليل البرمجيات الخبيثة", completed: false, icon: <Code className="w-4 h-4" /> },
        { name: "الهندسة العكسية", completed: false, icon: <Database className="w-4 h-4" /> },
        { name: "اختراق التطبيقات", completed: false, icon: <Globe className="w-4 h-4" /> },
        { name: "تحليل الشبكات المتقدم", completed: false, icon: <Zap className="w-4 h-4" /> },
      ]
    }
  ];

  const getStatusConfig = (status: string) => {
    const configs = {
      completed: { color: "text-green-500", bg: "bg-green-500/10", border: "border-green-500/30", icon: <CheckCircle className="w-5 h-5" />, label: "مكتمل" },
      "in-progress": { color: "text-yellow-500", bg: "bg-yellow-500/10", border: "border-yellow-500/30", icon: <Clock className="w-5 h-5" />, label: "جاري" },
      locked: { color: "text-gray-500", bg: "bg-gray-500/10", border: "border-gray-500/30", icon: <Lock className="w-5 h-5" />, label: "مغلق" },
    };
    return configs[status as keyof typeof configs];
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* رأس الصفحة */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard" className="text-muted-foreground hover:text-white transition">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Rocket className="w-8 h-8 text-primary" />
            خريطة الطريق (Roadmap)
          </h1>
          <p className="text-muted-foreground">خطتك التعليمية لتصبح خبيراً في الأمن السيبراني</p>
        </div>
      </div>

      {/* الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-green-500">3</p>
          <p className="text-xs text-muted-foreground">المستويات</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-yellow-500">15</p>
          <p className="text-xs text-muted-foreground">المهارات</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-blue-500">65%</p>
          <p className="text-xs text-muted-foreground">التقدم</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-purple-500">⭐</p>
          <p className="text-xs text-muted-foreground">المستوى الحالي: متوسط</p>
        </div>
      </div>

      {/* قائمة المستويات */}
      <div className="space-y-6">
        {roadmapData.map((level, index) => {
          const statusConfig = getStatusConfig(level.status);
          const isLocked = level.status === "locked";
          
          return (
            <div 
              key={index}
              className={`bg-card border ${statusConfig.border} rounded-xl p-6 transition ${
                isLocked ? "opacity-60" : "hover:border-primary/50"
              }`}
            >
              {/* رأس المستوى */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${statusConfig.bg} ${statusConfig.color}`}>
                    {level.icon}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      {level.level}
                      {isLocked && <Lock className="w-4 h-4 text-gray-500" />}
                    </h2>
                    <p className="text-sm text-muted-foreground">{level.description}</p>
                  </div>
                </div>
                <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm ${statusConfig.bg} ${statusConfig.color}`}>
                  {statusConfig.icon}
                  <span>{statusConfig.label}</span>
                </div>
              </div>

              {/* شريط التقدم */}
              {level.status !== "locked" && (
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">التقدم</span>
                    <span className="font-bold">{level.progress}%</span>
                  </div>
                  <div className="w-full bg-secondary/20 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-1000 ${
                        level.status === "completed" ? "bg-green-500" : "bg-yellow-500"
                      }`}
                      style={{ width: `${level.progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* المهام */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {level.tasks.map((task, taskIndex) => (
                  <div 
                    key={taskIndex}
                    className={`flex items-center gap-2 p-2 rounded-lg ${
                      task.completed 
                        ? "bg-green-500/10 text-green-400" 
                        : isLocked 
                          ? "bg-gray-500/10 text-gray-400" 
                          : "bg-secondary/20 text-muted-foreground"
                    }`}
                  >
                    <span className={task.completed ? "text-green-500" : "text-muted-foreground"}>
                      {task.icon}
                    </span>
                    <span className="text-sm flex-1">{task.name}</span>
                    {task.completed && <CheckCircle className="w-4 h-4 text-green-500" />}
                    {!task.completed && !isLocked && <Clock className="w-4 h-4 text-muted-foreground" />}
                    {isLocked && <Lock className="w-4 h-4 text-gray-500" />}
                  </div>
                ))}
              </div>

              {/* زر البدء */}
              {level.status === "in-progress" && (
                <button className="mt-4 px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition">
                  متابعة التعلم
                </button>
              )}
              {level.status === "locked" && (
                <button className="mt-4 px-4 py-2 bg-gray-500/20 text-gray-400 rounded-lg text-sm cursor-not-allowed">
                  أكمل المستوى السابق أولاً
                </button>
              )}
              {level.status === "completed" && (
                <button className="mt-4 px-4 py-2 bg-green-500/20 text-green-400 rounded-lg text-sm hover:bg-green-500/30 transition">
                  ✅ مكتمل
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* نصائح */}
      <div className="mt-8 bg-primary/10 border border-primary/20 rounded-xl p-6">
        <h3 className="font-bold flex items-center gap-2 mb-2">
          <Users className="w-5 h-5 text-primary" />
          نصائح للتعلم
        </h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>💡 ابدأ بالمستوى المبتدئ واتدرج بشكل منظم</li>
          <li>💡 طبق ما تتعلمه عملياً في المختبرات التعليمية</li>
          <li>💡 شارك في التحديات لاختبار مهاراتك</li>
          <li>💡 استخدم AI Bot لمساعدتك في فهم المفاهيم الصعبة</li>
        </ul>
      </div>
    </div>
  );
}

// مكون Terminal مؤقت
function Terminal(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  );
}