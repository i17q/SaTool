import { useState, useEffect } from "react";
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
  Server as ServerIcon, Database as DatabaseIcon
} from "lucide-react";

// ====== بيانات المهام مع شبكات وهمية ======
const ALL_TASKS = {
  // 🛡️ مهام الدفاع (الفريق الأزرق)
  defense: [
    {
      id: 'def-1',
      title: '🛡️ استكشاف الشبكة الدفاعية',
      description: 'قم بمسح الشبكة الوهمية وتحديد الأجهزة المتصلة والمنافذ المفتوحة',
      icon: Network,
      type: 'individual',
      points: 15,
      teamPoints: 10,
      category: 'defense',
      difficulty: 2,
      completed: false,
      // 🖥️ شبكة وهمية
      simulation: {
        type: 'network_scan',
        network: '192.168.1.0/24',
        devices: [
          { ip: '192.168.1.1', name: 'Gateway', status: 'online', services: ['DHCP', 'DNS'] },
          { ip: '192.168.1.10', name: 'Web Server', status: 'online', services: ['HTTP', 'HTTPS', 'SSH'] },
          { ip: '192.168.1.20', name: 'Database Server', status: 'online', services: ['MySQL', 'PostgreSQL'] },
          { ip: '192.168.1.30', name: 'Workstation-1', status: 'online', services: ['SMB', 'RDP'] },
          { ip: '192.168.1.40', name: 'Workstation-2', status: 'offline', services: [] },
          { ip: '192.168.1.50', name: 'Firewall', status: 'online', services: ['SSH'] },
        ],
        openPorts: [22, 80, 443, 3306, 5432, 445, 3389],
        vulnerableServices: ['SSH v2.0', 'Apache 2.4.49', 'MySQL 5.7']
      },
      steps: [
        'افتح أداة Nmap (محاكاة)',
        'شغل الأمر: nmap -sV -p- 192.168.1.0/24',
        'حدد الأجهزة المتصلة (أي IPs ظهرت)',
        'حدد المنافذ المفتوحة والخدمات المشغلة',
        'اكتب تقريراً بالأجهزة المكتشفة'
      ],
      hints: ['ابحث عن IPs التي تبدأ بـ 192.168.1', 'المنافذ الشائعة: 22 SSH, 80 HTTP, 443 HTTPS', 'الأجهزة الـ offline لا تستجيب للـ ping']
    },
    {
      id: 'def-2',
      title: '🛡️ تحليل سجلات الهجوم',
      description: 'حلل سجلات الوصول الوهمية وحدد محاولات الاختراق والأنشطة المشبوهة',
      icon: Eye,
      type: 'individual',
      points: 20,
      teamPoints: 12,
      category: 'defense',
      difficulty: 3,
      completed: false,
      simulation: {
        type: 'log_analysis',
        logs: [
          { time: '10:23:15', ip: '192.168.1.100', event: 'Failed password for root', severity: 'high' },
          { time: '10:23:45', ip: '192.168.1.100', event: 'Failed password for admin', severity: 'high' },
          { time: '10:24:10', ip: '192.168.1.100', event: 'Failed password for user', severity: 'medium' },
          { time: '10:25:30', ip: '10.0.0.50', event: 'Successful login for admin', severity: 'low' },
          { time: '10:26:00', ip: '10.0.0.50', event: 'Accessed /etc/passwd', severity: 'critical' },
          { time: '10:27:15', ip: '192.168.1.105', event: 'SQL Injection attempt', severity: 'high' },
          { time: '10:28:00', ip: '192.168.1.105', event: 'XSS attempt on login page', severity: 'medium' },
          { time: '10:29:30', ip: '192.168.1.110', event: 'Normal user login', severity: 'low' },
        ],
        suspiciousIPs: ['192.168.1.100', '192.168.1.105', '10.0.0.50'],
        attackPatterns: ['Brute Force', 'SQL Injection', 'XSS', 'Privilege Escalation']
      },
      steps: [
        'افتح ملف السجلات (الموجود في المحاكاة)',
        'ابحث عن محاولات تسجيل دخول فاشلة',
        'حدد عناوين IP المشبوهة',
        'صنف الأحداث حسب الخطورة (عالية، متوسطة، منخفضة)',
        'اكتب تقريراً بالأنشطة المشبوهة'
      ],
      hints: ['ابحث عن "Failed password"', 'IPs المتكررة تعني هجوم Brute Force', 'الأحداث الحرجة تحتاج تدخل فوري']
    },
    {
      id: 'def-3',
      title: '🛡️ إعداد جدار ناري (جماعي)',
      description: 'بالتعاون مع فريقك، قوموا بإعداد قواعد جدار ناري لحماية الشبكة الوهمية',
      icon: ShieldIcon,
      type: 'team',
      points: 25,
      teamPoints: 15,
      category: 'defense',
      difficulty: 3,
      completed: false,
      simulation: {
        type: 'firewall',
        network: '192.168.1.0/24',
        currentRules: [
          { id: 1, from: 'any', to: '192.168.1.10', port: 80, action: 'ALLOW' },
          { id: 2, from: 'any', to: '192.168.1.10', port: 443, action: 'ALLOW' },
          { id: 3, from: 'any', to: '192.168.1.20', port: 3306, action: 'ALLOW' },
          { id: 4, from: 'any', to: 'any', port: 22, action: 'ALLOW' },
        ],
        threats: [
          { from: '192.168.1.100', to: '192.168.1.10', port: 22, count: 150 },
          { from: '192.168.1.105', to: '192.168.1.20', port: 3306, count: 89 },
          { from: '10.0.0.50', to: '192.168.1.10', port: 443, count: 45 },
        ]
      },
      steps: [
        'حدد القواعد الحالية في الجدار الناري',
        'حدد التهديدات الأكثر خطورة (أعلى عدد محاولات)',
        'أضف قواعد لمنع IPs المشبوهة',
        'طبّق القواعد واختبر فعاليتها',
        'وثق القواعد الجديدة'
      ],
      hints: ['ركز على IPs التي تحاول أكثر من 50 مرة', 'استخدم DENY بدلاً من ALLOW للقواعد الجديدة', 'احتفظ بالقواعد الأساسية (HTTP, HTTPS)']
    },
    {
      id: 'def-4',
      title: '🛡️ تشفير البيانات السرية',
      description: 'قم بتشفير ملف سري وهمي باستخدام GPG وأرسله بشكل آمن',
      icon: Key,
      type: 'individual',
      points: 20,
      teamPoints: 10,
      category: 'defense',
      difficulty: 3,
      completed: false,
      simulation: {
        type: 'encryption',
        files: [
          { name: 'secret_passwords.txt', content: 'admin: SuperSecret123\nuser: Password123\ndb: DatabasePass!' },
          { name: 'api_keys.txt', content: 'API_KEY: sk-1234567890\nSECRET: abcdefghijklmnop' },
          { name: 'server_config.conf', content: 'PORT=8080\nDB_HOST=localhost\nDB_USER=root' },
        ],
        encryptionMethods: ['GPG', 'AES-256', 'OpenSSL']
      },
      steps: [
        'اختر ملفاً سرياً من القائمة',
        'استخدم GPG لتشفير الملف',
        'ضع كلمة مرور قوية للتشفير',
        'أرسل الملف المشفر للفريق (محاكاة)',
        'تأكد من أن الملف مشفر بشكل صحيح'
      ],
      hints: ['استخدم gpg -c file.txt', 'كلمة المرور يجب أن تكون 8 أحرف على الأقل', 'الملف المشفر ينتهي بـ .gpg']
    },
    {
      id: 'def-5',
      title: '🛡️ حماية الشبكة المتقدمة (جماعي)',
      description: 'كفريق، قوموا بتطبيق إجراءات أمنية شاملة لحماية الشبكة الوهمية من هجوم شامل',
      icon: Server,
      type: 'team',
      points: 35,
      teamPoints: 25,
      category: 'defense',
      difficulty: 4,
      completed: false,
      simulation: {
        type: 'advanced_defense',
        network: '192.168.1.0/24',
        attackVectors: [
          { type: 'DDoS', target: '192.168.1.10', intensity: 'high' },
          { type: 'Brute Force', target: '192.168.1.20', intensity: 'medium' },
          { type: 'Man-in-the-Middle', target: '192.168.1.0/24', intensity: 'low' },
          { type: 'Malware', target: '192.168.1.30', intensity: 'critical' },
        ],
        defenses: ['Firewall', 'IDS/IPS', 'Antivirus', 'Encryption', 'Access Control']
      },
      steps: [
        'قسّموا المهام بين أعضاء الفريق',
        'طبّقوا جداراً نارياً على جميع الخوادم',
        'فعّلوا نظام كشف التسلل (IDS)',
        'نفذوا تحديثات أمنية عاجلة',
        'وثقوا جميع الإجراءات المتخذة'
      ],
      hints: ['ركز على الهجمات الحرجة أولاً', 'استخدم أكثر من طبقة حماية', 'وثق كل خطوة تتخذونها']
    }
  ],
  
  // ⚔️ مهام الهجوم (الفريق الأحمر)
  attack: [
    {
      id: 'att-1',
      title: '⚔️ استكشاف الشبكة الهجومية',
      description: 'قم بمسح الشبكة الوهمية وتحديد نقاط الضعف والأهداف المحتملة للهجوم',
      icon: Swords,
      type: 'individual',
      points: 15,
      teamPoints: 10,
      category: 'attack',
      difficulty: 2,
      completed: false,
      simulation: {
        type: 'network_scan_attack',
        network: '10.0.0.0/24',
        devices: [
          { ip: '10.0.0.1', name: 'Gateway', status: 'online', services: ['DHCP', 'DNS'] },
          { ip: '10.0.0.10', name: 'Target Server', status: 'online', services: ['HTTP', 'HTTPS', 'FTP'] },
          { ip: '10.0.0.20', name: 'Database', status: 'online', services: ['MongoDB', 'Redis'] },
          { ip: '10.0.0.30', name: 'Admin Workstation', status: 'online', services: ['RDP', 'SMB'] },
          { ip: '10.0.0.40', name: 'Backup Server', status: 'offline', services: [] },
        ],
        vulnerabilities: [
          { target: '10.0.0.10', port: 21, service: 'FTP', vuln: 'Anonymous login allowed' },
          { target: '10.0.0.10', port: 80, service: 'HTTP', vuln: 'Directory listing enabled' },
          { target: '10.0.0.20', port: 27017, service: 'MongoDB', vuln: 'Default credentials' },
          { target: '10.0.0.30', port: 3389, service: 'RDP', vuln: 'Weak password policy' },
        ]
      },
      steps: [
        'افتح أداة Nmap (محاكاة)',
        'شغل: nmap -sV -p- 10.0.0.0/24',
        'حدد الأجهزة المتصلة والخدمات المشغلة',
        'حدد نقاط الضعف المحتملة في كل جهاز',
        'اكتب تقريراً بالأهداف المحتملة للهجوم'
      ],
      hints: ['ابحث عن الخدمات الضعيفة مثل FTP', 'المنافذ المفتوحة الغريبة قد تكون ثغرات', 'الأجهزة الـ offline ليست أهدافاً حالياً']
    },
    {
      id: 'att-2',
      title: '⚔️ اختبار اختراق التطبيق',
      description: 'قم باختبار اختراق تطبيق ويب وهمي وابحث عن ثغرات XSS و SQL Injection',
      icon: Bug,
      type: 'individual',
      points: 20,
      teamPoints: 12,
      category: 'attack',
      difficulty: 3,
      completed: false,
      simulation: {
        type: 'web_app_test',
        url: 'http://target-app.local',
        forms: [
          { id: 'login', fields: ['username', 'password'] },
          { id: 'search', fields: ['query'] },
          { id: 'comment', fields: ['name', 'email', 'message'] },
        ],
        vulnerabilities: [
          { type: 'XSS', field: 'search', payload: '<script>alert("XSS")</script>' },
          { type: 'SQL Injection', field: 'login_username', payload: "' OR 1=1--" },
          { type: 'File Upload', field: 'avatar', payload: 'malicious.php' },
        ]
      },
      steps: [
        'افتح تطبيق الويب الوهمي',
        'جرب إدخال <script>alert(1)</script> في حقل البحث',
        'جرب إدخال \' OR 1=1-- في حقل اسم المستخدم',
        'جرب رفع ملف PHP بدلاً من صورة',
        'سجل جميع الثغرات المكتشفة'
      ],
      hints: ['جرب حقول البحث والتعليقات أولاً', 'استخدم Burp Suite لتعديل الطلبات', 'الثغرات البسيطة قد تؤدي إلى اختراق كامل']
    },
    {
      id: 'att-3',
      title: '⚔️ هجوم الهندسة الاجتماعية (جماعي)',
      description: 'كفريق، قوموا بتصميم وتنفيذ حملة فيشينغ وهمية لاختبار وعي الفريق الآخر',
      icon: Brain,
      type: 'team',
      points: 25,
      teamPoints: 15,
      category: 'attack',
      difficulty: 3,
      completed: false,
      simulation: {
        type: 'phishing',
        templates: [
          { subject: '🔐 تحديث أمني عاجل - مطلوب تغيير كلمة المرور', content: 'نظام الأمان يطلب منك تحديث كلمة المرور خلال 24 ساعة...' },
          { subject: '📦 تأكيد طلبية جديدة - رقم #38291', content: 'تم استلام طلبية جديدة باسمك، يرجى تأكيدها...' },
          { subject: '💰 فائز بالجائزة الكبرى!', content: 'تهانينا! لقد فزت بجائزة 10000$، يرجى تسجيل بياناتك...' },
        ],
        targets: ['team_member_1', 'team_member_2', 'team_member_3']
      },
      steps: [
        'اختاروا قالباً للبريد الإلكتروني',
        'أنشئوا بريداً إلكترونياً احترافياً ومقنعاً',
        'أرسلوه لأعضاء الفريق الآخر (محاكاة)',
        'تتبعوا من وقع في الفخ',
        'حللوا النتائج واكتبوا تقريراً'
      ],
      hints: ['استخدموا مواضيع عاجلة ومقنعة', 'أضيفوا شعارات وهمية لشركات معروفة', 'لا ترسلوا روابط ضارة حقيقية']
    },
    {
      id: 'att-4',
      title: '⚔️ تحليل الثغرات المتقدمة',
      description: 'استخدم أدوات تحليل الثغرات لتحديد نقاط الضعف في نظام مستهدف وهمي',
      icon: AlertTriangle,
      type: 'individual',
      points: 20,
      teamPoints: 10,
      category: 'attack',
      difficulty: 3,
      completed: false,
      simulation: {
        type: 'vulnerability_scan',
        target: '10.0.0.10',
        findings: [
          { severity: 'critical', title: 'Remote Code Execution', description: 'Apache 2.4.49 ثغرة RCE' },
          { severity: 'high', title: 'SQL Injection', description: 'تطبيق الويب يحتوي على SQL Injection' },
          { severity: 'medium', title: 'Cross-Site Scripting', description: 'XSS في صفحة التعليقات' },
          { severity: 'low', title: 'Directory Listing', description: 'مجلدات حساسة مرئية للعموم' },
          { severity: 'info', title: 'Server Fingerprint', description: 'الخادم يعرض إصدار Apache' },
        ],
        recommendedActions: [
          'تحديث Apache إلى 2.4.50+',
          'تنفيذ prepared statements في التطبيق',
          'تشفير مخرجات HTML',
          'إيقاف Directory Listing',
        ]
      },
      steps: [
        'افتح أداة OpenVAS (محاكاة)',
        'قم بمسح النظام المستهدف 10.0.0.10',
        'حلل التقرير وحدد الثغرات حسب الخطورة',
        'رتب الثغرات من الأكثر خطورة إلى الأقل',
        'اقترح إجراءات علاجية لكل ثغرة'
      ],
      hints: ['الثغرات الحرجة (critical) يجب معالجتها أولاً', 'انظر إلى الإجراءات المقترحة لحل كل ثغرة', 'بعض الثغرات البسيطة قد تؤدي إلى ثغرات خطيرة']
    },
    {
      id: 'att-5',
      title: '⚔️ اختراق آمن متكامل (جماعي)',
      description: 'كفريق، قوموا بمحاكاة هجوم اختراق كامل على بيئة وهمية آمنة مع توثيق جميع الخطوات',
      icon: Sword,
      type: 'team',
      points: 35,
      teamPoints: 25,
      category: 'attack',
      difficulty: 4,
      completed: false,
      simulation: {
        type: 'full_penetration',
        environment: '10.0.0.0/24',
        phases: [
          { name: 'Reconnaissance', steps: ['مسح الشبكة', 'تحديد الأهداف'] },
          { name: 'Scanning', steps: ['مسح المنافذ', 'تحليل الخدمات'] },
          { name: 'Exploitation', steps: ['استغلال الثغرات', 'الحصول على وصول'] },
          { name: 'Post-Exploitation', steps: ['تصعيد الصلاحيات', 'جمع المعلومات'] },
        ],
        tools: ['Nmap', 'Metasploit', 'Hydra', 'Burp Suite']
      },
      steps: [
        'خططوا لاستراتيجية الهجوم الكاملة',
        'نفذوا المراحل الأربع (Reconnaissance → Post-Exploitation)',
        'وثقوا جميع الخطوات المتخذة بالتفصيل',
        'قدموا تقريراً شاملاً للفريق الآخر'
      ],
      hints: ['ابدأوا بمسح الشبكة أولاً', 'حددوا الهدف الأضعف للاختراق', 'التوثيق الجيد يظهر الاحترافية']
    }
  ]
};

// ====== بيانات المواسم ======
const seasonsData = [
  {
    id: 'season-1',
    name: 'الموسم الأول',
    nameEn: 'Season 1',
    startDate: new Date('2026-07-01'),
    endDate: new Date('2026-08-31'),
    isActive: true,
    challenges: []
  }
];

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
    return saved ? JSON.parse(saved) : { blue: 0, red: 0 };
  });
  
  // ====== حالة اللاعبين ======
  const [players, setPlayers] = useState<any[]>(() => {
    const saved = localStorage.getItem('season_players');
    return saved ? JSON.parse(saved) : [];
  });
  
  // ====== حالة المهام حسب الفريق ======
  const [tasks, setTasks] = useState<any[]>(() => {
    const saved = localStorage.getItem('season_tasks');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.length > 0) return parsed;
    }
    return [];
  });
  
  // ====== حالة المحاكاة ======
  const [showSimulation, setShowSimulation] = useState(false);
  const [simulationData, setSimulationData] = useState<any>(null);
  const [simulationStep, setSimulationStep] = useState(0);
  
  // ====== حالة الموسم ======
  const [currentSeason] = useState(seasonsData[0]);
  const [timeRemaining, setTimeRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [showTaskDetails, setShowTaskDetails] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('challenges_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  
  // ====== تحميل مهام الفريق عند الانضمام ======
  useEffect(() => {
    if (userTeam && tasks.length === 0) {
      const teamTasks = userTeam === 'blue' ? ALL_TASKS.defense : ALL_TASKS.attack;
      setTasks(teamTasks);
      localStorage.setItem('season_tasks', JSON.stringify(teamTasks));
    }
  }, [userTeam]);
  
  // ====== حساب الوقت المتبقي ======
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const diff = currentSeason.endDate.getTime() - now.getTime();
      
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
  }, [currentSeason]);
  
  // ====== حفظ المهام ======
  useEffect(() => {
    if (tasks.length > 0) {
      localStorage.setItem('season_tasks', JSON.stringify(tasks));
    }
  }, [tasks]);
  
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
    
    // تحميل مهام الفريق
    const teamTasks = teamId === 'blue' ? ALL_TASKS.defense : ALL_TASKS.attack;
    setTasks(teamTasks);
    localStorage.setItem('season_tasks', JSON.stringify(teamTasks));
    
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
  };
  
  // ====== إكمال مهمة ======
  const completeTask = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.completed) return;
    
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
    
    alert(`✅ ${language === 'ar' ? 'تم إكمال المهمة!' : 'Task completed!'} 
    ${language === 'ar' ? `+${points} نقطة فردية، +${teamPoints} للفريق` : `+${points} personal points, +${teamPoints} for team`}`);
  };
  
  // ====== فتح المحاكاة ======
  const openSimulation = (task: any) => {
    setSelectedTask(task);
    setSimulationData(task.simulation);
    setSimulationStep(0);
    setShowSimulation(true);
    setShowTaskDetails(false);
  };
  
  // ====== الحصول على لون الفريق ======
  const getTeamColor = (teamId: string) => {
    return teamId === 'blue' ? 'text-blue-400' : 'text-red-400';
  };
  
  const getTeamBorder = (teamId: string) => {
    return teamId === 'blue' ? 'border-blue-500/30' : 'border-red-500/30';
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
    search: language === 'ar' ? '🔍 ابحث عن مهمة...' : '🔍 Search tasks...',
    all: language === 'ar' ? 'الكل' : 'All',
    noResults: language === 'ar' ? 'لا توجد نتائج' : 'No results found',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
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
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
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
  
  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-red-900/20 animate-gradient-xy"></div>
      
      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        {/* رأس الصفحة */}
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
            <div className="relative">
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
            </div>
            
            <button onClick={() => setShowLeaderboard(!showLeaderboard)} className={`px-3 py-2 rounded-xl text-sm transition flex items-center gap-2 ${showLeaderboard ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'}`}>
              <Trophy className="w-4 h-4" /> {tChallenges.leaderboard}
            </button>
          </div>
        </div>
        
        {/* ════════════════════════════════════ */}
        {/* ✅ اختيار الفريق */}
        {/* ════════════════════════════════════ */}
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
        
        {/* ════════════════════════════════════ */}
        {/* ✅ لوحة المعلومات */}
        {/* ════════════════════════════════════ */}
        {hasJoined && userTeam && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className={`bg-card/80 backdrop-blur-sm border ${getTeamBorder(userTeam)} rounded-2xl p-6 text-center`}>
              <div className={`text-4xl mb-2 ${getTeamColor(userTeam)}`}>{userTeam === 'blue' ? '🛡️' : '⚔️'}</div>
              <div className={`font-bold ${getTeamColor(userTeam)}`}>{getTeamName(userTeam)}</div>
              <div className="text-sm text-muted-foreground">{language === 'ar' ? 'فريقك الحالي' : 'Your Team'}</div>
            </div>
            
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-6 text-center">
              <div className="flex items-center justify-center gap-2 text-amber-400 mb-2"><Clock className="w-5 h-5" /><span className="font-bold">{tChallenges.timeLeft}</span></div>
              <div className="flex justify-center gap-4 text-2xl font-mono">
                <div><span className="text-amber-400">{String(timeRemaining.days).padStart(2, '0')}</span><span className="text-xs text-muted-foreground block">{tChallenges.days}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.hours).padStart(2, '0')}</span><span className="text-xs text-muted-foreground block">{tChallenges.hours}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.minutes).padStart(2, '0')}</span><span className="text-xs text-muted-foreground block">{tChallenges.minutes}</span></div>
                <span className="text-muted-foreground">:</span>
                <div><span className="text-amber-400">{String(timeRemaining.seconds).padStart(2, '0')}</span><span className="text-xs text-muted-foreground block">{tChallenges.seconds}</span></div>
              </div>
            </div>
            
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-6">
              <div className="text-center mb-2"><span className="font-bold">{tChallenges.teamPoints}</span></div>
              <div className="flex justify-center gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-400">{teamScores.blue || 0}</div>
                  <div className="text-xs text-muted-foreground">{tChallenges.blueTeam}</div>
                </div>
                <div className="text-2xl text-muted-foreground">vs</div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-400">{teamScores.red || 0}</div>
                  <div className="text-xs text-muted-foreground">{tChallenges.redTeam}</div>
                </div>
              </div>
              <div className="mt-2 text-center text-sm">
                {teamScores.blue > teamScores.red && <span className="text-blue-400">🛡️ {language === 'ar' ? 'الدفاع يتقدم!' : 'Defense is leading!'}</span>}
                {teamScores.red > teamScores.blue && <span className="text-red-400">⚔️ {language === 'ar' ? 'الهجوم يتقدم!' : 'Attack is leading!'}</span>}
                {teamScores.blue === teamScores.red && <span className="text-muted-foreground">⚖️ {language === 'ar' ? 'تعادل!' : 'Tie!'}</span>}
              </div>
            </div>
          </div>
        )}
        
        {/* ════════════════════════════════════ */}
        {/* ✅ لوحة الشرف */}
        {/* ════════════════════════════════════ */}
        {showLeaderboard && (
          <div className="bg-card/80 backdrop-blur-sm border border-amber-500/30 rounded-2xl p-6 mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2"><Trophy className="w-5 h-5 text-amber-400" /> {tChallenges.leaderboard}</h2>
              <button onClick={() => setShowLeaderboard(false)} className="text-muted-foreground hover:text-white transition"><X className="w-5 h-5" /></button>
            </div>
            
            {topPlayers.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{language === 'ar' ? 'لا يوجد لاعبين بعد' : 'No players yet'}</p>
            ) : (
              <>
                <div className="mb-6">
                  <h3 className="font-bold text-amber-400 mb-3">{tChallenges.topPlayers}</h3>
                  <div className="space-y-2">
                    {topPlayers.map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between p-3 bg-secondary/10 rounded-xl">
                        <div className="flex items-center gap-3">
                          <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${index === 0 ? 'bg-amber-500/30 text-amber-400' : index === 1 ? 'bg-gray-400/30 text-gray-400' : index === 2 ? 'bg-amber-700/30 text-amber-600' : 'bg-secondary/20 text-muted-foreground'}`}>{index + 1}</span>
                          <span className="font-medium">{player.username}</span>
                          <span className={`text-xs ${getTeamColor(player.team)}`}>{player.team === 'blue' ? '🛡️' : '⚔️'}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-muted-foreground">{player.tasksCompleted || 0} {language === 'ar' ? 'مهمة' : 'tasks'}</span>
                          <span className="font-bold text-amber-400">{player.points} {tChallenges.points}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-bold text-blue-400 mb-2">{tChallenges.topBluePlayers}</h4>
                    {topBluePlayers.length === 0 ? <p className="text-sm text-muted-foreground">{language === 'ar' ? 'لا يوجد لاعبين' : 'No players'}</p> : topBluePlayers.map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between p-2 bg-blue-500/5 rounded-lg text-sm"><span>#{index + 1} {player.username}</span><span className="text-blue-400">{player.points}</span></div>
                    ))}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-red-400 mb-2">{tChallenges.topRedPlayers}</h4>
                    {topRedPlayers.length === 0 ? <p className="text-sm text-muted-foreground">{language === 'ar' ? 'لا يوجد لاعبين' : 'No players'}</p> : topRedPlayers.map((player, index) => (
                      <div key={player.id} className="flex items-center justify-between p-2 bg-red-500/5 rounded-lg text-sm"><span>#{index + 1} {player.username}</span><span className="text-red-400">{player.points}</span></div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
        
        {/* ════════════════════════════════════ */}
        {/* ✅ قائمة المهام (حسب الفريق) */}
        {/* ════════════════════════════════════ */}
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Target className="w-6 h-6 text-primary" />
          {tChallenges.tasks}
          <span className="text-sm text-muted-foreground">({tasks.filter(t => t.completed).length}/{tasks.length})</span>
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tasks.length === 0 ? (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Target className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p className="text-lg">{language === 'ar' ? 'لا توجد مهام متاحة لفريقك' : 'No tasks available for your team'}</p>
            </div>
          ) : (
            tasks.map((task) => {
              const Icon = typeof task.icon === 'function' ? task.icon : Target;
              const isCompleted = task.completed;
              const isTeam = task.type === 'team';
              const isDefense = task.category === 'defense';
              
              return (
                <div key={task.id} className={`group bg-card/80 backdrop-blur-sm border rounded-2xl p-6 transition-all hover:scale-[1.02] ${isCompleted ? 'border-green-500/30 bg-green-500/5' : isDefense ? 'border-blue-500/30 hover:border-blue-500/50' : 'border-red-500/30 hover:border-red-500/50'}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isCompleted ? 'bg-green-500/20 text-green-400' : isDefense ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {isTeam && <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full flex items-center gap-1"><Users className="w-3 h-3" /> {tChallenges.team}</span>}
                      {!isTeam && <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">{tChallenges.individual}</span>}
                      {isCompleted && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">{tChallenges.completed}</span>}
                    </div>
                  </div>
                  
                  <h3 className="text-lg font-bold text-foreground mb-2">{task.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{task.description}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${isDefense ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                      {isDefense ? tChallenges.defense : tChallenges.attack}
                    </span>
                    <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3" /> {task.points} {tChallenges.points}
                    </span>
                    {task.teamPoints && (
                      <span className="text-xs bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Users className="w-3 h-3" /> +{task.teamPoints}
                      </span>
                    )}
                  </div>
                  
                  <button onClick={() => { if (isCompleted) { setSelectedTask(task); setShowTaskDetails(true); } else { openSimulation(task); } }} disabled={isCompleted} className={`w-full py-2.5 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 ${isCompleted ? 'bg-green-500/20 text-green-400 cursor-default' : isDefense ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30' : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'}`}>
                    {isCompleted ? <><CheckCircle className="w-4 h-4" /> {tChallenges.completed}</> : <><Play className="w-4 h-4" /> {tChallenges.runSimulation}</>}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
      
      {/* ════════════════════════════════════ */}
      {/* ✅ نافذة المحاكاة */}
      {/* ════════════════════════════════════ */}
      {showSimulation && selectedTask && simulationData && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-primary/30 rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Server className="w-6 h-6 text-primary" />
                {tChallenges.simulation}
              </h2>
              <button onClick={() => { setShowSimulation(false); setSimulationData(null); setSelectedTask(null); setSimulationStep(0); }} className="text-muted-foreground hover:text-white transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="bg-secondary/10 rounded-xl p-4 mb-4">
              <h3 className="text-lg font-bold text-foreground mb-2">{selectedTask.title}</h3>
              <p className="text-sm text-muted-foreground">{selectedTask.description}</p>
            </div>
            
            {/* ✅ عرض بيانات المحاكاة */}
            <div className="space-y-4">
              {/* عرض الشبكة */}
              {simulationData.type === 'network_scan' || simulationData.type === 'network_scan_attack' ? (
                <div className="bg-green-500/5 border border-green-500/30 rounded-xl p-4">
                  <h4 className="font-bold text-green-400 mb-3 flex items-center gap-2"><WifiIcon className="w-4 h-4" /> {language === 'ar' ? 'الشبكة المكتشفة' : 'Network Discovered'}</h4>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">🌐 {simulationData.network}</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {simulationData.devices.map((device: any, idx: number) => (
                        <div key={idx} className={`p-2 rounded-lg text-sm ${device.status === 'online' ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                          <div className="flex items-center justify-between">
                            <span>{device.ip}</span>
                            <span className={`text-xs ${device.status === 'online' ? 'text-green-400' : 'text-red-400'}`}>{device.status === 'online' ? '🟢' : '🔴'}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">{device.name}</div>
                          <div className="text-xs text-muted-foreground">{device.services.join(', ')}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
              
              {/* عرض السجلات */}
              {simulationData.type === 'log_analysis' ? (
                <div className="bg-yellow-500/5 border border-yellow-500/30 rounded-xl p-4">
                  <h4 className="font-bold text-yellow-400 mb-3 flex items-center gap-2"><Terminal className="w-4 h-4" /> {language === 'ar' ? 'سجلات الأحداث' : 'Event Logs'}</h4>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {simulationData.logs.map((log: any, idx: number) => (
                      <div key={idx} className={`text-xs p-1 rounded ${log.severity === 'critical' ? 'bg-red-500/20 text-red-400' : log.severity === 'high' ? 'bg-orange-500/20 text-orange-400' : log.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'}`}>
                        {log.time} | {log.ip} | {log.event} | 🔴 {log.severity}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2 flex-wrap">
                    {simulationData.suspiciousIPs.map((ip: string, idx: number) => (
                      <span key={idx} className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">🚨 {ip}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              
              {/* عرض الجدار الناري */}
              {simulationData.type === 'firewall' ? (
                <div className="bg-blue-500/5 border border-blue-500/30 rounded-xl p-4">
                  <h4 className="font-bold text-blue-400 mb-3 flex items-center gap-2"><ShieldIcon className="w-4 h-4" /> {language === 'ar' ? 'قواعد الجدار الناري' : 'Firewall Rules'}</h4>
                  <div className="space-y-1">
                    {simulationData.currentRules.map((rule: any, idx: number) => (
                      <div key={idx} className="text-xs flex items-center justify-between p-1 bg-secondary/10 rounded">
                        <span>{rule.from} → {rule.to}:{rule.port}</span>
                        <span className={rule.action === 'ALLOW' ? 'text-green-400' : 'text-red-400'}>{rule.action}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2">
                    <h5 className="text-xs font-bold text-red-400">{language === 'ar' ? '🚨 التهديدات المكتشفة' : '🚨 Detected Threats'}</h5>
                    {simulationData.threats.map((threat: any, idx: number) => (
                      <div key={idx} className="text-xs text-red-400/70">⚠️ {threat.from} → {threat.to}:{threat.port} ({threat.count} {language === 'ar' ? 'محاولة' : 'attempts'})</div>
                    ))}
                  </div>
                </div>
              ) : null}
              
              {/* عرض التشفير */}
              {simulationData.type === 'encryption' ? (
                <div className="bg-purple-500/5 border border-purple-500/30 rounded-xl p-4">
                  <h4 className="font-bold text-purple-400 mb-3 flex items-center gap-2"><Key className="w-4 h-4" /> {language === 'ar' ? 'الملفات السرية' : 'Secret Files'}</h4>
                  {simulationData.files.map((file: any, idx: number) => (
                    <div key={idx} className="p-2 bg-secondary/10 rounded-lg mb-2">
                      <div className="font-mono text-sm text-foreground">📄 {file.name}</div>
                      <div className="text-xs text-muted-foreground font-mono">{file.content}</div>
                    </div>
                  ))}
                </div>
              ) : null}
              
              {/* عرض التطبيق الوهمي */}
              {simulationData.type === 'web_app_test' ? (
                <div className="bg-cyan-500/5 border border-cyan-500/30 rounded-xl p-4">
                  <h4 className="font-bold text-cyan-400 mb-3 flex items-center gap-2"><Globe className="w-4 h-4" /> {language === 'ar' ? 'تطبيق الويب الهدف' : 'Target Web App'}</h4>
                  <p className="text-sm text-muted-foreground">🔗 {simulationData.url}</p>
                  <div className="mt-2 space-y-1">
                    {simulationData.forms.map((form: any, idx: number) => (
                      <div key={idx} className="text-xs p-1 bg-secondary/10 rounded">📝 {form.id}: {form.fields.join(', ')}</div>
                    ))}
                  </div>
                </div>
              ) : null}
              
              {/* عرض الثغرات */}
              {simulationData.type === 'vulnerability_scan' ? (
                <div className="bg-red-500/5 border border-red-500/30 rounded-xl p-4">
                  <h4 className="font-bold text-red-400 mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {language === 'ar' ? 'الثغرات المكتشفة' : 'Vulnerabilities Found'}</h4>
                  {simulationData.findings.map((finding: any, idx: number) => (
                    <div key={idx} className={`p-2 rounded-lg mb-1 text-sm ${finding.severity === 'critical' ? 'bg-red-500/20 border border-red-500/30' : finding.severity === 'high' ? 'bg-orange-500/20 border border-orange-500/30' : finding.severity === 'medium' ? 'bg-yellow-500/20 border border-yellow-500/30' : 'bg-blue-500/20 border border-blue-500/30'}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{finding.title}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${finding.severity === 'critical' ? 'bg-red-500/30 text-red-400' : finding.severity === 'high' ? 'bg-orange-500/30 text-orange-400' : finding.severity === 'medium' ? 'bg-yellow-500/30 text-yellow-400' : 'bg-blue-500/30 text-blue-400'}`}>{finding.severity}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">{finding.description}</div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
            
            {/* ✅ أزرار التحكم */}
            <div className="flex gap-3 mt-6 pt-4 border-t border-border">
              <button onClick={() => { setShowSimulation(false); setSimulationData(null); setSelectedTask(null); setSimulationStep(0); }} className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition">
                {tChallenges.close}
              </button>
              <button onClick={() => { completeTask(selectedTask.id); setShowSimulation(false); setSimulationData(null); setSelectedTask(null); setSimulationStep(0); }} className="flex-1 py-2 bg-green-500/20 text-green-400 hover:bg-green-500/30 rounded-xl transition flex items-center justify-center gap-2">
                <Check className="w-4 h-4" /> {tChallenges.completeTask}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* ════════════════════════════════════ */}
      {/* ✅ نافذة تفاصيل المهمة */}
      {/* ════════════════════════════════════ */}
      {showTaskDetails && selectedTask && !showSimulation && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2"><Target className="w-6 h-6 text-primary" /> {tChallenges.details}</h2>
              <button onClick={() => { setShowTaskDetails(false); setSelectedTask(null); setShowHint(false); }} className="text-muted-foreground hover:text-white transition"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${selectedTask.category === 'defense' ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'}`}>
                  {typeof selectedTask.icon === 'function' ? <selectedTask.icon className="w-6 h-6" /> : <Target className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{selectedTask.title}</h3>
                  <p className="text-sm text-muted-foreground">{selectedTask.description}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.difficulty}</p>
                  <p className="font-bold">{'⭐'.repeat(selectedTask.difficulty || 2)}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.points}</p>
                  <p className="font-bold">{selectedTask.points}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tChallenges.teamPointsLabel}</p>
                  <p className="font-bold text-purple-400">+{selectedTask.teamPoints}</p>
                </div>
                <div className="bg-secondary/10 rounded-xl p-3 text-center">
                  <p className="text-xs text-muted-foreground">{language === 'ar' ? 'النوع' : 'Type'}</p>
                  <p className="font-bold">{selectedTask.type === 'team' ? tChallenges.team : tChallenges.individual}</p>
                </div>
              </div>
              
              {selectedTask.steps && selectedTask.steps.length > 0 && (
                <div>
                  <p className="text-sm font-bold text-muted-foreground mb-2">{tChallenges.steps}</p>
                  <ul className="space-y-2">
                    {selectedTask.steps.map((step: string, index: number) => (
                      <li key={index} className="text-sm flex items-start gap-2 p-2 bg-secondary/10 rounded-lg">
                        <span className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">{index + 1}</span>
                        {step}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {selectedTask.hints && selectedTask.hints.length > 0 && (
                <div>
                  <button onClick={() => setShowHint(!showHint)} className="text-sm text-primary hover:text-primary/80 transition flex items-center gap-2">
                    {showHint ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    {showHint ? tChallenges.hideHint : tChallenges.showHint}
                  </button>
                  {showHint && (
                    <ul className="mt-2 space-y-1">
                      {selectedTask.hints.map((hint: string, index: number) => (
                        <li key={index} className="text-sm text-muted-foreground flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded-lg p-2">
                          <span className="text-amber-400">💡</span> {hint}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              
              <div className="flex gap-3 pt-4 border-t border-border">
                <button onClick={() => { setShowTaskDetails(false); setSelectedTask(null); setShowHint(false); }} className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition">{tChallenges.close}</button>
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