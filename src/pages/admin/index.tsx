import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Users, Wrench, FolderOpen, Ticket, MessageSquare, CheckCircle, CreditCard, Coins, Upload, Gift, UserCog, Tag } from "lucide-react";

export default function AdminDashboard() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  if (isLoading || !user || user.role !== "admin") return null;

  const tools = JSON.parse(localStorage.getItem("satool_tools") || "[]");
  const categories = JSON.parse(localStorage.getItem("satool_categories") || "[]");
  const tickets = JSON.parse(localStorage.getItem("satool_tickets") || "[]");
  const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
  const messages = JSON.parse(localStorage.getItem("satool_chat_messages") || "[]");

  const stats = {
    totalUsers: users.length,
    totalTools: tools.length,
    totalCategories: categories.length,
    totalTickets: tickets.length,
    openTickets: tickets.filter((t: any) => t.status !== "closed").length,
    totalMessages: messages.length,
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-8">لوحة التحكم</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-card border border-border rounded-xl p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-lg"><Users className="w-8 h-8" /></div>
          <div><p className="text-muted-foreground">إجمالي المستخدمين</p><h3 className="text-2xl font-bold">{stats.totalUsers}</h3></div>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-lg"><Wrench className="w-8 h-8" /></div>
          <div><p className="text-muted-foreground">الأدوات</p><h3 className="text-2xl font-bold">{stats.totalTools}</h3></div>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-lg"><FolderOpen className="w-8 h-8" /></div>
          <div><p className="text-muted-foreground">الأقسام</p><h3 className="text-2xl font-bold">{stats.totalCategories}</h3></div>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-lg"><Ticket className="w-8 h-8" /></div>
          <div><p className="text-muted-foreground">تذاكر الدعم</p><h3 className="text-2xl font-bold">{stats.totalTickets}</h3></div>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-lg"><CheckCircle className="w-8 h-8" /></div>
          <div><p className="text-muted-foreground">التذاكر المفتوحة</p><h3 className="text-2xl font-bold">{stats.openTickets}</h3></div>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 flex items-center gap-4">
          <div className="p-3 bg-primary/10 text-primary rounded-lg"><MessageSquare className="w-8 h-8" /></div>
          <div><p className="text-muted-foreground">رسائل الشات</p><h3 className="text-2xl font-bold">{stats.totalMessages}</h3></div>
        </div>
      </div>

      <h2 className="text-2xl font-bold text-white mb-4">إدارة المحتوى</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Link href="/admin/tools" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <Wrench className="text-primary w-6 h-6" /> إدارة الأدوات
        </Link>
        <Link href="/admin/categories" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <FolderOpen className="text-primary w-6 h-6" /> إدارة الأقسام
        </Link>
        <Link href="/admin/tickets" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <Ticket className="text-primary w-6 h-6" /> إدارة التذاكر
        </Link>
        <Link href="/admin/chat" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <MessageSquare className="text-primary w-6 h-6" /> إدارة الشات
        </Link>
        <Link href="/admin/plans" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <CreditCard className="text-primary w-6 h-6" /> إدارة الخطط
        </Link>
        <Link href="/admin/points" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <Coins className="text-primary w-6 h-6" /> إدارة النقاط
        </Link>
        <Link href="/admin/upload-tool" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <Upload className="text-primary w-6 h-6" /> رفع الأدوات
        </Link>
        <Link href="/admin/roulette" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <Gift className="text-primary w-6 h-6" /> 🎰 الروليت العام
        </Link>
        <Link href="/admin/users" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <UserCog className="text-primary w-6 h-6" /> إدارة الأشخاص
        </Link>
        <Link href="/admin/recharge-codes" className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:bg-secondary/50 transition-colors flex items-center gap-3">
          <Tag className="text-primary w-6 h-6" /> 🎫 أكواد الشحن
        </Link>
      </div>
    </div>
  );
}