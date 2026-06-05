import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";

interface Stat {
  totalUsers: number;
  totalTools: number;
  totalCategories: number;
  totalTickets: number;
  openTickets: number;
  totalMessages: number;
  totalWarnings: number;
  totalBanned: number;
  totalProUsers: number;
  totalPointsGiven: number;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stat>({
    totalUsers: 0,
    totalTools: 0,
    totalCategories: 0,
    totalTickets: 0,
    openTickets: 0,
    totalMessages: 0,
    totalWarnings: 0,
    totalBanned: 0,
    totalProUsers: 0,
    totalPointsGiven: 0
  });
  const [recentActivities, setRecentActivities] = useState<string[]>([]);

  useEffect(() => {
    if (user?.role !== "admin") return;
    loadStats();
    loadActivities();
    
    const interval = setInterval(() => {
      loadStats();
    }, 5000);
    
    return () => clearInterval(interval);
  }, [user]);

  const loadStats = () => {
    const users = JSON.parse(localStorage.getItem("app_users") || "[]");
    const tools = JSON.parse(localStorage.getItem("community_tools") || "[]");
    const tickets = JSON.parse(localStorage.getItem("support_tickets") || "[]");
    const openTicketsCount = tickets.filter((t: any) => t.status === "open").length;
    
    let totalMessages = 0;
    const channels = ["general", "tech", "vip", "bot"];
    channels.forEach(ch => {
      const messages = localStorage.getItem(`chat_messages_${ch}`);
      if (messages) totalMessages += JSON.parse(messages).length;
    });
    
    const warnings = JSON.parse(localStorage.getItem("chat_warnings") || "[]");
    const banned = JSON.parse(localStorage.getItem("chat_banned_users") || "[]");
    
    let proUsers = 0;
    users.forEach((u: any) => {
      const plan = localStorage.getItem(`satool_user_plan_${u.id}`);
      if (plan) {
        const parsed = JSON.parse(plan);
        if (parsed.planName === "pro" || parsed.planName === "lifetime") proUsers++;
      }
    });
    
    let totalPoints = 0;
    users.forEach((u: any) => {
      totalPoints += u.points || 0;
    });
    
    setStats({
      totalUsers: users.length,
      totalTools: tools.length,
      totalCategories: 5,
      totalTickets: tickets.length,
      openTickets: openTicketsCount,
      totalMessages: totalMessages,
      totalWarnings: warnings.length,
      totalBanned: banned.length,
      totalProUsers: proUsers,
      totalPointsGiven: totalPoints
    });
  };

  const loadActivities = () => {
    const activities = [
      `📅 ${new Date().toLocaleDateString()} - تم تحديث الإحصائيات`,
      `👥 إجمالي المستخدمين: ${stats.totalUsers}`,
      `🛠️ عدد الأدوات: ${stats.totalTools}`,
      `💬 رسائل الشات: ${stats.totalMessages}`,
      `⚠️ عدد التحذيرات: ${stats.totalWarnings}`
    ];
    setRecentActivities(activities);
  };

  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-red-500">⛔ غير مصرح</h1>
        <p className="text-muted-foreground mt-2">هذه الصفحة للمدير فقط</p>
        <Link href="/" className="mt-4 inline-block text-primary">← العودة للرئيسية</Link>
      </div>
    );
  }

  const menuItems = [
    { icon: "🛠️", name: "إدارة الأدوات", href: "/admin/tools", desc: "إضافة وتعديل وحذف الأدوات" },
    { icon: "📂", name: "إدارة الأقسام", href: "/admin/categories", desc: "إدارة تصنيفات الأدوات" },
    { icon: "🎫", name: "إدارة التذاكر", href: "/admin/tickets", desc: "مراجعة تذاكر الدعم" },
    { icon: "💬", name: "إدارة الشات", href: "/admin/chat", desc: "مراقبة الشات وإدارة التحذيرات" },
    { icon: "📋", name: "إدارة الخطط", href: "/admin/plans", desc: "تعديل خطط الاشتراك" },
    { icon: "💰", name: "إدارة النقاط", href: "/admin/points", desc: "إدارة نقاط المستخدمين" },
    { icon: "📤", name: "رفع الأدوات", href: "/admin/upload-tool", desc: "إضافة أدوات جديدة للمكتبة" },
    { icon: "🎰", name: "🎰 الروليت العام", href: "/admin/roulette", desc: "إدارة لعبة الروليت" },
    { icon: "👥", name: "إدارة الأشخاص", href: "/admin/users", desc: "إدارة المستخدمين والصلاحيات" },
    { icon: "🎫", name: "🎫 أكواد الشحن", href: "/admin/recharge-codes", desc: "إنشاء وإدارة أكواد الشحن" },
    { icon: "🤖", name: "إعدادات البوت", href: "/admin/bot", desc: "تعديل كلمات ممنوعة وتحذيرات" },
    { icon: "📊", name: "الإحصائيات المتقدمة", href: "/admin/stats", desc: "عرض تقارير مفصلة" },
    { icon: "🔐", name: "المصادقة الثنائية (2FA)", href: "/admin/2fa", desc: "تفعيل حماية إضافية للحساب" },
    { icon: "📈", name: "التقارير والإحصائيات", href: "/admin/reports", desc: "تصدير تقارير CSV/PDF" }
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">👑 لوحة التحكم</h1>
        <p className="text-muted-foreground">مرحباً {user?.displayName}، إليك ملخص النشاطات</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.totalUsers}</p>
          <p className="text-xs opacity-90">إجمالي المستخدمين</p>
        </div>
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.totalTools}</p>
          <p className="text-xs opacity-90">الأدوات</p>
        </div>
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.totalCategories}</p>
          <p className="text-xs opacity-90">الأقسام</p>
        </div>
        <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.totalTickets}</p>
          <p className="text-xs opacity-90">تذاكر الدعم</p>
        </div>
        <div className="bg-gradient-to-r from-yellow-600 to-amber-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.openTickets}</p>
          <p className="text-xs opacity-90">التذاكر المفتوحة</p>
        </div>
        <div className="bg-gradient-to-r from-teal-600 to-green-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.totalMessages}</p>
          <p className="text-xs opacity-90">رسائل الشات</p>
        </div>
        <div className="bg-gradient-to-r from-red-600 to-rose-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.totalWarnings}</p>
          <p className="text-xs opacity-90">تحذيرات الشات</p>
        </div>
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.totalProUsers}</p>
          <p className="text-xs opacity-90">مشتركين PRO</p>
        </div>
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{stats.totalPointsGiven}</p>
          <p className="text-xs opacity-90">إجمالي النقاط</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {menuItems.map((item, idx) => (
          <Link
            key={idx}
            href={item.href}
            className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 hover:scale-[1.02] transition-all"
          >
            <div className="text-3xl mb-3">{item.icon}</div>
            <h3 className="font-bold text-lg mb-1">{item.name}</h3>
            <p className="text-xs text-muted-foreground">{item.desc}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 bg-card border border-border rounded-xl p-6">
        <h2 className="text-xl font-bold mb-4">📋 النشاطات الأخيرة</h2>
        <div className="space-y-2">
          {recentActivities.map((activity, idx) => (
            <div key={idx} className="text-sm text-muted-foreground p-2 border-b border-border last:border-0">
              {activity}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}