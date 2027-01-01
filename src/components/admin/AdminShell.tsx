import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { api, errorMessage } from "@/lib/api";
import { canOpenAdminPath } from "@/lib/roles";
import {
  Activity, Award, BarChart3, BookOpen, Bot, Boxes, CalendarDays, ClipboardList,
  Coins, CreditCard, Database, FileCheck2, FileText, Gauge, GraduationCap,
  LifeBuoy, LockKeyhole, MessageSquare, Package, RefreshCw, Settings, Shield,
  ShieldCheck, Tags, Ticket, Users, Wrench, Zap, Send
} from "lucide-react";

export const box = "sat-admin-card rounded-2xl border border-border/70 bg-card p-4 shadow-sm";
export const inp = "sat-admin-input w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
export const btn = "sat-admin-button rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:brightness-110 disabled:opacity-50";
export const btn2 = "sat-admin-button rounded-xl border border-border bg-background/70 px-4 py-3 text-sm font-medium transition hover:border-primary/40 hover:bg-secondary/50 disabled:opacity-50";
export const danger = "sat-admin-button rounded-xl border border-red-500/40 px-3 py-3 text-xs font-medium text-red-500 transition hover:bg-red-500/10";

const nav = [
  { href: "/admin", label: "لوحة التحكم", icon: Gauge, group: "الرئيسية" },
  { href: "/admin/users", label: "المستخدمون", icon: Users, group: "إدارة المنصة" },
  { href: "/admin/staff", label: "عمليات الفريق", icon: ClipboardList, group: "إدارة المنصة" },
  { href: "/admin/points", label: "النقاط والخزنة", icon: Coins, group: "إدارة المنصة" },
  { href: "/admin/plans", label: "الاشتراكات والباقات", icon: CreditCard, group: "إدارة المنصة" },
  { href: "/admin/payments", label: "طلبات الدفع البنكي", icon: CreditCard, group: "إدارة المنصة" },
  { href: "/admin/recharge-codes", label: "أكواد الشحن", icon: Ticket, group: "إدارة المنصة" },
  { href: "/admin/tool-restores", label: "استعادة المشتريات", icon: RefreshCw, group: "إدارة المنصة" },
  { href: "/admin/invoices", label: "الفواتير", icon: FileText, group: "إدارة المنصة" },
  { href: "/admin/learning", label: "أداء التعلّم", icon: GraduationCap, group: "التعلّم والمحتوى" },
  { href: "/admin/learn", label: "إدارة الدروس", icon: BookOpen, group: "التعلّم والمحتوى" },
  { href: "/admin/specializations", label: "المسارات والتخصصات", icon: Boxes, group: "التعلّم والمحتوى" },
  { href: "/admin/tools", label: "مكتبة الأدوات", icon: Wrench, group: "التعلّم والمحتوى" },
  { href: "/admin/upload-tool", label: "رفع أداة", icon: Package, group: "التعلّم والمحتوى" },
  { href: "/admin/categories", label: "التصنيفات", icon: Tags, group: "التعلّم والمحتوى" },
  { href: "/admin/submissions", label: "التسليمات", icon: FileCheck2, group: "التعلّم والمحتوى" },
  { href: "/admin/weekly-event", label: "الفعالية الأسبوعية", icon: CalendarDays, group: "التعلّم والمحتوى" },
  { href: "/admin/roulette", label: "إعدادات العجلة", icon: Zap, group: "التعلّم والمحتوى" },
  { href: "/admin/tickets", label: "تذاكر الدعم", icon: LifeBuoy, group: "المجتمع والدعم" },
  { href: "/admin/chat", label: "المجتمع والبلاغات", icon: MessageSquare, group: "المجتمع والدعم" },
  { href: "/admin/reports", label: "التقارير", icon: BarChart3, group: "المجتمع والدعم" },
  { href: "/admin/bot", label: "إعدادات المساعد", icon: Bot, group: "الأمان والنظام" },
  { href: "/admin/stats", label: "الإحصاءات", icon: Activity, group: "الأمان والنظام" },
  { href: "/admin/security", label: "مركز الأمان", icon: ShieldCheck, group: "الأمان والنظام" },
  { href: "/admin/audit", label: "سجل التدقيق", icon: ClipboardList, group: "الأمان والنظام" },
  { href: "/admin/database", label: "قاعدة البيانات", icon: Database, group: "الأمان والنظام" },
  { href: "/admin/maintenance", label: "الصيانة", icon: Settings, group: "الأمان والنظام" },
  { href: "/admin/2fa", label: "التحقق الثنائي", icon: LockKeyhole, group: "الأمان والنظام" },
  { href: "/admin/settings", label: "الإعدادات", icon: Settings, group: "الأمان والنظام" },
];

export default function AdminShell({ title, subtitle, msg, actions, children }: {
  title: string; subtitle?: string; msg?: string; actions?: ReactNode; children: ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const [location, setLocation] = useLocation();
  const allowed = !!user && canOpenAdminPath(user.role, location);
  useEffect(() => { if (!isLoading && !allowed) setLocation("/"); }, [allowed, isLoading, setLocation]);
  if (isLoading || !allowed || !user) return null;

  const visibleNav = nav.filter((item) => canOpenAdminPath(user.role, item.href));
  const groups = [...new Set(visibleNav.map((item) => item.group))];
  const roleLabel = user.role === "admin" ? "مدير النظام" : user.role === "supervisor" ? "مشرف" : user.role === "moderator" ? "مودريتر" : "مدرب";
  const initial = (user.displayName || user.username || "S").slice(0, 1).toUpperCase();
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const assistantTitle = user.role === "admin" ? "مساعد مدير النظام" : user.role === "supervisor" ? "مساعد المشرف" : user.role === "moderator" ? "مساعد المودريتر" : "مساعد المدرب";
  const sendAssistantMessage = async (event: FormEvent) => {
    event.preventDefault();
    const question = assistantInput.trim();
    if (!question || assistantBusy) return;
    setAssistantInput("");
    setAssistantMessages((items) => [...items, { role: "user", text: question }]);
    setAssistantBusy(true);
    try {
      const result = await api<{ answer: string }>("POST", "/api/staff/assistant", { question });
      setAssistantMessages((items) => [...items, { role: "assistant", text: result.answer }]);
    } catch (error) {
      setAssistantMessages((items) => [...items, { role: "assistant", text: errorMessage(error) }]);
    } finally {
      setAssistantBusy(false);
    }
  };

  return (
    <div dir="rtl" className="sat-admin-layout">
      <aside className="sat-admin-sidebar" aria-label="التنقل في لوحة الإدارة">
        <Link href="/admin" className="sat-admin-brand">
          <span className="sat-admin-brand-mark">S</span>
          <span><strong>SaTool</strong><small>منصة الأمن السيبراني</small></span>
        </Link>
        <div className="sat-admin-user">
          <span className="sat-admin-avatar">{initial}</span>
          <span className="min-w-0"><b className="block truncate">{user.displayName || user.username}</b><small>{roleLabel}</small></span>
          <span className="sat-admin-online" title="متصل" />
        </div>
        <nav className="sat-admin-nav" aria-label="أقسام لوحة الإدارة">
          {groups.map((group) => {
            const items = visibleNav.filter((item) => item.group === group);
            const containsCurrent = items.some((item) => item.href === "/admin" ? location === "/admin" : location === item.href || location.startsWith(item.href + "/"));
            return (
              <details key={group} data-group={group} className="sat-admin-nav-group rounded-xl" open={containsCurrent}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-muted-foreground transition hover:bg-secondary/60 hover:text-foreground">
                  <span>{group}</span><span aria-hidden="true" className="text-xs">⌄</span>
                </summary>
                <div className="mt-1 grid gap-1">
                  {items.map((item) => {
                    const active = item.href === "/admin" ? location === "/admin" : location === item.href || location.startsWith(item.href + "/");
                    const Icon = item.icon;
                    return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`sat-admin-nav-link ${active ? "is-active" : ""}`}>
                      <Icon aria-hidden="true"/><span>{item.label}</span>
                    </Link>;
                  })}
                </div>
              </details>
            );
          })}
        </nav>
        <div className="sat-admin-sidebar-foot"><Shield size={16}/><span>حماية وإدارة SaTool</span></div>
      </aside>

      <div className="sat-admin-content">
        <header className="sat-admin-topbar">
          <div className="sat-admin-topbar-brand">
            <span className="sat-admin-eyebrow">SATOOL CONTROL CENTER</span>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="sat-admin-topbar-actions">{actions}</div>
        </header>
        <nav className="sat-admin-mobile-nav" aria-label="أقسام الإدارة">
          {groups.map((group) => {
            const items = visibleNav.filter((item) => item.group === group);
            const containsCurrent = items.some((item) => item.href === "/admin" ? location === "/admin" : location === item.href || location.startsWith(item.href + "/"));
            // mobile: groups start collapsed so the page content is visible first; the current group is marked
            return <details key={group} data-current={containsCurrent ? "true" : undefined} className="min-w-0 rounded-xl border border-border/70 bg-card/90">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-bold"><span>{group}</span><span aria-hidden="true">⌄</span></summary>
              <div className="grid gap-1 border-t border-border/70 p-2">
                {items.map((item) => {
                  const active = item.href === "/admin" ? location === "/admin" : location === item.href || location.startsWith(item.href + "/");
                  const Icon = item.icon;
                  return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`sat-admin-mobile-link ${active ? "is-active" : ""}`}><Icon size={16}/><span>{item.label}</span></Link>;
                })}
              </div>
            </details>;
          })}
        </nav>
        {msg && <div role="status" className="sat-admin-message">{msg}</div>}
        <main className="sat-admin-page"><div className="contents">{children}</div></main>
      </div>

      <aside className="sat-admin-assistant" aria-label={assistantTitle}>
        <div className="sat-admin-assistant-head">
          <span className="sat-admin-assistant-icon"><Bot size={19}/></span>
          <div className="min-w-0"><strong>{assistantTitle}</strong><small>محادثة خاصة مرتبطة برتبتك</small></div>
          <span className="sat-admin-online" title="متاح"/>
        </div>
        <div className="sat-admin-assistant-body" aria-live="polite">
          {assistantMessages.length === 0 ? (
            <div className="sat-admin-assistant-empty"><Bot size={42}/><b>مرحباً بك في {assistantTitle}</b><p>اكتب سؤالك أو المهمة التي تحتاج مساعدة فيها، وسيجيبك المساعد ضمن حدود صلاحيات رتبتك.</p></div>
          ) : assistantMessages.map((message, index) => (
            <div key={index} className={`sat-admin-chat-message ${message.role === "user" ? "is-user" : "is-assistant"}`}>
              <span>{message.role === "user" ? "أنت" : "المساعد"}</span><p>{message.text}</p>
            </div>
          ))}
          {assistantBusy && <div className="sat-admin-chat-message is-assistant"><span>المساعد</span><p>جارٍ إعداد الإجابة...</p></div>}
        </div>
        <form className="sat-admin-assistant-form" onSubmit={sendAssistantMessage}>
          <textarea value={assistantInput} onChange={(event) => setAssistantInput(event.target.value)} rows={3} maxLength={4000} placeholder="اكتب رسالتك هنا..." aria-label="رسالتك إلى مساعد الرتبة" disabled={assistantBusy}/>
          <button type="submit" disabled={!assistantInput.trim() || assistantBusy}><Send size={17}/><span>إرسال</span></button>
        </form>
        <p className="sat-admin-assistant-note">💡 يمكنك سؤاله عن أي شيء ضمن مهام رتبتك.</p>
      </aside>
    </div>
  );
}
