import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { 
  ArrowLeft, 
  Rocket, 
  CheckCircle, 
  Clock, 
  Lock, 
  BookOpen, 
  Wrench, 
  Award, 
  Target, 
  Shield, 
  Code, 
  Database, 
  Globe, 
  Zap, 
  Users,
  Trophy,
  Star,
  Flame,
  Medal,
  Crown,
  Sparkles,
  Brain,
  Swords,
  Shield as ShieldIcon,
  Flag,
  Layers,
  TrendingUp,
  BarChart3,
  Calendar,
  UserCheck,
  BookMarked,
  GraduationCap,
  Activity,
  AlertTriangle,
  Play,
  ChevronRight,
  FileText,
  ExternalLink,
  Check,
  Send,
  HelpCircle,
  Lightbulb,
  X,
  Search,
  Filter,
  Terminal as TerminalIcon,
  Monitor,
  Server,
  Wifi,
  Key,
  User,
  Lock as LockIcon,
  Eye,
  EyeOff,
  Code2,
  Bug,
  Crosshair,
  Skull,
  Ghost,
  Cpu,
  Book,
  FolderOpen,
  Binary,
  Network,
  Laptop,
  Cloud,
  HardDrive,
  Database as DatabaseIcon,
  Code as CodeIcon,
  Boxes,
  GitBranch,
  Globe2,
  Server as ServerIcon,
  ShieldCheck,
  LockKeyhole,
  UserCog,
  Binary as BinaryIcon,
  Computer,
  ListTree,
  Grid3x3,
  LayoutGrid,
  ChevronDown,
  Gift,
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  Package
} from "lucide-react";

interface Module {
  id: string;
  title: string;
  icon: React.ReactNode;
  description: string;
  status: "locked" | "in-progress" | "completed";
  progress: number;
  lessons: Lesson[];
  hasMysteryChest?: boolean;
}

interface Lesson {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  completed: boolean;
  duration?: string;
  difficulty?: "easy" | "medium" | "hard";
  hasLab?: boolean;
  isMysteryChest?: boolean;
}

export default function RoadmapPage() {
  const { user, addPoints } = useAuth();
  const [modules, setModules] = useState<Module[]>([]);
  const [totalProgress, setTotalProgress] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [completedModules, setCompletedModules] = useState(0);
  const [expandedModules, setExpandedModules] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [studyHours, setStudyHours] = useState(4);
  const [studyDays, setStudyDays] = useState<string[]>(["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"]);
  const [scheduleMessage, setScheduleMessage] = useState("");
  const [showScheduler, setShowScheduler] = useState(false);

  useEffect(() => {
    loadProgress();
    initializeModules();
  }, []);

  const initializeModules = () => {
    const modulesData: Module[] = [
      {
        id: "module-1",
        title: "مقدمة في الأمن السيبراني",
        icon: <Shield className="w-6 h-6" />,
        description: "تعلم أساسيات الأمن السيبراني وفهم التهديدات والدفاعات الأساسية",
        status: "in-progress",
        progress: 1,
        hasMysteryChest: true,
        lessons: [
          {
            id: "1-1",
            title: "مقدمة في الأمن الهجومي",
            description: "تعلم أساسيات الأمن الهجومي وكيفية محاكاة هجمات القراصنة",
            icon: <Swords className="w-4 h-4" />,
            completed: false,
            duration: "10 دقائق",
            difficulty: "easy",
            hasLab: true
          },
          {
            id: "1-2",
            title: "مقدمة في الأمن الدفاعي",
            description: "فهم أساسيات الدفاع السيبراني وحماية الأنظمة من الهجمات",
            icon: <ShieldCheck className="w-4 h-4" />,
            completed: false,
            duration: "10 دقائق",
            difficulty: "easy"
          },
          {
            id: "1-3",
            title: "المسارات الوظيفية في الأمن السيبراني",
            description: "استكشاف المسارات الوظيفية المختلفة في مجال الأمن السيبراني",
            icon: <Users className="w-4 h-4" />,
            completed: false,
            duration: "10 دقائق",
            difficulty: "easy"
          },
          {
            id: "1-4",
            title: "صندوق الأسرار",
            description: "اكتشف المفاجأة! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: "5 دقائق",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-2",
        title: "أساسيات الحاسوب",
        icon: <Computer className="w-6 h-6" />,
        description: "فهم مكونات الحاسوب وأنواعه وأساسيات العميل والخادم",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "2-1",
            title: "مكونات نظام الحاسوب",
            description: "تعرف على المكونات المادية والبرمجية للحاسوب",
            icon: <HardDrive className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "easy"
          },
          {
            id: "2-2",
            title: "أنواع الحواسيب",
            description: "تعرف على أنواع الحواسيب المختلفة واستخداماتها",
            icon: <Laptop className="w-4 h-4" />,
            completed: false,
            duration: "10 دقائق",
            difficulty: "easy"
          },
          {
            id: "2-3",
            title: "أساسيات العميل والخادم",
            description: "فهم نموذج العميل والخادم في الشبكات",
            icon: <ServerIcon className="w-4 h-4" />,
            completed: false,
            duration: "12 دقيقة",
            difficulty: "medium"
          },
          {
            id: "2-4",
            title: "أساسيات المحاكاة الافتراضية",
            description: "فهم مفهوم المحاكاة الافتراضية واستخداماتها",
            icon: <Boxes className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "2-5",
            title: "أساسيات الحوسبة السحابية",
            description: "تعلم أساسيات الحوسبة السحابية وأنواعها",
            icon: <Cloud className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "2-6",
            title: "صندوق الأسرار",
            description: "اكتشف المفاجأة! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: "5 دقائق",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-3",
        title: "أساسيات أنظمة التشغيل",
        icon: <Monitor className="w-6 h-6" />,
        description: "تعلم أساسيات أنظمة التشغيل Windows و Linux",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "3-1",
            title: "مقدمة في أنظمة التشغيل",
            description: "فهم ما هو نظام التشغيل وأنواعه",
            icon: <Monitor className="w-4 h-4" />,
            completed: false,
            duration: "10 دقائق",
            difficulty: "easy"
          },
          {
            id: "3-2",
            title: "أساسيات Windows",
            description: "تعلم أساسيات نظام Windows",
            icon: <Monitor className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "easy"
          },
          {
            id: "3-3",
            title: "أساسيات Linux CLI",
            description: "تعلم أوامر Linux الأساسية",
            icon: <TerminalIcon className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "medium"
          },
          {
            id: "3-4",
            title: "أساسيات Windows CLI",
            description: "تعلم أوامر Windows الأساسية",
            icon: <TerminalIcon className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "3-5",
            title: "أمن أنظمة التشغيل",
            description: "فهم أساسيات أمن أنظمة التشغيل",
            icon: <ShieldCheck className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "hard"
          },
          {
            id: "3-6",
            title: "صندوق الأسرار",
            description: "اكتشف المفاجأة! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: "5 دقائق",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-4",
        title: "أساسيات البرمجيات",
        icon: <CodeIcon className="w-6 h-6" />,
        description: "تعلم أساسيات البرمجة وقواعد البيانات",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "4-1",
            title: "تمثيل البيانات",
            description: "فهم كيف يتم تمثيل البيانات في الحاسوب",
            icon: <BinaryIcon className="w-4 h-4" />,
            completed: false,
            duration: "10 دقائق",
            difficulty: "easy"
          },
          {
            id: "4-2",
            title: "تشفير البيانات",
            description: "تعلم أساسيات تشفير البيانات",
            icon: <LockKeyhole className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "4-3",
            title: "مقدمة في Python",
            description: "تعلم أساسيات لغة Python",
            icon: <Code2 className="w-4 h-4" />,
            completed: false,
            duration: "25 دقيقة",
            difficulty: "medium"
          },
          {
            id: "4-4",
            title: "مقدمة في JavaScript",
            description: "تعلم أساسيات لغة JavaScript",
            icon: <Code2 className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "medium"
          },
          {
            id: "4-5",
            title: "أساسيات SQL",
            description: "تعلم أساسيات قواعد البيانات SQL",
            icon: <DatabaseIcon className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "hard"
          },
          {
            id: "4-6",
            title: "صندوق الأسرار",
            description: "اكتشف المفاجأة! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: "5 دقائق",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-5",
        title: "أساسيات الشبكات",
        icon: <Network className="w-6 h-6" />,
        description: "فهم أساسيات الشبكات وكيفية عملها",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "5-1",
            title: "ما هي الشبكات؟",
            description: "فهم مفهوم الشبكات وأهميتها",
            icon: <Globe2 className="w-4 h-4" />,
            completed: false,
            duration: "10 دقائق",
            difficulty: "easy"
          },
          {
            id: "5-2",
            title: "مقدمة في الشبكات المحلية",
            description: "تعلم أساسيات الشبكات المحلية (LAN)",
            icon: <Wifi className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "5-3",
            title: "نموذج OSI",
            description: "فهم نموذج OSI المكون من 7 طبقات",
            icon: <Layers className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "hard"
          },
          {
            id: "5-4",
            title: "الحزم والإطارات",
            description: "فهم كيفية انتقال البيانات عبر الشبكة",
            icon: <Package className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "5-5",
            title: "توسيع شبكتك",
            description: "تعلم كيفية توسيع الشبكات",
            icon: <GitBranch className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "5-6",
            title: "صندوق الأسرار",
            description: "اكتشف المفاجأة! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: "5 دقائق",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-6",
        title: "كيف يعمل الويب",
        icon: <Globe className="w-6 h-6" />,
        description: "فهم كيفية عمل مواقع الويب والبروتوكولات المستخدمة",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "6-1",
            title: "DNS بالتفصيل",
            description: "فهم نظام أسماء النطاقات وكيفية عمله",
            icon: <Globe2 className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "6-2",
            title: "HTTP بالتفصيل",
            description: "فهم بروتوكول HTTP وكيفية عمله",
            icon: <Globe className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "hard"
          },
          {
            id: "6-3",
            title: "كيف تعمل المواقع",
            description: "فهم كيفية عمل المواقع من الخلف",
            icon: <Monitor className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "hard"
          },
          {
            id: "6-4",
            title: "تجميع كل شيء",
            description: "فهم الصورة الكاملة للويب",
            icon: <Layers className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "hard"
          },
          {
            id: "6-5",
            title: "صندوق الأسرار",
            description: "اكتشف المفاجأة! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: "5 دقائق",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-7",
        title: "الهجمات والدفاعات",
        icon: <Shield className="w-6 h-6" />,
        description: "فهم أنواع الهجمات وطرق الدفاع عنها",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "7-1",
            title: "ثلاثية CIA",
            description: "فهم مبادئ السرية والتكامل والتوفر",
            icon: <ShieldCheck className="w-4 h-4" />,
            completed: false,
            duration: "15 دقيقة",
            difficulty: "medium"
          },
          {
            id: "7-2",
            title: "مفاهيم التشفير",
            description: "تعلم أساسيات التشفير وأنواعه",
            icon: <LockKeyhole className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "hard"
          },
          {
            id: "7-3",
            title: "كيف تصبح هاكر",
            description: "تعلم المهارات اللازمة لتصبح هاكر أخلاقي",
            icon: <Skull className="w-4 h-4" />,
            completed: false,
            duration: "25 دقيقة",
            difficulty: "hard"
          },
          {
            id: "7-4",
            title: "كيف تصبح مدافع",
            description: "تعلم المهارات اللازمة لتصبح مدافع سيبراني",
            icon: <ShieldIcon className="w-4 h-4" />,
            completed: false,
            duration: "20 دقيقة",
            difficulty: "hard"
          },
          {
            id: "7-5",
            title: "صندوق الأسرار",
            description: "اكتشف المفاجأة! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: "5 دقائق",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      }
    ];

    const savedProgress = localStorage.getItem('roadmap_progress_v3');
    if (savedProgress) {
      const parsed = JSON.parse(savedProgress);
      modulesData.forEach(module => {
        const savedModule = parsed[module.id];
        if (savedModule) {
          module.status = savedModule.status;
          module.progress = savedModule.progress;
          module.lessons.forEach(lesson => {
            const savedLesson = savedModule.lessons?.find((l: any) => l.id === lesson.id);
            if (savedLesson) {
              lesson.completed = savedLesson.completed;
            }
          });
        }
      });
    }

    setModules(modulesData);
    updateStats(modulesData);
  };

  const updateStats = (data: Module[]) => {
    let progress = 0;
    let points = 0;
    let completed = 0;

    data.forEach(module => {
      progress += module.progress;
      if (module.status === 'completed') completed++;
      module.lessons.forEach(lesson => {
        if (lesson.completed) points += 25;
      });
    });

    const avgProgress = data.length > 0 ? Math.round(progress / data.length) : 0;
    setTotalProgress(avgProgress);
    setTotalPoints(points);
    setCompletedModules(completed);
  };

  const loadProgress = () => {};

  const completeLesson = (moduleId: string, lessonId: string) => {
    if (!user) return;

    const updatedModules = modules.map(module => {
      if (module.id === moduleId) {
        const updatedLessons = module.lessons.map(lesson => {
          if (lesson.id === lessonId && !lesson.completed) {
            if (addPoints) {
              addPoints(25);
            }
            return { ...lesson, completed: true };
          }
          return lesson;
        });

        const completedLessons = updatedLessons.filter(l => l.completed).length;
        const totalLessons = updatedLessons.length;
        const newProgress = Math.round((completedLessons / totalLessons) * 100);

        let newStatus: "locked" | "in-progress" | "completed" = "in-progress";
        if (newProgress === 100) {
          newStatus = "completed";
          if (addPoints) {
            addPoints(100);
          }
          alert(`🎉 مبارك! أكملت ${module.title}! حصلت على 100 نقطة إضافية!`);
        }

        return { ...module, lessons: updatedLessons, progress: newProgress, status: newStatus };
      }
      return module;
    });

    const currentModuleIndex = updatedModules.findIndex(m => m.id === moduleId);
    if (currentModuleIndex !== -1 && updatedModules[currentModuleIndex].status === 'completed') {
      const nextModuleIndex = currentModuleIndex + 1;
      if (nextModuleIndex < updatedModules.length) {
        updatedModules[nextModuleIndex].status = 'in-progress';
      }
    }

    setModules(updatedModules);
    updateStats(updatedModules);
    
    const progressData: any = {};
    updatedModules.forEach(module => {
      progressData[module.id] = {
        status: module.status,
        progress: module.progress,
        lessons: module.lessons.map(l => ({ id: l.id, completed: l.completed }))
      };
    });
    localStorage.setItem('roadmap_progress_v3', JSON.stringify(progressData));
  };

  // حساب الجدول الدراسي
  const calculateSchedule = () => {
    const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
    const completedLessons = modules.reduce((acc, m) => acc + m.lessons.filter(l => l.completed).length, 0);
    const remainingLessons = totalLessons - completedLessons;
    
    const avgMinutesPerLesson = 15;
    const totalMinutesNeeded = remainingLessons * avgMinutesPerLesson;
    const minutesPerDay = (studyHours * 60) / studyDays.length;
    const daysNeeded = Math.ceil(totalMinutesNeeded / (studyHours * 60 / 7));
    
    const today = new Date();
    const completionDate = new Date(today);
    completionDate.setDate(completionDate.getDate() + daysNeeded);
    
    const formattedDate = completionDate.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    return {
      daysNeeded,
      completionDate: formattedDate,
      remainingLessons,
      minutesPerDay: Math.round(minutesPerDay),
      totalMinutesNeeded
    };
  };

  const schedule = calculateSchedule();

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => 
      prev.includes(moduleId) 
        ? prev.filter(id => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const toggleDay = (day: string) => {
    setStudyDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day]
    );
  };

  const daysOfWeek = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

  const getStatusBadge = (status: string) => {
    const badges = {
      locked: "bg-gray-500/20 text-gray-400",
      "in-progress": "bg-yellow-500/20 text-yellow-400",
      completed: "bg-green-500/20 text-green-400"
    };
    return badges[status as keyof typeof badges] || badges.locked;
  };

  const getDifficultyColor = (difficulty?: string) => {
    const colors = {
      easy: "bg-green-500/20 text-green-400",
      medium: "bg-yellow-500/20 text-yellow-400",
      hard: "bg-red-500/20 text-red-400"
    };
    return colors[difficulty as keyof typeof colors] || colors.easy;
  };

  const filteredModules = modules.filter(m => 
    m.title.includes(searchQuery) || 
    m.description.includes(searchQuery)
  );

  const nextRoom = () => {
    for (const module of modules) {
      if (module.status === 'in-progress') {
        const next = module.lessons.find(l => !l.completed);
        if (next) return next;
      }
    }
    return null;
  };

  const nextRoomData = nextRoom();

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* رأس الصفحة */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-muted-foreground hover:text-white transition">
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Shield className="w-8 h-8 text-primary" />
              Pre Security
            </h1>
            <p className="text-muted-foreground text-sm">
              بناء الأساس الصلب للمعرفة السيبرانية خطوة بخطوة قبل الانتقال للمواضيع المتقدمة
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-lg text-sm hover:bg-secondary/30 transition flex items-center gap-2">
            <Eye className="w-4 h-4" />
            Classic view
          </button>
        </div>
      </div>

      {/* معلومات المسار */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-8">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <button className="text-sm text-primary hover:underline">Show learning path details</button>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/20 rounded-lg">
                <Rocket className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold">Next room: {nextRoomData?.title || "Completed!"}</p>
                <p className="text-sm text-muted-foreground">Next room thumbnail.</p>
              </div>
              <button className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition">
                Resume Learning
              </button>
            </div>
          </div>
          <div className="border-r border-border hidden md:block"></div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span className="font-bold">Earn your certificate of completion</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Complete this learning path to earn a certificate of completion and prove your skills.
            </p>
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{totalProgress}% complete</span>
                <div className="w-24 h-1.5 bg-secondary/30 rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${totalProgress}%` }} />
                </div>
              </div>
              <button className="text-sm text-primary hover:underline">Resume learning</button>
            </div>
          </div>
        </div>
      </div>

      {/* الإنجازات والجدول الدراسي */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-500/20 rounded-lg">
              <Trophy className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Next Achievement</p>
              <p className="font-bold">0/3</p>
              <p className="text-sm text-amber-400">Networking Nerd</p>
              <p className="text-xs text-muted-foreground">Completing the 'Network Fundamentals' module</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <CalendarIcon className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">📅 الجدول الدراسي</p>
              <p className="text-sm">أخبرنا كم ساعة في الأسبوع تستطيع الدراسة</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <input
                  type="number"
                  value={studyHours}
                  onChange={(e) => setStudyHours(parseInt(e.target.value) || 4)}
                  className="w-16 px-2 py-1 bg-background border border-border rounded-lg text-white text-center"
                  min={1}
                  max={40}
                />
                <span className="text-sm text-muted-foreground">ساعة/أسبوع</span>
                <button 
                  onClick={() => setShowScheduler(!showScheduler)}
                  className="px-3 py-1 text-sm text-primary hover:underline"
                >
                  {showScheduler ? "إخفاء الجدول" : "تخصيص الأيام"}
                </button>
              </div>
              
              {showScheduler && (
                <div className="mt-3 p-3 bg-secondary/10 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-2">اختر أيام الدراسة:</p>
                  <div className="flex flex-wrap gap-1">
                    {daysOfWeek.map((day) => (
                      <button
                        key={day}
                        onClick={() => toggleDay(day)}
                        className={`px-2 py-1 text-xs rounded transition ${
                          studyDays.includes(day)
                            ? 'bg-primary/30 text-primary border border-primary/50'
                            : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">المدة المتبقية:</span>
                    <p className="font-bold text-green-400">{schedule.daysNeeded} يوم</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">الانتهاء بحلول:</span>
                    <p className="font-bold text-green-400">{schedule.completionDate}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">الدروس المتبقية:</span>
                    <p className="font-bold text-yellow-400">{schedule.remainingLessons}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">دقيقة/يوم:</span>
                    <p className="font-bold text-blue-400">{schedule.minutesPerDay} د</p>
                  </div>
                </div>
              </div>
              <button className="mt-2 px-4 py-1.5 bg-primary/20 text-primary rounded-lg text-sm hover:bg-primary/30 transition w-full">
                جدولة هذا المسار
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* قائمة الموديولات */}
      <div className="space-y-4">
        {filteredModules.map((module) => {
          const isExpanded = expandedModules.includes(module.id);
          const isLocked = module.status === 'locked';
          const isCompleted = module.status === 'completed';
          const isInProgress = module.status === 'in-progress';

          return (
            <div 
              key={module.id}
              className={`bg-card border border-border rounded-2xl overflow-hidden ${
                isLocked ? 'opacity-60' : ''
              }`}
            >
              {/* رأس الموديول */}
              <div 
                className={`p-4 cursor-pointer hover:bg-secondary/10 transition ${
                  isCompleted ? 'border-b border-green-500/30' : ''
                }`}
                onClick={() => toggleModule(module.id)}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${
                    isCompleted ? 'bg-green-500/20 text-green-400' :
                    isInProgress ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-gray-500/20 text-gray-400'
                  }`}>
                    {module.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold">{module.title}</h2>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadge(module.status)}`}>
                        {isCompleted ? '✅ مكتمل' : isInProgress ? '⏳ قيد التقدم' : '🔒 مغلق'}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{module.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">التقدم</span>
                        <span className="text-sm font-bold">{module.progress}%</span>
                      </div>
                      <div className="w-24 h-1.5 bg-background/30 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-1000 ${
                            isCompleted ? 'bg-green-500' :
                            isInProgress ? 'bg-yellow-500' :
                            'bg-gray-500'
                          }`}
                          style={{ width: `${module.progress}%` }}
                        />
                      </div>
                    </div>
                    <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${
                      isExpanded ? 'rotate-180' : ''
                    }`} />
                  </div>
                </div>
              </div>

              {/* محتوى الموديول */}
              {isExpanded && (
                <div className="p-4 pt-0 border-t border-border">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-4">
                    {module.lessons.map((lesson) => (
                      <div 
                        key={lesson.id}
                        className={`flex items-center gap-2 p-3 rounded-lg transition ${
                          lesson.completed 
                            ? 'bg-green-500/10 border border-green-500/30'
                            : isLocked 
                              ? 'bg-gray-500/10 text-gray-400 cursor-not-allowed'
                              : 'bg-secondary/10 hover:bg-secondary/20 cursor-pointer'
                        }`}
                        onClick={() => {
                          if (!isLocked && !lesson.completed && user) {
                            if (lesson.isMysteryChest) {
                              alert('🎁 صندوق الأسرار! ستجد مفاجأة عند إكمال جميع المهام في هذا الموديول!');
                              return;
                            }
                            if (confirm(`❓ هل تريد إكمال "${lesson.title}"؟ ستحصل على 25 نقطة`)) {
                              completeLesson(module.id, lesson.id);
                            }
                          }
                        }}
                      >
                        <span className={lesson.completed ? 'text-green-400' : 'text-muted-foreground'}>
                          {lesson.icon}
                        </span>
                        <span className="text-sm flex-1">{lesson.title}</span>
                        {lesson.duration && (
                          <span className="text-[10px] text-muted-foreground">{lesson.duration}</span>
                        )}
                        {lesson.difficulty && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${getDifficultyColor(lesson.difficulty)}`}>
                            {lesson.difficulty === 'easy' && 'سهل'}
                            {lesson.difficulty === 'medium' && 'متوسط'}
                            {lesson.difficulty === 'hard' && 'صعب'}
                          </span>
                        )}
                        {lesson.hasLab && (
                          <span className="text-[10px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded">
                            🧪 مختبر
                          </span>
                        )}
                        {lesson.isMysteryChest && (
                          <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded">
                            🎁
                          </span>
                        )}
                        {lesson.completed && <CheckCircle className="w-4 h-4 text-green-400" />}
                        {isLocked && <Lock className="w-4 h-4 text-gray-500" />}
                        <span className="text-[10px] text-muted-foreground">+25ن</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* مسارات تعليمية مقترحة */}
      <div className="mt-8">
        <h3 className="text-xl font-bold mb-4">Try these learning paths...</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4 hover:border-primary/30 transition">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-primary" />
              <span className="font-bold">Cyber Security 101</span>
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">easy</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Learn everything you need to embark on a career path in offensive or defensive cyber security.
            </p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 hover:border-primary/30 transition">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-primary" />
              <span className="font-bold">SOC Level 1</span>
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">easy</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Learn the skills needed to jumpstart your career as a SOC Level 1 Analyst or Security Analyst.
            </p>
            <ul className="text-xs text-muted-foreground mt-2 space-y-1">
              <li>• Learn SOC tools and operations</li>
              <li>• Explore network and web attacks</li>
              <li>• Monitor endpoints for threats</li>
              <li>• Utilise SIEM to handle incidents</li>
            </ul>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 hover:border-primary/30 transition md:col-span-2">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-primary" />
              <span className="font-bold">SOC Level 2</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Learn all the skills needed to take you to the next level in your SOC Analyst career.
            </p>
            <ul className="text-xs text-muted-foreground mt-2 flex flex-wrap gap-3">
              <li>• Security operations</li>
              <li>• Introductory incident response</li>
              <li>• Malware analysis</li>
              <li>• Threat hunting and threat emulation</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}