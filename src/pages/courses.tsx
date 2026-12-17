import { logActivity } from "@/lib/activity";
import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import TypingTrainer from "@/components/TypingTrainer";
import TerminalTrainer from "@/components/TerminalTrainer";
import PythonTrainer from "@/components/PythonTrainer";
import PythonShell from "@/components/PythonShell";
import WebEditor from "@/components/WebEditor";
import CertPathsPage from "@/pages/cert-paths";
import { courseLook, splitTitle } from "@/data/course-styles";
import { 
  BookOpen, Clock, Users, Star, Play, ChevronRight, 
  Search, Filter, ChevronDown, Sun, Moon, Laptop,
  ChevronDown as ChevronDownIcon
} from "lucide-react";

import { parseOr } from "@/lib/safe-storage";
import CourseVideo from "@/components/CourseVideo";
// ============= دوال المساعدة (بدون تغيير) =============
const durationToSeconds = (duration: string): number => {
  const parts = duration.split(':');
  if (parts.length === 2) {
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
  } else if (parts.length === 3) {
    return parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
  }
  return 3600;
};

const saveCourseProgress = (userId: number, courseId: number, progress: number) => {
  localStorage.setItem(`course_progress_${userId}_${courseId}`, progress.toString());
};

const getCourseProgress = (userId: number, courseId: number): number => {
  const saved = localStorage.getItem(`course_progress_${userId}_${courseId}`);
  return saved ? parseInt(saved) : 0;
};

const getCompletedCourses = (userId: number): number[] => {
  const saved = localStorage.getItem(`completed_courses_${userId}`);
  return saved ? parseOr<any>(saved, []) : [];
};

// ============= بيانات الدورات والتدريبات (بدون تغيير) =============
const courses = [
  { id: 1, title: "🌐 أساسيات الشبكات", duration: "12:20", level: "مبتدئ", description: "افهم كيف تعمل الشبكات: IP، DNS، Ping، والمنافذ" },
  { id: 2, title: "🐧 لينكس Linux (للاختراق)", duration: "2:34:11", level: "مبتدئ", description: "تعلم أساسيات نظام لينكس المستخدم في الاختراق" },
  { id: 3, title: "🔒 أساسيات الأمن السيبراني", duration: "6:00:00", level: "مبتدئ", description: "دورة كاملة للأمن السيبراني والهكر الأخلاقي" },
  { id: 4, title: "🔐 أساسيات التشفير", duration: "11:55", level: "متوسط", description: "تعلم أساسيات التشفير والحماية" },
  { id: 5, title: "🐍 بايثون Python (للأمن)", duration: "6:14:07", level: "مبتدئ", description: "تعلم لغة بايثون لصنع أدوات اختراق" },
  { id: 6, title: "💻 C++ (للأدوات)", duration: "8:00:00", level: "متوسط", description: "تعلم لغة C++ لصنع أدوات متقدمة" },
  { id: 7, title: "☕ جافا Java (للأدوات)", duration: "10:00:00", level: "متوسط", description: "تعلم لغة جافا لصنع أدوات اختراق" },
  { id: 8, title: "🛠️ كيف تصنع أداة اختراق", duration: "3:00:29", level: "متوسط", description: "تعلم بناء سكريبت اختراق بسيط" },
  { id: 9, title: "🔍 Nmap (مسح المنافذ)", duration: "2:00:00", level: "مبتدئ", description: "تعلم استخدام Nmap لمسح الشبكات والمنافذ" },
  { id: 10, title: "💣 Metasploit (استغلال الثغرات)", duration: "3:00:00", level: "متوسط", description: "تعلم استخدام Metasploit لاستغلال الثغرات" },
  { id: 11, title: "📡 Wireshark (تحليل الحزم)", duration: "2:00:00", level: "مبتدئ", description: "تعلم تحليل حزم الشبكات باستخدام Wireshark" },
  { id: 12, title: "🎯 Hydra (اختراق كلمات المرور)", duration: "1:30:00", level: "متوسط", description: "تعلم استخدام Hydra لاختراق كلمات المرور" },
  { id: 13, title: "📱 Aircrack-ng (اختراق الواي فاي)", duration: "2:00:00", level: "متوسط", description: "تعلم اختراق شبكات الواي فاي بـ Aircrack" },
  { id: 14, title: "🎭 John the Ripper (فك التشفير)", duration: "1:30:00", level: "متوسط", description: "تعلم فك تشفير كلمات المرور بـ John" },
  { id: 15, title: "🎣 BeEF (صيد المتصفحات)", duration: "2:00:00", level: "متوسط", description: "تعلم اختراق المتصفحات بـ BeEF" },
  { id: 16, title: "🗺️ Maltego (جمع المعلومات)", duration: "2:00:00", level: "مبتدئ", description: "تعلم جمع المعلومات باستخدام Maltego" },
  { id: 17, title: "📧 Social Engineering Toolkit", duration: "2:00:00", level: "متوسط", description: "تعلم الهندسة الاجتماعية والتصيد" },
  { id: 18, title: "🕸️ Burp Suite (اختراق الويب)", duration: "3:00:00", level: "متوسط", description: "تعلم اختراق تطبيقات الويب بـ Burp Suite" },
  { id: 19, title: "📝 SQLmap (حقن SQL)", duration: "1:30:00", level: "متوسط", description: "تعلم استغلال حقن SQL بـ SQLmap" },
  { id: 20, title: "🎭 Bettercap (MITM)", duration: "2:00:00", level: "متقدم", description: "تعلم هجمات رجل في المنتصف بـ Bettercap" },
  { id: 21, title: "💻 Bash Scripting (للأتمتة)", duration: "3:00:00", level: "مبتدئ", description: "تعلم كتابة سكربتات Bash للأتمتة" },
  { id: 22, title: "🟨 JavaScript (لاختراق الويب)", duration: "8:00:00", level: "متوسط", description: "تعلم JavaScript لاختراق تطبيقات الويب" },
  { id: 23, title: "🗄️ SQL (لاختراق قواعد البيانات)", duration: "1:56:59", level: "مبتدئ", description: "تعلم SQL لاستغلال قواعد البيانات" },
  { id: 24, title: "⚙️ Assembly (للهندسة العكسية)", duration: "10:00:00", level: "متقدم", description: "تعلم لغة Assembly لفهم الثغرات" },
  { id: 25, title: "🔧 PowerShell (لاختراق ويندوز)", duration: "4:00:00", level: "متوسط", description: "تعلم PowerShell للاختراق على ويندوز" },
  { id: 26, title: "📜 Ruby (لـ Metasploit)", duration: "5:00:00", level: "متوسط", description: "تعلم Ruby لتطوير وحدات Metasploit" },
  { id: 27, title: "⚡ Go (للأدوات السريعة)", duration: "4:00:00", level: "متوسط", description: "تعلم Go لصنع أدوات سريعة وقوية" },
  { id: 28, title: "🛡️ Firewalls (جدران الحماية)", duration: "3:00:00", level: "متوسط", description: "تعلم إعداد جدران الحماية" },
  { id: 29, title: "🕵️ IDS/IPS (كشف الاختراق)", duration: "2:00:00", level: "متوسط", description: "تعلم أنظمة كشف ومنع الاختراق" },
  { id: 30, title: "🔎 Forensics (التحقق الجنائي)", duration: "4:00:00", level: "متقدم", description: "تعلم التحقيق الجنائي الرقمي" },
  { id: 31, title: "🌍 OSINT (جمع المعلومات)", duration: "3:00:00", level: "مبتدئ", description: "تعلم جمع المعلومات من المصادر المفتوحة" },
  { id: 32, title: "📱 اختراق الأندرويد", duration: "4:00:00", level: "متقدم", description: "تعلم اختراق تطبيقات وأجهزة الأندرويد" }
];
export const COURSES_COUNT = courses.length;

const trainings = [
  {
    id: 1,
    title: "⌨️ تدريب الكتابة على الكمبيوتر",
    description: "تعلم الطباعة باللمس وزيادة سرعة الكتابة على لوحة المفاتيح مباشرة من هنا.",
    duration: "مستمر",
    level: "مبتدئ",
    requirements: ["لوحة مفاتيح", "التركيز وعدم النظر إلى لوحة المفاتيح", "تخصيص 15 دقيقة يومياً"],
    tools: ["محرر التدريب المدمج", "إحصائيات فورية", "نصوص عربية وإنجليزية", "نظام مستويات", "نقاط تحفيزية"],
    color: "from-teal-500 to-emerald-500",
    interactive: true,
    type: "typing",
    fullDescription: "في هذا التدريب، لن تحتاج إلى مغادرة المنصة. ستجد محرراً تفاعلياً يتيح لك التدرب على الكتابة باللمس مع نصوص متنوعة.\n\nالهدف: الوصول إلى سرعة 40 كلمة في الدقيقة مع دقة 90%.\n\nالمكافآت: إكمال نص +10 نقاط، تحسين الرقم القياسي +25 نقطة."
  },
  {
    id: 2,
    title: "🔍 تدريب Nmap (مسح الشبكات)",
    description: "تعلم استخدام Nmap لمسح المنافذ واكتشاف الشبكات من خلال محاكي Terminal تفاعلي",
    duration: "مستمر",
    level: "مبتدئ",
    requirements: ["لا تحتاج إلى تثبيت أي شيء", "فهم أساسي للشبكات", "حماس للتعلم"],
    tools: ["محاكي Terminal مدمج", "أوامر Nmap حقيقية", "نظام نقاط وتحديات", "تقييم فوري"],
    color: "from-blue-500 to-cyan-500",
    interactive: true,
    type: "terminal",
    terminalTool: "nmap",
    fullDescription: "في هذا التدريب، ستستخدم محاكي Terminal تفاعلي للتعامل مع أداة Nmap.\n\nالأوامر المتاحة: nmap -h, nmap -sV localhost, nmap scanme.nmap.org, help, points, clear"
  },
  {
    id: 3,
    title: "🐉 محاكي كالي لينكس المتقدم",
    description: "محاكي كامل لأكثر من 30 أمراً من أوامر كالي لينكس مع نظام ملفات وهمي ونقاط",
    duration: "مستمر",
    level: "جميع المستويات",
    requirements: ["لا تحتاج إلى تثبيت شيء", "حماس للتعلم", "متصفح حديث"],
    tools: ["محاكي Terminal متقدم", "نظام ملفات وهمي", "أكثر من 30 أمراً", "نقاط وتحديات"],
    color: "from-purple-500 to-pink-500",
    interactive: true,
    type: "terminal",
    terminalTool: "kali",
    fullDescription: "في هذا التدريب، ستتعامل مع محاكي متقدم لنظام كالي لينكس.\n\nالأوامر المتاحة: ls, cd, pwd, mkdir, rm, touch, cat, echo, whoami, ifconfig, ping, nmap, help, points, clear"
  },
  {
    id: 4,
    title: "🐍 تدريب بايثون (مترجم تفاعلي)",
    description: "مترجم بايثون حقيقي يعمل في المتصفح، جرب أكوادك مباشرة واحصل على نقاط",
    duration: "مستمر",
    level: "جميع المستويات",
    requirements: ["لا تحتاج إلى تثبيت شيء", "اتصال بالإنترنت", "حماس للتعلم"],
    tools: ["مترجم بايثون حقيقي", "محرر كود متكامل", "أمثلة جاهزة", "نظام نقاط"],
    color: "from-yellow-500 to-orange-500",
    interactive: true,
    type: "python",
    fullDescription: "في هذا التدريب، ستستخدم مترجم بايثون حقيقي يعمل مباشرة في متصفحك.\n\nالميزات: مترجم بايثون 3.12، يعمل بدون خادم خارجي، نظام نقاط وتشجيع."
  },
  {
    id: 5,
    title: "🐍 Python Interactive Shell (REPL)",
    description: "مترجم بايثون تفاعلي حقيقي مثل الذي يعمل على جهازك",
    duration: "مستمر",
    level: "جميع المستويات",
    requirements: ["لا تحتاج إلى تثبيت شيء", "معرفة أساسية بالبايثون"],
    tools: ["Python 3.12 Interactive Shell", "مترجم حقيقي (Pyodide)", "نظام نقاط"],
    color: "from-green-500 to-teal-500",
    interactive: true,
    type: "python_shell",
    fullDescription: "مترجم بايثون تفاعلي يعمل مثل الذي تستخدمه على جهازك.\n\nالأوامر: print(), len(), range(), for, if, variables\n\nالأوامر الخاصة: help, points, clear()"
  },
  {
    id: 6,
    title: "✏️ محرر الأكواد (HTML/CSS/JS)",
    description: "اكتب HTML، CSS، JavaScript وشاهد النتيجة مباشرة",
    duration: "مستمر",
    level: "مبتدئ",
    requirements: ["معرفة أساسية بـ HTML و CSS", "متصفح حديث", "حماس للتعلم"],
    tools: ["محرر أكواد متكامل", "معاينة فورية", "نظام نقاط", "ملء الشاشة", "تحميل وحفظ"],
    color: "from-blue-500 to-indigo-500",
    interactive: true,
    type: "web_editor",
    fullDescription: "محرر ويب متكامل لتجربة أكواد HTML و CSS و JavaScript مباشرة.\n\n**الميزات:**\n- ✅ محرر أكواد مع تمييز الألوان\n- ✅ معاينة فورية للنتيجة\n- ✅ أمثلة جاهزة للتعلم\n- ✅ حفظ المشاريع محلياً\n- ✅ ملء الشاشة\n- ✅ نسخ الكل\n- ✅ تحميل الملف\n\n**نظام المكافآت:**\n- كل تجربة كود: +5 نقاط\n- إنشاء صفحة كاملة: +50 نقطة\n- حفظ المشروع: +10 نقاط"
  },
  {
    id: 7,
    title: "💻 محرر أساسيات البرمجة",
    description: "محرر تفاعلي لتعلم أساسيات البرمجة ومفاهيمها",
    duration: "مستمر",
    level: "مبتدئ",
    requirements: ["لا تحتاج خبرة مسبقة", "حماس للتعلم"],
    tools: ["محرر كود", "أمثلة تفاعلية", "تمارين تطبيقية", "نظام نقاط"],
    color: "from-purple-500 to-pink-500",
    interactive: true,
    type: "coding_basics",
    fullDescription: "تعلم أساسيات البرمجة من خلال محرر تفاعلي.\n\nالمفاهيم: المتغيرات، الشروط، الحلقات، الدوال، المصفوفات\n\nالمكافآت: إكمال درس +20 نقطة، حل تمرين +15 نقطة"
  }
];

// ============= المكون الفرعي: تفاصيل الدورة =============
function CourseDetail({ 
  course, 
  onBack, 
  initialProgress, 
  isCompletedInitially,
  user,
  addPoints,
  language,
  tCourses 
}: any) {
  // ✅ جميع الخطافات في المستوى الأعلى للمكون الفرعي
  const [progress, setProgress] = useState(initialProgress);
  const [isCompleted, setIsCompleted] = useState(isCompletedInitially);
  const intervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const totalSeconds = durationToSeconds(course.duration);
  const intervalPerPercent = Math.max(1, Math.floor(totalSeconds / 100));
  
  useEffect(() => {
    if (!isCompleted && user && totalSeconds > 0) {
      intervalRef.current = setInterval(() => {
        setProgress((prev: any) => {
          const newTime = Math.min(prev + 1, 100);
          
          if (newTime !== prev) {
            saveCourseProgress(user.id, course.id, newTime);
            
            if (newTime >= 100 && !isCompleted) {
              const completedList = getCompletedCourses(user.id);
              if (!completedList.includes(course.id)) {
                completedList.push(course.id);
                localStorage.setItem(`completed_courses_${user.id}`, JSON.stringify(completedList));
                
                logActivity(user.id, "course", `أكملت دورة "${course.title}"`);
                setIsCompleted(true);
                alert(`🎉 تهانينا! أكملت دورة "${course.title}" `);
                
                if (intervalRef.current) clearInterval(intervalRef.current);
              }
            }
          }
          return newTime;
        });
      }, intervalPerPercent * 1000);
    }
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [course, isCompleted, user, totalSeconds, intervalPerPercent, addPoints]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">
        ← {language === 'ar' ? 'العودة للدورات' : 'Back to courses'}
      </button>
      <div className="bg-card border border-primary/30 rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-white mb-2">{course.title}</h1>
        <div className="flex gap-3 mb-6">
          <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">{course.duration}</span>
          <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">{course.level}</span>
          {isCompleted && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">✅ {tCourses.completed}</span>}
        </div>

        <CourseVideo courseId={course.id} title={course.title} />

        <p className="text-muted-foreground mb-6">{course.description}</p>

        {user && !isCompleted && (
          <div className="mt-6 bg-card border border-border rounded-xl p-4">
            <div className="flex justify-between text-sm mb-2">
              <span>{tCourses.progress}</span>
              <span className="text-primary">{progress}%</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
              <div className="bg-primary h-full rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              💡 {tCourses.videoDuration}: {course.duration} | {tCourses.autoProgress}
            </p>
          </div>
        )}

        {isCompleted && (
          <div className="mt-6 bg-green-500/20 border border-green-500/50 rounded-lg p-4 text-center">
            <p className="text-green-400">✅ {tCourses.completedSuccess}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ============= المكون الفرعي: تفاصيل التدريب =============
function TrainingDetail({ training, onBack, language, tCourses }: any) {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">
        ← {language === 'ar' ? 'العودة للتدريبات' : 'Back to trainings'}
      </button>
      <div className={`bg-gradient-to-r ${training.color} rounded-2xl p-8 mb-8`}>
        <h1 className="text-3xl font-bold text-white mb-3">{training.title}</h1>
        <p className="text-white/90 text-lg mb-4">{training.description}</p>
        <div className="flex gap-3">
          <span className="text-xs bg-white/20 text-white px-2 py-1 rounded">{training.duration}</span>
          <span className="text-xs bg-white/20 text-white px-2 py-1 rounded">{training.level}</span>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h2 className="text-xl font-bold mb-4">{tCourses.requirements}</h2>
        <div className="flex flex-wrap gap-2">
          {training.requirements.map((req: string, idx: number) => (
            <span key={idx} className="bg-secondary px-3 py-1 rounded-full text-sm">{req}</span>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h2 className="text-xl font-bold mb-4">{tCourses.tools}</h2>
        <div className="flex flex-wrap gap-2">
          {training.tools.map((tool: string, idx: number) => (
            <span key={idx} className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm">{tool}</span>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-6 prose prose-invert max-w-none">
        <h2 className="text-xl font-bold mb-4">{tCourses.description}</h2>
        <p className="text-muted-foreground whitespace-pre-line">{training.fullDescription}</p>
      </div>

      {training.interactive && training.type === "typing" && (
        <div className="bg-card border border-primary/30 rounded-2xl p-6 mt-8">
          <TypingTrainer />
        </div>
      )}

      {training.interactive && training.type === "terminal" && (
        <div className="bg-card border border-primary/30 rounded-2xl p-6 mt-8">
          <TerminalTrainer tool={training.terminalTool || "nmap"} />
        </div>
      )}

      {training.interactive && training.type === "python" && (
        <div className="bg-card border border-primary/30 rounded-2xl p-6 mt-8">
          <PythonTrainer />
        </div>
      )}

      {training.interactive && training.type === "python_shell" && (
        <div className="bg-card border border-primary/30 rounded-2xl p-6 mt-8">
          <PythonShell />
        </div>
      )}

      {training.interactive && training.type === "web_editor" && (
        <div className="bg-card border border-primary/30 rounded-2xl p-6 mt-8">
          <WebEditor />
        </div>
      )}


      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 text-center mt-6">
        <p className="text-yellow-400">{tCourses.warning}</p>
      </div>
    </div>
  );
}

// ============= المكون الرئيسي =============
export default function Courses() {
  const { user, addPoints } = useAuth();
  const { language, t } = useLanguage();
  
  // ✅ جميع الخطافات في المستوى الأعلى
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [courseTiers, setCourseTiers] = useState<Record<string, string>>({});
  const [entAllowed, setEntAllowed] = useState<Record<string, boolean> | null>(null);
  useEffect(() => {
    api<{ tiers: Record<string, string> }>("GET", "/api/courses/tiers").then((r) => setCourseTiers(r.tiers)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!user) { setEntAllowed(null); return; }
    api<{ features: { id: string; allowed: boolean }[] }>("GET", "/api/plans/entitlements")
      .then((r) => setEntAllowed(Object.fromEntries(r.features.map((f) => [f.id, f.allowed]))))
      .catch(() => setEntAllowed({}));
  }, [user?.id]);
  // what the card may do: open, ask to sign in, ask for a plan, or wait for the entitlement check
  const courseAccess = (courseId: number): { state: "open" | "login" | "plan" | "loading"; need?: string } => {
    const tier = courseTiers[String(courseId)] || "paid";
    if (tier === "free") return user ? { state: "open" } : { state: "login" };
    if (!user) return { state: "login" };
    if (entAllowed === null) return { state: "loading" };
    const feature = tier === "advanced" ? "courses.advanced" : "courses.paid";
    return entAllowed[feature] ? { state: "open" } : { state: "plan", need: tier === "advanced" ? "Elite" : "Basic" };
  };
  const [selectedTraining, setSelectedTraining] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"courses" | "trainings" | "certifications">("courses");
  const [searchTerm, setSearchTerm] = useState("");
  const [completedCourses, setCompletedCourses] = useState<number[]>([]);
  const [courseProgress, setCourseProgress] = useState<Record<number, number>>({});
  // الثيم مملوك من Layout؛ هذه الصفحة تكتب الاختيار عبر الحدث المشترك
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('site_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);

  // اختيار الثيم يُرسل إلى Layout، وهو المالك الوحيد لكلاس الجذر
  const chooseTheme = (t: "light" | "dark" | "system") => {
    setTheme(t);
    window.dispatchEvent(new CustomEvent('satool-theme', { detail: t }));
  };

  // جلب بيانات التقدم
  useEffect(() => {
    if (user) {
      setCompletedCourses(getCompletedCourses(user.id));
      const progress: Record<number, number> = {};
      courses.forEach(course => {
        progress[course.id] = getCourseProgress(user.id, course.id);
      });
      setCourseProgress(progress);
    }
  }, [user]);

  // الترجمة
  const tCourses = {
    title: language === 'ar' ? '📚 أكاديمية SaTool' : '📚 SaTool Academy',
    subtitle: language === 'ar' ? 'دورات متخصصة وتدريبات عملية في الأمن السيبراني والاختراق الأخلاقي' : 'Specialized courses and practical training in cybersecurity and ethical hacking',
    welcome: language === 'ar' ? 'مرحباً' : 'Welcome',
    points: language === 'ar' ? 'نقطة' : 'points',
    coursesTab: language === 'ar' ? '📚 دورات تدريبية' : '📚 Courses',
    trainingsTab: language === 'ar' ? '🔧 تدريب عملي' : '🔧 Practical Training',
    certsTab: language === 'ar' ? '🗺️ مسارات الشهادات' : '🗺️ Certification Paths',
    searchPlaceholder: language === 'ar' ? '🔍 ابحث عن دورة...' : '🔍 Search for a course...',
    totalCourses: language === 'ar' ? '📊 إجمالي' : '📊 Total',
    coursesCount: language === 'ar' ? 'دورة متخصصة' : 'specialized courses',
    backToCourses: language === 'ar' ? '← العودة للدورات' : '← Back to courses',
    backToTrainings: language === 'ar' ? '← العودة للتدريبات' : '← Back to trainings',
    completed: language === 'ar' ? 'مكتمل' : 'Completed',
    progress: language === 'ar' ? '📊 تقدمك في الدورة (يتقدم حسب مدة الفيديو)' : '📊 Your progress (advances based on video duration)',
    videoDuration: language === 'ar' ? 'مدة الفيديو' : 'Video duration',
    autoProgress: language === 'ar' ? 'يكتمل التقدم تلقائياً خلال هذه المدة' : 'Progress completes automatically during this time',
    completedSuccess: language === 'ar' ? 'تم إكمال هذه الدورة بنجاح! +50 نقطة' : 'Course completed successfully! +50 points',
    requirements: language === 'ar' ? '📋 المتطلبات الأساسية' : '📋 Requirements',
    tools: language === 'ar' ? '🛠️ الأدوات المستخدمة' : '🛠️ Tools',
    description: language === 'ar' ? '✍️ شرح التدريب' : '✍️ Training Description',
    warning: language === 'ar' ? '⚠️ هذا تدريب عملي للأغراض التعليمية فقط.' : '⚠️ This is a practical training for educational purposes only.',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
  };

  // ✅ العرض المشروط باستخدام مكونات فرعية
  if (selectedCourse) {
    return (
      <CourseDetail
        course={selectedCourse}
        onBack={() => setSelectedCourse(null)}
        initialProgress={courseProgress[selectedCourse.id] || 0}
        isCompletedInitially={completedCourses.includes(selectedCourse.id)}
        user={user}
        addPoints={addPoints}
        language={language}
        tCourses={tCourses}
      />
    );
  }

  if (selectedTraining) {
    return (
      <TrainingDetail
        training={selectedTraining}
        onBack={() => setSelectedTraining(null)}
        language={language}
        tCourses={tCourses}
      />
    );
  }

  // ✅ العرض الرئيسي (قائمة الدورات والتدريبات)
  return (
    <div className="container mx-auto px-4 py-8">
      {/* رأس الصفحة مع زر الثيم */}
      <div className="flex justify-between items-center mb-6">
        <div className="text-center flex-1">
          <h1 className="text-4xl font-bold mb-3">{tCourses.title}</h1>
          <p className="text-muted-foreground">{tCourses.subtitle}</p>
          {user && <p className="text-sm text-green-500 mt-2">✨ {tCourses.welcome} {user.displayName} | {language === 'ar' ? 'رصيدك' : 'Balance'}: {user.points} {tCourses.points}</p>}
        </div>
        
        {/* زر الثيم */}
        <div className="relative">
          <button
            onClick={() => setIsThemeOpen(!isThemeOpen)}
            className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
          >
            {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
            {theme === 'dark' ? tCourses.dark : theme === 'light' ? tCourses.light : tCourses.system}
            <ChevronDown className="w-3 h-3" />
          </button>
          {isThemeOpen && (
            <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
              <button
                onClick={() => { chooseTheme('light'); setIsThemeOpen(false); }}
                className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
              >
                <Sun className="w-4 h-4" /> {tCourses.light}
              </button>
              <button
                onClick={() => { chooseTheme('dark'); setIsThemeOpen(false); }}
                className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
              >
                <Moon className="w-4 h-4" /> {tCourses.dark}
              </button>
              <button
                onClick={() => { chooseTheme('system'); setIsThemeOpen(false); }}
                className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
              >
                <Laptop className="w-4 h-4" /> {tCourses.system}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* الأقسام الثلاثة */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8" role="tablist">
        {([
          { id: "courses", icon: "📚", title: language === 'ar' ? "دورات تعليمية" : "Courses", sub: language === 'ar' ? "فيديوهات وشرح خطوة بخطوة" : "Video lessons, step by step", count: courses.length, color: "#3b82f6" },
          { id: "trainings", icon: "🛠️", title: language === 'ar' ? "تدريب عملي" : "Practical training", sub: language === 'ar' ? "محاكيات ومحررات تتدرب فيها مباشرة" : "Simulators and editors to practise in", count: trainings.length, color: "#10b981" },
          { id: "certifications", icon: "🏅", title: language === 'ar' ? "مسارات الشهادات" : "Certification paths", sub: language === 'ar' ? "اختبار ثم شهادة باسمك" : "Take the exam, get your certificate", count: null, color: "#f59e0b" },
        ] as const).map((t) => {
          const on = activeTab === t.id;
          return (
            <button key={t.id} role="tab" aria-selected={on} onClick={() => setActiveTab(t.id)}
              className="text-start rounded-2xl border p-4 transition-all hover:-translate-y-0.5"
              style={{ borderColor: on ? t.color : undefined, background: on ? `linear-gradient(135deg, ${t.color}26, ${t.color}0d)` : undefined, boxShadow: on ? `0 8px 24px -12px ${t.color}` : undefined }}>
              <div className="flex items-center gap-3">
                <span className="text-3xl">{t.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold" style={{ color: on ? t.color : undefined }}>{t.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{t.sub}</div>
                </div>
                {t.count !== null && <span className="text-xs px-2 py-1 rounded-full bg-white/5 text-muted-foreground">{t.count}</span>}
              </div>
            </button>
          );
        })}
      </div>

      {activeTab === "courses" && (
        <>
          <div className="mb-8">
            <input type="text" placeholder={tCourses.searchPlaceholder} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full max-w-md mx-auto block px-4 py-2 bg-card border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.filter(course => course.title.toLowerCase().includes(searchTerm.toLowerCase()) || course.description.toLowerCase().includes(searchTerm.toLowerCase())).map(course => {
              const isCompleted = completedCourses.includes(course.id);
              const progress = courseProgress[course.id] || 0;
              const look = courseLook(course.title, course.id);
              const { emoji, name } = splitTitle(course.title);
              const access = courseAccess(course.id);
              return (
                <div key={course.id}
                  onClick={() => {
                    if (access.state === "open") setSelectedCourse(course);
                    else if (access.state === "login") window.location.assign("/login");
                    else if (access.state === "plan") window.location.assign("/plans");
                  }}
                  className={`group bg-card border border-border rounded-2xl overflow-hidden transition-all flex flex-col ${access.state === "open" ? "cursor-pointer hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl" : "cursor-pointer opacity-80 hover:border-amber-400/40"}`}>
                  <div className="h-1" style={{ background: look.a }} aria-hidden="true" />
                  <div className="relative h-24 flex items-center justify-center bg-muted/40">
                    <span className="text-5xl drop-shadow-lg transition-transform group-hover:scale-110">{emoji}</span>
                    <span className="absolute top-2 right-2 text-[11px] font-bold bg-black/30 text-white px-2 py-0.5 rounded-full">{look.kind}</span>
                    {isCompleted && <span className="absolute top-2 left-2 bg-emerald-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">✅ {tCourses.completed}</span>}
                    {!isCompleted && progress > 0 && <span className="absolute top-2 left-2 bg-black/40 text-white text-[11px] font-bold px-2 py-0.5 rounded-full">{progress}%</span>}
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="text-base font-bold mb-1">{name}</h3>
                    <p className="text-muted-foreground text-sm mb-3 line-clamp-2">{course.description}</p>
                    <div className="flex gap-2 mb-3 mt-auto">
                      <span className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">{course.duration}</span>
                      <span className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">{course.level}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-3">
                      <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${isCompleted ? 100 : progress}%` }} />
                    </div>
                    {access.state === "open" && (
                      <span className="text-sm font-bold text-center rounded-lg py-1.5 bg-primary text-primary-foreground group-hover:opacity-90">
                        {isCompleted ? "مراجعة" : progress > 0 ? "متابعة" : "ابدأ الدورة"}
                      </span>
                    )}
                    {access.state === "plan" && (
                      <span className="text-sm font-bold text-center rounded-lg py-1.5 bg-amber-500/15 text-amber-300 border border-amber-400/30">
                        🔒 يتطلب باقة {access.need} أو أعلى · عرض الباقات
                      </span>
                    )}
                    {access.state === "login" && (
                      <span className="text-sm font-bold text-center rounded-lg py-1.5 bg-muted text-muted-foreground">🔒 سجّل الدخول للمشاهدة</span>
                    )}
                    {access.state === "loading" && (
                      <span className="text-sm text-center rounded-lg py-1.5 bg-muted text-muted-foreground">جارٍ التحقق من الاشتراك...</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-center mt-10 text-muted-foreground text-sm">{tCourses.totalCourses} {courses.length} {tCourses.coursesCount}</div>
        </>
      )}

      {activeTab === "trainings" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {trainings.map(training => (
            <div key={training.id} onClick={() => setSelectedTraining(training)} className={`bg-gradient-to-r ${training.color} rounded-xl p-6 hover:scale-[1.02] transition-all cursor-pointer shadow-lg`}>
              <span className="inline-block text-[11px] font-bold bg-black/30 text-white px-2 py-0.5 rounded-full mb-2">🛠️ تدريب عملي</span>
              <h2 className="text-xl font-bold text-white mb-2">{training.title}</h2>
              <p className="text-white/90 text-sm mb-3">{training.description.substring(0, 100)}...</p>
              <div className="flex gap-2 mb-3">
                <span className="text-xs bg-white/20 text-white px-2 py-1 rounded">{training.duration}</span>
                <span className="text-xs bg-white/20 text-white px-2 py-1 rounded">{training.level}</span>
              </div>
              <div className="flex gap-2">
                {training.tools.slice(0, 3).map((tool: string, idx: number) => (
                  <span key={idx} className="text-xs bg-black/30 text-white px-2 py-0.5 rounded-full">{tool}</span>
                ))}
                {training.tools.length > 3 && <span className="text-xs bg-black/30 text-white px-2 py-0.5 rounded-full">+{training.tools.length - 3}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "certifications" && (
        <div className="mt-4">
          <CertPathsPage />
        </div>
      )}
    </div>
  );
}