import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { 
  Shield, 
  Users, 
  Wrench, 
  FolderOpen, 
  Ticket, 
  MessageCircle, 
  ClipboardList, 
  Coins, 
  Upload, 
  Gamepad2, 
  UserCog, 
  Gift, 
  Bot, 
  BarChart3, 
  Lock, 
  FileText,
  Activity,
  Clock,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Star,
  Crown,
  Zap,
  Settings,
  Database,
  Server,
  Globe,
  Mail,
  Bell,
  Calendar,
  ArrowUpRight,
  MoreHorizontal,
  Landmark,
  Wallet,
  DollarSign,
  Key,
  Save,
  X,
  Eye,
  EyeOff,
  LogOut,
  Sun,
  Moon,
  Laptop,
  ChevronDown,
  Trophy,
  Users as UsersIcon,
  MessageSquare,
  Award,
  Target,
  BookOpen,
  FileText as FileTextIcon,
  Plus,
  Trash2,
  Edit,
  Search,
  Filter
} from "lucide-react";

export default function AdminDashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [language, setLanguage] = useState<"ar" | "en">(() => {
    return (localStorage.getItem('admin_language') as "ar" | "en") || "ar";
  });
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('admin_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTools: 0,
    totalCategories: 0,
    totalTickets: 0,
    openTickets: 0,
    totalChats: 0,
    totalWarnings: 0,
    proSubscribers: 0,
    totalPoints: 0,
    treasury: 0,
    submissions: 0
  });
  
  // ====== خزنة الموقع ======
  const [treasury, setTreasury] = useState(0);
  const [addTreasuryAmount, setAddTreasuryAmount] = useState("");
  const [withdrawTreasuryAmount, setWithdrawTreasuryAmount] = useState("");
  const [isTreasuryLoading, setIsTreasuryLoading] = useState(false);
  const [treasuryError, setTreasuryError] = useState("");

  // ====== المسابقات ======
  const [showContestModal, setShowContestModal] = useState(false);
  const [contestTitle, setContestTitle] = useState("");
  const [contestDescription, setContestDescription] = useState("");
  const [contestReward, setContestReward] = useState("");
  const [contestDeadline, setContestDeadline] = useState("");
  const [contestParticipants, setContestParticipants] = useState<any[]>([]);
  const [contestSubmissions, setContestSubmissions] = useState<any[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<any>(null);
  const [submissionScore, setSubmissionScore] = useState("");

  // تحميل البيانات
  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading]);

  useEffect(() => {
    loadStats();
    loadTreasury();
    loadContests();
    loadSubmissions();
  }, []);

  const loadStats = () => {
    const users = JSON.parse(localStorage.getItem('app_users') || '[]');
    const tools = JSON.parse(localStorage.getItem('satool_uploaded_tools') || '[]');
    const categories = ['شبكات', 'تطوير', 'أمان', 'تشفير', 'قواعد بيانات'];
    const tickets = JSON.parse(localStorage.getItem('support_tickets') || '[]');
    const chats = JSON.parse(localStorage.getItem('chat_messages') || '[]');
    const warnings = JSON.parse(localStorage.getItem('chat_warnings') || '[]');
    const submissions = JSON.parse(localStorage.getItem('event_submissions') || '[]');
    
    let totalPoints = 0;
    users.forEach((u: any) => {
      const points = parseInt(localStorage.getItem(`user_points_${u.id}`) || u.points || '0');
      totalPoints += points;
    });

    setStats({
      totalUsers: users.length,
      totalTools: tools.length,
      totalCategories: categories.length,
      totalTickets: tickets.length,
      openTickets: tickets.filter((t: any) => t.status !== 'closed').length,
      totalChats: chats.length,
      totalWarnings: warnings.length,
      proSubscribers: users.filter((u: any) => {
        const plan = localStorage.getItem(`user_plan_${u.id}`);
        return plan === 'pro' || plan === 'lifetime';
      }).length,
      totalPoints: totalPoints,
      treasury: parseInt(localStorage.getItem('treasury') || '0'),
      submissions: submissions.length
    });
  };

  const loadTreasury = () => {
    const treasuryData = parseInt(localStorage.getItem('treasury') || '0');
    setTreasury(treasuryData);
  };

  const loadContests = () => {
    const contests = JSON.parse(localStorage.getItem('contests') || '[]');
    // لا نحتاج لتخزينها حالياً
  };

  const loadSubmissions = () => {
    const submissions = JSON.parse(localStorage.getItem('event_submissions') || '[]');
    setContestSubmissions(submissions);
  };

  // ====== إدارة الخزنة ======
  const handleAddToTreasury = () => {
    const amount = parseInt(addTreasuryAmount);
    if (isNaN(amount) || amount <= 0) {
      setTreasuryError(language === 'ar' ? '❌ أدخل مبلغ صحيح' : '❌ Enter a valid amount');
      return;
    }

    // التحقق من رصيد الأدمن
    if (user && user.points < amount) {
      setTreasuryError(language === 'ar' 
        ? `❌ رصيدك غير كافٍ. لديك ${user.points} نقطة` 
        : `❌ Insufficient balance. You have ${user.points} points`);
      return;
    }

    setIsTreasuryLoading(true);
    setTreasuryError("");

    try {
      // خصم من الأدمن
      if (user) {
        const users = JSON.parse(localStorage.getItem('app_users') || '[]');
        const userIndex = users.findIndex((u: any) => u.id === user.id);
        if (userIndex !== -1) {
          users[userIndex].points -= amount;
          localStorage.setItem('app_users', JSON.stringify(users));
          localStorage.setItem(`user_points_${user.id}`, (user.points - amount).toString());
        }
      }

      // إضافة للخزنة
      const currentTreasury = parseInt(localStorage.getItem('treasury') || '0');
      const newTreasury = currentTreasury + amount;
      localStorage.setItem('treasury', newTreasury.toString());
      
      setTreasury(newTreasury);
      setAddTreasuryAmount("");
      alert(language === 'ar' 
        ? `✅ تم إضافة ${amount} نقطة للخزنة وخصمها من رصيدك` 
        : `✅ Added ${amount} points to treasury and deducted from your balance`);
    } catch (error) {
      console.error("Error adding to treasury:", error);
      setTreasuryError(language === 'ar' ? '❌ حدث خطأ' : '❌ An error occurred');
    }

    setIsTreasuryLoading(false);
    loadStats();
  };

  const handleWithdrawFromTreasury = () => {
    const amount = parseInt(withdrawTreasuryAmount);
    if (isNaN(amount) || amount <= 0) {
      setTreasuryError(language === 'ar' ? '❌ أدخل مبلغ صحيح' : '❌ Enter a valid amount');
      return;
    }

    if (amount > treasury) {
      setTreasuryError(language === 'ar' 
        ? `❌ رصيد الخزنة غير كافٍ. المتاح ${treasury} نقطة` 
        : `❌ Insufficient treasury balance. Available ${treasury} points`);
      return;
    }

    setIsTreasuryLoading(true);
    setTreasuryError("");

    try {
      // سحب من الخزنة وإضافة للأدمن
      const newTreasury = treasury - amount;
      localStorage.setItem('treasury', newTreasury.toString());

      // إضافة للأدمن
      if (user) {
        const users = JSON.parse(localStorage.getItem('app_users') || '[]');
        const userIndex = users.findIndex((u: any) => u.id === user.id);
        if (userIndex !== -1) {
          users[userIndex].points += amount;
          localStorage.setItem('app_users', JSON.stringify(users));
          localStorage.setItem(`user_points_${user.id}`, (user.points + amount).toString());
        }
      }
      
      setTreasury(newTreasury);
      setWithdrawTreasuryAmount("");
      alert(language === 'ar' 
        ? `✅ تم سحب ${amount} نقطة من الخزنة وإضافتها لحسابك` 
        : `✅ Withdrew ${amount} points from treasury and added to your account`);
    } catch (error) {
      console.error("Error withdrawing from treasury:", error);
      setTreasuryError(language === 'ar' ? '❌ حدث خطأ' : '❌ An error occurred');
    }

    setIsTreasuryLoading(false);
    loadStats();
  };

  // ====== تقييم المشاركات ======
  const handleEvaluateSubmission = (submissionId: number, status: "approved" | "rejected", score?: number) => {
    const submissions = JSON.parse(localStorage.getItem('event_submissions') || '[]');
    const index = submissions.findIndex((s: any) => s.id === submissionId || s.userId === submissionId);
    
    if (index !== -1) {
      submissions[index].status = status;
      if (score) {
        submissions[index].score = score;
      }
      localStorage.setItem('event_submissions', JSON.stringify(submissions));
      loadSubmissions();
      alert(language === 'ar' 
        ? '✅ تم تحديث حالة المشاركة' 
        : '✅ Submission status updated');
    }
  };

  // ====== عرض المشاركات ======
  const renderSubmissions = () => {
    if (contestSubmissions.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          <FileTextIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p>{language === 'ar' ? 'لا توجد مشاركات حتى الآن' : 'No submissions yet'}</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {contestSubmissions.map((submission: any, index) => (
          <div key={index} className="bg-secondary/10 rounded-xl p-4 border border-border hover:border-primary/30 transition">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                  {submission.displayName?.[0] || submission.username?.[0] || "U"}
                </div>
                <div>
                  <p className="font-bold">{submission.displayName || submission.username}</p>
                  <p className="text-xs text-muted-foreground">@{submission.username}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  submission.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                  submission.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                  'bg-yellow-500/20 text-yellow-400'
                }`}>
                  {submission.status === 'approved' ? (language === 'ar' ? '✅ مقبول' : '✅ Approved') :
                   submission.status === 'rejected' ? (language === 'ar' ? '❌ مرفوض' : '❌ Rejected') :
                   (language === 'ar' ? '⏳ قيد المراجعة' : '⏳ Pending')}
                </span>
                <span className="text-xs text-muted-foreground">
                  {submission.totalPoints || 0} {language === 'ar' ? 'نقطة' : 'points'}
                </span>
              </div>
            </div>
            
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              {submission.code && (
                <div className="bg-background/50 rounded-lg p-2">
                  <p className="text-xs text-muted-foreground mb-1">{language === 'ar' ? '📝 الكود:' : '📝 Code:'}</p>
                  <pre className="text-xs text-green-400 font-mono truncate max-h-20 overflow-y-auto whitespace-pre-wrap">
                    {submission.code.substring(0, 200)}{submission.code.length > 200 ? '...' : ''}
                  </pre>
                </div>
              )}
              {submission.file && (
                <div className="bg-background/50 rounded-lg p-2">
                  <p className="text-xs text-muted-foreground mb-1">{language === 'ar' ? '📎 الملف:' : '📎 File:'}</p>
                  <p className="text-xs text-blue-400">{submission.file.name}</p>
                  <p className="text-[10px] text-muted-foreground">{(submission.file.size / 1024).toFixed(1)} KB</p>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {submission.status === 'pending' && (
                <>
                  <button
                    onClick={() => handleEvaluateSubmission(submission.userId, 'approved', 500)}
                    className="px-3 py-1 bg-green-500/20 text-green-400 rounded-lg text-xs hover:bg-green-500/30 transition"
                  >
                    {language === 'ar' ? '✅ قبول' : '✅ Approve'}
                  </button>
                  <button
                    onClick={() => handleEvaluateSubmission(submission.userId, 'rejected')}
                    className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-xs hover:bg-red-500/30 transition"
                  >
                    {language === 'ar' ? '❌ رفض' : '❌ Reject'}
                  </button>
                </>
              )}
              {submission.status === 'approved' && (
                <span className="text-xs text-green-400 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  {language === 'ar' ? 'تم التقييم' : 'Evaluated'}
                </span>
              )}
              {submission.status === 'rejected' && (
                <span className="text-xs text-red-400 flex items-center gap-1">
                  <X className="w-3 h-3" />
                  {language === 'ar' ? 'مرفوض' : 'Rejected'}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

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

      localStorage.setItem('admin_theme', theme);
    };

    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') {
        applyTheme();
      }
    };
    mediaQuery.addEventListener('change', handleSystemChange);

    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('admin_language', language);
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  const handleChangePassword = () => {
    setPasswordError("");

    if (!newPassword || newPassword.length < 6) {
      setPasswordError(language === 'ar' ? "❌ كلمة المرور يجب أن تكون 6 أحرف على الأقل" : "❌ Password must be at least 6 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(language === 'ar' ? "❌ كلمة المرور غير متطابقة" : "❌ Passwords do not match");
      return;
    }

    setPasswordLoading(true);

    try {
      const users = JSON.parse(localStorage.getItem('app_users') || '[]');
      const userIndex = users.findIndex((u: any) => u.id === user?.id);
      
      if (userIndex !== -1) {
        users[userIndex].password = newPassword;
        localStorage.setItem('app_users', JSON.stringify(users));
        
        const currentUser = JSON.parse(localStorage.getItem('app_user') || '{}');
        if (currentUser.id === user?.id) {
          localStorage.setItem('app_user', JSON.stringify({
            ...currentUser,
            password: undefined
          }));
        }
        
        alert(language === 'ar' ? '✅ تم تغيير كلمة المرور بنجاح!' : '✅ Password changed successfully!');
        setShowPasswordModal(false);
        setNewPassword("");
        setConfirmPassword("");
        setPasswordError("");
      } else {
        setPasswordError(language === 'ar' ? "❌ لم يتم العثور على المستخدم" : "❌ User not found");
      }
    } catch (error) {
      console.error("Error changing password:", error);
      setPasswordError(language === 'ar' ? "❌ حدث خطأ أثناء تغيير كلمة المرور" : "❌ Error changing password");
    }

    setPasswordLoading(false);
  };

  // ترجمات
  const t = {
    title: language === 'ar' ? '👑 لوحة التحكم' : '👑 Dashboard',
    subtitle: language === 'ar' ? `مرحباً ${user?.displayName || "Administrator"}، إليك ملخص النشاطات` : `Welcome ${user?.displayName || "Administrator"}, here's your activity summary`,
    notifications: language === 'ar' ? 'الإشعارات' : 'Notifications',
    logout: language === 'ar' ? 'تسجيل الخروج' : 'Logout',
    changePassword: language === 'ar' ? 'تغيير كلمة المرور' : 'Change Password',
    newPassword: language === 'ar' ? 'كلمة المرور الجديدة' : 'New Password',
    confirmPassword: language === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm Password',
    cancel: language === 'ar' ? 'إلغاء' : 'Cancel',
    save: language === 'ar' ? 'تغيير كلمة المرور' : 'Change Password',
    passwordMinLength: language === 'ar' ? 'يجب أن تكون 6 أحرف على الأقل' : 'Must be at least 6 characters',
    languageLabel: language === 'ar' ? 'اللغة' : 'Language',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    treasury: language === 'ar' ? '💰 خزنة الموقع' : '💰 Treasury',
    treasuryDesc: language === 'ar' ? 'الرسوم المستقطعة من الهدايا والمسابقات (20%)' : 'Fees from gifts and contests (20%)',
    addBalance: language === 'ar' ? 'إضافة رصيد (من حسابك)' : 'Add Balance (from your account)',
    withdraw: language === 'ar' ? 'سحب رصيد (لحسابك)' : 'Withdraw (to your account)',
    reset: language === 'ar' ? 'تصفير' : 'Reset',
    users: language === 'ar' ? 'المستخدمين' : 'Users',
    tools: language === 'ar' ? 'الأدوات' : 'Tools',
    categories: language === 'ar' ? 'الأقسام' : 'Categories',
    tickets: language === 'ar' ? 'التذاكر' : 'Tickets',
    messages: language === 'ar' ? 'الرسائل' : 'Messages',
    openTickets: language === 'ar' ? 'التذاكر المفتوحة' : 'Open Tickets',
    warnings: language === 'ar' ? 'تحذيرات الشات' : 'Chat Warnings',
    proSubscribers: language === 'ar' ? 'مشتركين PRO' : 'PRO Subscribers',
    totalPoints: language === 'ar' ? 'إجمالي النقاط' : 'Total Points',
    lastUpdate: language === 'ar' ? '📅 آخر تحديث' : '📅 Last Update',
    recentActivity: language === 'ar' ? '📋 النشاطات الأخيرة' : '📋 Recent Activity',
    showAll: language === 'ar' ? 'عرض الكل' : 'Show All',
    viewAll: language === 'ar' ? 'عرض الكل' : 'View All',
    savePassword: language === 'ar' ? 'حفظ' : 'Save',
    submissions: language === 'ar' ? '📤 المشاركات' : '📤 Submissions',
    submissionsDesc: language === 'ar' ? 'إدارة مشاركات المستخدمين في المسابقات' : 'Manage user contest submissions',
    evaluate: language === 'ar' ? 'تقييم' : 'Evaluate',
    approve: language === 'ar' ? 'قبول' : 'Approve',
    reject: language === 'ar' ? 'رفض' : 'Reject',
    pending: language === 'ar' ? 'قيد المراجعة' : 'Pending',
    approved: language === 'ar' ? 'مقبول' : 'Approved',
    rejected: language === 'ar' ? 'مرفوض' : 'Rejected',
    noSubmissions: language === 'ar' ? 'لا توجد مشاركات حتى الآن' : 'No submissions yet',
    code: language === 'ar' ? '📝 الكود' : '📝 Code',
    file: language === 'ar' ? '📎 الملف' : '📎 File',
    points: language === 'ar' ? 'نقطة' : 'points',
  };

  if (isLoading || !user || user.role !== "admin") return null;

  const adminCards = [
    {
      id: 1,
      title: language === 'ar' ? "إدارة الأدوات" : "Manage Tools",
      description: language === 'ar' ? "إضافة وتعديل وحذف الأدوات" : "Add, edit and delete tools",
      icon: <Wrench className="w-6 h-6" />,
      href: "/admin/tools",
      color: "from-blue-500/20 to-blue-600/20",
      borderColor: "border-blue-500/30"
    },
    {
      id: 2,
      title: language === 'ar' ? "إدارة الأقسام" : "Manage Categories",
      description: language === 'ar' ? "إدارة تصنيفات الأدوات" : "Manage tool categories",
      icon: <FolderOpen className="w-6 h-6" />,
      href: "/admin/categories",
      color: "from-green-500/20 to-green-600/20",
      borderColor: "border-green-500/30"
    },
    {
      id: 3,
      title: language === 'ar' ? "إدارة التذاكر" : "Manage Tickets",
      description: language === 'ar' ? "مراجعة تذاكر الدعم" : "Review support tickets",
      icon: <Ticket className="w-6 h-6" />,
      href: "/admin/tickets",
      color: "from-yellow-500/20 to-yellow-600/20",
      borderColor: "border-yellow-500/30"
    },
    {
      id: 4,
      title: language === 'ar' ? "إدارة الشات" : "Manage Chat",
      description: language === 'ar' ? "مراقبة الشات وإدارة التحذيرات" : "Monitor chat and manage warnings",
      icon: <MessageCircle className="w-6 h-6" />,
      href: "/admin/chat",
      color: "from-purple-500/20 to-purple-600/20",
      borderColor: "border-purple-500/30"
    },
    {
      id: 5,
      title: language === 'ar' ? "إدارة الخطط" : "Manage Plans",
      description: language === 'ar' ? "تعديل خطط الاشتراك" : "Edit subscription plans",
      icon: <ClipboardList className="w-6 h-6" />,
      href: "/admin/plans",
      color: "from-amber-500/20 to-amber-600/20",
      borderColor: "border-amber-500/30"
    },
    {
      id: 6,
      title: language === 'ar' ? "إدارة النقاط" : "Manage Points",
      description: language === 'ar' ? "إدارة نقاط المستخدمين" : "Manage user points",
      icon: <Coins className="w-6 h-6" />,
      href: "/admin/points",
      color: "from-orange-500/20 to-orange-600/20",
      borderColor: "border-orange-500/30"
    },
    {
      id: 7,
      title: language === 'ar' ? "رفع الأدوات" : "Upload Tools",
      description: language === 'ar' ? "إضافة أدوات جديدة للمكتبة" : "Add new tools to the library",
      icon: <Upload className="w-6 h-6" />,
      href: "/admin/upload-tool",
      color: "from-cyan-500/20 to-cyan-600/20",
      borderColor: "border-cyan-500/30"
    },
    {
      id: 8,
      title: "🎰 " + (language === 'ar' ? "الروليت العام" : "Public Roulette"),
      description: language === 'ar' ? "إدارة لعبة الروليت" : "Manage roulette game",
      icon: <Gamepad2 className="w-6 h-6" />,
      href: "/admin/roulette",
      color: "from-red-500/20 to-red-600/20",
      borderColor: "border-red-500/30"
    },
    {
      id: 9,
      title: language === 'ar' ? "إدارة الأشخاص" : "Manage Users",
      description: language === 'ar' ? "إدارة المستخدمين والصلاحيات" : "Manage users and permissions",
      icon: <UserCog className="w-6 h-6" />,
      href: "/admin/users",
      color: "from-indigo-500/20 to-indigo-600/20",
      borderColor: "border-indigo-500/30"
    },
    {
      id: 10,
      title: "🎫 " + (language === 'ar' ? "أكواد الشحن" : "Recharge Codes"),
      description: language === 'ar' ? "إنشاء وإدارة أكواد الشحن" : "Create and manage recharge codes",
      icon: <Gift className="w-6 h-6" />,
      href: "/admin/recharge-codes",
      color: "from-pink-500/20 to-pink-600/20",
      borderColor: "border-pink-500/30"
    },
    {
      id: 11,
      title: language === 'ar' ? "إعدادات البوت" : "Bot Settings",
      description: language === 'ar' ? "تعديل كلمات ممنوعة وتحذيرات" : "Edit blocked words and warnings",
      icon: <Bot className="w-6 h-6" />,
      href: "/admin/bot",
      color: "from-teal-500/20 to-teal-600/20",
      borderColor: "border-teal-500/30"
    },
    {
      id: 12,
      title: language === 'ar' ? "الإحصائيات المتقدمة" : "Advanced Stats",
      description: language === 'ar' ? "عرض تقارير مفصلة" : "View detailed reports",
      icon: <BarChart3 className="w-6 h-6" />,
      href: "/admin/stats",
      color: "from-sky-500/20 to-sky-600/20",
      borderColor: "border-sky-500/30"
    },
    {
      id: 13,
      title: language === 'ar' ? "المصادقة الثنائية (2FA)" : "Two-Factor Authentication",
      description: language === 'ar' ? "تفعيل حماية إضافية للحساب" : "Enable extra account protection",
      icon: <Lock className="w-6 h-6" />,
      href: "/admin/2fa",
      color: "from-violet-500/20 to-violet-600/20",
      borderColor: "border-violet-500/30"
    },
    {
      id: 14,
      title: language === 'ar' ? "التقارير والإحصائيات" : "Reports & Statistics",
      description: language === 'ar' ? "تصدير تقارير CSV/PDF" : "Export CSV/PDF reports",
      icon: <FileText className="w-6 h-6" />,
      href: "/admin/reports",
      color: "from-rose-500/20 to-rose-600/20",
      borderColor: "border-rose-500/30"
    },
    {
      id: 15,
      title: language === 'ar' ? "إعدادات الموقع" : "Site Settings",
      description: language === 'ar' ? "تعديل إعدادات الموقع العامة" : "Edit general site settings",
      icon: <Settings className="w-6 h-6" />,
      href: "/admin/settings",
      color: "from-gray-500/20 to-gray-600/20",
      borderColor: "border-gray-500/30"
    },
    {
      id: 16,
      title: language === 'ar' ? "قاعدة البيانات" : "Database",
      description: language === 'ar' ? "إدارة قاعدة البيانات والنسخ الاحتياطي" : "Manage database and backups",
      icon: <Database className="w-6 h-6" />,
      href: "/admin/database",
      color: "from-emerald-500/20 to-emerald-600/20",
      borderColor: "border-emerald-500/30"
    }
  ];

  const recentActivities = [
    { 
      id: 1, 
      icon: <Users className="w-4 h-4 text-blue-400" />, 
      text: language === 'ar' ? "تم تحديث إحصائيات المستخدمين" : "User statistics updated", 
      time: language === 'ar' ? "منذ 5 دقائق" : "5 minutes ago" 
    },
    { 
      id: 2, 
      icon: <Wrench className="w-4 h-4 text-green-400" />, 
      text: language === 'ar' ? "تمت إضافة أداة جديدة" : "New tool added", 
      time: language === 'ar' ? "منذ 15 دقيقة" : "15 minutes ago" 
    },
    { 
      id: 3, 
      icon: <Ticket className="w-4 h-4 text-yellow-400" />, 
      text: language === 'ar' ? "تم فتح تذكرة دعم جديدة" : "New support ticket opened", 
      time: language === 'ar' ? "منذ 30 دقيقة" : "30 minutes ago" 
    },
    { 
      id: 4, 
      icon: <UserCog className="w-4 h-4 text-purple-400" />, 
      text: language === 'ar' ? "تم تحديث صلاحيات مستخدم" : "User permissions updated", 
      time: language === 'ar' ? "منذ ساعة" : "1 hour ago" 
    },
    { 
      id: 5, 
      icon: <Coins className="w-4 h-4 text-amber-400" />, 
      text: language === 'ar' ? "تم شحن نقاط لمستخدم" : "Points recharged for user", 
      time: language === 'ar' ? "منذ ساعتين" : "2 hours ago" 
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">{t.title}</h1>
          </div>
          <p className="text-muted-foreground mt-1">{t.subtitle}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button 
            onClick={() => setShowPasswordModal(true)}
            className="px-4 py-2 bg-amber-500/20 text-amber-400 rounded-xl text-sm hover:bg-amber-500/30 transition flex items-center gap-2"
          >
            <Key className="w-4 h-4" />
            {t.changePassword}
          </button>

          <div className="relative">
            <button
              onClick={() => setIsLanguageOpen(!isLanguageOpen)}
              className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
            >
              <Globe className="w-4 h-4" />
              {language === 'ar' ? '🇸🇦 عربي' : '🇬🇧 English'}
              <ChevronDown className="w-3 h-3" />
            </button>
            {isLanguageOpen && (
              <div className="absolute top-full left-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                <button
                  onClick={() => { setLanguage('ar'); setIsLanguageOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${language === 'ar' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  🇸🇦 العربية
                </button>
                <button
                  onClick={() => { setLanguage('en'); setIsLanguageOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${language === 'en' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  🇬🇧 English
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={() => setIsThemeOpen(!isThemeOpen)}
              className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
            >
              {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
              {theme === 'dark' ? t.dark : theme === 'light' ? t.light : t.system}
              <ChevronDown className="w-3 h-3" />
            </button>
            {isThemeOpen && (
              <div className="absolute top-full left-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                <button
                  onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  <Sun className="w-4 h-4" /> {t.light}
                </button>
                <button
                  onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  <Moon className="w-4 h-4" /> {t.dark}
                </button>
                <button
                  onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                  className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                >
                  <Laptop className="w-4 h-4" /> {t.system}
                </button>
              </div>
            )}
          </div>

          <button className="px-4 py-2 bg-primary/20 text-primary rounded-xl text-sm hover:bg-primary/30 transition flex items-center gap-2">
            <Bell className="w-4 h-4" />
            {t.notifications}
          </button>

          <button 
            onClick={handleLogout}
            className="px-4 py-2 bg-red-500/20 text-red-400 rounded-xl text-sm hover:bg-red-500/30 transition flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            {t.logout}
          </button>
        </div>
      </div>

      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
        <StatCard 
          icon={<Users className="w-5 h-5 text-blue-400" />}
          value={stats.totalUsers}
          label={t.users}
          color="from-blue-500/20 to-blue-600/20"
        />
        <StatCard 
          icon={<Wrench className="w-5 h-5 text-green-400" />}
          value={stats.totalTools}
          label={t.tools}
          color="from-green-500/20 to-green-600/20"
        />
        <StatCard 
          icon={<FolderOpen className="w-5 h-5 text-yellow-400" />}
          value={stats.totalCategories}
          label={t.categories}
          color="from-yellow-500/20 to-yellow-600/20"
        />
        <StatCard 
          icon={<Ticket className="w-5 h-5 text-orange-400" />}
          value={stats.totalTickets}
          label={t.tickets}
          color="from-orange-500/20 to-orange-600/20"
        />
        <StatCard 
          icon={<MessageCircle className="w-5 h-5 text-purple-400" />}
          value={stats.totalChats}
          label={t.messages}
          color="from-purple-500/20 to-purple-600/20"
        />
        <StatCard 
          icon={<Landmark className="w-5 h-5 text-amber-400" />}
          value={stats.treasury.toLocaleString()}
          label={t.treasury}
          color="from-amber-500/20 to-amber-600/20"
        />
      </div>

      {/* بطاقات إضافية */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/30 transition">
          <p className="text-2xl font-bold text-red-400">{stats.openTickets}</p>
          <p className="text-xs text-muted-foreground">{t.openTickets}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/30 transition">
          <p className="text-2xl font-bold text-amber-400">{stats.totalWarnings}</p>
          <p className="text-xs text-muted-foreground">{t.warnings}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/30 transition">
          <p className="text-2xl font-bold text-purple-400">{stats.proSubscribers}</p>
          <p className="text-xs text-muted-foreground">{t.proSubscribers}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/30 transition">
          <p className="text-2xl font-bold text-amber-400">{stats.totalPoints.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">{t.totalPoints}</p>
        </div>
      </div>

      {/* ====== خزنة الموقع ====== */}
      <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/10 border border-amber-500/30 rounded-xl p-4 mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/20 rounded-xl">
              <Landmark className="w-8 h-8 text-amber-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-amber-400">{t.treasury}</h3>
              <p className="text-sm text-muted-foreground">{t.treasuryDesc}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-amber-400">{treasury.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">نقطة</p>
          </div>
        </div>

        {treasuryError && (
          <div className="mt-3 bg-red-500/10 border border-red-500/30 text-red-400 p-2 rounded-lg text-sm">
            {treasuryError}
          </div>
        )}

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* إضافة رصيد */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={addTreasuryAmount}
                onChange={(e) => setAddTreasuryAmount(e.target.value)}
                placeholder={language === 'ar' ? 'المبلغ...' : 'Amount...'}
                className="flex-1 px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary text-sm"
                min="1"
              />
              <button
                onClick={handleAddToTreasury}
                disabled={isTreasuryLoading || !addTreasuryAmount}
                className="px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg text-sm hover:bg-green-500/30 transition disabled:opacity-50 whitespace-nowrap"
              >
                {isTreasuryLoading ? (language === 'ar' ? 'جاري...' : 'Loading...') : t.addBalance}
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground">
              {language === 'ar' ? `⚠️ سيتم خصم المبلغ من رصيدك (${user?.points || 0} نقطة متاحة)` : `⚠️ Amount will be deducted from your balance (${user?.points || 0} points available)`}
            </p>
          </div>

          {/* سحب رصيد */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={withdrawTreasuryAmount}
                onChange={(e) => setWithdrawTreasuryAmount(e.target.value)}
                placeholder={language === 'ar' ? 'المبلغ...' : 'Amount...'}
                className="flex-1 px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary text-sm"
                min="1"
                max={treasury}
              />
              <button
                onClick={handleWithdrawFromTreasury}
                disabled={isTreasuryLoading || !withdrawTreasuryAmount || parseInt(withdrawTreasuryAmount) > treasury}
                className="px-3 py-1.5 bg-blue-500/20 text-blue-400 rounded-lg text-sm hover:bg-blue-500/30 transition disabled:opacity-50 whitespace-nowrap"
              >
                {isTreasuryLoading ? (language === 'ar' ? 'جاري...' : 'Loading...') : t.withdraw}
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground">
              {language === 'ar' ? `💰 المتاح في الخزنة: ${treasury} نقطة` : `💰 Treasury balance: ${treasury} points`}
            </p>
          </div>
        </div>

        <div className="mt-3 flex gap-2">
          <button 
            onClick={() => {
              if (confirm(language === 'ar' ? '⚠️ هل أنت متأكد من تصفير الخزنة؟' : '⚠️ Are you sure you want to reset treasury?')) {
                localStorage.setItem('treasury', '0');
                setTreasury(0);
                loadStats();
                alert(language === 'ar' ? '✅ تم تصفير الخزنة' : '✅ Treasury reset');
              }
            }}
            className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition"
          >
            {t.reset}
          </button>
        </div>
      </div>

      {/* ====== قسم المشاركات ====== */}
      <div className="bg-card border border-border rounded-xl p-6 mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileTextIcon className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold">{t.submissions}</h2>
            <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">
              {contestSubmissions.length}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">{t.submissionsDesc}</p>
        </div>

        {renderSubmissions()}
      </div>

      {/* بطاقات الإدارة */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
        {adminCards.map((card) => (
          <Link
            key={card.id}
            href={card.href}
            className={`bg-gradient-to-br ${card.color} border ${card.borderColor} rounded-xl p-4 hover:scale-[1.02] transition-all cursor-pointer group`}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-background/30 rounded-lg">
                {card.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-sm text-white">{card.title}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{card.description}</p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-white transition opacity-0 group-hover:opacity-100" />
            </div>
          </Link>
        ))}
      </div>

      {/* النشاطات الأخيرة */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" />
            {t.recentActivity}
          </h2>
          <button className="text-sm text-muted-foreground hover:text-white transition">
            {t.showAll}
          </button>
        </div>

        <div className="space-y-3">
          {recentActivities.map((activity) => (
            <div 
              key={activity.id}
              className="flex items-center justify-between p-3 bg-secondary/10 rounded-lg hover:bg-secondary/20 transition"
            >
              <div className="flex items-center gap-3">
                {activity.icon}
                <span className="text-sm">{activity.text}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3 h-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{activity.time}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-border">
          <div className="text-center">
            <p className="text-xs text-muted-foreground">{t.lastUpdate}</p>
            <p className="text-sm font-bold">{new Date().toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US')}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">👥 {t.users}</p>
            <p className="text-sm font-bold">{stats.totalUsers}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">🛠️ {t.tools}</p>
            <p className="text-sm font-bold">{stats.totalTools}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">💰 {language === 'ar' ? 'الخزنة' : 'Treasury'}</p>
            <p className="text-sm font-bold text-amber-400">{treasury.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* مودال تغيير كلمة المرور */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Key className="w-6 h-6 text-amber-400" />
                🔑 {t.changePassword}
              </h2>
              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setNewPassword("");
                  setConfirmPassword("");
                  setPasswordError("");
                }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-muted-foreground block mb-1">
                  {t.newPassword}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary pr-10"
                    placeholder={language === 'ar' ? 'أدخل كلمة المرور الجديدة' : 'Enter new password'}
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{t.passwordMinLength}</p>
              </div>

              <div>
                <label className="text-sm text-muted-foreground block mb-1">
                  {t.confirmPassword}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary pr-10"
                    placeholder={language === 'ar' ? 'أعد كتابة كلمة المرور' : 'Re-enter password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {passwordError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm">
                  {passwordError}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowPasswordModal(false);
                    setNewPassword("");
                    setConfirmPassword("");
                    setPasswordError("");
                  }}
                  className="flex-1 py-2.5 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  {t.cancel}
                </button>
                <button
                  onClick={handleChangePassword}
                  disabled={passwordLoading}
                  className="flex-1 py-2.5 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {passwordLoading ? (language === 'ar' ? 'جاري...' : 'Loading...') : t.savePassword}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ======== مكون StatCard ========
function StatCard({ icon, value, label, color }: any) {
  return (
    <div className={`bg-gradient-to-br ${color} border border-border rounded-xl p-4 text-center hover:scale-[1.02] transition`}>
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}