import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  Target, Shield, CheckCircle, Clock, Users, Star, Trophy,
  Calendar, Sparkles, Crown, Gem, Brain, Code, Database,
  Server, Cloud, Wifi, Lock, Key, Fingerprint, Smartphone,
  Monitor, Cpu, HardDrive, Network, Globe, BookOpen, Rocket,
  Zap, Eye, Activity, BarChart3, PieChart, TrendingUp,
  ArrowUp, ArrowDown, ChevronRight, ChevronLeft, X, Check,
  AlertTriangle, Info, HelpCircle, Settings, User, LogOut,
  Sun, Moon, Laptop, ChevronDown, Search, Construction,
  Medal, Award, Flame, Timer, Play, Pause, RotateCcw,
  Upload, Download, Share2, Flag, MapPin, Compass, Navigation,
  Clock as ClockIcon, Calendar as CalendarIcon, Swords, UsersRound,
  Crown as CrownIcon, Gift, Trophy as TrophyIcon,
  Medal as MedalIcon, Gem as GemIcon, Sparkle, Bug, 
  Shield as ShieldIcon, Sword, Terminal, Layers, Wifi as WifiIcon,
  Server as ServerIcon, Database as DatabaseIcon, MessageCircle,
  HelpCircle as HelpCircleIcon, Bot, Link2, Ban,
  Send,
} from "lucide-react";

import { parseOr } from "@/lib/safe-storage";
// ====== بيانات المهام ======
// كل فريق 5 مهام: 3 فردي + 2 جماعي

const DEFENSE_TASKS = [
  // فردي
  {
    id: 'def-1',
    title: '🛡️ استكشاف الشبكة الدفاعية',
    description: 'قم بمسح الشبكة الوهمية وتحديد الأجهزة المتصلة',
    icon: Network,
    type: 'individual',
    points: 15,
    teamPoints: 10,
    category: 'defense',
    difficulty: 2,
    completed: false,
    assignedTo: null, // يتم تعيينه للمستخدم عند البدء
    steps: ['افتح المحاكاة', 'شغل أمر المسح', 'حدد الأجهزة', 'اكتب التقرير'],
    hints: ['استخدم nmap -sV', 'ركز على IPs النشطة'],
    simulation: {
      type: 'network_scan',
      network: '192.168.1.0/24',
      devices: [
        { ip: '192.168.1.1', name: 'Gateway', status: 'online', services: ['DHCP', 'DNS'] },
        { ip: '192.168.1.10', name: 'Web Server', status: 'online', services: ['HTTP', 'HTTPS'] },
        { ip: '192.168.1.20', name: 'Database', status: 'online', services: ['MySQL'] },
        { ip: '192.168.1.30', name: 'Workstation', status: 'online', services: ['SMB'] },
        { ip: '192.168.1.40', name: 'Backup', status: 'offline', services: [] },
      ]
    }
  },
  {
    id: 'def-2',
    title: '🛡️ تحليل السجلات الأمنية',
    description: 'حلل سجلات الوصول وحدد الأنشطة المشبوهة',
    icon: Eye,
    type: 'individual',
    points: 20,
    teamPoints: 12,
    category: 'defense',
    difficulty: 3,
    completed: false,
    assignedTo: null,
    steps: ['افتح السجلات', 'حدد الـ IPs المشبوهة', 'صنف الأحداث', 'اكتب التقرير'],
    hints: ['ابحث عن Failed password', 'ركز على التكرار العالي'],
    simulation: {
      type: 'log_analysis',
      logs: [
        { time: '10:23:15', ip: '192.168.1.100', event: 'Failed password for root', severity: 'high' },
        { time: '10:23:45', ip: '192.168.1.100', event: 'Failed password for admin', severity: 'high' },
        { time: '10:24:10', ip: '192.168.1.100', event: 'Failed password for user', severity: 'medium' },
        { time: '10:25:30', ip: '10.0.0.50', event: 'Successful login for admin', severity: 'low' },
        { time: '10:26:00', ip: '10.0.0.50', event: 'Accessed /etc/passwd', severity: 'critical' },
      ],
      suspiciousIPs: ['192.168.1.100', '10.0.0.50']
    }
  },
  {
    id: 'def-3',
    title: '🛡️ تشفير الملفات السرية',
    description: 'قم بتشفير ملف سري باستخدام GPG',
    icon: Key,
    type: 'individual',
    points: 20,
    teamPoints: 10,
    category: 'defense',
    difficulty: 3,
    completed: false,
    assignedTo: null,
    steps: ['اختر ملفاً للتشفير', 'استخدم GPG', 'ضع كلمة مرور', 'أرسل الملف المشفر'],
    hints: ['استخدم gpg -c', 'كلمة المرور يجب أن تكون قوية'],
    simulation: {
      type: 'encryption',
      files: [
        { name: 'secret.txt', content: 'admin: SuperSecret123\nuser: Password123' },
        { name: 'api_keys.txt', content: 'API_KEY: sk-1234567890' },
      ]
    }
  },
  // جماعي
  {
    id: 'def-4',
    title: '🛡️ إعداد الجدار الناري (جماعي)',
    description: 'تعاون مع فريقك لإعداد قواعد الجدار الناري',
    icon: ShieldIcon,
    type: 'team',
    points: 30,
    teamPoints: 20,
    category: 'defense',
    difficulty: 4,
    completed: false,
    assignedTo: null,
    teamMembers: [],
    steps: ['قسموا المهام', 'حددوا القواعد', 'طبّقوا القواعد', 'اختبروا الفعالية'],
    hints: ['ركز على IPs المشبوهة', 'استخدم DENY للقواعد الجديدة'],
    simulation: {
      type: 'firewall',
      network: '192.168.1.0/24',
      currentRules: [
        { id: 1, from: 'any', to: '192.168.1.10', port: 80, action: 'ALLOW' },
        { id: 2, from: 'any', to: '192.168.1.10', port: 443, action: 'ALLOW' },
        { id: 3, from: 'any', to: 'any', port: 22, action: 'ALLOW' },
      ],
      threats: [
        { from: '192.168.1.100', to: '192.168.1.10', port: 22, count: 150 },
        { from: '192.168.1.105', to: '192.168.1.20', port: 3306, count: 89 },
      ],
      // حلول مقترحة للمهمة الجماعية
      solutions: [
        { step: 1, text: 'منع IP 192.168.1.100 من الوصول إلى SSH' },
        { step: 2, text: 'منع IP 192.168.1.105 من الوصول إلى MySQL' },
        { step: 3, text: 'إضافة قاعدة DENY للـ IPs المشبوهة' },
      ]
    }
  },
  {
    id: 'def-5',
    title: '🛡️ حماية الشبكة المتقدمة (جماعي)',
    description: 'كفريق، قوموا بتطبيق إجراءات أمنية شاملة',
    icon: Server,
    type: 'team',
    points: 40,
    teamPoints: 25,
    category: 'defense',
    difficulty: 5,
    completed: false,
    assignedTo: null,
    teamMembers: [],
    steps: ['خططوا للاستراتيجية', 'قسموا الأدوار', 'نفذوا الإجراءات', 'وثقوا كل شيء'],
    hints: ['استخدموا طبقات حماية متعددة', 'وثقوا كل خطوة'],
    simulation: {
      type: 'advanced_defense',
      network: '192.168.1.0/24',
      attackVectors: [
        { type: 'DDoS', target: '192.168.1.10', intensity: 'high' },
        { type: 'Brute Force', target: '192.168.1.20', intensity: 'medium' },
      ],
      solutions: [
        { step: 1, text: 'تفعيل معدل الطلبات على Web Server' },
        { step: 2, text: 'تحديث كلمات المرور على Database' },
        { step: 3, text: 'تفعيل الـ IDS/IPS' },
        { step: 4, text: 'تطبيق سياسة الوصول الأقل صلاحية' },
      ]
    }
  }
];

const ATTACK_TASKS = [
  // فردي
  {
    id: 'att-1',
    title: '⚔️ استكشاف الشبكة الهجومية',
    description: 'قم بمسح الشبكة الوهمية وتحديد نقاط الضعف',
    icon: Swords,
    type: 'individual',
    points: 15,
    teamPoints: 10,
    category: 'attack',
    difficulty: 2,
    completed: false,
    assignedTo: null,
    steps: ['افتح المحاكاة', 'شغل أمر المسح', 'حدد الثغرات', 'اكتب التقرير'],
    hints: ['ابحث عن الخدمات الضعيفة', 'المنافذ المفتوحة الغريبة قد تكون ثغرات'],
    simulation: {
      type: 'network_scan_attack',
      network: '10.0.0.0/24',
      devices: [
        { ip: '10.0.0.1', name: 'Gateway', status: 'online', services: ['DHCP', 'DNS'] },
        { ip: '10.0.0.10', name: 'Target Server', status: 'online', services: ['HTTP', 'FTP'] },
        { ip: '10.0.0.20', name: 'Database', status: 'online', services: ['MongoDB'] },
      ],
      vulnerabilities: [
        { target: '10.0.0.10', port: 21, service: 'FTP', vuln: 'Anonymous login allowed' },
        { target: '10.0.0.10', port: 80, service: 'HTTP', vuln: 'Directory listing enabled' },
      ]
    }
  },
  {
    id: 'att-2',
    title: '⚔️ اختبار اختراق التطبيق',
    description: 'ابحث عن ثغرات XSS و SQL Injection في تطبيق وهمي',
    icon: Bug,
    type: 'individual',
    points: 20,
    teamPoints: 12,
    category: 'attack',
    difficulty: 3,
    completed: false,
    assignedTo: null,
    steps: ['افتح التطبيق الوهمي', 'جرب حقن XSS', 'جرب SQL Injection', 'سجل الثغرات'],
    hints: ['جرب <script> في حقول الإدخال', 'جرب \' OR 1=1--'],
    simulation: {
      type: 'web_app_test',
      url: 'http://target-app.local',
      forms: [
        { id: 'login', fields: ['username', 'password'] },
        { id: 'search', fields: ['query'] },
      ],
      vulnerabilities: [
        { type: 'XSS', field: 'search', payload: '<script>alert("XSS")</script>' },
        { type: 'SQL Injection', field: 'username', payload: "' OR 1=1--" },
      ]
    }
  },
  {
    id: 'att-3',
    title: '⚔️ تحليل الثغرات المتقدمة',
    description: 'استخدم أدوات تحليل الثغرات لتحديد نقاط الضعف',
    icon: AlertTriangle,
    type: 'individual',
    points: 20,
    teamPoints: 10,
    category: 'attack',
    difficulty: 3,
    completed: false,
    assignedTo: null,
    steps: ['افتح أداة المسح', 'شغل المسح', 'حلل النتائج', 'رتب الثغرات'],
    hints: ['الثغرات الحرجة أولاً', 'ركز على القابلة للاستغلال'],
    simulation: {
      type: 'vulnerability_scan',
      target: '10.0.0.10',
      findings: [
        { severity: 'critical', title: 'Remote Code Execution', description: 'Apache 2.4.49 ثغرة RCE' },
        { severity: 'high', title: 'SQL Injection', description: 'تطبيق الويب يحتوي على SQL Injection' },
        { severity: 'medium', title: 'XSS', description: 'ثغرة في صفحة التعليقات' },
      ]
    }
  },
  // جماعي
  {
    id: 'att-4',
    title: '⚔️ هجوم الهندسة الاجتماعية (جماعي)',
    description: 'كفريق، قوموا بتصميم حملة فيشينغ وهمية',
    icon: Brain,
    type: 'team',
    points: 30,
    teamPoints: 20,
    category: 'attack',
    difficulty: 4,
    completed: false,
    assignedTo: null,
    teamMembers: [],
    steps: ['اختاروا القالب', 'صمموا البريد', 'أرسلوه', 'حللوا النتائج'],
    hints: ['استخدموا مواضيع عاجلة', 'أضيفوا شعارات وهمية'],
    simulation: {
      type: 'phishing',
      templates: [
        { subject: '🔐 تحديث أمني عاجل', content: 'نظام الأمان يطلب منك تحديث كلمة المرور...' },
        { subject: '📦 تأكيد طلبية جديدة', content: 'تم استلام طلبية جديدة باسمك...' },
      ],
      solutions: [
        { step: 1, text: 'اختيار قالب مقنع' },
        { step: 2, text: 'إضافة عناصر可信 (شعارات، توقيع)' },
        { step: 3, text: 'إرسال البريد للأعضاء' },
        { step: 4, text: 'تتبع النتائج وتحليلها' },
      ]
    }
  },
  {
    id: 'att-5',
    title: '⚔️ اختراق آمن متكامل (جماعي)',
    description: 'كفريق، قوموا بمحاكاة اختراق كامل على بيئة وهمية',
    icon: Sword,
    type: 'team',
    points: 40,
    teamPoints: 25,
    category: 'attack',
    difficulty: 5,
    completed: false,
    assignedTo: null,
    teamMembers: [],
    steps: ['خططوا للهجوم', 'نفذوا المراحل', 'وثقوا كل شيء', 'قدموا التقرير'],
    hints: ['ابدأوا بمسح الشبكة', 'حددوا الهدف الأضعف'],
    simulation: {
      type: 'full_penetration',
      environment: '10.0.0.0/24',
      phases: [
        { name: 'Reconnaissance', steps: ['مسح الشبكة', 'تحديد الأهداف'] },
        { name: 'Scanning', steps: ['مسح المنافذ', 'تحليل الخدمات'] },
        { name: 'Exploitation', steps: ['استغلال الثغرات', 'الحصول على وصول'] },
      ],
      solutions: [
        { step: 1, text: 'إجراء مسح شامل للشبكة' },
        { step: 2, text: 'تحديد نقاط الضعف في كل خدمة' },
        { step: 3, text: 'استغلال الثغرة الأضعف أولاً' },
        { step: 4, text: 'توثيق كل خطوة بالتفصيل' },
      ]
    }
  }
];

// ====== رسائل الشات ======
interface ChatMessage {
  id: string;
  userId: number;
  username: string;
  team: string;
  message: string;
  timestamp: Date;
  isBot?: boolean;
  isHelpRequest?: boolean;
  isSystem?: boolean;
}

export default function ChallengesPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  
  // ====== حالة المستخدم ======
  const [userTeam, setUserTeam] = useState<string | null>(() => {
    return localStorage.getItem('user_team');
  });
  const [hasJoined, setHasJoined] = useState(() => {
    return localStorage.getItem('has_joined_team') === 'true';
  });
  
  // ====== حالة الفرق ======
  const [teamScores, setTeamScores] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('team_scores');
    return saved ? parseOr<any>(saved, { blue: 0, red: 0 }) : { blue: 0, red: 0 };
  });
  
  // ====== حالة اللاعبين ======
  const [players, setPlayers] = useState<any[]>(() => {
    const saved = localStorage.getItem('season_players');
    return saved ? parseOr<any>(saved, []) : [];
  });
  
  // ====== حالة المهام ======
  const [tasks, setTasks] = useState<any[]>(() => {
    const saved = localStorage.getItem('season_tasks');
    if (saved) {
      const parsed = parseOr<any>(saved, []);
      if (parsed.length > 0) return parsed;
    }
    return [];
  });
  
  // ====== حالة طلبات المساعدة ======
  const [helpRequests, setHelpRequests] = useState<any[]>(() => {
    const saved = localStorage.getItem('help_requests');
    return saved ? parseOr<any>(saved, []) : [];
  });
  
  // ====== حالة الشات ======
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('team_chat_messages');
    return saved ? parseOr<any>(saved, []) : [];
  });
  const [chatInput, setChatInput] = useState('');
  const [showChat, setShowChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  // ====== حالة المحاكاة ======
  const [showSimulation, setShowSimulation] = useState(false);
  const [simulationData, setSimulationData] = useState<any>(null);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [showTaskDetails, setShowTaskDetails] = useState(false);
  const [showHint, setShowHint] = useState(false);
  
  // ====== حالة الثيم ======
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('challenges_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  
  // ====== حالة الموسم ======
  const [timeRemaining, setTimeRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  
  // ====== تحميل مهام الفريق ======
  useEffect(() => {
    if (userTeam && tasks.length === 0) {
      const teamTasks = userTeam === 'blue' ? DEFENSE_TASKS : ATTACK_TASKS;
      // تعيين المهام للمستخدم
      const assignedTasks = teamTasks.map(task => ({
        ...task,
        assignedTo: user?.id || null,
        teamMembers: task.type === 'team' ? [user?.id] : []
      }));
      setTasks(assignedTasks);
      localStorage.setItem('season_tasks', JSON.stringify(assignedTasks));
    }
  }, [userTeam, user]);
  
  // ====== حساب الوقت المتبقي ======
  useEffect(() => {
    const endDate = new Date('2026-08-31');
    const interval = setInterval(() => {
      const now = new Date();
      const diff = endDate.getTime() - now.getTime();
      
      if (diff <= 0) {
        setTimeRemaining({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        clearInterval(interval);
        return;
      }
      
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      setTimeRemaining({ days, hours, minutes, seconds });
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  // ====== حفظ البيانات ======
  useEffect(() => {
    if (tasks.length > 0) {
      localStorage.setItem('season_tasks', JSON.stringify(tasks));
    }
  }, [tasks]);
  
  useEffect(() => {
    localStorage.setItem('team_chat_messages', JSON.stringify(chatMessages));
  }, [chatMessages]);
  
  useEffect(() => {
    localStorage.setItem('help_requests', JSON.stringify(helpRequests));
  }, [helpRequests]);
  
  // ====== التمرير إلى آخر رسالة ======
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);
  
  // ====== اختيار الفريق ======
  const joinTeam = (teamId: string) => {
    if (hasJoined) {
      alert(language === 'ar' ? '⚠️ لا يمكنك تغيير فريقك بعد الانضمام!' : '⚠️ You cannot change your team after joining!');
      return;
    }
    
    setUserTeam(teamId);
    setHasJoined(true);
    localStorage.setItem('user_team', teamId);
    localStorage.setItem('has_joined_team', 'true');
    
    const teamTasks = teamId === 'blue' ? DEFENSE_TASKS : ATTACK_TASKS;
    const assignedTasks = teamTasks.map(task => ({
      ...task,
      assignedTo: user?.id || null,
      teamMembers: task.type === 'team' ? [user?.id] : []
    }));
    setTasks(assignedTasks);
    localStorage.setItem('season_tasks', JSON.stringify(assignedTasks));
    
    const newPlayer = {
      id: user?.id || Date.now(),
      username: user?.username || 'مستخدم',
      team: teamId,
      points: 0,
      tasksCompleted: 0,
      badges: [],
      joinDate: new Date()
    };
    
    const updatedPlayers = [...players, newPlayer];
    setPlayers(updatedPlayers);
    localStorage.setItem('season_players', JSON.stringify(updatedPlayers));
    
    // رسالة ترحيب من البوت
    const botMessage: ChatMessage = {
      id: `bot-${Date.now()}`,
      userId: 0,
      username: '🤖 البوت',
      team: teamId,
      message: language === 'ar' 
        ? `👋 مرحباً ${user?.username}! انضممت إلى ${teamId === 'blue' ? 'الفريق الأزرق 🛡️' : 'الفريق الأحمر ⚔️'}. أنا هنا لمراقبة النشاط ومنع الروابط الضارة. حظاً موفقاً! 🎯`
        : `👋 Welcome ${user?.username}! You joined the ${teamId === 'blue' ? 'Blue Team 🛡️' : 'Red Team ⚔️'}. I'm here to monitor activity and block malicious links. Good luck! 🎯`,
      timestamp: new Date(),
      isBot: true,
      isSystem: true
    };
    setChatMessages(prev => [...prev, botMessage]);
  };
  
  // ====== التحقق من الروابط (البوت) ======
  const containsLink = (text: string): boolean => {
    const urlPattern = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;
    return urlPattern.test(text);
  };
  
  // ====== إرسال رسالة شات ======
  const sendChatMessage = () => {
    if (!chatInput.trim() || !user) return;
    
    // التحقق من الروابط
    if (containsLink(chatInput)) {
      const botWarning: ChatMessage = {
        id: `bot-${Date.now()}`,
        userId: 0,
        username: '🤖 البوت',
        team: userTeam || 'blue',
        message: language === 'ar' 
          ? `🚨 تحذير: ${user.username} حاول إرسال رابط ضار! تم حظره.`
          : `🚨 Warning: ${user.username} attempted to send a malicious link! Blocked.`,
        timestamp: new Date(),
        isBot: true,
        isSystem: true
      };
      setChatMessages(prev => [...prev, botWarning]);
      setChatInput('');
      return;
    }
    
    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      userId: user.id,
      username: user.username || 'مستخدم',
      team: userTeam || 'blue',
      message: chatInput,
      timestamp: new Date(),
      isHelpRequest: chatInput.includes('مساعدة') || chatInput.includes('help')
    };
    
    setChatMessages(prev => [...prev, newMessage]);
    setChatInput('');
    
    // رد البوت على طلبات المساعدة
    if (newMessage.isHelpRequest) {
      setTimeout(() => {
        const botHelp: ChatMessage = {
          id: `bot-${Date.now()}`,
          userId: 0,
          username: '🤖 البوت',
          team: userTeam || 'blue',
          message: language === 'ar'
            ? `📢 طلب مساعدة من ${user.username}! أعضاء الفريق، يرجى المساعدة. 🙏`
            : `📢 Help request from ${user.username}! Team members, please assist. 🙏`,
          timestamp: new Date(),
          isBot: true,
          isSystem: true
        };
        setChatMessages(prev => [...prev, botHelp]);
      }, 500);
    }
  };
  
  // ====== طلب مساعدة ======
  const requestHelp = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const helpRequest = {
      id: `help-${Date.now()}`,
      taskId: taskId,
      taskTitle: task.title,
      userId: user?.id,
      username: user?.username,
      team: userTeam,
      message: language === 'ar' 
        ? `🙋 ${user?.username} يطلب المساعدة في مهمة: ${task.title}`
        : `🙋 ${user?.username} needs help with task: ${task.title}`,
      timestamp: new Date(),
      resolved: false
    };
    
    setHelpRequests(prev => [...prev, helpRequest]);
    localStorage.setItem('help_requests', JSON.stringify([...helpRequests, helpRequest]));
    
    // إرسال رسالة في الشات
    const helpMessage: ChatMessage = {
      id: `help-${Date.now()}`,
      userId: user?.id || 0,
      username: user?.username || 'مستخدم',
      team: userTeam || 'blue',
      message: language === 'ar'
        ? `🆘 ${user?.username} يحتاج مساعدة في: ${task.title}`
        : `🆘 ${user?.username} needs help with: ${task.title}`,
      timestamp: new Date(),
      isHelpRequest: true
    };
    setChatMessages(prev => [...prev, helpMessage]);
    
    // رد البوت
    setTimeout(() => {
      const botHelp: ChatMessage = {
        id: `bot-${Date.now()}`,
        userId: 0,
        username: '🤖 البوت',
        team: userTeam || 'blue',
        message: language === 'ar'
          ? `📢 تم إرسال طلب مساعدة لـ ${user?.username}. فريق ${userTeam === 'blue' ? '🛡️ الدفاع' : '⚔️ الهجوم'}، يرجى التجاوب!`
          : `📢 Help request sent for ${user?.username}. ${userTeam === 'blue' ? '🛡️ Defense' : '⚔️ Attack'} team, please respond!`,
        timestamp: new Date(),
        isBot: true,
        isSystem: true
      };
      setChatMessages(prev => [...prev, botHelp]);
    }, 300);
  };
  
  // ====== إكمال مهمة ======
  const completeTask = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.completed) return;
    
    // التأكد أن المهمة للمستخدم الحالي
    if (task.assignedTo && task.assignedTo !== user?.id) {
      alert(language === 'ar' ? '⚠️ هذه المهمة ليست مخصصة لك!' : '⚠️ This task is not assigned to you!');
      return;
    }
    
    const points = task.points;
    const teamPoints = task.teamPoints;
    
    const updatedTasks = tasks.map(t => 
      t.id === taskId ? { ...t, completed: true } : t
    );
    setTasks(updatedTasks);
    localStorage.setItem('season_tasks', JSON.stringify(updatedTasks));
    
    const updatedPlayers = players.map(p => {
      if (p.id === (user?.id || p.id)) {
        return {
          ...p,
          points: p.points + points,
          tasksCompleted: p.tasksCompleted + 1
        };
      }
      return p;
    });
    setPlayers(updatedPlayers);
    localStorage.setItem('season_players', JSON.stringify(updatedPlayers));
    
    if (userTeam) {
      const newScores = {
        ...teamScores,
        [userTeam]: (teamScores[userTeam] || 0) + teamPoints
      };
      setTeamScores(newScores);
      localStorage.setItem('team_scores', JSON.stringify(newScores));
    }
    
    // رسالة البوت
    const botMessage: ChatMessage = {
      id: `bot-${Date.now()}`,
      userId: 0,
      username: '🤖 البوت',
      team: userTeam || 'blue',
      message: language === 'ar'
        ? `🎉 ${user?.username} أنجز مهمة: ${task.title}! +${points} نقطة، +${teamPoints} للفريق`
        : `🎉 ${user?.username} completed: ${task.title}! +${points} points, +${teamPoints} for team`,
      timestamp: new Date(),
      isBot: true,
      isSystem: true
    };
    setChatMessages(prev => [...prev, botMessage]);
    
    alert(`✅ ${language === 'ar' ? 'تم إكمال المهمة!' : 'Task completed!'} 
    ${language === 'ar' ? `+${points} نقطة فردية، +${teamPoints} للفريق` : `+${points} personal points, +${teamPoints} for team`}`);
  };
  
  // ====== فتح المحاكاة ======
  const openSimulation = (task: any) => {
    // التأكد أن المهمة للمستخدم الحالي
    if (task.assignedTo && task.assignedTo !== user?.id) {
      alert(language === 'ar' ? '⚠️ هذه المهمة ليست مخصصة لك!' : '⚠️ This task is not assigned to you!');
      return;
    }
    
    setSelectedTask(task);
    setSimulationData(task.simulation);
    setCurrentStep(0);
    setShowSimulation(true);
    setShowTaskDetails(false);
  };
  
  // ====== التقدم في المحاكاة ======
  const nextSimulationStep = () => {
    if (!simulationData || !simulationData.solutions) return;
    if (currentStep < simulationData.solutions.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };
  
  const prevSimulationStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };
  
  // ====== الحصول على لون الفريق ======
  const getTeamColor = (teamId: string) => {
    return teamId === 'blue' ? 'text-blue-400' : 'text-red-400';
  };
  
  const getTeamBorder = (teamId: string) => {
    return teamId === 'blue' ? 'border-blue-500/30' : 'border-red-500/30';
  };
  
  const getTeamBg = (teamId: string) => {
    return teamId === 'blue' ? 'bg-blue-500/10' : 'bg-red-500/10';
  };
  
  const getTeamName = (teamId: string) => {
    return teamId === 'blue' ? '🛡️ الفريق الأزرق (دفاع)' : '⚔️ الفريق الأحمر (هجوم)';
  };
  
  // ====== أفضل اللاعبين ======
  const topPlayers = [...players]
    .sort((a, b) => b.points - a.points)
    .slice(0, 10);
  
  const topBluePlayers = players
    .filter(p => p.team === 'blue')
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);
    
  const topRedPlayers = players
    .filter(p => p.team === 'red')
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);
  
  // ====== ترجمات ======
  const tChallenges = {
    dark: language === 'ar' ? 'داكن' : 'Dark',
    light: language === 'ar' ? 'فاتح' : 'Light',
    system: language === 'ar' ? 'النظام' : 'System',
    title: language === 'ar' ? '🏆 موسم التحديات' : '🏆 Challenge Season',
    description: language === 'ar' ? 'تنافس مع فريقك في موسم التحديات' : 'Compete with your team in the challenge season',
    chooseTeam: language === 'ar' ? 'اختر فريقك' : 'Choose Your Team',
    teamBlue: language === 'ar' ? '🛡️ الفريق الأزرق (دفاع)' : '🛡️ Blue Team (Defense)',
    teamRed: language === 'ar' ? '⚔️ الفريق الأحمر (هجوم)' : '⚔️ Red Team (Attack)',
    timeLeft: language === 'ar' ? 'الوقت المتبقي' : 'Time Left',
    days: language === 'ar' ? 'يوم' : 'Days',
    hours: language === 'ar' ? 'ساعة' : 'Hours',
    minutes: language === 'ar' ? 'دقيقة' : 'Minutes',
    seconds: language === 'ar' ? 'ثانية' : 'Seconds',
    teamPoints: language === 'ar' ? 'نقاط الفريق' : 'Team Points',
    blueTeam: language === 'ar' ? '🛡️ الدفاع' : '🛡️ Defense',
    redTeam: language === 'ar' ? '⚔️ الهجوم' : '⚔️ Attack',
    leaderboard: language === 'ar' ? '🏆 لوحة الشرف' : '🏆 Leaderboard',
    topPlayers: language === 'ar' ? 'أفضل اللاعبين' : 'Top Players',
    tasks: language === 'ar' ? '📋 المهام' : '📋 Tasks',
    individual: language === 'ar' ? 'فردية' : 'Individual',
    team: language === 'ar' ? 'جماعية' : 'Team',
    defense: language === 'ar' ? '🛡️ دفاع' : '🛡️ Defense',
    attack: language === 'ar' ? '⚔️ هجوم' : '⚔️ Attack',
    complete: language === 'ar' ? 'إكمال' : 'Complete',
    completed: language === 'ar' ? '✅ مكتمل' : '✅ Completed',
    points: language === 'ar' ? 'نقاط' : 'Points',
    teamPointsLabel: language === 'ar' ? 'نقاط الفريق' : 'Team Points',
    difficulty: language === 'ar' ? 'الصعوبة' : 'Difficulty',
    details: language === 'ar' ? 'تفاصيل المهمة' : 'Task Details',
    close: language === 'ar' ? 'إغلاق' : 'Close',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول للمشاركة' : 'Please login to participate',
    steps: language === 'ar' ? 'الخطوات' : 'Steps',
    hints: language === 'ar' ? 'تلميحات' : 'Hints',
    showHint: language === 'ar' ? 'عرض التلميح' : 'Show Hint',
    hideHint: language === 'ar' ? 'إخفاء التلميح' : 'Hide Hint',
    topBluePlayers: language === 'ar' ? 'أفضل لاعبي الدفاع' : 'Top Defense Players',
    topRedPlayers: language === 'ar' ? 'أفضل لاعبي الهجوم' : 'Top Attack Players',
    simulation: language === 'ar' ? '🖥️ بيئة المحاكاة' : '🖥️ Simulation Environment',
    runSimulation: language === 'ar' ? '▶️ تشغيل المحاكاة' : '▶️ Run Simulation',
    nextStep: language === 'ar' ? 'التالي' : 'Next',
    prevStep: language === 'ar' ? 'السابق' : 'Previous',
    completeTask: language === 'ar' ? '✅ إكمال المهمة' : '✅ Complete Task',
    chat: language === 'ar' ? '💬 شات الفريق' : '💬 Team Chat',
    requestHelp: language === 'ar' ? '🆘 طلب مساعدة' : '🆘 Request Help',
    assignedToYou: language === 'ar' ? '👤 مخصص لك' : '👤 Assigned to you',
    teamMembers: language === 'ar' ? '👥 أعضاء الفريق' : '👥 Team Members',
    solution: language === 'ar' ? '📝 الحل المقترح' : '📝 Proposed Solution',
    step: language === 'ar' ? 'خطوة' : 'Step',
    of: language === 'ar' ? 'من' : 'of',
  };
  
  // ====== تطبيق الثيم ======
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(prefersDark ? 'dark' : 'light');
      } else if (theme === 'dark') {
        root.classList.add('dark');
      } else if (theme === 'light') {
        root.classList.add('light');
      }
      localStorage.setItem('challenges_theme', theme);
    };
    applyTheme();
  }, [theme]);
  
  // ====== إذا لم يسجل الدخول ======
  if (!user) {
    return (
      <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-red-900/20 animate-gradient-xy"></div>
        <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
          <div className="bg-card/80 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-12 text-center">
            <Target className="w-16 h-16 text-amber-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-amber-400 mb-2">{tChallenges.loginRequired}</h2>
            <Link href="/login" className="inline-block mt-4 px-6 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition">
              {language === 'ar' ? 'تسجيل الدخول' : 'Login'}
            </Link>
          </div>
        </div>
      </div>
    );
  }
  
  // ====== حساب المهام المكتملة ======
  const completedCount = tasks.filter(t => t.completed).length;
  const totalTasks = tasks.length;
  
  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-red-900/20 animate-gradient-xy"></div>
      
      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        {/* ====== رأس الصفحة ====== */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <Target className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-red-400 bg-clip-text text-transparent">
                  {tChallenges.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tChallenges.description}</p>
          </div>
          
          <div className="flex items-center gap-3 flex-wrap">
            <button onClick={() => setIsThemeOpen(!isThemeOpen)} className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2">
              {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
              {theme === 'dark' ? tChallenges.dark : theme === 'light' ? tChallenges.light : tChallenges.system}
              <ChevronDown className="w-3 h-3" />
            </button>
            {isThemeOpen && (
              <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                <button onClick={() => { setTheme('light'); setIsThemeOpen(false); }} className="w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2"><Sun className="w-4 h-4" /> {tChallenges.light}</button>
                <button onClick={() => { setTheme('dark'); setIsThemeOpen(false); }} className="w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2"><Moon className="w-4 h-4" /> {tChallenges.dark}</button>
                <button onClick={() => { setTheme('system'); setIsThemeOpen(false); }} className="w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2"><Laptop className="w-4 h-4" /> {tChallenges.system}</button>
              </div>
            )}
            
            <button onClick={() => setShowLeaderboard(!showLeaderboard)} className={`px-3 py-2 rounded-xl text-sm transition flex items-center gap-2 ${showLeaderboard ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'}`}>
              <Trophy className="w-4 h-4" /> {tChallenges.leaderboard}
            </button>
            
            {/* زر الشات */}
            {hasJoined && (
              <button onClick={() => setShowChat(!showChat)} className={`px-3 py-2 rounded-xl text-sm transition flex items-center gap-2 ${showChat ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'}`}>
                <MessageCircle className="w-4 h-4" /> {tChallenges.chat}
              </button>
            )}
          </div>
        </div>
        
        {/* ====== اختيار الفريق ====== */}
        {!hasJoined && (
          <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-8 mb-8 text-center">
            <h2 className="text-2xl font-bold mb-4">{tChallenges.chooseTeam}</h2>
            <div className="flex justify-center gap-6 flex-wrap">
              <button onClick={() => joinTeam('blue')} className="px-8 py-6 bg-blue-500/10 hover:bg-blue-500/20 border-2 border-blue-500/30 hover:border-blue-500/60 rounded-2xl transition-all duration-300 min-w-[200px]">
                <div className="text-4xl mb-2">🛡️</div>
                <div className="font-bold text-blue-400">{tChallenges.teamBlue}</div>
                <div className="text-sm text-muted-foreground">{language === 'ar' ? 'مهام الدفاع' : 'Defense Tasks'}</div>
              </button>
              <button onClick={() => joinTeam('red')} className="px-8 py-6 bg-red-500/10 hover:bg-red-500/20 border-2 border-red-500/30 hover:border-red-500/60 rounded-2xl transition-all duration-300 min-w-[200px]">
                <div className="text-4xl mb-2">⚔️</div>
                <div className="font-bold text-red-400">{tChallenges.teamRed}</div>
                <div className="text-sm text-muted-foreground">{language === 'ar' ? 'مهام الهجوم' : 'Attack Tasks'}</div>
              </button>
            </div>
          </div>
        )}
        
        {/* ====== لوحة المعلومات ====== */}
        {hasJoined && userTeam && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className={`bg-card/80 backdrop-blur-sm border ${getTeamBorder(userTeam)} rounded-2xl p-4 text-center`}>
              <div className={`text-2xl mb-1 ${getTeamColor(userTeam)}`}>{userTeam === 'blue' ? '🛡️' : '⚔️'}</div>
              <div className={`font-bold text-sm ${getTeamColor(userTeam)}`}>{getTeamName(userTeam)}</div>
              <div className="text-xs text-muted-foreground">{tChallenges.team}</div>
            </div>
            
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-4 text-center">
              <div className="flex items-center justify-center gap-2 text-amber-400 text-sm"><Clock className="w-4 h-4" /><span className="font-bold">{tChallenges.timeLeft}</span></div>
              <div className="flex justify-center gap-2 text-lg font-mono">
                <div><span className="text-amber-400">{String(timeRemaining.days).padStart(2, '0')}</span><span className="text-[10px] text-muted-foreground block">{tChallenges.days}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.hours).padStart(2, '0')}</span><span className="text-[10px] text-muted-foreground block">{tChallenges.hours}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.minutes).padStart(2, '0')}</span><span className="text-[10px] text-muted-foreground block">{tChallenges.minutes}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.seconds).padStart(2, '0')}</span><span className="text-[10px] text-muted-foreground block">{tChallenges.seconds}</span></div>
              </div>
            </div>
            
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-4 text-center">
              <div className="text-sm font-bold mb-1">{tChallenges.teamPoints}</div>
              <div className="flex justify-center gap-4">
                <div><div className="text-xl font-bold text-blue-400">{teamScores.blue || 0}</div><div className="text-[10px] text-muted-foreground">{tChallenges.blueTeam}</div></div>
                <div className="text-lg text-muted-foreground">vs</div>
                <div><div className="text-xl font-bold text-red-400">{teamScores.red || 0}</div><div className="text-[10px] text-muted-foreground">{tChallenges.redTeam}</div></div>
              </div>
              <div className="text-xs mt-1">
                {teamScores.blue > teamScores.red && <span className="text-blue-400">🛡️ {language === 'ar' ? 'الدفاع يتقدم!' : 'Defense leading!'}</span>}
                {teamScores.red > teamScores.blue && <span className="text-red-400">⚔️ {language === 'ar' ? 'الهجوم يتقدم!' : 'Attack leading!'}</span>}
                {teamScores.blue === teamScores.red && <span className="text-muted-foreground">⚖️ {language === 'ar' ? 'تعادل!' : 'Tie!'}</span>}
              </div>
            </div>
            
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-4 text-center">
              <div className="text-sm font-bold mb-1">{tChallenges.tasks}</div>
              <div className="text-2xl font-bold text-primary">{completedCount}/{totalTasks}</div>
              <div className="text-[10px] text-muted-foreground">{language === 'ar' ? 'مهمة مكتملة' : 'Tasks completed'}</div>
            </div>
          </div>
        )}
        
        {/* ====== لوحة الشرف ====== */}
        {showLeaderboard && (
          <div className="bg-card/80 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-6 mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2"><Trophy className="w-5 h-5 text-amber-400" /> {tChallenges.leaderboard}</h2>
              <button onClick={() => setShowLeaderboard(false)} className="text-muted-foreground hover:text-white transition"><X className="w-5 h-5" /></button>
            </div>
            
            {topPlayers.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">{language === 'ar' ? 'لا يوجد لاعبين بعد' : 'No players yet'}</p>
            ) : (
              <>
                <div className="mb-4">
                  <h3 className="font-bold text-amber-400 text-sm mb-2">{tChallenges.topPlayers}</h3>
                  <div className="space-y-1">
                    {topPlayers.map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between p-2 bg-secondary/10 rounded-lg text-sm">
                        <div className="flex items-center gap-2">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${index === 0 ? 'bg-amber-500/30 text-amber-400' : 'bg-secondary/20 text-muted-foreground'}`}>{index + 1}</span>
                          <span>{player.username}</span>
                          <span className={`text-xs ${getTeamColor(player.team)}`}>{player.team === 'blue' ? '🛡️' : '⚔️'}</span>
                        </div>
                        <span className="font-bold text-amber-400">{player.points}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-xs font-bold text-blue-400 mb-1">{tChallenges.topBluePlayers}</h4>
                    {topBluePlayers.slice(0, 5).map((p, i) => (
                      <div key={p.id} className="flex justify-between p-1 bg-blue-500/5 rounded text-xs"><span>#{i+1} {p.username}</span><span className="text-blue-400">{p.points}</span></div>
                    ))}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-red-400 mb-1">{tChallenges.topRedPlayers}</h4>
                    {topRedPlayers.slice(0, 5).map((p, i) => (
                      <div key={p.id} className="flex justify-between p-1 bg-red-500/5 rounded text-xs"><span>#{i+1} {p.username}</span><span className="text-red-400">{p.points}</span></div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
        
        {/* ====== قائمة المهام ====== */}
        {hasJoined && (
          <>
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              {tChallenges.tasks}
              <span className="text-sm text-muted-foreground">({completedCount}/{totalTasks})</span>
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tasks.length === 0 ? (
                <div className="col-span-full text-center py-8 text-muted-foreground">
                  <Target className="w-10 h-10 mx-auto mb-2 opacity-20" />
                  <p>{language === 'ar' ? 'لا توجد مهام متاحة لفريقك' : 'No tasks available for your team'}</p>
                </div>
              ) : (
                tasks.map((task) => {
                  const Icon = typeof task.icon === 'function' ? task.icon : Target;
                  const isCompleted = task.completed;
                  const isTeam = task.type === 'team';
                  const isDefense = task.category === 'defense';
                  const isAssignedToMe = task.assignedTo === user?.id;
                  
                  return (
                    <div key={task.id} className={`group bg-card/80 backdrop-blur-sm border rounded-xl p-4 transition-all hover:scale-[1.02] ${isCompleted ? 'border-green-500/30 bg-green-500/5' : isDefense ? 'border-blue-500/30 hover:border-blue-500/50' : 'border-red-500/30 hover:border-red-500/50'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isCompleted ? 'bg-green-500/20 text-green-400' : isDefense ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col items-end gap-0.5">
                          {isTeam && <span className="text-[10px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded-full flex items-center gap-0.5"><Users className="w-3 h-3" /> {tChallenges.team}</span>}
                          {!isTeam && <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded-full">{tChallenges.individual}</span>}
                          {isCompleted && <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full">{tChallenges.completed}</span>}
                          {isAssignedToMe && !isCompleted && <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">{tChallenges.assignedToYou}</span>}
                        </div>
                      </div>
                      
                      <h3 className="text-base font-bold text-foreground mb-1">{task.title}</h3>
                      <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{task.description}</p>
                      
                      <div className="flex flex-wrap gap-1 mb-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isDefense ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                          {isDefense ? tChallenges.defense : tChallenges.attack}
                        </span>
                        <span className="text-[10px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <Star className="w-3 h-3" /> {task.points}
                        </span>
                        {task.teamPoints && (
                          <span className="text-[10px] bg-purple-500/10 text-purple-400 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                            <Users className="w-3 h-3" /> +{task.teamPoints}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex gap-1">
                        <button onClick={() => { if (isCompleted) { setSelectedTask(task); setShowTaskDetails(true); } else { openSimulation(task); } }} disabled={isCompleted || (!isAssignedToMe && task.assignedTo)} className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition flex items-center justify-center gap-1 ${isCompleted ? 'bg-green-500/20 text-green-400 cursor-default' : (!isAssignedToMe && task.assignedTo) ? 'bg-secondary/20 text-muted-foreground cursor-not-allowed' : isDefense ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30' : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'}`}>
                          {isCompleted ? <><CheckCircle className="w-3 h-3" /> {tChallenges.completed}</> : <><Play className="w-3 h-3" /> {tChallenges.runSimulation}</>}
                        </button>
                        
                        {!isCompleted && isAssignedToMe && (
                          <button onClick={() => requestHelp(task.id)} className="px-2 py-1.5 bg-amber-500/20 text-amber-400 rounded-lg text-xs hover:bg-amber-500/30 transition flex items-center gap-0.5" title={tChallenges.requestHelp}>
                            <HelpCircleIcon className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      
                      {isTeam && task.teamMembers && task.teamMembers.length > 0 && (
                        <div className="mt-1 text-[10px] text-muted-foreground flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {task.teamMembers.length} {language === 'ar' ? 'عضو مشارك' : 'members participating'}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
      
      {/* ====== نافذة المحاكاة ====== */}
      {showSimulation && selectedTask && simulationData && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-primary/30 rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Server className="w-5 h-5 text-primary" />
                {tChallenges.simulation}
              </h2>
              <button onClick={() => { setShowSimulation(false); setSimulationData(null); setSelectedTask(null); }} className="text-muted-foreground hover:text-white transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="bg-secondary/10 rounded-lg p-3 mb-4">
              <h3 className="font-bold text-foreground">{selectedTask.title}</h3>
              <p className="text-sm text-muted-foreground">{selectedTask.description}</p>
              <div className="text-xs text-muted-foreground mt-1">
                {selectedTask.type === 'team' ? '👥 جماعي' : '👤 فردي'} • {selectedTask.points} نقطة • {selectedTask.teamPoints} للفريق
              </div>
            </div>
            
            {/* عرض بيانات المحاكاة */}
            <div className="space-y-4">
              {simulationData.type === 'network_scan' || simulationData.type === 'network_scan_attack' ? (
                <div className="bg-green-500/5 border border-green-500/30 rounded-lg p-4">
                  <h4 className="font-bold text-green-400 text-sm mb-2 flex items-center gap-2"><WifiIcon className="w-4 h-4" /> {language === 'ar' ? 'الشبكة' : 'Network'}</h4>
                  <p className="text-xs text-muted-foreground">🌐 {simulationData.network}</p>
                  <div className="grid grid-cols-2 gap-1 mt-2">
                    {simulationData.devices.map((d: any, i: number) => (
                      <div key={i} className={`p-1.5 rounded text-xs ${d.status === 'online' ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                        <div className="flex justify-between"><span>{d.ip}</span><span className={d.status === 'online' ? 'text-green-400' : 'text-red-400'}>{d.status === 'online' ? '🟢' : '🔴'}</span></div>
                        <div className="text-muted-foreground">{d.name}</div>
                        <div className="text-[10px] text-muted-foreground">{d.services.join(', ')}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              
              {simulationData.type === 'log_analysis' ? (
                <div className="bg-yellow-500/5 border border-yellow-500/30 rounded-lg p-4">
                  <h4 className="font-bold text-yellow-400 text-sm mb-2 flex items-center gap-2"><Terminal className="w-4 h-4" /> {language === 'ar' ? 'السجلات' : 'Logs'}</h4>
                  <div className="space-y-0.5 max-h-32 overflow-y-auto">
                    {simulationData.logs.map((log: any, i: number) => (
                      <div key={i} className={`text-xs p-0.5 rounded ${log.severity === 'critical' ? 'bg-red-500/20 text-red-400' : log.severity === 'high' ? 'bg-orange-500/20 text-orange-400' : log.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'}`}>
                        {log.time} | {log.ip} | {log.event}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-1 flex-wrap">
                    {simulationData.suspiciousIPs?.map((ip: string, i: number) => (
                      <span key={i} className="text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded-full">🚨 {ip}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              
              {simulationData.type === 'firewall' ? (
                <div className="bg-blue-500/5 border border-blue-500/30 rounded-lg p-4">
                  <h4 className="font-bold text-blue-400 text-sm mb-2 flex items-center gap-2"><ShieldIcon className="w-4 h-4" /> {language === 'ar' ? 'الجدار الناري' : 'Firewall'}</h4>
                  {simulationData.currentRules?.map((rule: any, i: number) => (
                    <div key={i} className="text-xs flex justify-between p-0.5 bg-secondary/10 rounded"><span>{rule.from} → {rule.to}:{rule.port}</span><span className={rule.action === 'ALLOW' ? 'text-green-400' : 'text-red-400'}>{rule.action}</span></div>
                  ))}
                  {simulationData.threats && (
                    <div className="mt-2"><h5 className="text-xs font-bold text-red-400">{language === 'ar' ? '🚨 تهديدات' : '🚨 Threats'}</h5>
                      {simulationData.threats.map((t: any, i: number) => <div key={i} className="text-xs text-red-400/70">⚠️ {t.from} → {t.to}:{t.port} ({t.count})</div>)}
                    </div>
                  )}
                </div>
              ) : null}
              
              {simulationData.type === 'encryption' ? (
                <div className="bg-purple-500/5 border border-purple-500/30 rounded-lg p-4">
                  <h4 className="font-bold text-purple-400 text-sm mb-2 flex items-center gap-2"><Key className="w-4 h-4" /> {language === 'ar' ? 'الملفات' : 'Files'}</h4>
                  {simulationData.files?.map((file: any, i: number) => (
                    <div key={i} className="p-1.5 bg-secondary/10 rounded text-xs mb-1"><div className="font-mono">📄 {file.name}</div><div className="text-muted-foreground font-mono text-[10px]">{file.content}</div></div>
                  ))}
                </div>
              ) : null}
              
              {simulationData.type === 'web_app_test' ? (
                <div className="bg-cyan-500/5 border border-cyan-500/30 rounded-lg p-4">
                  <h4 className="font-bold text-cyan-400 text-sm mb-2 flex items-center gap-2"><Globe className="w-4 h-4" /> {language === 'ar' ? 'تطبيق الويب' : 'Web App'}</h4>
                  <p className="text-xs text-muted-foreground">🔗 {simulationData.url}</p>
                  {simulationData.forms?.map((form: any, i: number) => <div key={i} className="text-xs p-0.5 bg-secondary/10 rounded mt-1">📝 {form.id}: {form.fields?.join(', ')}</div>)}
                </div>
              ) : null}
              
              {simulationData.type === 'vulnerability_scan' ? (
                <div className="bg-red-500/5 border border-red-500/30 rounded-lg p-4">
                  <h4 className="font-bold text-red-400 text-sm mb-2 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {language === 'ar' ? 'الثغرات' : 'Vulnerabilities'}</h4>
                  {simulationData.findings?.map((f: any, i: number) => (
                    <div key={i} className={`p-1 rounded text-xs mb-0.5 ${f.severity === 'critical' ? 'bg-red-500/20 border border-red-500/30' : f.severity === 'high' ? 'bg-orange-500/20 border border-orange-500/30' : 'bg-yellow-500/20 border border-yellow-500/30'}`}>
                      <div className="flex justify-between"><span className="font-bold">{f.title}</span><span className={`text-[10px] px-1 rounded ${f.severity === 'critical' ? 'bg-red-500/30 text-red-400' : f.severity === 'high' ? 'bg-orange-500/30 text-orange-400' : 'bg-yellow-500/30 text-yellow-400'}`}>{f.severity}</span></div>
                      <div className="text-muted-foreground text-[10px]">{f.description}</div>
                    </div>
                  ))}
                </div>
              ) : null}
              
              {simulationData.type === 'phishing' && (
                <div className="bg-pink-500/5 border border-pink-500/30 rounded-lg p-4">
                  <h4 className="font-bold text-pink-400 text-sm mb-2 flex items-center gap-2"><Brain className="w-4 h-4" /> {language === 'ar' ? 'قوالب الفيشينغ' : 'Phishing Templates'}</h4>
                  {simulationData.templates?.map((t: any, i: number) => (
                    <div key={i} className="p-1.5 bg-secondary/10 rounded text-xs mb-1"><div className="font-bold">{t.subject}</div><div className="text-muted-foreground text-[10px]">{t.content}</div></div>
                  ))}
                </div>
              )}
              
              {simulationData.type === 'full_penetration' && (
                <div className="bg-red-500/5 border border-red-500/30 rounded-lg p-4">
                  <h4 className="font-bold text-red-400 text-sm mb-2 flex items-center gap-2"><Sword className="w-4 h-4" /> {language === 'ar' ? 'مراحل الاختراق' : 'Penetration Phases'}</h4>
                  {simulationData.phases?.map((p: any, i: number) => (
                    <div key={i} className="p-1.5 bg-secondary/10 rounded text-xs mb-1"><span className="font-bold">{p.name}</span>: {p.steps?.join(' → ')}</div>
                  ))}
                </div>
              )}
            </div>
            
            {/* الحلول المقترحة للمهام الجماعية */}
            {selectedTask.type === 'team' && simulationData.solutions && (
              <div className="mt-4 bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                <h4 className="font-bold text-purple-400 text-sm mb-2 flex items-center gap-2"><CheckCircle className="w-4 h-4" /> {language === 'ar' ? 'خطوات الحل المقترحة' : 'Proposed Solution Steps'}</h4>
                <div className="space-y-1">
                  {simulationData.solutions.map((solution: any, index: number) => (
                    <div key={index} className={`p-1.5 rounded text-xs ${index <= currentStep ? 'bg-green-500/20 border border-green-500/30 text-foreground' : 'bg-secondary/10 text-muted-foreground'}`}>
                      <span className="font-bold">خطوة {index + 1}:</span> {solution.text}
                      {index === currentStep && <span className="text-primary text-[10px] ml-2">👈 {language === 'ar' ? 'أنت هنا' : 'You are here'}</span>}
                    </div>
                  ))}
                </div>
                
                <div className="flex gap-2 mt-3">
                  <button onClick={prevSimulationStep} disabled={currentStep === 0} className="px-3 py-1 bg-secondary/20 text-muted-foreground rounded-lg text-xs hover:bg-secondary/30 transition disabled:opacity-50">{tChallenges.prevStep}</button>
                  <button onClick={nextSimulationStep} disabled={currentStep >= (simulationData.solutions?.length || 1) - 1} className="px-3 py-1 bg-primary text-white rounded-lg text-xs hover:bg-primary/90 transition disabled:opacity-50">{tChallenges.nextStep}</button>
                  <span className="text-xs text-muted-foreground flex items-center ml-auto">{currentStep + 1} {tChallenges.of} {simulationData.solutions?.length || 1}</span>
                </div>
              </div>
            )}
            
            <div className="flex gap-2 mt-4 pt-3 border-t border-border">
              <button onClick={() => { setShowSimulation(false); setSimulationData(null); setSelectedTask(null); }} className="px-3 py-1.5 bg-secondary/20 text-muted-foreground rounded-lg text-sm hover:bg-secondary/30 transition">{tChallenges.close}</button>
              <button onClick={() => { completeTask(selectedTask.id); setShowSimulation(false); setSimulationData(null); setSelectedTask(null); }} className="flex-1 py-1.5 bg-green-500/20 text-green-400 hover:bg-green-500/30 rounded-lg text-sm transition flex items-center justify-center gap-1">
                <Check className="w-4 h-4" /> {tChallenges.completeTask}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* ====== نافذة الشات ====== */}
      {showChat && hasJoined && (
        <div className="fixed bottom-4 right-4 w-96 max-w-full bg-card border border-border rounded-2xl shadow-2xl z-50 flex flex-col max-h-96">
          <div className="flex justify-between items-center p-3 border-b border-border">
            <h3 className="font-bold flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-primary" />
              {tChallenges.chat} - {userTeam === 'blue' ? '🛡️ الدفاع' : '⚔️ الهجوم'}
              <span className="text-[10px] text-muted-foreground">🤖 بوت مراقبة نشط</span>
            </h3>
            <button onClick={() => setShowChat(false)} className="text-muted-foreground hover:text-white transition"><X className="w-4 h-4" /></button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-3 space-y-1 max-h-60 min-h-40">
            {chatMessages.filter(m => m.team === userTeam).length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-4">{language === 'ar' ? 'لا توجد رسائل بعد' : 'No messages yet'}</p>
            ) : (
              chatMessages.filter(m => m.team === userTeam).map((msg) => (
                <div key={msg.id} className={`text-xs p-1.5 rounded ${msg.isBot ? 'bg-primary/10 border border-primary/20' : msg.isHelpRequest ? 'bg-amber-500/10 border border-amber-500/30' : msg.isSystem ? 'bg-secondary/10' : 'bg-secondary/5'}`}>
                  <div className="flex items-center gap-1">
                    <span className="font-bold">{msg.isBot ? '🤖' : msg.isHelpRequest ? '🆘' : msg.username}</span>
                    <span className="text-[10px] text-muted-foreground">{new Date(msg.timestamp).toLocaleTimeString()}</span>
                    {msg.isHelpRequest && <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1 rounded">طلب مساعدة</span>}
                  </div>
                  <div className="text-foreground">{msg.message}</div>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>
          
          <div className="p-2 border-t border-border flex gap-1">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendChatMessage()}
              placeholder={language === 'ar' ? 'اكتب رسالة... (الروابط محجوبة)' : 'Type a message... (links blocked)'}
              className="flex-1 px-2 py-1 bg-background/50 border border-border rounded-lg text-sm outline-none focus:ring-1 focus:ring-primary"
            />
            <button onClick={sendChatMessage} className="px-2 py-1 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition flex items-center gap-1">
              <Send className="w-3 h-3" />
            </button>
          </div>
          
          <div className="text-[10px] text-muted-foreground p-1 text-center border-t border-border flex items-center justify-center gap-1">
            <Bot className="w-3 h-3 text-primary" />
            {language === 'ar' ? '🤖 البوت يراقب ويمنع الروابط الضارة' : '🤖 Bot monitors and blocks malicious links'}
            <Ban className="w-3 h-3 text-red-400" />
          </div>
        </div>
      )}
      
      {/* ====== نافذة تفاصيل المهمة ====== */}
      {showTaskDetails && selectedTask && !showSimulation && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-40 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2"><Target className="w-5 h-5 text-primary" /> {tChallenges.details}</h2>
              <button onClick={() => { setShowTaskDetails(false); setSelectedTask(null); }} className="text-muted-foreground hover:text-white transition"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${selectedTask.category === 'defense' ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                  {typeof selectedTask.icon === 'function' ? <selectedTask.icon className="w-5 h-5" /> : <Target className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-bold">{selectedTask.title}</h3>
                  <p className="text-sm text-muted-foreground">{selectedTask.description}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="bg-secondary/10 rounded-lg p-2 text-center"><div className="text-muted-foreground">{tChallenges.difficulty}</div><div>{'⭐'.repeat(selectedTask.difficulty || 2)}</div></div>
                <div className="bg-secondary/10 rounded-lg p-2 text-center"><div className="text-muted-foreground">{tChallenges.points}</div><div>{selectedTask.points}</div></div>
                <div className="bg-secondary/10 rounded-lg p-2 text-center"><div className="text-muted-foreground">{tChallenges.teamPointsLabel}</div><div className="text-purple-400">+{selectedTask.teamPoints}</div></div>
                <div className="bg-secondary/10 rounded-lg p-2 text-center"><div className="text-muted-foreground">{language === 'ar' ? 'النوع' : 'Type'}</div><div>{selectedTask.type === 'team' ? tChallenges.team : tChallenges.individual}</div></div>
              </div>
              
              {selectedTask.steps && (
                <div><p className="text-sm font-bold text-muted-foreground mb-1">{tChallenges.steps}</p>
                  <ul className="space-y-1">{selectedTask.steps.map((s: string, i: number) => <li key={i} className="text-sm flex items-start gap-2 p-1.5 bg-secondary/10 rounded"><span className="w-5 h-5 bg-primary/20 rounded-full flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">{i+1}</span>{s}</li>)}</ul>
                </div>
              )}
              
              {selectedTask.hints && (
                <div><button onClick={() => setShowHint(!showHint)} className="text-sm text-primary hover:text-primary/80 transition flex items-center gap-2">{showHint ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}{showHint ? tChallenges.hideHint : tChallenges.showHint}</button>
                  {showHint && <ul className="mt-1 space-y-0.5">{selectedTask.hints.map((h: string, i: number) => <li key={i} className="text-sm text-muted-foreground flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded p-1.5"><span className="text-amber-400">💡</span> {h}</li>)}</ul>}
                </div>
              )}
              
              <div className="flex gap-2 pt-3 border-t border-border">
                <button onClick={() => { setShowTaskDetails(false); setSelectedTask(null); setShowHint(false); }} className="flex-1 py-1.5 bg-secondary/20 text-muted-foreground rounded-lg hover:bg-secondary/30 transition">{tChallenges.close}</button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes gradient-xy { 0%, 100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
        .animate-gradient-xy { background-size: 400% 400%; animation: gradient-xy 15s ease infinite; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </div>
  );
}