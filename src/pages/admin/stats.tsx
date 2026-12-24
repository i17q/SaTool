import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

import { api } from "@/lib/api";
export default function AdminStatsPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>({});

  useEffect(() => {
    if (!["admin", "supervisor"].includes(user?.role || "")) return;
    loadStats();
  }, [user]);

  const loadStats = async () => {
    try { setStats(await api("GET", "/api/admin/stats")); } catch { setStats({ error: true }); }
  };

  if (!["admin", "supervisor"].includes(user?.role || "")) {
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
      
      {stats.error && <p className="text-red-400 mb-4">تعذر جلب الإحصائيات من الخادم</p>}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          ["إجمالي المستخدمين", stats.users], ["انضموا آخر 7 أيام", stats.newLast7], ["مشتركين PRO", stats.proUsers],
          ...(user?.role === "admin" ? [["إجمالي النقاط", stats.totalPoints], ["متوسط النقاط", stats.avgPoints], ["النقاط الممنوحة (تراكمي)", stats.pointsEarned]] : []),
          ["أدوات المجتمع", stats.communityTools], ["تذاكر الدعم", stats.tickets], ["تذاكر مفتوحة", stats.openTickets],
          ["اختبارات شهادات مكتملة", stats.certificatesCompleted], ["دورات مكتملة", stats.coursesCompleted], ["فتح الأدوات", stats.toolOpens],
          ["مشاركات حدث الأسبوع", stats.eventEntries],
        ].map(([label, v]) => (
          <div key={String(label)} className="bg-card border border-border rounded-xl p-5 text-center">
            <p className="text-3xl font-bold text-primary">{v ?? "—"}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {stats.registrationsByDay && (
        <div className="bg-card border border-border rounded-xl p-5 mt-6">
          <p className="font-bold mb-3">التسجيلات آخر 14 يوماً</p>
          <div className="flex items-end gap-1.5 h-32" dir="ltr">
            {Object.entries(stats.registrationsByDay as Record<string, number>).map(([d, n]) => {
              const max = Math.max(1, ...Object.values(stats.registrationsByDay as Record<string, number>));
              return (
                <div key={d} className="flex-1 flex flex-col items-center justify-end h-full" title={`${d}: ${n}`}>
                  <span className="text-[10px] text-muted-foreground">{n}</span>
                  <div className="w-full bg-primary/70 rounded-t" style={{ height: `${(n / max) * 80 + 2}%` }} />
                  <span className="text-[9px] text-muted-foreground mt-1">{d.slice(8)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}