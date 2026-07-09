import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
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
  Calendar as CalendarIcon,
  UserCheck,
  BookMarked,
  GraduationCap,
  Activity,
  AlertTriangle,
  Sun,
  Moon,
  Laptop,
  ChevronDown,
  Play,
  FileText,
  ExternalLink,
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
  Laptop as LaptopIcon,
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
  Gift,
  Package,
  Badge,
  ChevronDown as ChevronDownIcon
} from "lucide-react";

interface Module {
  id: string;
  title: string;
  titleEn: string;
  icon: React.ReactNode;
  description: string;
  descriptionEn: string;
  status: "locked" | "in-progress" | "completed";
  progress: number;
  lessons: Lesson[];
  hasMysteryChest?: boolean;
}

interface Lesson {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  icon: React.ReactNode;
  completed: boolean;
  duration?: string;
  durationEn?: string;
  difficulty?: "easy" | "medium" | "hard";
  hasLab?: boolean;
  isMysteryChest?: boolean;
}

export default function RoadmapPage() {
  const { user, addPoints } = useAuth();
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('roadmap_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [modules, setModules] = useState<Module[]>([]);
  const [totalProgress, setTotalProgress] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [completedModules, setCompletedModules] = useState(0);
  const [expandedModules, setExpandedModules] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [studyHours, setStudyHours] = useState(4);
  const [showScheduler, setShowScheduler] = useState(false);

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

  useEffect(() => {
    loadProgress();
    initializeModules();
  }, [language]);

  const initializeModules = () => {
    const modulesData: Module[] = [
      {
        id: "module-1",
        title: language === 'ar' ? "مقدمة في الأمن السيبراني" : "Introduction to Cyber Security",
        titleEn: "Introduction to Cyber Security",
        icon: <Shield className="w-6 h-6" />,
        description: language === 'ar' ? "تعلم أساسيات الأمن السيبراني وفهم التهديدات والدفاعات الأساسية" : "Learn the basics of cybersecurity and understand threats and defenses",
        descriptionEn: "Learn the basics of cybersecurity and understand threats and defenses",
        status: "in-progress",
        progress: 1,
        hasMysteryChest: true,
        lessons: [
          {
            id: "1-1",
            title: language === 'ar' ? "مقدمة في الأمن الهجومي" : "Offensive Security Intro",
            titleEn: "Offensive Security Intro",
            description: language === 'ar' ? "تعلم أساسيات الأمن الهجومي وكيفية محاكاة هجمات القراصنة" : "Learn the basics of offensive security and how to simulate hacker attacks",
            descriptionEn: "Learn the basics of offensive security and how to simulate hacker attacks",
            icon: <Swords className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "10 دقائق" : "10 min",
            durationEn: "10 min",
            difficulty: "easy",
            hasLab: true
          },
          {
            id: "1-2",
            title: language === 'ar' ? "مقدمة في الأمن الدفاعي" : "Defensive Security Intro",
            titleEn: "Defensive Security Intro",
            description: language === 'ar' ? "فهم أساسيات الدفاع السيبراني وحماية الأنظمة من الهجمات" : "Understand the basics of cyber defense and protecting systems from attacks",
            descriptionEn: "Understand the basics of cyber defense and protecting systems from attacks",
            icon: <ShieldCheck className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "10 دقائق" : "10 min",
            durationEn: "10 min",
            difficulty: "easy"
          },
          {
            id: "1-3",
            title: language === 'ar' ? "المسارات الوظيفية في الأمن السيبراني" : "Careers in Cyber",
            titleEn: "Careers in Cyber",
            description: language === 'ar' ? "استكشاف المسارات الوظيفية المختلفة في مجال الأمن السيبراني" : "Explore different career paths in cybersecurity",
            descriptionEn: "Explore different career paths in cybersecurity",
            icon: <Users className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "10 دقائق" : "10 min",
            durationEn: "10 min",
            difficulty: "easy"
          },
          {
            id: "1-4",
            title: language === 'ar' ? "صندوق الأسرار" : "Mystery Chest",
            titleEn: "Mystery Chest",
            description: language === 'ar' ? "اكتشف المفاجأة! 🎁" : "Discover the surprise! 🎁",
            descriptionEn: "Discover the surprise! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "5 دقائق" : "5 min",
            durationEn: "5 min",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-2",
        title: language === 'ar' ? "أساسيات الحاسوب" : "Computer Fundamentals",
        titleEn: "Computer Fundamentals",
        icon: <Computer className="w-6 h-6" />,
        description: language === 'ar' ? "فهم مكونات الحاسوب وأنواعه وأساسيات العميل والخادم" : "Understand computer components, types, and client-server basics",
        descriptionEn: "Understand computer components, types, and client-server basics",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "2-1",
            title: language === 'ar' ? "مكونات نظام الحاسوب" : "Inside a Computer System",
            titleEn: "Inside a Computer System",
            description: language === 'ar' ? "تعرف على المكونات المادية والبرمجية للحاسوب" : "Learn about hardware and software components of a computer",
            descriptionEn: "Learn about hardware and software components of a computer",
            icon: <HardDrive className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "easy"
          },
          {
            id: "2-2",
            title: language === 'ar' ? "أنواع الحواسيب" : "Computer Types",
            titleEn: "Computer Types",
            description: language === 'ar' ? "تعرف على أنواع الحواسيب المختلفة واستخداماتها" : "Learn about different types of computers and their uses",
            descriptionEn: "Learn about different types of computers and their uses",
            icon: <LaptopIcon className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "10 دقائق" : "10 min",
            durationEn: "10 min",
            difficulty: "easy"
          },
          {
            id: "2-3",
            title: language === 'ar' ? "أساسيات العميل والخادم" : "Client-Server Basics",
            titleEn: "Client-Server Basics",
            description: language === 'ar' ? "فهم نموذج العميل والخادم في الشبكات" : "Understand the client-server model in networking",
            descriptionEn: "Understand the client-server model in networking",
            icon: <ServerIcon className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "12 دقيقة" : "12 min",
            durationEn: "12 min",
            difficulty: "medium"
          },
          {
            id: "2-4",
            title: language === 'ar' ? "أساسيات المحاكاة الافتراضية" : "Virtualisation Basics",
            titleEn: "Virtualisation Basics",
            description: language === 'ar' ? "فهم مفهوم المحاكاة الافتراضية واستخداماتها" : "Understand virtualization concepts and their uses",
            descriptionEn: "Understand virtualization concepts and their uses",
            icon: <Boxes className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "2-5",
            title: language === 'ar' ? "أساسيات الحوسبة السحابية" : "Cloud Computing Fundamentals",
            titleEn: "Cloud Computing Fundamentals",
            description: language === 'ar' ? "تعلم أساسيات الحوسبة السحابية وأنواعها" : "Learn cloud computing basics and types",
            descriptionEn: "Learn cloud computing basics and types",
            icon: <Cloud className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "2-6",
            title: language === 'ar' ? "صندوق الأسرار" : "Mystery Chest",
            titleEn: "Mystery Chest",
            description: language === 'ar' ? "اكتشف المفاجأة! 🎁" : "Discover the surprise! 🎁",
            descriptionEn: "Discover the surprise! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "5 دقائق" : "5 min",
            durationEn: "5 min",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-3",
        title: language === 'ar' ? "أساسيات أنظمة التشغيل" : "Operating Systems Basics",
        titleEn: "Operating Systems Basics",
        icon: <Monitor className="w-6 h-6" />,
        description: language === 'ar' ? "تعلم أساسيات أنظمة التشغيل Windows و Linux" : "Learn the basics of Windows and Linux operating systems",
        descriptionEn: "Learn the basics of Windows and Linux operating systems",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "3-1",
            title: language === 'ar' ? "مقدمة في أنظمة التشغيل" : "Operating Systems: Introduction",
            titleEn: "Operating Systems: Introduction",
            description: language === 'ar' ? "فهم ما هو نظام التشغيل وأنواعه" : "Understand what an operating system is and its types",
            descriptionEn: "Understand what an operating system is and its types",
            icon: <Monitor className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "10 دقائق" : "10 min",
            durationEn: "10 min",
            difficulty: "easy"
          },
          {
            id: "3-2",
            title: language === 'ar' ? "أساسيات Windows" : "Windows Basics",
            titleEn: "Windows Basics",
            description: language === 'ar' ? "تعلم أساسيات نظام Windows" : "Learn Windows basics",
            descriptionEn: "Learn Windows basics",
            icon: <Monitor className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "easy"
          },
          {
            id: "3-3",
            title: language === 'ar' ? "أساسيات Linux CLI" : "Linux CLI Basics",
            titleEn: "Linux CLI Basics",
            description: language === 'ar' ? "تعلم أوامر Linux الأساسية" : "Learn basic Linux commands",
            descriptionEn: "Learn basic Linux commands",
            icon: <TerminalIcon className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "medium"
          },
          {
            id: "3-4",
            title: language === 'ar' ? "أساسيات Windows CLI" : "Windows CLI Basics",
            titleEn: "Windows CLI Basics",
            description: language === 'ar' ? "تعلم أوامر Windows الأساسية" : "Learn basic Windows commands",
            descriptionEn: "Learn basic Windows commands",
            icon: <TerminalIcon className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "3-5",
            title: language === 'ar' ? "أمن أنظمة التشغيل" : "Operating System Security",
            titleEn: "Operating System Security",
            description: language === 'ar' ? "فهم أساسيات أمن أنظمة التشغيل" : "Understand operating system security basics",
            descriptionEn: "Understand operating system security basics",
            icon: <ShieldCheck className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "hard"
          },
          {
            id: "3-6",
            title: language === 'ar' ? "صندوق الأسرار" : "Mystery Chest",
            titleEn: "Mystery Chest",
            description: language === 'ar' ? "اكتشف المفاجأة! 🎁" : "Discover the surprise! 🎁",
            descriptionEn: "Discover the surprise! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "5 دقائق" : "5 min",
            durationEn: "5 min",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-4",
        title: language === 'ar' ? "أساسيات البرمجيات" : "Software Basics",
        titleEn: "Software Basics",
        icon: <CodeIcon className="w-6 h-6" />,
        description: language === 'ar' ? "تعلم أساسيات البرمجة وقواعد البيانات" : "Learn programming and database basics",
        descriptionEn: "Learn programming and database basics",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "4-1",
            title: language === 'ar' ? "تمثيل البيانات" : "Data Representation",
            titleEn: "Data Representation",
            description: language === 'ar' ? "فهم كيف يتم تمثيل البيانات في الحاسوب" : "Understand how data is represented in computers",
            descriptionEn: "Understand how data is represented in computers",
            icon: <BinaryIcon className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "10 دقائق" : "10 min",
            durationEn: "10 min",
            difficulty: "easy"
          },
          {
            id: "4-2",
            title: language === 'ar' ? "تشفير البيانات" : "Data Encoding",
            titleEn: "Data Encoding",
            description: language === 'ar' ? "تعلم أساسيات تشفير البيانات" : "Learn data encoding basics",
            descriptionEn: "Learn data encoding basics",
            icon: <LockKeyhole className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "4-3",
            title: language === 'ar' ? "مقدمة في Python" : "Python: Simple Demo",
            titleEn: "Python: Simple Demo",
            description: language === 'ar' ? "تعلم أساسيات لغة Python" : "Learn Python basics",
            descriptionEn: "Learn Python basics",
            icon: <Code2 className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "25 دقيقة" : "25 min",
            durationEn: "25 min",
            difficulty: "medium"
          },
          {
            id: "4-4",
            title: language === 'ar' ? "مقدمة في JavaScript" : "JavaScript: Simple Demo",
            titleEn: "JavaScript: Simple Demo",
            description: language === 'ar' ? "تعلم أساسيات لغة JavaScript" : "Learn JavaScript basics",
            descriptionEn: "Learn JavaScript basics",
            icon: <Code2 className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "medium"
          },
          {
            id: "4-5",
            title: language === 'ar' ? "أساسيات SQL" : "Database SQL Basics",
            titleEn: "Database SQL Basics",
            description: language === 'ar' ? "تعلم أساسيات قواعد البيانات SQL" : "Learn SQL database basics",
            descriptionEn: "Learn SQL database basics",
            icon: <DatabaseIcon className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "hard"
          },
          {
            id: "4-6",
            title: language === 'ar' ? "صندوق الأسرار" : "Mystery Chest",
            titleEn: "Mystery Chest",
            description: language === 'ar' ? "اكتشف المفاجأة! 🎁" : "Discover the surprise! 🎁",
            descriptionEn: "Discover the surprise! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "5 دقائق" : "5 min",
            durationEn: "5 min",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-5",
        title: language === 'ar' ? "أساسيات الشبكات" : "Network Fundamentals",
        titleEn: "Network Fundamentals",
        icon: <Network className="w-6 h-6" />,
        description: language === 'ar' ? "فهم أساسيات الشبكات وكيفية عملها" : "Understand networking basics and how they work",
        descriptionEn: "Understand networking basics and how they work",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "5-1",
            title: language === 'ar' ? "ما هي الشبكات؟" : "What is Networking?",
            titleEn: "What is Networking?",
            description: language === 'ar' ? "فهم مفهوم الشبكات وأهميتها" : "Understand the concept of networking and its importance",
            descriptionEn: "Understand the concept of networking and its importance",
            icon: <Globe2 className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "10 دقائق" : "10 min",
            durationEn: "10 min",
            difficulty: "easy"
          },
          {
            id: "5-2",
            title: language === 'ar' ? "مقدمة في الشبكات المحلية" : "Intro to LAN",
            titleEn: "Intro to LAN",
            description: language === 'ar' ? "تعلم أساسيات الشبكات المحلية (LAN)" : "Learn LAN basics",
            descriptionEn: "Learn LAN basics",
            icon: <Wifi className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "5-3",
            title: language === 'ar' ? "نموذج OSI" : "OSI Model",
            titleEn: "OSI Model",
            description: language === 'ar' ? "فهم نموذج OSI المكون من 7 طبقات" : "Understand the 7-layer OSI model",
            descriptionEn: "Understand the 7-layer OSI model",
            icon: <Layers className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "hard"
          },
          {
            id: "5-4",
            title: language === 'ar' ? "الحزم والإطارات" : "Packets & Frames",
            titleEn: "Packets & Frames",
            description: language === 'ar' ? "فهم كيفية انتقال البيانات عبر الشبكة" : "Understand how data travels across networks",
            descriptionEn: "Understand how data travels across networks",
            icon: <Package className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "5-5",
            title: language === 'ar' ? "توسيع شبكتك" : "Extending Your Network",
            titleEn: "Extending Your Network",
            description: language === 'ar' ? "تعلم كيفية توسيع الشبكات" : "Learn how to extend networks",
            descriptionEn: "Learn how to extend networks",
            icon: <GitBranch className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "5-6",
            title: language === 'ar' ? "صندوق الأسرار" : "Mystery Chest",
            titleEn: "Mystery Chest",
            description: language === 'ar' ? "اكتشف المفاجأة! 🎁" : "Discover the surprise! 🎁",
            descriptionEn: "Discover the surprise! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "5 دقائق" : "5 min",
            durationEn: "5 min",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-6",
        title: language === 'ar' ? "كيف يعمل الويب" : "How The Web Works",
        titleEn: "How The Web Works",
        icon: <Globe className="w-6 h-6" />,
        description: language === 'ar' ? "فهم كيفية عمل مواقع الويب والبروتوكولات المستخدمة" : "Understand how websites work and the protocols used",
        descriptionEn: "Understand how websites work and the protocols used",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "6-1",
            title: language === 'ar' ? "DNS بالتفصيل" : "DNS in Detail",
            titleEn: "DNS in Detail",
            description: language === 'ar' ? "فهم نظام أسماء النطاقات وكيفية عمله" : "Understand the Domain Name System and how it works",
            descriptionEn: "Understand the Domain Name System and how it works",
            icon: <Globe2 className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "6-2",
            title: language === 'ar' ? "HTTP بالتفصيل" : "HTTP in Detail",
            titleEn: "HTTP in Detail",
            description: language === 'ar' ? "فهم بروتوكول HTTP وكيفية عمله" : "Understand the HTTP protocol and how it works",
            descriptionEn: "Understand the HTTP protocol and how it works",
            icon: <Globe className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "hard"
          },
          {
            id: "6-3",
            title: language === 'ar' ? "كيف تعمل المواقع" : "How Websites Work",
            titleEn: "How Websites Work",
            description: language === 'ar' ? "فهم كيفية عمل المواقع من الخلف" : "Understand the backend of websites",
            descriptionEn: "Understand the backend of websites",
            icon: <Monitor className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "hard"
          },
          {
            id: "6-4",
            title: language === 'ar' ? "تجميع كل شيء" : "Putting it all together",
            titleEn: "Putting it all together",
            description: language === 'ar' ? "فهم الصورة الكاملة للويب" : "Understand the complete picture of the web",
            descriptionEn: "Understand the complete picture of the web",
            icon: <Layers className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "hard"
          },
          {
            id: "6-5",
            title: language === 'ar' ? "صندوق الأسرار" : "Mystery Chest",
            titleEn: "Mystery Chest",
            description: language === 'ar' ? "اكتشف المفاجأة! 🎁" : "Discover the surprise! 🎁",
            descriptionEn: "Discover the surprise! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "5 دقائق" : "5 min",
            durationEn: "5 min",
            difficulty: "easy",
            isMysteryChest: true
          }
        ]
      },
      {
        id: "module-7",
        title: language === 'ar' ? "الهجمات والدفاعات" : "Attacks and Defenses",
        titleEn: "Attacks and Defenses",
        icon: <Shield className="w-6 h-6" />,
        description: language === 'ar' ? "فهم أنواع الهجمات وطرق الدفاع عنها" : "Understand attack types and defense methods",
        descriptionEn: "Understand attack types and defense methods",
        status: "locked",
        progress: 0,
        hasMysteryChest: true,
        lessons: [
          {
            id: "7-1",
            title: language === 'ar' ? "ثلاثية CIA" : "The CIA Triad",
            titleEn: "The CIA Triad",
            description: language === 'ar' ? "فهم مبادئ السرية والتكامل والتوفر" : "Understand confidentiality, integrity, and availability principles",
            descriptionEn: "Understand confidentiality, integrity, and availability principles",
            icon: <ShieldCheck className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "15 دقيقة" : "15 min",
            durationEn: "15 min",
            difficulty: "medium"
          },
          {
            id: "7-2",
            title: language === 'ar' ? "مفاهيم التشفير" : "Cryptography Concepts",
            titleEn: "Cryptography Concepts",
            description: language === 'ar' ? "تعلم أساسيات التشفير وأنواعه" : "Learn encryption basics and types",
            descriptionEn: "Learn encryption basics and types",
            icon: <LockKeyhole className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "hard"
          },
          {
            id: "7-3",
            title: language === 'ar' ? "كيف تصبح هاكر" : "Become a Hacker",
            titleEn: "Become a Hacker",
            description: language === 'ar' ? "تعلم المهارات اللازمة لتصبح هاكر أخلاقي" : "Learn the skills needed to become an ethical hacker",
            descriptionEn: "Learn the skills needed to become an ethical hacker",
            icon: <Skull className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "25 دقيقة" : "25 min",
            durationEn: "25 min",
            difficulty: "hard"
          },
          {
            id: "7-4",
            title: language === 'ar' ? "كيف تصبح مدافع" : "Become a Defender",
            titleEn: "Become a Defender",
            description: language === 'ar' ? "تعلم المهارات اللازمة لتصبح مدافع سيبراني" : "Learn the skills needed to become a cyber defender",
            descriptionEn: "Learn the skills needed to become a cyber defender",
            icon: <ShieldIcon className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "20 دقيقة" : "20 min",
            durationEn: "20 min",
            difficulty: "hard"
          },
          {
            id: "7-5",
            title: language === 'ar' ? "صندوق الأسرار" : "Mystery Chest",
            titleEn: "Mystery Chest",
            description: language === 'ar' ? "اكتشف المفاجأة! 🎁" : "Discover the surprise! 🎁",
            descriptionEn: "Discover the surprise! 🎁",
            icon: <Gift className="w-4 h-4" />,
            completed: false,
            duration: language === 'ar' ? "5 دقائق" : "5 min",
            durationEn: "5 min",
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
          alert(language === 'ar' ? `🎉 مبارك! أكملت ${module.title}! حصلت على 100 نقطة إضافية!` : `🎉 Congratulations! You completed ${module.title}! You earned 100 bonus points!`);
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

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => 
      prev.includes(moduleId) 
        ? prev.filter(id => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const filteredModules = modules.filter(m => 
    m.title.includes(searchQuery) || 
    m.description.includes(searchQuery) ||
    m.titleEn.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ترجمات
  const tRoadmap = {
    title: language === 'ar' ? '📚 My Learning' : '📚 My Learning',
    description: language === 'ar' ? 'تتبع تقدمك في رحلة التعلم السيبراني' : 'Track your progress in your cybersecurity learning journey',
    current: language === 'ar' ? 'الحالي' : 'Current',
    recent: language === 'ar' ? 'الأخير' : 'Recent',
    saved: language === 'ar' ? 'المحفوظ' : 'Saved',
    totalProgress: language === 'ar' ? 'التقدم الكلي' : 'Total Progress',
    pointsEarned: language === 'ar' ? 'نقاط مكتسبة' : 'Points Earned',
    levelsCompleted: language === 'ar' ? 'مستويات مكتملة' : 'Levels Completed',
    inProgress: language === 'ar' ? 'قيد التقدم' : 'In Progress',
    searchPlaceholder: language === 'ar' ? '🔍 ابحث عن درس...' : '🔍 Search for a lesson...',
    classicView: language === 'ar' ? 'عرض كلاسيكي' : 'Classic View',
    gridView: language === 'ar' ? 'عرض شبكي' : 'Grid View',
    completed: language === 'ar' ? '✅ مكتمل' : '✅ Completed',
    inProgressLabel: language === 'ar' ? '⏳ قيد التقدم' : '⏳ In Progress',
    locked: language === 'ar' ? '🔒 مغلق' : '🔒 Locked',
    start: language === 'ar' ? 'ابدأ' : 'Start',
    learn: language === 'ar' ? 'ادرس' : 'Learn',
    points: language === 'ar' ? 'نقطة' : 'Points',
    easy: language === 'ar' ? 'سهل' : 'Easy',
    medium: language === 'ar' ? 'متوسط' : 'Medium',
    hard: language === 'ar' ? 'صعب' : 'Hard',
    lab: language === 'ar' ? '🧪 مختبر' : '🧪 Lab',
    mysteryChest: language === 'ar' ? '🎁' : '🎁',
    earnCertificate: language === 'ar' ? 'احصل على شهادة الإتمام' : 'Earn your certificate of completion',
    certificateDesc: language === 'ar' ? 'أكمل هذا المسار التعليمي للحصول على شهادة إتمام وإثبات مهاراتك' : 'Complete this learning path to earn a certificate of completion and prove your skills',
    resumeLearning: language === 'ar' ? 'متابعة التعلم' : 'Resume Learning',
    nextAchievement: language === 'ar' ? 'الإنجاز التالي' : 'Next Achievement',
    networkingNerd: language === 'ar' ? 'Networking Nerd' : 'Networking Nerd',
    completingModule: language === 'ar' ? 'إكمال موديول "أساسيات الشبكات"' : 'Completing the "Network Fundamentals" module',
    hoursPerWeek: language === 'ar' ? 'ساعة/أسبوع' : 'hours per week',
    scheduleCourse: language === 'ar' ? 'جدولة هذا المسار' : 'Schedule this course',
    perWeekCompletes: language === 'ar' ? 'أسبوع يكمل هذه الدورة بحلول' : 'per week completes this course by',
    tryOtherPaths: language === 'ar' ? 'جرب مسارات تعليمية أخرى...' : 'Try these learning paths...',
    cyberSecurity101: language === 'ar' ? 'الأمن السيبراني 101' : 'Cyber Security 101',
    cyberSecurity101Desc: language === 'ar' ? 'تعلم كل ما تحتاجه للانطلاق في مسار وظيفي في الأمن السيبراني الهجومي أو الدفاعي.' : 'Learn everything you need to embark on a career path in offensive or defensive cyber security.',
    socLevel1: language === 'ar' ? 'SOC المستوى 1' : 'SOC Level 1',
    socLevel1Desc: language === 'ar' ? 'تعلم المهارات اللازمة لبدء حياتك المهنية كمحلل SOC المستوى 1 أو محلل أمن.' : 'Learn the skills needed to jumpstart your career as a SOC Level 1 Analyst or Security Analyst.',
    socTools: language === 'ar' ? 'تعلم أدوات وعمليات SOC' : 'Learn SOC tools and operations',
    networkAttacks: language === 'ar' ? 'استكشاف هجمات الشبكة والويب' : 'Explore network and web attacks',
    monitorEndpoints: language === 'ar' ? 'مراقبة النقاط النهائية للتهديدات' : 'Monitor endpoints for threats',
    utiliseSIEM: language === 'ar' ? 'استخدام SIEM للتعامل مع الحوادث' : 'Utilise SIEM to handle incidents',
    socLevel2: language === 'ar' ? 'SOC المستوى 2' : 'SOC Level 2',
    socLevel2Desc: language === 'ar' ? 'تعلم جميع المهارات اللازمة لاصطحابك إلى المستوى التالي في حياتك المهنية كمحلل SOC.' : 'Learn all the skills needed to take you to the next level in your SOC Analyst career.',
    securityOps: language === 'ar' ? 'عمليات الأمن' : 'Security operations',
    incidentResponse: language === 'ar' ? 'الاستجابة للحوادث التمهيدية' : 'Introductory incident response',
    malwareAnalysis: language === 'ar' ? 'تحليل البرمجيات الخبيثة' : 'Malware analysis',
    threatHunting: language === 'ar' ? 'صيد التهديدات ومحاكاة التهديدات' : 'Threat hunting and threat emulation',
    scheduleTitle: language === 'ar' ? 'الجدول الدراسي' : 'Learning Scheduler',
    scheduleDesc: language === 'ar' ? 'أخبرنا كم ساعة في الأسبوع تستطيع الدراسة' : 'Tell us how many hours per week you can study',
    showDetails: language === 'ar' ? 'عرض تفاصيل المسار' : 'Show learning path details',
    nextRoom: language === 'ar' ? 'الغرفة التالية' : 'Next Room',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
  };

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
              <Book className="w-8 h-8 text-primary" />
              {tRoadmap.title}
            </h1>
            <p className="text-muted-foreground">{tRoadmap.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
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

      {/* تبويبات */}
      <div className="flex gap-2 mb-6 border-b border-border pb-4">
        <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-bold">
          {tRoadmap.current}
        </button>
        <button className="px-4 py-2 text-muted-foreground hover:text-white hover:bg-secondary/20 rounded-lg text-sm transition">
          {tRoadmap.recent}
        </button>
        <button className="px-4 py-2 text-muted-foreground hover:text-white hover:bg-secondary/20 rounded-lg text-sm transition">
          {tRoadmap.saved}
        </button>
      </div>

      {/* معلومات المسار */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-8">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <button className="text-sm text-primary hover:underline">{tRoadmap.showDetails}</button>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/20 rounded-lg">
                <Rocket className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-bold">{tRoadmap.nextRoom}: {nextRoomData?.title || (language === 'ar' ? 'مكتمل!' : 'Completed!')}</p>
                <p className="text-sm text-muted-foreground">{language === 'ar' ? 'معاينة الغرفة التالية' : 'Next room thumbnail.'}</p>
              </div>
              <button className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition">
                {tRoadmap.resumeLearning}
              </button>
            </div>
          </div>
          <div className="border-r border-border hidden md:block"></div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-5 h-5 text-amber-400" />
              <span className="font-bold">{tRoadmap.earnCertificate}</span>
            </div>
            <p className="text-sm text-muted-foreground">{tRoadmap.certificateDesc}</p>
            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">{totalProgress}% {tRoadmap.totalProgress}</span>
                <div className="w-24 h-1.5 bg-secondary/30 rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${totalProgress}%` }} />
                </div>
              </div>
              <button className="text-sm text-primary hover:underline">{tRoadmap.resumeLearning}</button>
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
              <p className="text-sm text-muted-foreground">{tRoadmap.nextAchievement}</p>
              <p className="font-bold">0/3</p>
              <p className="text-sm text-amber-400">{tRoadmap.networkingNerd}</p>
              <p className="text-xs text-muted-foreground">{tRoadmap.completingModule}</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <CalendarIcon className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{tRoadmap.scheduleTitle}</p>
              <p className="text-sm">{tRoadmap.scheduleDesc}</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <input
                  type="number"
                  value={studyHours}
                  onChange={(e) => setStudyHours(parseInt(e.target.value) || 4)}
                  className="w-16 px-2 py-1 bg-background border border-border rounded-lg text-white text-center"
                  min={1}
                  max={40}
                />
                <span className="text-sm text-muted-foreground">{tRoadmap.hoursPerWeek}</span>
                <button 
                  onClick={() => setShowScheduler(!showScheduler)}
                  className="px-3 py-1 text-sm text-primary hover:underline"
                >
                  {showScheduler ? (language === 'ar' ? 'إخفاء الجدول' : 'Hide Schedule') : (language === 'ar' ? 'تخصيص الأيام' : 'Customize Days')}
                </button>
              </div>
              
              {showScheduler && (
                <div className="mt-3 p-3 bg-secondary/10 rounded-lg">
                  <p className="text-xs text-muted-foreground mb-2">{language === 'ar' ? 'اختر أيام الدراسة:' : 'Select study days:'}</p>
                  <div className="flex flex-wrap gap-1">
                    {[language === 'ar' ? 'السبت' : 'Sat', language === 'ar' ? 'الأحد' : 'Sun', language === 'ar' ? 'الإثنين' : 'Mon', language === 'ar' ? 'الثلاثاء' : 'Tue', language === 'ar' ? 'الأربعاء' : 'Wed', language === 'ar' ? 'الخميس' : 'Thu', language === 'ar' ? 'الجمعة' : 'Fri'].map((day) => (
                      <button
                        key={day}
                        className={`px-2 py-1 text-xs rounded transition bg-secondary/20 text-muted-foreground hover:bg-secondary/30`}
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
                    <span className="text-muted-foreground">{language === 'ar' ? 'المدة المتبقية:' : 'Remaining:'}</span>
                    <p className="font-bold text-green-400">30 {language === 'ar' ? 'يوم' : 'days'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">{language === 'ar' ? 'الانتهاء بحلول:' : 'Completion:'}</span>
                    <p className="font-bold text-green-400">{new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US')}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">{language === 'ar' ? 'الدروس المتبقية:' : 'Lessons left:'}</span>
                    <p className="font-bold text-yellow-400">45</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">{language === 'ar' ? 'دقيقة/يوم:' : 'min/day:'}</span>
                    <p className="font-bold text-blue-400">60 {language === 'ar' ? 'د' : 'min'}</p>
                  </div>
                </div>
              </div>
              <button className="mt-2 px-4 py-1.5 bg-primary/20 text-primary rounded-lg text-sm hover:bg-primary/30 transition w-full">
                {tRoadmap.scheduleCourse}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* البحث */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <input
            type="text"
            placeholder={tRoadmap.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pr-10 pl-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary"
          />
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
              className={`bg-card border border-border rounded-2xl overflow-hidden ${isLocked ? 'opacity-60' : ''}`}
            >
              {/* رأس الموديول */}
              <div 
                className={`p-4 cursor-pointer hover:bg-secondary/10 transition ${isCompleted ? 'border-b border-green-500/30' : ''}`}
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
                        {isCompleted ? tRoadmap.completed : isInProgress ? tRoadmap.inProgressLabel : tRoadmap.locked}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{module.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">{tRoadmap.totalProgress}</span>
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
                    <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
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
                              alert(language === 'ar' ? '🎁 صندوق الأسرار! ستجد مفاجأة عند إكمال جميع المهام في هذا الموديول!' : '🎁 Mystery Chest! You\'ll find a surprise when you complete all tasks in this module!');
                              return;
                            }
                            if (confirm(language === 'ar' ? `❓ هل تريد إكمال "${lesson.title}"؟ ستحصل على 25 نقطة` : `❓ Do you want to complete "${lesson.title}"? You\'ll get 25 points`)) {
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
                            {lesson.difficulty === 'easy' && tRoadmap.easy}
                            {lesson.difficulty === 'medium' && tRoadmap.medium}
                            {lesson.difficulty === 'hard' && tRoadmap.hard}
                          </span>
                        )}
                        {lesson.hasLab && (
                          <span className="text-[10px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded">
                            {tRoadmap.lab}
                          </span>
                        )}
                        {lesson.isMysteryChest && (
                          <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded">
                            {tRoadmap.mysteryChest}
                          </span>
                        )}
                        {lesson.completed && <CheckCircle className="w-4 h-4 text-green-400" />}
                        {isLocked && <Lock className="w-4 h-4 text-gray-500" />}
                        <span className="text-[10px] text-muted-foreground">+25{tRoadmap.points}</span>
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
        <h3 className="text-xl font-bold mb-4">{tRoadmap.tryOtherPaths}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-card border border-border rounded-2xl p-4 hover:border-primary/30 transition">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-primary" />
              <span className="font-bold">{tRoadmap.cyberSecurity101}</span>
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">easy</span>
            </div>
            <p className="text-sm text-muted-foreground">{tRoadmap.cyberSecurity101Desc}</p>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 hover:border-primary/30 transition">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-primary" />
              <span className="font-bold">{tRoadmap.socLevel1}</span>
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">easy</span>
            </div>
            <p className="text-sm text-muted-foreground">{tRoadmap.socLevel1Desc}</p>
            <ul className="text-xs text-muted-foreground mt-2 space-y-1">
              <li>• {tRoadmap.socTools}</li>
              <li>• {tRoadmap.networkAttacks}</li>
              <li>• {tRoadmap.monitorEndpoints}</li>
              <li>• {tRoadmap.utiliseSIEM}</li>
            </ul>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4 hover:border-primary/30 transition md:col-span-2">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-primary" />
              <span className="font-bold">{tRoadmap.socLevel2}</span>
            </div>
            <p className="text-sm text-muted-foreground">{tRoadmap.socLevel2Desc}</p>
            <ul className="text-xs text-muted-foreground mt-2 flex flex-wrap gap-3">
              <li>• {tRoadmap.securityOps}</li>
              <li>• {tRoadmap.incidentResponse}</li>
              <li>• {tRoadmap.malwareAnalysis}</li>
              <li>• {tRoadmap.threatHunting}</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
