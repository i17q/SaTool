import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { 
  Home, 
  Wrench, 
  BookOpen, 
  Bot, 
  Award, 
  LayoutDashboard,
  Search,
  ChevronDown
} from "lucide-react";
import { useState } from "react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const navItems = [
    { href: "/", icon: Home, label: "الرئيسية" },
    { href: "/tools", icon: Wrench, label: "الأدوات" },
    { href: "/courses", icon: BookOpen, label: "الدورات" },
    { href: "/ai-bot", icon: Bot, label: "AI Bot" },
    { href: "/cert-paths", icon: Award, label: "الشهادات" },
  ];

  // ✅ Dashboard بدلاً من حساب المستخدم
  const rightItems = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <nav className="bg-card border-b border-border sticky top-0 z-50 backdrop-blur-sm bg-opacity-90">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 text-xl font-bold">
            <span className="text-primary">🛠️</span>
            <span>SaTool</span>
          </Link>

          {/* منتصف - شريط البحث السريع */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <form onSubmit={handleSearch} className="relative w-full">
              <input
                type="text"
                placeholder="🔍 بحث سريع في الموقع..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 bg-secondary/30 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none"
              />
              <button type="submit" className="absolute left-3 top-1/2 -translate-y-1/2">
                <Search className="w-4 h-4 text-muted-foreground" />
              </button>
            </form>
          </div>

          {/* القائمة */}
          <div className="flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-lg text-sm transition flex items-center gap-2 ${
                  location === item.href
                    ? "bg-primary/20 text-primary"
                    : "hover:bg-secondary/20 text-muted-foreground hover:text-foreground"
                }`}
              >
                <item.icon className="w-4 h-4" />
                <span className="hidden lg:inline">{item.label}</span>
              </Link>
            ))}

            {/* ✅ Dashboard بدلاً من حساب المستخدم */}
            {user && (
              <Link
                href="/dashboard"
                className={`px-3 py-2 rounded-lg text-sm transition flex items-center gap-2 ${
                  location === "/dashboard"
                    ? "bg-primary/20 text-primary"
                    : "hover:bg-secondary/20 text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="hidden lg:inline">Dashboard</span>
              </Link>
            )}

            {/* زر تسجيل الخروج (موجود في Dashboard) */}
          </div>
        </div>

        {/* بحث للجوال */}
        <div className="md:hidden pb-3">
          <form onSubmit={handleSearch} className="relative w-full">
            <input
              type="text"
              placeholder="🔍 بحث..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 bg-secondary/30 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none"
            />
          </form>
        </div>
      </div>
    </nav>
  );
}