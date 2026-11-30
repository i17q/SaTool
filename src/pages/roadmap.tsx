import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { 
  Map, 
  Compass, 
  BookOpen, 
  Award, 
  Shield, 
  Zap, 
  Rocket, 
  Target, 
  CheckCircle, 
  Lock, 
  Star, 
  TrendingUp,
  Users,
  Clock,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Play,
  Trophy,
  Flame,
  Sparkles,
  Crown,
  Gem,
  Brain,
  Code,
  Database,
  Server,
  Cloud,
  Wifi,
  Lock as LockIcon,
  Key,
  Fingerprint,
  Smartphone,
  Monitor,
  Cpu,
  HardDrive,
  Network,
  Globe,
  MessageCircle,
  Eye,
  Activity,
  BarChart3,
  PieChart,
  Download,
  Upload,
  RefreshCw,
  Plus,
  Minus,
  X,
  Check,
  AlertTriangle,
  Info,
  HelpCircle,
  Settings,
  User,
  LogOut,
  Sun,
  Moon,
  Laptop,
  ChevronDown,
  ChevronUp,
  Search,
  Construction
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

import { readJSON } from "@/lib/safe-storage";
import { api } from "@/lib/api";
import { logActivity } from "@/lib/activity";
import { LESSONS, hasLessons, lessonCount } from "@/data/roadmap-lessons";
import { PRACTICE } from "@/data/roadmap-practice";
import RoadmapMindMap from "@/components/RoadmapMindMap";

const LESSON_POINTS = 5;
// A node counts as "under development" only when it has no lesson content yet.
const nodeLessonIds = (n: RoadmapNode): string[] =>
  n.children?.length ? n.children.flatMap((c) => (LESSONS[c.id] || []).map((l) => l.id)) : (LESSONS[n.id] || []).map((l) => l.id);
const isNodeDev = (n: RoadmapNode) => nodeLessonIds(n).length === 0;
// بيانات خريطة التعلم
interface RoadmapNode {
  id: string;
  title: string;
  description: string;
  icon: any;
  category: "basics" | "networking" | "security" | "advanced" | "specialized";
  level: "beginner" | "intermediate" | "advanced" | "expert";
  points: number;
  duration: string;
  lessons: number;
  completed?: boolean;
  locked?: boolean;
  prerequisites?: string[];
  children?: RoadmapNode[];
  underDevelopment?: boolean;
}

const roadmapData: RoadmapNode[] = [
  {
    id: "basics-1",
    title: "أساسيات الأمن السيبراني",
    description: "تعلم المفاهيم الأساسية للأمن السيبراني والتهديدات الشائعة",
    icon: Shield,
    category: "basics",
    level: "beginner",
    points: 50,
    duration: "2 ساعات",
    lessons: 8,
    underDevelopment: true,
    children: [
      {
        id: "basics-1-1",
        title: "مقدمة في الأمن السيبراني",
        description: "فهم مفهوم الأمن السيبراني وأهميته",
        icon: BookOpen,
        category: "basics",
        level: "beginner",
        points: 10,
        duration: "30 دقيقة",
        lessons: 3,
        underDevelopment: true,
      },
      {
        id: "basics-1-2",
        title: "أنواع التهديدات السيبرانية",
        description: "تعرف على أنواع الهجمات والتهديدات المختلفة",
        icon: AlertTriangle,
        category: "basics",
        level: "beginner",
        points: 15,
        duration: "45 دقيقة",
        lessons: 4,
        underDevelopment: true,
      },
      {
        id: "basics-1-3",
        title: "مبادئ الأمن الأساسية",
        description: "تعلم مبادئ CIA Triad والأمن السيبراني",
        icon: Shield,
        category: "basics",
        level: "beginner",
        points: 20,
        duration: "45 دقيقة",
        lessons: 5,
        underDevelopment: true,
      },
    ]
  },
  {
    id: "networking-1",
    title: "أساسيات الشبكات",
    description: "تعلم كيفية عمل الشبكات والبروتوكولات الأساسية",
    icon: Network,
    category: "networking",
    level: "beginner",
    points: 60,
    duration: "3 ساعات",
    lessons: 10,
    prerequisites: ["basics-1"],
    underDevelopment: true,
    children: [
      {
        id: "networking-1-1",
        title: "مقدمة في الشبكات",
        description: "فهم أساسيات الشبكات وأنواعها",
        icon: Globe,
        category: "networking",
        level: "beginner",
        points: 10,
        duration: "30 دقيقة",
        lessons: 3,
        underDevelopment: true,
      },
      {
        id: "networking-1-2",
        title: "بروتوكول TCP/IP",
        description: "تعلم بروتوكول TCP/IP وكيفية عمله",
        icon: Network,
        category: "networking",
        level: "beginner",
        points: 15,
        duration: "45 دقيقة",
        lessons: 4,
        underDevelopment: true,
      },
      {
        id: "networking-1-3",
        title: "عناوين IP والمنافذ",
        description: "فهم عناوين IP والمنافذ واستخداماتها",
        icon: Wifi,
        category: "networking",
        level: "beginner",
        points: 20,
        duration: "1 ساعة",
        lessons: 5,
        underDevelopment: true,
      },
    ]
  },
  {
    id: "security-1",
    title: "أمن المعلومات",
    description: "تعلم كيفية حماية المعلومات والبيانات",
    icon: LockIcon,
    category: "security",
    level: "intermediate",
    points: 80,
    duration: "4 ساعات",
    lessons: 12,
    prerequisites: ["basics-1", "networking-1"],
    underDevelopment: true,
    children: [
      {
        id: "security-1-1",
        title: "التشفير وفك التشفير",
        description: "تعلم أساسيات التشفير وأنواعه",
        icon: Key,
        category: "security",
        level: "intermediate",
        points: 20,
        duration: "1 ساعة",
        lessons: 5,
        underDevelopment: true,
      },
      {
        id: "security-1-2",
        title: "إدارة الهوية والوصول",
        description: "تعلم كيفية إدارة الهوية والتحكم في الوصول",
        icon: Fingerprint,
        category: "security",
        level: "intermediate",
        points: 25,
        duration: "1.5 ساعة",
        lessons: 6,
        underDevelopment: true,
      },
      {
        id: "security-1-3",
        title: "أمن التطبيقات",
        description: "تعلم كيفية تأمين التطبيقات والويب",
        icon: Code,
        category: "security",
        level: "intermediate",
        points: 30,
        duration: "2 ساعات",
        lessons: 8,
        underDevelopment: true,
      },
    ]
  },
  {
    id: "advanced-1",
    title: "الاختراق الأخلاقي",
    description: "تعلم تقنيات الاختراق الأخلاقي والثغرات الأمنية",
    icon: Target,
    category: "advanced",
    level: "advanced",
    points: 120,
    duration: "6 ساعات",
    lessons: 15,
    prerequisites: ["security-1"],
    underDevelopment: true,
    children: [
      {
        id: "advanced-1-1",
        title: "جمع المعلومات",
        description: "تعلم تقنيات جمع المعلومات والاستخبارات",
        icon: Eye,
        category: "advanced",
        level: "advanced",
        points: 30,
        duration: "1.5 ساعة",
        lessons: 6,
        underDevelopment: true,
      },
      {
        id: "advanced-1-2",
        title: "استغلال الثغرات",
        description: "تعلم كيفية استغلال الثغرات الأمنية",
        icon: Zap,
        category: "advanced",
        level: "advanced",
        points: 40,
        duration: "2 ساعة",
        lessons: 8,
        underDevelopment: true,
      },
      {
        id: "advanced-1-3",
        title: "اختبار الاختراق المتقدم",
        description: "تعلم تقنيات اختبار الاختراق المتقدمة",
        icon: Rocket,
        category: "advanced",
        level: "advanced",
        points: 50,
        duration: "2.5 ساعة",
        lessons: 10,
        underDevelopment: true,
      },
    ]
  },
  {
    id: "specialized-1",
    title: "الأمن السحابي",
    description: "تعلم كيفية تأمين البيئات السحابية والخدمات",
    icon: Cloud,
    category: "specialized",
    level: "expert",
    points: 150,
    duration: "8 ساعات",
    lessons: 20,
    prerequisites: ["advanced-1"],
    underDevelopment: true,
    children: [
      {
        id: "specialized-1-1",
        title: "أساسيات الأمن السحابي",
        description: "فهم مفاهيم الأمن في البيئات السحابية",
        icon: Server,
        category: "specialized",
        level: "expert",
        points: 40,
        duration: "2 ساعة",
        lessons: 7,
        underDevelopment: true,
      },
      {
        id: "specialized-1-2",
        title: "تأمين AWS و Azure",
        description: "تعلم كيفية تأمين خدمات AWS و Azure",
        icon: Database,
        category: "specialized",
        level: "expert",
        points: 50,
        duration: "3 ساعات",
        lessons: 10,
        underDevelopment: true,
      },
      {
        id: "specialized-1-3",
        title: "أمن الحاويات و Kubernetes",
        description: "تعلم كيفية تأمين الحاويات و Kubernetes",
        icon: Cpu,
        category: "specialized",
        level: "expert",
        points: 60,
        duration: "3 ساعات",
        lessons: 12,
        underDevelopment: true,
      },
    ]
  },
];

// إحصائيات المستخدم
interface UserProgress {
  completedLessons: number;
  totalLessons: number;
  completedCourses: number;
  totalCourses: number;
  earnedPoints: number;
  totalPoints: number;
  streak: number;
  level: number;
  rank: string;
}

export default function RoadmapPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [selectedNode, setSelectedNode] = useState<RoadmapNode | null>(null);
  const [showNodeDetails, setShowNodeDetails] = useState(false);
  const [progress, setProgress] = useState<UserProgress>({
    completedLessons: 0,
    totalLessons: 0,
    completedCourses: 0,
    totalCourses: 0,
    earnedPoints: 0,
    totalPoints: 0,
    streak: 0,
    level: 1,
    rank: "مبتدئ"
  });
  const [expandedNodes, setExpandedNodes] = useState<string[]>([]);
  const [doneLessons, setDoneLessons] = useState<string[]>([]);
  const [lessonView, setLessonView] = useState<{ nodeId: string; index: number } | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [practiceDone, setPracticeDone] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('roadmap_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('roadmap'));

  // تطبيق الثيم
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(prefersDark ? 'dark' : 'light');
        root.style.colorScheme = prefersDark ? 'dark' : 'light';
        root.style.backgroundColor = prefersDark ? '#0a0a0a' : '#f5f5f5';
        root.style.color = prefersDark ? '#ffffff' : '#1a1a1a';
      } else if (theme === 'dark') {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
        root.style.backgroundColor = '#0a0a0a';
        root.style.color = '#ffffff';
      } else if (theme === 'light') {
        root.classList.add('light');
        root.style.colorScheme = 'light';
        root.style.backgroundColor = '#f5f5f5';
        root.style.color = '#1a1a1a';
      }
      localStorage.setItem('roadmap_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // تحميل تقدم المستخدم
  useEffect(() => {
    if (!user) return;
    setDoneLessons(readJSON<string[]>(`roadmap_lessons_${user.id}`, []));
    setPracticeDone(readJSON<string[]>(`roadmap_practice_${user.id}`, []));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const allIds = roadmapData.flatMap(nodeLessonIds);
    const doneSet = new Set(doneLessons);
    const completedLessons = allIds.filter((id) => doneSet.has(id)).length;
    const isDone = (n: RoadmapNode) => { const ids = nodeLessonIds(n); return ids.length > 0 && ids.every((id) => doneSet.has(id)); };
    const roots = roadmapData.filter((n) => !isNodeDev(n));
    const leaves = roots.flatMap((n) => n.children || [n]).filter((n) => !isNodeDev(n));
    const earnedPoints = completedLessons * LESSON_POINTS + leaves.filter(isDone).reduce((a, n) => a + n.points, 0) + roots.filter(isDone).reduce((a, n) => a + n.points, 0);
    const totalPoints = allIds.length * LESSON_POINTS + leaves.reduce((a, n) => a + n.points, 0) + roots.reduce((a, n) => a + n.points, 0);
    const level = Math.floor(completedLessons / 5) + 1;
    const ranks = ["مبتدئ", "متعلم", "محترف", "خبير", "أسطورة"];
    setProgress({
      completedLessons, totalLessons: allIds.length,
      completedCourses: roots.filter(isDone).length, totalCourses: roots.length,
      earnedPoints, totalPoints, streak: 0, level,
      rank: ranks[Math.min(level - 1, ranks.length - 1)],
    });
  }, [user, doneLessons]);

  const doneSetNow = new Set(doneLessons);
  const nodeDone = (n: RoadmapNode) => { const ids = nodeLessonIds(n); return ids.length > 0 && ids.every((id) => doneSetNow.has(id)); };
  const nodeDoneCount = (n: RoadmapNode) => nodeLessonIds(n).filter((id) => doneSetNow.has(id)).length;

  // فتح أول درس لم يكتمل في الدورة (أو أول درس عند المراجعة)
  const startNode = (n: RoadmapNode) => {
    if (!user) { alert(language === 'ar' ? 'سجّل الدخول أولاً لحفظ تقدمك' : 'Log in to save your progress'); return; }
    const leaf = (n.children?.length ? n.children : [n]).find((c) => (LESSONS[c.id] || []).some((l) => !doneSetNow.has(l.id)))
      || (n.children?.length ? n.children : [n]).find((c) => hasLessons(c.id));
    if (!leaf) return;
    const list = LESSONS[leaf.id];
    const idx = Math.max(0, list.findIndex((l) => !doneSetNow.has(l.id)));
    setPicked(null); setShowNodeDetails(false); setLessonView({ nodeId: leaf.id, index: idx });
  };

  const completeLesson = (nodeId: string, lessonId: string) => {
    if (!user || doneSetNow.has(lessonId)) return;
    const next = [...doneLessons, lessonId];
    setDoneLessons(next);
    try { localStorage.setItem(`roadmap_lessons_${user.id}`, JSON.stringify(next)); } catch { /* storage unavailable */ }
    const lesson = (LESSONS[nodeId] || []).find((l) => l.id === lessonId);
    logActivity(user.id, "course", `أكملت درس "${lesson?.title}" في خريطة التعلم`);
    api("POST", "/api/rewards/once", { ref: `lesson:${lessonId}`, amount: LESSON_POINTS }).catch(() => {});
    // node / path completion bonuses
    const nextSet = new Set(next);
    const leaf = roadmapData.flatMap((r) => r.children || [r]).find((n) => n.id === nodeId);
    if (leaf && (LESSONS[leaf.id] || []).every((l) => nextSet.has(l.id))) {
      api("POST", "/api/rewards/once", { ref: `roadmap:${leaf.id}`, amount: leaf.points }).catch(() => {});
      const root = roadmapData.find((r) => r.children?.some((c) => c.id === leaf.id));
      if (root && nodeLessonIds(root).every((id) => nextSet.has(id))) {
        api("POST", "/api/rewards/once", { ref: `roadmap:${root.id}`, amount: root.points }).catch(() => {});
        logActivity(user.id, "course", `أكملت مسار "${root.title}"`);
      }
    }
  };

  // الحصول على لون المستوى
  const getLevelColor = (level: string) => {
    const colors = {
      beginner: "text-green-400 bg-green-500/10 border-green-500/20",
      intermediate: "text-blue-400 bg-blue-500/10 border-blue-500/20",
      advanced: "text-purple-400 bg-purple-500/10 border-purple-500/20",
      expert: "text-amber-400 bg-amber-500/10 border-amber-500/20"
    };
    return colors[level as keyof typeof colors] || colors.beginner;
  };

  // الحصول على اسم المستوى
  const getLevelName = (level: string) => {
    const names = {
      beginner: language === 'ar' ? 'مبتدئ' : 'Beginner',
      intermediate: language === 'ar' ? 'متوسط' : 'Intermediate',
      advanced: language === 'ar' ? 'متقدم' : 'Advanced',
      expert: language === 'ar' ? 'خبير' : 'Expert'
    };
    return names[level as keyof typeof names] || names.beginner;
  };

  // الحصول على اسم التصنيف
  const getCategoryName = (category: string) => {
    const names = {
      basics: language === 'ar' ? 'أساسيات' : 'Basics',
      networking: language === 'ar' ? 'شبكات' : 'Networking',
      security: language === 'ar' ? 'أمن' : 'Security',
      advanced: language === 'ar' ? 'متقدم' : 'Advanced',
      specialized: language === 'ar' ? 'تخصصي' : 'Specialized'
    };
    return names[category as keyof typeof names] || category;
  };

  // الحصول على لون التصنيف
  const getCategoryColor = (category: string) => {
    const colors = {
      basics: "border-blue-500/30 hover:border-blue-400",
      networking: "border-green-500/30 hover:border-green-400",
      security: "border-red-500/30 hover:border-red-400",
      advanced: "border-purple-500/30 hover:border-purple-400",
      specialized: "border-amber-500/30 hover:border-amber-400"
    };
    return colors[category as keyof typeof colors] || colors.basics;
  };

  // تصفية العقد
  const filterNodes = (nodes: RoadmapNode[]): RoadmapNode[] => {
    return nodes.filter(node => {
      const matchFilter = filter === "all" || node.category === filter;
      const matchSearch = node.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          node.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFilter && matchSearch;
    });
  };

  const filteredNodes = filterNodes(roadmapData);

  // تبديل توسيع العقدة
  const toggleExpand = (nodeId: string) => {
    setExpandedNodes(prev => 
      prev.includes(nodeId) 
        ? prev.filter(id => id !== nodeId) 
        : [...prev, nodeId]
    );
  };

  // ترجمات
  const tRoadmap = {
    title: language === 'ar' ? '🗺️ خريطة التعلم' : '🗺️ Learning Roadmap',
    description: language === 'ar' ? 'مسارك التعليمي في الأمن السيبراني' : 'Your cybersecurity learning path',
    progress: language === 'ar' ? 'تقدمك' : 'Your Progress',
    remaining: language === 'ar' ? 'متبقي' : 'Remaining',
    level: language === 'ar' ? 'المستوى' : 'Level',
    rank: language === 'ar' ? 'الرتبة' : 'Rank',
    points: language === 'ar' ? 'نقاط' : 'Points',
    streak: language === 'ar' ? 'أيام متتالية' : 'Days Streak',
    lessons: language === 'ar' ? 'درس' : 'Lesson',
    courses: language === 'ar' ? 'دورة' : 'Course',
    search: language === 'ar' ? '🔍 ابحث في الخريطة...' : '🔍 Search roadmap...',
    filter: language === 'ar' ? 'تصفية' : 'Filter',
    all: language === 'ar' ? 'الكل' : 'All',
    basics: language === 'ar' ? 'أساسيات' : 'Basics',
    networking: language === 'ar' ? 'شبكات' : 'Networking',
    security: language === 'ar' ? 'أمن' : 'Security',
    advanced: language === 'ar' ? 'متقدم' : 'Advanced',
    specialized: language === 'ar' ? 'تخصصي' : 'Specialized',
    start: language === 'ar' ? 'ابدأ' : 'Start',
    continue: language === 'ar' ? 'استمر' : 'Continue',
    locked: language === 'ar' ? 'مقفل' : 'Locked',
    completed: language === 'ar' ? '✅ مكتمل' : '✅ Completed',
    details: language === 'ar' ? 'تفاصيل الدورة' : 'Course Details',
    duration: language === 'ar' ? 'المدة' : 'Duration',
    lessonsCount: language === 'ar' ? 'دروس' : 'Lessons',
    prerequisites: language === 'ar' ? 'المتطلبات السابقة' : 'Prerequisites',
    noResults: language === 'ar' ? 'لا توجد نتائج' : 'No results found',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول لتتبع تقدمك' : 'Please login to track your progress',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    underDevelopment: language === 'ar' ? '🚧 قيد التطوير' : '🚧 Under Development',
  };

  // ✅ إذا كانت الصيانة مفعلة على خريطة التعلم
  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="roadmap" />;
  }

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-emerald-900/20 animate-gradient-xy"></div>
      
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
        {/* رأس الصفحة */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <Map className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent">
                  {tRoadmap.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tRoadmap.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* زر الثيم */}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tRoadmap.dark : theme === 'light' ? tRoadmap.light : tRoadmap.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tRoadmap.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tRoadmap.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tRoadmap.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* إحصائيات التقدم */}
        {user ? (
          <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 mb-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  {tRoadmap.progress}
                </h3>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-sm">
                  <span className="text-muted-foreground">
                    {tRoadmap.completed}: <span className="text-green-400 font-bold">{progress.completedLessons}</span> / {progress.totalLessons} {tRoadmap.lessons}
                  </span>
                  <span className="w-px h-4 bg-border"></span>
                  <span className="text-muted-foreground">
                    {tRoadmap.courses}: <span className="text-blue-400 font-bold">{progress.completedCourses}</span> / {progress.totalCourses}
                  </span>
                  <span className="w-px h-4 bg-border"></span>
                  <span className="text-muted-foreground">
                    {tRoadmap.points}: <span className="text-amber-400 font-bold">{progress.earnedPoints}</span> / {progress.totalPoints}
                  </span>
                  <span className="w-px h-4 bg-border"></span>
                  <span className="text-muted-foreground">
                    {tRoadmap.level}: <span className="text-primary font-bold">{progress.level}</span>
                  </span>
                  <span className="w-px h-4 bg-border"></span>
                  <span className="text-muted-foreground">
                    {tRoadmap.rank}: <span className="text-purple-400 font-bold">{progress.rank}</span>
                  </span>
                  {progress.streak > 0 && (
                    <>
                      <span className="w-px h-4 bg-border"></span>
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Flame className="w-4 h-4 text-orange-400" />
                        {tRoadmap.streak}: <span className="text-orange-400 font-bold">{progress.streak}</span>
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div className="w-full md:w-64">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>{tRoadmap.completed}</span>
                  <span>{Math.round((progress.completedLessons / progress.totalLessons) * 100)}%</span>
                </div>
                <div className="w-full bg-secondary/20 rounded-full h-2 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-primary to-purple-500 rounded-full transition-all duration-1000"
                    style={{ width: `${(progress.completedLessons / progress.totalLessons) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 mb-8 text-center">
            <p className="text-muted-foreground">{tRoadmap.loginRequired}</p>
            <Link href="/login" className="inline-block mt-2 px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition">
              {language === 'ar' ? 'تسجيل الدخول' : 'Login'}
            </Link>
          </div>
        )}

        {/* البحث والتصفية */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input
              type="text"
              placeholder={tRoadmap.search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-10 pl-4 py-2.5 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {["all", "basics", "networking", "security", "advanced", "specialized"].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm transition ${
                  filter === cat 
                    ? 'bg-primary/20 text-primary border border-primary/30' 
                    : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
                }`}
              >
                {cat === "all" ? tRoadmap.all : 
                 cat === "basics" ? tRoadmap.basics :
                 cat === "networking" ? tRoadmap.networking :
                 cat === "security" ? tRoadmap.security :
                 cat === "advanced" ? tRoadmap.advanced :
                 tRoadmap.specialized}
              </button>
            ))}
          </div>
        </div>

        {/* خريطة التعلم */}
        <div className="flex gap-2 mb-4">
          <button onClick={() => setViewMode("map")} className={`px-4 py-2 rounded-full text-sm ${viewMode === "map" ? "bg-primary text-white" : "bg-secondary text-muted-foreground"}`}>🧠 خريطة ذهنية</button>
          <button onClick={() => setViewMode("list")} className={`px-4 py-2 rounded-full text-sm ${viewMode === "list" ? "bg-primary text-white" : "bg-secondary text-muted-foreground"}`}>☰ قائمة</button>
        </div>
        {viewMode === "map" && (
          <RoadmapMindMap
            nodes={filteredNodes as any}
            isDone={(n: any) => nodeDone(n)}
            doneCount={(n: any) => nodeDoneCount(n)}
            total={(n: any) => nodeLessonIds(n).length}
            isDev={(n: any) => isNodeDev(n)}
            onLeaf={(n: any) => startNode(n)}
            onBranch={(n: any) => startNode(n)}
          />
        )}
        <div className={`space-y-4 ${viewMode === "map" ? "hidden" : ""}`}>
          {filteredNodes.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Map className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-lg">{tRoadmap.noResults}</p>
            </div>
          ) : (
            filteredNodes.map((node, index) => {
              const isCompleted = nodeDone(node);
              const isLocked = false;
              const Icon = node.icon;
              const isExpanded = expandedNodes.includes(node.id);
              const childCount = node.children?.length || 0;
              const completedChildren = node.children?.filter(nodeDone).length || 0;
              const isUnderDevelopment = isNodeDev(node);
              
              return (
                <div key={node.id} className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl overflow-hidden">
                  <div 
                    className={`p-5 cursor-pointer transition-all hover:bg-secondary/5 ${getCategoryColor(node.category)} border-l-4 ${isCompleted ? 'border-green-500' : isLocked ? 'border-gray-500' : isUnderDevelopment ? 'border-amber-500' : 'border-primary'}`}
                    onClick={() => toggleExpand(node.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary flex-shrink-0">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg font-bold text-foreground">{node.title}</h3>
                            {isUnderDevelopment && (
                              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                                <Construction className="w-3 h-3" /> {tRoadmap.underDevelopment}
                              </span>
                            )}
                            {isCompleted && (
                              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" /> {tRoadmap.completed}
                              </span>
                            )}
                            {isLocked && (
                              <span className="text-xs bg-gray-500/20 text-gray-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Lock className="w-3 h-3" /> {tRoadmap.locked}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{node.description}</p>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                            <span className={`px-2 py-0.5 rounded-full border ${getLevelColor(node.level)}`}>
                              {getLevelName(node.level)}
                            </span>
                            <span>{getCategoryName(node.category)}</span>
                            <span>⏱️ {node.duration}</span>
                            <span>📚 {nodeLessonIds(node).length || node.lessons} {tRoadmap.lessons}{nodeLessonIds(node).length > 0 && ` (${nodeDoneCount(node)}/${nodeLessonIds(node).length})`}</span>
                            <span>⭐ {node.points} {tRoadmap.points}</span>
                            {childCount > 0 && (
                              <span>📂 {completedChildren}/{childCount}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isUnderDevelopment && (
                          <span className="px-2 py-1 bg-amber-500/10 text-amber-400 rounded-lg text-xs flex items-center gap-1">
                            <Construction className="w-3 h-3" />
                            {language === 'ar' ? 'قريباً' : 'Soon'}
                          </span>
                        )}
                        {!isLocked && !isCompleted && !isUnderDevelopment && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); startNode(node); }}
                            className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs hover:bg-primary/90 transition flex items-center gap-1"
                          >
                            <Play className="w-3 h-3" />
                            {tRoadmap.start}
                          </button>
                        )}
                        {isCompleted && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); startNode(node); }}
                            className="px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg text-xs hover:bg-green-500/30 transition flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            {language === 'ar' ? 'مراجعة' : 'Review'}
                          </button>
                        )}
                        {childCount > 0 && (
                          <button className="p-1.5 hover:bg-secondary/20 rounded-lg transition">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* الأطفال */}
                  {isExpanded && node.children && node.children.length > 0 && (
                    <div className="border-t border-border/50 p-4 space-y-3 bg-secondary/5">
                      {node.children.map((child) => {
                        const isChildCompleted = nodeDone(child);
                        const ChildIcon = child.icon;
                        const isChildUnderDevelopment = isNodeDev(child);
                        return (
                          <div 
                            key={child.id}
                            className={`flex items-center gap-3 p-3 rounded-xl border ${isChildCompleted ? 'border-green-500/30 bg-green-500/5' : isChildUnderDevelopment ? 'border-amber-500/30 bg-amber-500/5' : 'border-border/50 hover:border-primary/30'} transition cursor-pointer`}
                            onClick={() => {
                              setSelectedNode(child);
                              setShowNodeDetails(true);
                            }}
                          >
                            <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary flex-shrink-0">
                              <ChildIcon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-sm">{child.title}</span>
                                {isChildUnderDevelopment && (
                                  <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                                    <Construction className="w-2.5 h-2.5" /> {language === 'ar' ? 'تطوير' : 'Dev'}
                                  </span>
                                )}
                                {isChildCompleted && (
                                  <CheckCircle className="w-3 h-3 text-green-400" />
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">{child.description}</p>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground flex-shrink-0">
                              <span>⏱️ {child.duration}</span>
                              <span>⭐ {child.points}</span>
                              {!isChildCompleted && !isChildUnderDevelopment && (
                                <button 
                                  onClick={(e) => { e.stopPropagation(); startNode(child); }}
                                  className="px-2 py-1 bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition"
                                >
                                  <Play className="w-3 h-3" />
                                </button>
                              )}
                              {isChildUnderDevelopment && (
                                <span className="text-[10px] text-amber-400">🚧</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* نافذة تفاصيل الدورة */}
      {showNodeDetails && selectedNode && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-primary" />
                {tRoadmap.details}
              </h2>
              <button
                onClick={() => { setShowNodeDetails(false); setSelectedNode(null); }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                  {selectedNode.icon && <selectedNode.icon className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-bold">{selectedNode.title}</h3>
                    {isNodeDev(selectedNode) && (
                      <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                        <Construction className="w-3 h-3" /> {tRoadmap.underDevelopment}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{selectedNode.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tRoadmap.level}</p>
                  <p className="font-bold">{getLevelName(selectedNode.level)}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tRoadmap.duration}</p>
                  <p className="font-bold">{selectedNode.duration}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tRoadmap.lessonsCount}</p>
                  <p className="font-bold">{nodeLessonIds(selectedNode).length || selectedNode.lessons} {tRoadmap.lessons}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tRoadmap.points}</p>
                  <p className="font-bold text-amber-400">+{selectedNode.points}</p>
                </div>
              </div>

              {selectedNode.prerequisites && selectedNode.prerequisites.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">{tRoadmap.prerequisites}</p>
                  <div className="flex gap-2 flex-wrap">
                    {selectedNode.prerequisites.map((pre) => (
                      <span key={pre} className="text-xs bg-secondary/20 px-2 py-1 rounded-full">
                        {roadmapData.find(n => n.id === pre)?.title || pre}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {isNodeDev(selectedNode) && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center">
                  <Construction className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <p className="text-sm text-amber-400 font-medium">{tRoadmap.underDevelopment}</p>
                  <p className="text-xs text-amber-400/70 mt-1">{language === 'ar' ? 'سيتم إطلاق هذه الدورة قريباً' : 'This course will be launched soon'}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => { setShowNodeDetails(false); setSelectedNode(null); }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {language === 'ar' ? 'إغلاق' : 'Close'}
                </button>
                {!isNodeDev(selectedNode) ? (
                  <button
                    onClick={() => startNode(selectedNode)}
                    className="flex-1 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    {tRoadmap.start}
                  </button>
                ) : (
                  <button
                    disabled
                    className="flex-1 py-2 bg-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center gap-2 cursor-not-allowed opacity-60"
                  >
                    <Construction className="w-4 h-4" />
                    {language === 'ar' ? 'قيد التطوير' : 'In Development'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* نافذة الدرس */}
      {lessonView && (() => {
        const list = LESSONS[lessonView.nodeId] || [];
        const lesson = list[lessonView.index];
        if (!lesson) return null;
        const done = doneSetNow.has(lesson.id);
        const answered = picked !== null;
        const correct = picked === lesson.quiz.answer;
        const close = () => { setLessonView(null); setPicked(null); };
        const go = (i: number) => { setPicked(null); setLessonView({ nodeId: lessonView.nodeId, index: i }); };
        return (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={close}>
            <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-start mb-1">
                <p className="text-xs text-muted-foreground">درس {lessonView.index + 1} من {list.length} · {lesson.minutes} دقائق</p>
                <button onClick={close} className="text-muted-foreground hover:text-white transition"><X className="w-5 h-5" /></button>
              </div>
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                {lesson.title}
                {done && <CheckCircle className="w-5 h-5 text-green-400" />}
              </h2>
              <div className="space-y-3 text-sm leading-7 text-foreground/90">
                {lesson.body.map((para, i) => <p key={i}>{para}</p>)}
              </div>
              {PRACTICE[lesson.id] && (() => {
                const pr = PRACTICE[lesson.id]; const ok = practiceDone.includes(lesson.id);
                const toggleP = () => {
                  if (!user) return;
                  const next = ok ? practiceDone.filter((x) => x !== lesson.id) : [...practiceDone, lesson.id];
                  setPracticeDone(next);
                  try { localStorage.setItem(`roadmap_practice_${user.id}`, JSON.stringify(next)); } catch { /* storage unavailable */ }
                };
                return (
                  <div className="mt-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30">
                    <p className="font-bold mb-2 text-sm text-amber-400">🛠️ نشاط عملي: {pr.title}</p>
                    <ol className="list-decimal pr-5 space-y-1 text-sm">{pr.steps.map((st, i) => <li key={i}>{st}</li>)}</ol>
                    <p className="text-xs text-muted-foreground mt-2">الناتج المطلوب: {pr.proof}</p>
                    <label className="flex items-center gap-2 mt-3 text-sm cursor-pointer">
                      <input type="checkbox" checked={ok} onChange={toggleP} disabled={!user} /> نفّذت النشاط
                    </label>
                  </div>
                );
              })()}
              <div className="mt-6 p-4 rounded-xl bg-secondary/10 border border-border/50">
                <p className="font-bold mb-3 text-sm">اختبر نفسك: {lesson.quiz.q}</p>
                <div className="space-y-2">
                  {lesson.quiz.options.map((opt, i) => {
                    const isRight = i === lesson.quiz.answer;
                    const cls = answered
                      ? isRight ? 'border-green-500 bg-green-500/10' : picked === i ? 'border-red-500 bg-red-500/10' : 'border-border/50 opacity-60'
                      : 'border-border/50 hover:border-primary/50';
                    return (
                      <button key={i} disabled={answered && correct} onClick={() => setPicked(i)}
                        className={`w-full text-right px-3 py-2 rounded-lg border text-sm transition ${cls}`}>{opt}</button>
                    );
                  })}
                </div>
                {answered && <p className={`text-xs mt-3 ${correct ? 'text-green-400' : 'text-red-400'}`}>{correct ? 'إجابة صحيحة. ' : 'إجابة خاطئة، جرّب مرة أخرى. '}{lesson.quiz.why}</p>}
              </div>
              <div className="flex gap-3 pt-5">
                <button disabled={lessonView.index === 0} onClick={() => go(lessonView.index - 1)}
                  className="px-4 py-2 bg-secondary/20 rounded-xl text-sm disabled:opacity-40">السابق</button>
                {!done ? (
                  <button disabled={!correct} onClick={() => completeLesson(lessonView.nodeId, lesson.id)}
                    className="flex-1 py-2 bg-primary text-white rounded-xl text-sm disabled:opacity-40">
                    أكملت الدرس (+{LESSON_POINTS} نقاط)
                  </button>
                ) : (
                  <button disabled={lessonView.index >= list.length - 1} onClick={() => go(lessonView.index + 1)}
                    className="flex-1 py-2 bg-green-500/20 text-green-400 rounded-xl text-sm disabled:opacity-40">
                    {lessonView.index >= list.length - 1 ? 'اكتملت هذه الوحدة' : 'الدرس التالي'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* أنماط CSS */}
      <style>{`
        @keyframes gradient-xy {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-xy {
          background-size: 400% 400%;
          animation: gradient-xy 15s ease infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.3; }
          50% { transform: translateY(-30px) scale(1.5); opacity: 0.8; }
        }
        .animate-float {
          animation: float linear infinite;
        }
      `}</style>
    </div>
  );
}