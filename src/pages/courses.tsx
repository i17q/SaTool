import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";

// ============= بيانات الدورات =============
const courses = [
  { id: 1, title: "🌐 أساسيات الشبكات", duration: "12:20", level: "مبتدئ", description: "افهم كيف تعمل الشبكات: IP، DNS، Ping، والمنافذ", videoUrl: "https://www.youtube.com/embed/3QhU9jd03a0" },
  { id: 2, title: "🐧 لينكس Linux (للاختراق)", duration: "2:34:11", level: "مبتدئ", description: "تعلم أساسيات نظام لينكس المستخدم في الاختراق", videoUrl: "https://www.youtube.com/embed/v_1zB2WNN14" },
  { id: 3, title: "🔒 أساسيات الأمن السيبراني", duration: "6:00:00", level: "مبتدئ", description: "دورة كاملة للأمن السيبراني والهكر الأخلاقي", videoUrl: "https://www.youtube.com/embed/qaNZKH5NohQ" },
  { id: 4, title: "🔐 أساسيات التشفير", duration: "11:55", level: "متوسط", description: "تعلم أساسيات التشفير والحماية", videoUrl: "https://www.youtube.com/embed/NuyzuNBFWxQ" },
  { id: 5, title: "🐍 بايثون Python (للأمن)", duration: "6:14:07", level: "مبتدئ", description: "تعلم لغة بايثون لصنع أدوات اختراق", videoUrl: "https://www.youtube.com/embed/_uQrJ0TkZlc" },
  { id: 6, title: "💻 C++ (للأدوات)", duration: "8:00:00", level: "متوسط", description: "تعلم لغة C++ لصنع أدوات متقدمة", videoUrl: "https://www.youtube.com/embed/ZzaPdXTrSb8" },
  { id: 7, title: "☕ جافا Java (للأدوات)", duration: "10:00:00", level: "متوسط", description: "تعلم لغة جافا لصنع أدوات اختراق", videoUrl: "https://www.youtube.com/embed/eIrMbAQSU34" },
  { id: 8, title: "🛠️ كيف تصنع أداة اختراق", duration: "3:00:29", level: "متوسط", description: "تعلم بناء سكريبت اختراق بسيط", videoUrl: "https://www.youtube.com/embed/8ext9G7xspg" },
  { id: 9, title: "🔍 Nmap (مسح المنافذ)", duration: "2:00:00", level: "مبتدئ", description: "تعلم استخدام Nmap لمسح الشبكات والمنافذ", videoUrl: "https://www.youtube.com/embed/4t4kBkMsDbQ" },
  { id: 10, title: "💣 Metasploit (استغلال الثغرات)", duration: "3:00:00", level: "متوسط", description: "تعلم استخدام Metasploit لاستغلال الثغرات", videoUrl: "https://www.youtube.com/embed/NUq5n7L8gwI" },
  { id: 11, title: "📡 Wireshark (تحليل الحزم)", duration: "2:00:00", level: "مبتدئ", description: "تعلم تحليل حزم الشبكات باستخدام Wireshark", videoUrl: "https://www.youtube.com/embed/lb1Dw0elw0Q" },
  { id: 12, title: "🎯 Hydra (اختراق كلمات المرور)", duration: "1:30:00", level: "متوسط", description: "تعلم استخدام Hydra لاختراق كلمات المرور", videoUrl: "https://www.youtube.com/embed/MQCQv7sSJ7A" },
  { id: 13, title: "📱 Aircrack-ng (اختراق الواي فاي)", duration: "2:00:00", level: "متوسط", description: "تعلم اختراق شبكات الواي فاي بـ Aircrack", videoUrl: "https://www.youtube.com/embed/X0uWmKqLOU4" },
  { id: 14, title: "🎭 John the Ripper (فك التشفير)", duration: "1:30:00", level: "متوسط", description: "تعلم فك تشفير كلمات المرور بـ John", videoUrl: "https://www.youtube.com/embed/jA7Rz6iC-WI" },
  { id: 15, title: "🎣 BeEF (صيد المتصفحات)", duration: "2:00:00", level: "متوسط", description: "تعلم اختراق المتصفحات بـ BeEF", videoUrl: "https://www.youtube.com/embed/3Kq1MIfTWCE" },
  { id: 16, title: "🗺️ Maltego (جمع المعلومات)", duration: "2:00:00", level: "مبتدئ", description: "تعلم جمع المعلومات باستخدام Maltego", videoUrl: "https://www.youtube.com/embed/5hrK3k_wG9Y" },
  { id: 17, title: "📧 Social Engineering Toolkit", duration: "2:00:00", level: "متوسط", description: "تعلم الهندسة الاجتماعية والتصيد", videoUrl: "https://www.youtube.com/embed/21A_sM_jO7k" },
  { id: 18, title: "🕸️ Burp Suite (اختراق الويب)", duration: "3:00:00", level: "متوسط", description: "تعلم اختراق تطبيقات الويب بـ Burp Suite", videoUrl: "https://www.youtube.com/embed/T8E94leZ5N4" },
  { id: 19, title: "📝 SQLmap (حقن SQL)", duration: "1:30:00", level: "متوسط", description: "تعلم استغلال حقن SQL بـ SQLmap", videoUrl: "https://www.youtube.com/embed/7lzP2hTbD2Q" },
  { id: 20, title: "🎭 Bettercap (MITM)", duration: "2:00:00", level: "متقدم", description: "تعلم هجمات رجل في المنتصف بـ Bettercap", videoUrl: "https://www.youtube.com/embed/kYz3lLp9j5A" },
  { id: 21, title: "💻 Bash Scripting (للأتمتة)", duration: "3:00:00", level: "مبتدئ", description: "تعلم كتابة سكربتات Bash للأتمتة", videoUrl: "https://www.youtube.com/embed/SPwyp2NG-bE" },
  { id: 22, title: "🟨 JavaScript (لاختراق الويب)", duration: "8:00:00", level: "متوسط", description: "تعلم JavaScript لاختراق تطبيقات الويب", videoUrl: "https://www.youtube.com/embed/PkZNo7MFNFg" },
  { id: 23, title: "🗄️ SQL (لاختراق قواعد البيانات)", duration: "1:56:59", level: "مبتدئ", description: "تعلم SQL لاستغلال قواعد البيانات", videoUrl: "https://www.youtube.com/embed/uUdKAYl-F7g" },
  { id: 24, title: "⚙️ Assembly (للهندسة العكسية)", duration: "10:00:00", level: "متقدم", description: "تعلم لغة Assembly لفهم الثغرات", videoUrl: "https://www.youtube.com/embed/qg7KboOgpOQ" },
  { id: 25, title: "🔧 PowerShell (لاختراق ويندوز)", duration: "4:00:00", level: "متوسط", description: "تعلم PowerShell للاختراق على ويندوز", videoUrl: "https://www.youtube.com/embed/6_gfrx-5O1w" },
  { id: 26, title: "📜 Ruby (لـ Metasploit)", duration: "5:00:00", level: "متوسط", description: "تعلم Ruby لتطوير وحدات Metasploit", videoUrl: "https://www.youtube.com/embed/8wZ2ZD0JVK0" },
  { id: 27, title: "⚡ Go (للأدوات السريعة)", duration: "4:00:00", level: "متوسط", description: "تعلم Go لصنع أدوات سريعة وقوية", videoUrl: "https://www.youtube.com/embed/yyUHQIec83I" },
  { id: 28, title: "🛡️ Firewalls (جدران الحماية)", duration: "3:00:00", level: "متوسط", description: "تعلم إعداد جدران الحماية", videoUrl: "https://www.youtube.com/embed/k2vWpPmj-1o" },
  { id: 29, title: "🕵️ IDS/IPS (كشف الاختراق)", duration: "2:00:00", level: "متوسط", description: "تعلم أنظمة كشف ومنع الاختراق", videoUrl: "https://www.youtube.com/embed/6nFkC6CmTJE" },
  { id: 30, title: "🔎 Forensics (التحقق الجنائي)", duration: "4:00:00", level: "متقدم", description: "تعلم التحقيق الجنائي الرقمي", videoUrl: "https://www.youtube.com/embed/EJTLVj6pbo4" },
  { id: 31, title: "🌍 OSINT (جمع المعلومات)", duration: "3:00:00", level: "مبتدئ", description: "تعلم جمع المعلومات من المصادر المفتوحة", videoUrl: "https://www.youtube.com/embed/q0Sq4S7_tZg" },
  { id: 32, title: "📱 اختراق الأندرويد", duration: "4:00:00", level: "متقدم", description: "تعلم اختراق تطبيقات وأجهزة الأندرويد", videoUrl: "https://www.youtube.com/embed/9kOgQKujF7Q" }
];

// ============= المكون الرئيسي =============
export default function Courses() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<any>(null);

  // الترجمة
  const t = {
    title: language === 'ar' ? '📚 أكاديمية SaTool' : '📚 SaTool Academy',
    subtitle: language === 'ar' ? 'دورات متخصصة في الأمن السيبراني والاختراق الأخلاقي' : 'Specialized courses in cybersecurity and ethical hacking',
    searchPlaceholder: language === 'ar' ? '🔍 ابحث عن دورة...' : '🔍 Search for a course...',
    totalCourses: language === 'ar' ? '📊 إجمالي' : '📊 Total',
    coursesCount: language === 'ar' ? 'دورة متخصصة' : 'specialized courses',
    back: language === 'ar' ? '← العودة للدورات' : '← Back to courses',
    completed: language === 'ar' ? 'مكتمل' : 'Completed',
  };

  // إذا تم اختيار دورة
  if (selectedCourse) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <button 
          onClick={() => setSelectedCourse(null)} 
          className="text-muted-foreground hover:text-white mb-6 inline-block"
        >
          {t.back}
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold text-white mb-2">{selectedCourse.title}</h1>
          <div className="flex gap-3 mb-6">
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">{selectedCourse.duration}</span>
            <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">{selectedCourse.level}</span>
          </div>
          <div className="aspect-video mb-6">
            <iframe 
              className="w-full h-full rounded-xl" 
              src={selectedCourse.videoUrl} 
              title={selectedCourse.title} 
              allowFullScreen
            ></iframe>
          </div>
          <p className="text-muted-foreground mb-6">{selectedCourse.description}</p>
        </div>
      </div>
    );
  }

  // عرض قائمة الدورات
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-3">{t.title}</h1>
        <p className="text-muted-foreground">{t.subtitle}</p>
        {user && (
          <p className="text-sm text-green-500 mt-2">
            ✨ مرحباً {user.displayName} | رصيدك: {user.points} نقطة
          </p>
        )}
      </div>

      {/* شريط البحث */}
      <div className="mb-8">
        <input 
          type="text" 
          placeholder={t.searchPlaceholder} 
          value={searchTerm} 
          onChange={(e) => setSearchTerm(e.target.value)} 
          className="w-full max-w-md mx-auto block px-4 py-2 bg-card border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary" 
        />
      </div>

      {/* شبكة الدورات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses
          .filter(course => 
            course.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
            course.description.toLowerCase().includes(searchTerm.toLowerCase())
          )
          .map(course => (
            <div 
              key={course.id} 
              onClick={() => setSelectedCourse(course)} 
              className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 hover:scale-[1.01] transition-all cursor-pointer"
            >
              <h3 className="text-lg font-bold text-white mb-2">{course.title}</h3>
              <p className="text-muted-foreground text-sm mb-3">{course.description}</p>
              <div className="flex gap-2">
                <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">{course.duration}</span>
                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">{course.level}</span>
              </div>
            </div>
          ))}
      </div>

      <div className="text-center mt-10 text-muted-foreground text-sm">
        {t.totalCourses} {courses.length} {t.coursesCount}
      </div>
    </div>
  );
}