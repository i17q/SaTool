import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

import { readJSON } from "@/lib/safe-storage";
export default function AdminStatsPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>({});

  useEffect(() => {
    if (user?.role !== "admin") return;
    loadStats();
  }, [user]);

  const loadStats = () => {
    const read = (key: string): any[] => {
      try {
        const p = readJSON<any>(key, []);
        return Array.isArray(p) ? p : [];
      } catch { return []; }
    };
    const users = read("app_users");
    const tools = read("community_tools");
    const tickets = read("support_tickets");
    
    let totalPoints = 0;
    let proUsers = 0;
    users.forEach((u: any) => {
      totalPoints += u.points || 0;
      const plan = localStorage.getItem(`satool_user_plan_${u.id}`);
      try { if (plan && JSON.parse(plan)?.isPro) proUsers++; } catch { /* ignore */ }
    });
    
    setStats({
      users: users.length,
      tools: tools.length,
      tickets: tickets.length,
      totalPoints,
      proUsers,
      avgPoints: users.length ? Math.floor(totalPoints / users.length) : 0
    });
  };

  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-red-500">⛔ غير مصرح</h1>
        <Link href="/" className="mt-4 inline-block text-primary">← العودة للرئيسية</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">📊 الإحصائيات المتقدمة</h1>
        <Link href="/admin" className="text-primary">← العودة للوحة</Link>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <p className="text-3xl font-bold text-primary">{stats.users}</p>
          <p className="text-sm text-muted-foreground">إجمالي المستخدمين</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <p className="text-3xl font-bold text-primary">{stats.proUsers}</p>
          <p className="text-sm text-muted-foreground">مشتركين PRO</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <p className="text-3xl font-bold text-primary">{stats.totalPoints}</p>
          <p className="text-sm text-muted-foreground">إجمالي النقاط</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <p className="text-3xl font-bold text-primary">{stats.avgPoints}</p>
          <p className="text-sm text-muted-foreground">متوسط النقاط لكل مستخدم</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <p className="text-3xl font-bold text-primary">{stats.tools}</p>
          <p className="text-sm text-muted-foreground">إجمالي الأدوات</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <p className="text-3xl font-bold text-primary">{stats.tickets}</p>
          <p className="text-sm text-muted-foreground">تذاكر الدعم</p>
        </div>
      </div>
    </div>
  );
}