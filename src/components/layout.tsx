import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import Notifications from "@/components/Notifications";
import { Shield, LogOut, User as UserIcon, Trophy } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground font-sans flex flex-col">
      <header className="border-b border-border bg-card p-4 sticky top-0 z-50">
        <div className="container mx-auto flex justify-between items-center">
          <Link href="/" className="font-bold text-xl flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span className="bg-primary text-primary-foreground px-2 py-1 rounded text-sm font-black">TOOL</span>
            <span className="text-white tracking-wider">SaTool</span>
          </Link>

          <nav className="hidden md:flex gap-6 font-medium">
            <Link href="/tools" className="text-muted-foreground hover:text-white transition-colors">🔧 الأدوات</Link>
            <Link href="/courses" className="text-muted-foreground hover:text-white transition-colors">📚 دورات</Link>
            <Link href="/chat" className="text-muted-foreground hover:text-white transition-colors">💬 الشات</Link>
            <Link href="/tasks" className="text-muted-foreground hover:text-white transition-colors">⭐ المهام</Link>
            <Link href="/games" className="text-muted-foreground hover:text-white transition-colors">🎲 ألعاب</Link>
            <Link href="/challenges" className="text-muted-foreground hover:text-white transition-colors">🎯 تحديات</Link>
            <Link href="/community-tools" className="text-muted-foreground hover:text-white transition-colors">🌍 أدوات المجتمع</Link>
            <Link href="/file-creator" className="text-muted-foreground hover:text-white transition-colors">📄 منشئ الملفات</Link>
            <Link href="/code-editor" className="text-muted-foreground hover:text-white transition-colors">✏️ محرر الأكواد</Link>
            <Link href="/plans" className="text-muted-foreground hover:text-white transition-colors">📋 الخطط</Link>
            <Link href="/recharge" className="text-muted-foreground hover:text-white transition-colors">💰 شحن نقاط</Link>
            <Link href="/support" className="text-muted-foreground hover:text-white transition-colors">🆘 الدعم</Link>
            <Link href="/points" className="text-muted-foreground hover:text-white transition-colors flex items-center gap-1">
              <Trophy className="w-4 h-4" /> نقاطي
            </Link>
            {user && (
              <Link href="/profile" className="text-muted-foreground hover:text-white transition-colors flex items-center gap-1">
                <UserIcon className="w-4 h-4" /> حسابي
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link href="/admin" className="text-primary hover:text-primary/80 transition-colors flex items-center gap-1">
                <Shield className="w-4 h-4" /> الإدارة
              </Link>
            )}
          </nav>

          <div className="flex gap-3 items-center">
            {user ? (
              <>
                <Link href="/points" className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 px-3 py-1.5 rounded-lg text-sm hover:bg-amber-500/20 transition-colors">
                  <span className="font-bold">{user.points}</span>
                </Link>
                
                {/* أيقونة المستخدم (بدون اسم) */}
                <div className="flex items-center gap-2 text-sm">
                  <UserIcon className="w-4 h-4 text-muted-foreground" />
                </div>
                
                <Notifications />
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 bg-secondary text-secondary-foreground rounded text-sm hover:bg-secondary/80 flex items-center gap-1 transition-colors"
                >
                  خروج <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="px-4 py-2 bg-secondary text-secondary-foreground rounded text-sm font-medium hover:bg-secondary/80 transition-colors">دخول</Link>
                <Link href="/register" className="px-4 py-2 bg-primary text-primary-foreground rounded text-sm font-medium hover:bg-primary/90 transition-colors">إنشاء حساب</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border bg-card mt-auto py-8">
        <div className="container mx-auto text-center text-muted-foreground text-sm">
          جميع الحقوق محفوظة &copy; {new Date().getFullYear()} SaTool | 🇦🇪 صنع في الإمارات
        </div>
      </footer>
    </div>
  );
}