import { Link } from "wouter";
import { useState } from "react";
import { 
  ArrowLeft, 
  BookOpen, 
  Wrench, 
  Code, 
  Shield, 
  Globe, 
  Lock, 
  Zap, 
  Terminal,
  Play,
  CheckCircle,
  Clock,
  Award,
  Users,
  Target,
  Database,
  Key
} from "lucide-react";

interface Lab {
  id: number;
  title: string;
  description: string;
  icon: string;
  level: "مبتدئ" | "متوسط" | "متقدم";
  category: string;
  duration: string;
  points: number;
  students: number;
  rating: number;
  tags: string[];
  color: string;
}

export default function LabsPage() {
  const [selectedCategory, setSelectedCategory] = useState("الكل");
  const [searchQuery, setSearchQuery] = useState("");

  const labs: Lab[] = [
    {
      id: 1,
      title: "مختبر بايثون الأساسي",
      description: "تعلم أساسيات بايثون من خلال تمارين تفاعلية",
      icon: "🐍",
      level: "مبتدئ",
      category: "برمجة",
      duration: "30 دقيقة",
      points: 20,
      students: 156,
      rating: 4.8,
      tags: ["Python", "برمجة"],
      color: "from-green-500/20 to-emerald-600/20"
    },
    {
      id: 2,
      title: "محاكي الشبكات",
      description: "افهم كيفية عمل الشبكات والأمان فيها",
      icon: "🌐",
      level: "متوسط",
      category: "شبكات",
      duration: "45 دقيقة",
      points: 35,
      students: 89,
      rating: 4.6,
      tags: ["شبكات", "TCP/IP"],
      color: "from-blue-500/20 to-cyan-600/20"
    },
    {
      id: 3,
      title: "تحليل الثغرات",
      description: "اكتشف الثغرات الأمنية في تطبيقات وهمية",
      icon: "🔍",
      level: "متقدم",
      category: "أمن",
      duration: "60 دقيقة",
      points: 50,
      students: 45,
      rating: 4.9,
      tags: ["ثغرات", "اختبار الاختراق"],
      color: "from-red-500/20 to-rose-600/20"
    },
    {
      id: 4,
      title: "تشفير وفك تشفير",
      description: "جرب خوارزميات التشفير المختلفة عملياً",
      icon: "🔐",
      level: "مبتدئ",
      category: "أمن",
      duration: "25 دقيقة",
      points: 15,
      students: 201,
      rating: 4.5,
      tags: ["تشفير", "أمن"],
      color: "from-purple-500/20 to-violet-600/20"
    },
    {
      id: 5,
      title: "اختراق تطبيقات ويب",
      description: "تحدي عملي في اكتشاف ثغرات الويب",
      icon: "🎯",
      level: "متقدم",
      category: "اختبار اختراق",
      duration: "90 دقيقة",
      points: 75,
      students: 34,
      rating: 4.9,
      tags: ["OWASP", "Web Security"],
      color: "from-orange-500/20 to-amber-600/20"
    },
    {
      id: 6,
      title: "تحليل السجلات",
      description: "تعلم تحليل سجلات الخوادم والكشف عن الهجمات",
      icon: "📊",
      level: "متوسط",
      category: "أمن",
      duration: "40 دقيقة",
      points: 30,
      students: 67,
      rating: 4.3,
      tags: ["سجلات", "تحليل"],
      color: "from-indigo-500/20 to-blue-600/20"
    },
    {
      id: 7,
      title: "مختبر Linux",
      description: "تعلم أوامر Linux وأساسيات النظام",
      icon: "🐧",
      level: "مبتدئ",
      category: "نظام",
      duration: "35 دقيقة",
      points: 20,
      students: 178,
      rating: 4.7,
      tags: ["Linux", "أوامر"],
      color: "from-yellow-500/20 to-orange-600/20"
    },
    {
      id: 8,
      title: "تحليل البرمجيات الخبيثة",
      description: "تعلم تحليل الملفات المشبوهة في بيئة آمنة",
      icon: "🦠",
      level: "متقدم",
      category: "أمن",
      duration: "75 دقيقة",
      points: 60,
      students: 28,
      rating: 4.8,
      tags: ["Malware", "تحليل"],
      color: "from-red-500/20 to-pink-600/20"
    }
  ];

  const categories = ["الكل", ...new Set(labs.map(lab => lab.category))];

  const filteredLabs = labs.filter(lab => {
    const matchesCategory = selectedCategory === "الكل" || lab.category === selectedCategory;
    const matchesSearch = lab.title.includes(searchQuery) || 
                          lab.description.includes(searchQuery) ||
                          lab.tags.some(tag => tag.includes(searchQuery));
    return matchesCategory && matchesSearch;
  });

  const getLevelColor = (level: string) => {
    const colors = {
      مبتدئ: "bg-green-500/20 text-green-400",
      متوسط: "bg-yellow-500/20 text-yellow-400",
      متقدم: "bg-red-500/20 text-red-400"
    };
    return colors[level as keyof typeof colors] || colors.مبتدئ;
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* رأس الصفحة */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard" className="text-muted-foreground hover:text-white transition">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Terminal className="w-8 h-8 text-primary" />
            المختبرات التعليمية
          </h1>
          <p className="text-muted-foreground">تعلم عملي من خلال تجارب تفاعلية</p>
        </div>
      </div>

      {/* الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-primary">{labs.length}</p>
          <p className="text-xs text-muted-foreground">مختبر متاح</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-green-500">4</p>
          <p className="text-xs text-muted-foreground">مبتدئ</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-yellow-500">2</p>
          <p className="text-xs text-muted-foreground">متوسط</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-red-500">2</p>
          <p className="text-xs text-muted-foreground">متقدم</p>
        </div>
      </div>

      {/* البحث والتصفية */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <input
          type="text"
          placeholder="🔍 ابحث عن مختبر..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 px-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary"
        />
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-lg text-sm transition ${
                selectedCategory === category
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary/20 text-muted-foreground hover:bg-secondary/30"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* قائمة المختبرات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLabs.map((lab) => (
          <div 
            key={lab.id} 
            className={`bg-gradient-to-br ${lab.color} border border-border rounded-xl p-5 hover:scale-[1.02] transition-all cursor-pointer group`}
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-3xl">{lab.icon}</span>
              <span className={`text-xs px-2 py-1 rounded-full ${getLevelColor(lab.level)}`}>
                {lab.level}
              </span>
            </div>
            
            <h3 className="text-lg font-bold text-white mb-1">{lab.title}</h3>
            <p className="text-sm text-muted-foreground line-clamp-2">{lab.description}</p>
            
            <div className="flex flex-wrap gap-1 mt-2">
              {lab.tags.map((tag, i) => (
                <span key={i} className="text-xs px-2 py-0.5 bg-background/30 rounded-full">
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>⏱ {lab.duration}</span>
              <span>⭐ {lab.rating}</span>
              <span>👥 {lab.students}</span>
              <span className="text-amber-400">+{lab.points} نقطة</span>
            </div>

            <button className="w-full mt-3 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 transition flex items-center justify-center gap-2">
              <Play className="w-4 h-4" />
              ابدأ المختبر
            </button>
          </div>
        ))}
      </div>

      {filteredLabs.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <div className="text-4xl mb-4">🔬</div>
          <p>لا توجد مختبرات مطابقة للبحث</p>
        </div>
      )}
    </div>
  );
}