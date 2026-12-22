import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { canOpenAdminPath } from "@/lib/roles";

export const box = "rounded-2xl border border-border/70 bg-card p-4 shadow-sm";
export const inp = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
export const btn = "rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-110 disabled:opacity-50";
export const btn2 = "rounded-xl border border-border bg-background/70 px-4 py-2.5 text-sm font-medium transition hover:border-primary/40 hover:bg-secondary/50 disabled:opacity-50";
export const danger = "rounded-xl border border-red-500/40 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10";

// Every admin screen, grouped by area. Visibility per rank is decided by canOpenAdminPath.
const nav = [
  { href: "/admin", label: "الرئيسية" },
  { href: "/admin/users", label: "المستخدمون" },
  { href: "/admin/points", label: "النقاط" },
  { href: "/admin/plans", label: "الباقات" },
  { href: "/admin/recharge-codes", label: "أكواد الشحن" },
  { href: "/admin/tool-restores", label: "استعادة الشراء" },
  { href: "/admin/invoices", label: "الفواتير" },
  { href: "/admin/learning", label: "التعلّم" },
  { href: "/admin/learn", label: "إدارة الدروس" },
  { href: "/admin/specializations", label: "المسارات" },
  { href: "/admin/tools", label: "الأدوات" },
  { href: "/admin/upload-tool", label: "رفع أداة" },
  { href: "/admin/categories", label: "التصنيفات" },
  { href: "/admin/submissions", label: "التسليمات" },
  { href: "/admin/weekly-event", label: "الفعالية الأسبوعية" },
  { href: "/admin/roulette", label: "العجلة" },
  { href: "/admin/tickets", label: "الدعم" },
  { href: "/admin/chat", label: "المجتمع" },
  { href: "/admin/reports", label: "التقارير" },
  { href: "/admin/bot", label: "البوت" },
  { href: "/admin/stats", label: "الإحصاءات" },
  { href: "/admin/security", label: "الأمن" },
  { href: "/admin/audit", label: "سجل التدقيق" },
  { href: "/admin/database", label: "قاعدة البيانات" },
  { href: "/admin/maintenance", label: "الصيانة" },
  { href: "/admin/2fa", label: "التحقق الثنائي" },
  { href: "/admin/settings", label: "الإعدادات" },
];

// Shared admin workspace. All admin routes are also guarded centrally in App.tsx.
export default function AdminShell({ title, subtitle, msg, actions, children }: { title: string; subtitle?: string; msg?: string; actions?: ReactNode; children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const [location, setLocation] = useLocation();
  const allowed = !!user && canOpenAdminPath(user.role, location);
  useEffect(() => { if (!isLoading && !allowed) setLocation("/"); }, [allowed, isLoading, setLocation]);
  if (isLoading || !allowed || !user) return null;
  const visibleNav = nav.filter((item) => canOpenAdminPath(user.role, item.href));
  const roleLabel = user.role === "admin" ? "ADMIN" : user.role === "moderator" ? "MODERATOR" : "TRAINER";

  return (
    <div dir="rtl" className="relative mx-auto max-w-[1480px] space-y-5 px-3 py-5 sm:px-5 lg:px-7">
      <header className="relative overflow-hidden rounded-3xl border border-cyan-400/20 bg-[radial-gradient(ellipse_at_85%_0%,rgba(20,184,166,.2),transparent_42%),linear-gradient(125deg,#071321,#10283c_60%,#0b1b30)] p-5 text-white shadow-[0_22px_65px_rgba(2,12,27,.2)] sm:p-7">
        <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-1 text-[11px] font-bold tracking-wide text-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,.8)]" />
              SATOOL CONTROL CENTER · {roleLabel}
            </div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-300">{subtitle}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-xl border border-white/10 bg-white/[.06] px-3 py-2 text-xs text-slate-200">{user.username || "Administrator"}</span>
            {actions}
            <Link href="/admin" className="rounded-xl border border-cyan-200/25 bg-cyan-300/10 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/20">لوحة التحكم</Link>
          </div>
        </div>
      </header>

      <nav aria-label="التنقل في لوحة الإدارة" className="flex gap-2 overflow-x-auto rounded-2xl border border-border/70 bg-card/80 p-2 shadow-sm">
        {visibleNav.map((item) => {
          const active = item.href === "/admin" ? location === "/admin" : location === item.href || location.startsWith(item.href + "/");
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm ${active ? "border border-cyan-400/30 bg-cyan-400/10 text-cyan-300 shadow-sm" : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"}`}>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {msg && <div role="status" className="rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm">{msg}</div>}
      <main className="min-w-0 space-y-4"><fieldset disabled={user.role === "trainer"} className="contents">{children}</fieldset></main>
    </div>
  );
}
