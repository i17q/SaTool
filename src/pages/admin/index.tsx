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
  EyeOff
} from "lucide-react";

export default function AdminDashboardPage() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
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
    treasury: 0
  });

  // State لتغيير كلمة المرور
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading]);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = () => {
    const users = JSON.parse(localStorage.getItem('app_users') || '[]');
    const tools = JSON.parse(localStorage.getItem('satool_uploaded_tools') || '[]');
    const categories = ['شبكات', 'تطوير', 'أمان', 'تشفير', 'قواعد بيانات'];
    const tickets = JSON.parse(localStorage.getItem('support_tickets') || '[]');
    const chats = JSON.parse(localStorage.getItem('chat_messages') || '[]');
    const warnings = JSON.parse(localStorage.getItem('chat_warnings') || '[]');
    
    let totalPoints = 0;
    users.forEach((u: any) => {
      const points = parseInt(localStorage.getItem(`user_points_${u.id}`) || u.points || '0');
      totalPoints += points;
    });

    const treasury = parseInt(localStorage.getItem('treasury') || '0');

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
      treasury: treasury
    });
  };

  // دالة تغيير كلمة المرور
  const handleChangePassword = () => {
    setPasswordError("");

    // التحقق من صحة الإدخال
    if (!newPassword || newPassword.length < 6) {
      setPasswordError("❌ كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("❌ كلمة المرور غير متطابقة");
      return;
    }

    setPasswordLoading(true);

    try {
      // جلب جميع المستخدمين
      const users = JSON.parse(localStorage.getItem('app_users') || '[]');
      
      // البحث عن المستخدم الحالي
      const userIndex = users.findIndex((u: any) => u.id === user?.id);
      
      if (userIndex !== -1) {
        // تحديث كلمة المرور
        users[userIndex].password = newPassword;
        localStorage.setItem('app_users', JSON.stringify(users));
        
        // تحديث الجلسة الحالية
        const currentUser = JSON.parse(localStorage.getItem('app_user') || '{}');
        if (currentUser.id === user?.id) {
          // لا نحفظ كلمة المرور في الجلسة
          localStorage.setItem('app_user', JSON.stringify({
            ...currentUser,
            password: undefined
          }));
        }
        
        alert('✅ تم تغيير كلمة المرور بنجاح!');
        setShowPasswordModal(false);
        setNewPassword("");
        setConfirmPassword("");
        setPasswordError("");
      } else {
        setPasswordError("❌ لم يتم العثور على المستخدم");
      }
    } catch (error) {
      console.error("Error changing password:", error);
      setPasswordError("❌ حدث خطأ أثناء تغيير كلمة المرور");
    }

    setPasswordLoading(false);
  };

  if (isLoading || !user || user.role !== "admin") return null;

  const adminCards = [
    {
      id: 1,
      title: "إدارة الأدوات",
      description: "إضافة وتعديل وحذف الأدوات",
      icon: <Wrench className="w-6 h-6" />,
      href: "/admin/tools",
      color: "from-blue-500/20 to-blue-600/20",
      borderColor: "border-blue-500/30"
    },
    {
      id: 2,
      title: "إدارة الأقسام",
      description: "إدارة تصنيفات الأدوات",
      icon: <FolderOpen className="w-6 h-6" />,
      href: "/admin/categories",
      color: "from-green-500/20 to-green-600/20",
      borderColor: "border-green-500/30"
    },
    {
      id: 3,
      title: "إدارة التذاكر",
      description: "مراجعة تذاكر الدعم",
      icon: <Ticket className="w-6 h-6" />,
      href: "/admin/tickets",
      color: "from-yellow-500/20 to-yellow-600/20",
      borderColor: "border-yellow-500/30"
    },
    {
      id: 4,
      title: "إدارة الشات",
      description: "مراقبة الشات وإدارة التحذيرات",
      icon: <MessageCircle className="w-6 h-6" />,
      href: "/admin/chat",
      color: "from-purple-500/20 to-purple-600/20",
      borderColor: "border-purple-500/30"
    },
    {
      id: 5,
      title: "إدارة الخطط",
      description: "تعديل خطط الاشتراك",
      icon: <ClipboardList className="w-6 h-6" />,
      href: "/admin/plans",
      color: "from-amber-500/20 to-amber-600/20",
      borderColor: "border-amber-500/30"
    },
    {
      id: 6,
      title: "إدارة النقاط",
      description: "إدارة نقاط المستخدمين",
      icon: <Coins className="w-6 h-6" />,
      href: "/admin/points",
      color: "from-orange-500/20 to-orange-600/20",
      borderColor: "border-orange-500/30"
    },
    {
      id: 7,
      title: "رفع الأدوات",
      description: "إضافة أدوات جديدة للمكتبة",
      icon: <Upload className="w-6 h-6" />,
      href: "/admin/upload-tool",
      color: "from-cyan-500/20 to-cyan-600/20",
      borderColor: "border-cyan-500/30"
    },
    {
      id: 8,
      title: "🎰 الروليت العام",
      description: "إدارة لعبة الروليت",
      icon: <Gamepad2 className="w-6 h-6" />,
      href: "/admin/roulette",
      color: "from-red-500/20 to-red-600/20",
      borderColor: "border-red-500/30"
    },
    {
      id: 9,
      title: "إدارة الأشخاص",
      description: "إدارة المستخدمين والصلاحيات",
      icon: <UserCog className="w-6 h-6" />,
      href: "/admin/users",
      color: "from-indigo-500/20 to-indigo-600/20",
      borderColor: "border-indigo-500/30"
    },
    {
      id: 10,
      title: "🎫 أكواد الشحن",
      description: "إنشاء وإدارة أكواد الشحن",
      icon: <Gift className="w-6 h-6" />,
      href: "/admin/recharge-codes",
      color: "from-pink-500/20 to-pink-600/20",
      borderColor: "border-pink-500/30"
    },
    {
      id: 11,
      title: "إعدادات البوت",
      description: "تعديل كلمات ممنوعة وتحذيرات",
      icon: <Bot className="w-6 h-6" />,
      href: "/admin/bot",
      color: "from-teal-500/20 to-teal-600/20",
      borderColor: "border-teal-500/30"
    },
    {
      id: 12,
      title: "الإحصائيات المتقدمة",
      description: "عرض تقارير مفصلة",
      icon: <BarChart3 className="w-6 h-6" />,
      href: "/admin/stats",
      color: "from-sky-500/20 to-sky-600/20",
      borderColor: "border-sky-500/30"
    },
    {
      id: 13,
      title: "المصادقة الثنائية (2FA)",
      description: "تفعيل حماية إضافية للحساب",
      icon: <Lock className="w-6 h-6" />,
      href: "/admin/2fa",
      color: "from-violet-500/20 to-violet-600/20",
      borderColor: "border-violet-500/30"
    },
    {
      id: 14,
      title: "التقارير والإحصائيات",
      description: "تصدير تقارير CSV/PDF",
      icon: <FileText className="w-6 h-6" />,
      href: "/admin/reports",
      color: "from-rose-500/20 to-rose-600/20",
      borderColor: "border-rose-500/30"
    },
    {
      id: 15,
      title: "إعدادات الموقع",
      description: "تعديل إعدادات الموقع العامة",
      icon: <Settings className="w-6 h-6" />,
      href: "/admin/settings",
      color: "from-gray-500/20 to-gray-600/20",
      borderColor: "border-gray-500/30"
    },
    {
      id: 16,
      title: "قاعدة البيانات",
      description: "إدارة قاعدة البيانات والنسخ الاحتياطي",
      icon: <Database className="w-6 h-6" />,
      href: "/admin/database",
      color: "from-emerald-500/20 to-emerald-600/20",
      borderColor: "border-emerald-500/30"
    }
  ];

  const recentActivities = [
    { id: 1, icon: <Users className="w-4 h-4 text-blue-400" />, text: "تم تحديث إحصائيات المستخدمين", time: "منذ 5 دقائق" },
    { id: 2, icon: <Wrench className="w-4 h-4 text-green-400" />, text: "تمت إضافة أداة جديدة", time: "منذ 15 دقيقة" },
    { id: 3, icon: <Ticket className="w-4 h-4 text-yellow-400" />, text: "تم فتح تذكرة دعم جديدة", time: "منذ 30 دقيقة" },
    { id: 4, icon: <UserCog className="w-4 h-4 text-purple-400" />, text: "تم تحديث صلاحيات مستخدم", time: "منذ ساعة" },
    { id: 5, icon: <Coins className="w-4 h-4 text-amber-400" />, text: "تم شحن نقاط لمستخدم", time: "منذ ساعتين" },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-bold">👑 لوحة التحكم</h1>
          </div>
          <p className="text-muted-foreground mt-1">
            مرحباً {user?.displayName || "Administrator"}، إليك ملخص النشاطات
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setShowPasswordModal(true)}
            className="px-4 py-2 bg-amber-500/20 text-amber-400 rounded-xl text-sm hover:bg-amber-500/30 transition flex items-center gap-2"
          >
            <Key className="w-4 h-4" />
            تغيير كلمة المرور
          </button>
          <button className="px-4 py-2 bg-primary/20 text-primary rounded-xl text-sm hover:bg-primary/30 transition flex items-center gap-2">
            <Bell className="w-4 h-4" />
            الإشعارات
          </button>
          <button className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2">
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
        <StatCard 
          icon={<Users className="w-5 h-5 text-blue-400" />}
          value={stats.totalUsers}
          label="المستخدمين"
          color="from-blue-500/20 to-blue-600/20"
        />
        <StatCard 
          icon={<Wrench className="w-5 h-5 text-green-400" />}
          value={stats.totalTools}
          label="الأدوات"
          color="from-green-500/20 to-green-600/20"
        />
        <StatCard 
          icon={<FolderOpen className="w-5 h-5 text-yellow-400" />}
          value={stats.totalCategories}
          label="الأقسام"
          color="from-yellow-500/20 to-yellow-600/20"
        />
        <StatCard 
          icon={<Ticket className="w-5 h-5 text-orange-400" />}
          value={stats.totalTickets}
          label="التذاكر"
          color="from-orange-500/20 to-orange-600/20"
        />
        <StatCard 
          icon={<MessageCircle className="w-5 h-5 text-purple-400" />}
          value={stats.totalChats}
          label="الرسائل"
          color="from-purple-500/20 to-purple-600/20"
        />
        <StatCard 
          icon={<Landmark className="w-5 h-5 text-amber-400" />}
          value={stats.treasury.toLocaleString()}
          label="💰 الخزنة"
          color="from-amber-500/20 to-amber-600/20"
        />
      </div>

      {/* بطاقات إضافية */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/30 transition">
          <p className="text-2xl font-bold text-red-400">{stats.openTickets}</p>
          <p className="text-xs text-muted-foreground">التذاكر المفتوحة</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/30 transition">
          <p className="text-2xl font-bold text-amber-400">{stats.totalWarnings}</p>
          <p className="text-xs text-muted-foreground">تحذيرات الشات</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/30 transition">
          <p className="text-2xl font-bold text-purple-400">{stats.proSubscribers}</p>
          <p className="text-xs text-muted-foreground">مشتركين PRO</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center hover:border-primary/30 transition">
          <p className="text-2xl font-bold text-amber-400">{stats.totalPoints.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">إجمالي النقاط</p>
        </div>
      </div>

      {/* خزنة الموقع */}
      <div className="bg-gradient-to-r from-amber-500/10 to-amber-600/10 border border-amber-500/30 rounded-xl p-4 mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/20 rounded-xl">
              <Landmark className="w-8 h-8 text-amber-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-amber-400">💰 خزنة الموقع</h3>
              <p className="text-sm text-muted-foreground">الرسوم المستقطعة من الهدايا (20%)</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-amber-400">{stats.treasury.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">نقطة</p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button 
            onClick={() => {
              const amount = prompt('أدخل المبلغ لإضافته للخزنة:');
              if (amount) {
                const num = parseInt(amount);
                if (num > 0) {
                  const currentTreasury = parseInt(localStorage.getItem('treasury') || '0');
                  localStorage.setItem('treasury', (currentTreasury + num).toString());
                  loadStats();
                  alert('✅ تم إضافة المبلغ للخزنة');
                }
              }
            }}
            className="px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg text-sm hover:bg-green-500/30 transition"
          >
            إضافة رصيد
          </button>
          <button 
            onClick={() => {
              const amount = prompt('أدخل المبلغ لسحبه من الخزنة:');
              if (amount) {
                const num = parseInt(amount);
                const currentTreasury = parseInt(localStorage.getItem('treasury') || '0');
                if (num > 0 && num <= currentTreasury) {
                  localStorage.setItem('treasury', (currentTreasury - num).toString());
                  loadStats();
                  alert('✅ تم سحب المبلغ من الخزنة');
                } else {
                  alert('❌ المبلغ غير صحيح أو يتجاوز الرصيد');
                }
              }
            }}
            className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition"
          >
            سحب رصيد
          </button>
          <button 
            onClick={() => {
              if (confirm('⚠️ هل أنت متأكد من تصفير الخزنة؟')) {
                localStorage.setItem('treasury', '0');
                loadStats();
                alert('✅ تم تصفير الخزنة');
              }
            }}
            className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition"
          >
            تصفير
          </button>
        </div>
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
            📋 النشاطات الأخيرة
          </h2>
          <button className="text-sm text-muted-foreground hover:text-white transition">
            عرض الكل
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

        {/* إحصائيات سريعة */}
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-border">
          <div className="text-center">
            <p className="text-xs text-muted-foreground">📅 آخر تحديث</p>
            <p className="text-sm font-bold">{new Date().toLocaleDateString('ar-SA')}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">👥 المستخدمين</p>
            <p className="text-sm font-bold">{stats.totalUsers}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">🛠️ الأدوات</p>
            <p className="text-sm font-bold">{stats.totalTools}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">💰 الخزنة</p>
            <p className="text-sm font-bold text-amber-400">{stats.treasury.toLocaleString()}</p>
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
                🔑 تغيير كلمة المرور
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
                  كلمة المرور الجديدة
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary pr-10"
                    placeholder="أدخل كلمة المرور الجديدة"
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
                <p className="text-xs text-muted-foreground mt-1">يجب أن تكون 6 أحرف على الأقل</p>
              </div>

              <div>
                <label className="text-sm text-muted-foreground block mb-1">
                  تأكيد كلمة المرور
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary pr-10"
                    placeholder="أعد كتابة كلمة المرور"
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
                  إلغاء
                </button>
                <button
                  onClick={handleChangePassword}
                  disabled={passwordLoading}
                  className="flex-1 py-2.5 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {passwordLoading ? "جاري..." : "تغيير كلمة المرور"}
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