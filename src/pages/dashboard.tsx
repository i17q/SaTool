import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  Activity, Award, BookOpen, ChevronLeft, ChevronRight, Code2, Compass, Flame,
  GraduationCap, LayoutDashboard, MessageCircle, Shield, Star,
  Target, Trophy, User, Users, Wallet, Wrench, Zap
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { api } from "@/lib/api";
import type { ProfileData } from "@/lib/learn";
import { readActivity, activityDays, timeAgoAr } from "@/lib/activity";

type ActivityItem = { id: string; kind: string; text: string; ts: number };

const DEFAULT_LEVEL = { level: 1, xp: 0, from: 0, to: 100, pct: 0 };

// Numbers come from the server (/api/profile/summary). The activity list is this device's own history.
export default function Dashboard() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    setStatus("loading");
    api<ProfileData>("GET", "/api/profile/summary")
      .then((p) => { if (alive) { setProfile(p); setStatus("ready"); } })
      .catch(() => { if (alive) setStatus("error"); });
    return () => { alive = false; };
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const load = () => setActivity(readActivity(user.id) as ActivityItem[]);
    load();
    window.addEventListener("satool-activity", load);
    return () => window.removeEventListener("satool-activity", load);
  }, [user?.id]);

  const weekly = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      const count = activity.filter((item) => new Date(item.ts).toDateString() === date.toDateString()).length;
      return { label: date.toLocaleDateString(isAr ? "ar-AE" : "en", { weekday: "short" }), count };
    });
    const max = Math.max(1, ...days.map((d) => d.count));
    return days.map((d) => ({ ...d, height: d.count ? Math.max(14, (d.count / max) * 100) : 4 }));
  }, [activity, isAr]);

  const t = (ar: string, en: string) => (isAr ? ar : en);

  if (!user) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center px-4" dir={isAr ? "rtl" : "ltr"}>
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-sm">
          <Shield className="mx-auto mb-4 h-12 w-12 text-primary" aria-hidden="true" />
          <h1 className="text-2xl font-bold">{t("لوحة التحكم", "Dashboard")}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("سجّل دخولك لعرض تقدمك وشهاداتك.", "Sign in to see your progress and certificates.")}</p>
          <Link href="/" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground">{t("الرئيسية", "Home")}</Link>
        </div>
      </div>
    );
  }

  const name = user.displayName || user.username || t("متعلم", "Learner");
  const level = profile?.level ?? DEFAULT_LEVEL;
  const main = profile?.specs?.main;
  const mainPct = main && main.lessons ? Math.round((main.done / main.lessons) * 100) : 0;
  const streak = profile?.streak?.current ?? 0;
  const stats = profile?.stats;

  const nav = [
    { href: "/dashboard", label: t("نظرة عامة", "Overview"), icon: LayoutDashboard, current: true },
    { href: "/roadmap", label: t("خارطة التعلم", "Learning roadmap"), icon: Compass },
    { href: "/courses", label: t("الدورات", "Courses"), icon: GraduationCap },
    { href: "/certificates", label: t("شهاداتي", "My certificates"), icon: Award },
    { href: "/tools", label: t("الأدوات", "Tools"), icon: Wrench },
    { href: "/challenges", label: t("التحديات", "Challenges"), icon: Target },
    { href: "/chat", label: t("المجتمع", "Community"), icon: MessageCircle },
    { href: "/profile", label: t("ملفي الشخصي", "My profile"), icon: User }
  ];

  const cards = [
    { label: t("الدروس المكتملة", "Completed lessons"), value: stats?.lessons ?? 0, icon: BookOpen, href: "/roadmap" },
    { label: t("النقاط", "Points"), value: (stats?.points ?? 0).toLocaleString(isAr ? "ar-AE" : "en"), icon: Wallet, href: "/profile" },
    { label: t("الشهادات", "Certificates"), value: stats?.certificates ?? 0, icon: Award, href: "/certificates" },
    { label: t("أيام متتالية", "Day streak"), value: streak, icon: Flame, href: "/roadmap" }
  ];

  const quick = [
    { href: "/roadmap", label: t("خارطة التعلم", "Learning map"), desc: t("المسار كاملاً", "The full path"), icon: Compass },
    { href: "/courses", label: t("الدورات", "Courses"), desc: t("تعلم خطوة بخطوة", "Learn step by step"), icon: BookOpen },
    { href: "/challenges", label: t("التحديات", "Challenges"), desc: t("اختبر مهاراتك", "Test your skills"), icon: Target },
    { href: "/tools", label: t("الأدوات", "Tools"), desc: t("جرّب أدوات الأمن", "Try security tools"), icon: Code2 },
    { href: "/chat", label: t("المجتمع", "Community"), desc: t("تواصل مع المتعلمين", "Connect with learners"), icon: Users },
    { href: "/profile", label: t("ملفي الشخصي", "My profile"), desc: t("إنجازاتك وشاراتك", "Your achievements"), icon: Trophy }
  ];

  const activityIcon = (kind: string) => {
    if (kind === "course" || kind === "quiz" || kind === "lesson") return BookOpen;
    if (kind === "cert") return Award;
    if (kind === "tool") return Wrench;
    if (kind === "points" || kind === "gift") return Star;
    return Activity;
  };

  const today = new Date().toLocaleDateString(isAr ? "ar-AE" : "en", { weekday: "long", month: "long", day: "numeric" });
  const linkBase = "inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <div dir={isAr ? "rtl" : "ltr"} className="sat-member-dashboard min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">

        <main className="min-w-0 flex-1 space-y-6 pb-10">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">{today}</p>
              <p className="text-xs font-semibold tracking-wide text-primary">{t("لوحة المتعلم", "Learner dashboard")}</p>
            </div>
          </header>

          <nav aria-label={t("أقسام المنصة", "Site sections")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:hidden">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} aria-current={item.current ? "page" : undefined}
                  className={`${linkBase} shrink-0 border ${item.current ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground"}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />{item.label}
                </Link>
              );
            })}
          </nav>

          <section className="grid gap-5 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7 xl:grid-cols-[1fr_340px] xl:items-stretch">
            <div className="flex min-w-0 flex-col justify-between gap-6">
              <div>
                <p className="text-sm text-muted-foreground">{t("مرحباً بعودتك،", "Welcome back,")}</p>
                <h1 className="mt-1 break-words text-3xl font-bold tracking-tight sm:text-4xl">{name}</h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">{t("هذه مساحتك لمتابعة رحلتك في الأمن السيبراني.", "Your space to follow your cybersecurity journey.")}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/roadmap" className={`${linkBase} bg-primary px-5 font-bold text-primary-foreground hover:opacity-90`}>{t("متابعة التعلم", "Continue learning")}{isAr ? <ChevronLeft className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}</Link>
                <Link href="/challenges" className={`${linkBase} border border-border px-5 hover:bg-muted`}><Target className="h-4 w-4" aria-hidden="true" />{t("التحديات", "Challenges")}</Link>
              </div>
            </div>

            <div className="grid gap-4 rounded-2xl border border-border bg-background p-5">
              <div>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{profile?.tier?.name ?? t("رتبتك", "Your tier")}</span>
                  <span className="flex items-center gap-2">{t("المستوى", "Level")} <span className="text-2xl font-bold tabular-nums text-primary">{level.level}</span></span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={t("التقدم نحو المستوى التالي", "Progress to the next level")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, level.pct))}>
                  <div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.min(100, Math.max(0, level.pct))}%` }} />
                </div>
                <p dir="ltr" className="mt-2 text-end text-xs tabular-nums text-muted-foreground">{level.xp - level.from} / {level.to - level.from} XP</p>
              </div>

              <div className="flex items-center gap-4 border-t border-border pt-4">
                <div className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full" role="img" aria-label={t(`${mainPct}% مكتمل`, `${mainPct}% complete`)}
                  style={{ background: `conic-gradient(hsl(var(--primary)) ${mainPct * 3.6}deg, hsl(var(--muted)) 0deg)` }}>
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-card text-sm font-bold tabular-nums">{mainPct}%</div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">{t("خطة التعلم الأساسية", "Core learning plan")}</p>
                  <p className="mt-1 truncate text-sm font-semibold">{main?.ar ?? t("لم تبدأ بعد", "Not started yet")}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {main ? t(`أنهيت ${main.done} من ${main.lessons} درساً`, `You finished ${main.done} of ${main.lessons} lessons`) : t("ابدأ من الخارطة لتظهر تفاصيل تقدمك.", "Start from the roadmap to see your progress.")}
                  </p>
                  <Link href="/roadmap" className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">{t("متابعة الخطة", "Continue the plan")}{isAr ? <ChevronLeft className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}</Link>
                </div>
              </div>
            </div>
          </section>

          <section className="sat-streak-challenge grid gap-4 lg:grid-cols-[1.2fr_1fr]" aria-label={t("السلسلة والتحدي اليومي", "Streak and daily challenge")}>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">{t("سلسلتك التعليمية", "Your learning streak")}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{t("واصل التعلّم يومياً وحافظ على تقدمك.", "Keep learning daily and maintain your progress.")}</p>
                </div>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Flame className="h-6 w-6" aria-hidden="true"/></span>
              </div>
              <div className="mt-5 flex items-end gap-2">
                <strong className="text-4xl font-black tabular-nums text-cyan-300">{streak.toLocaleString(isAr ? "ar-AE" : "en")}</strong>
                <span className="pb-1 text-sm text-muted-foreground">{t("أيام متتالية", "consecutive days")}</span>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-cyan-400" style={{ width: `${Math.min(100, (streak / 7) * 100)}%` }}/></div>
              <p className="mt-2 text-xs text-muted-foreground">{t("هدف الاستمرارية: 7 أيام", "Consistency goal: 7 days")}</p>
            </div>
            <div className="rounded-2xl border border-cyan-300/20 bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">{t("تحدي اليوم", "Today's challenge")}</p>
                  <p className="mt-1 text-xs leading-6 text-muted-foreground">{t("اختبر مهاراتك في تحديات الأمن السيبراني وواصل تطوير مستواك.", "Test your skills in cybersecurity challenges and keep progressing.")}</p>
                </div>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Target className="h-6 w-6" aria-hidden="true"/></span>
              </div>
              <Link href="/challenges" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-300/50 px-5 text-sm font-bold text-cyan-300 transition hover:bg-cyan-300/10">{t("استكشف التحديات", "Explore challenges")}<ChevronLeft className="h-4 w-4" aria-hidden="true"/></Link>
            </div>
          </section>

          {status === "error" && (
            <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
              {t("تعذر تحميل بياناتك الآن. الأرقام المعروضة قد لا تكون محدّثة.", "Your data could not be loaded. The numbers may be out of date.")}
              <button type="button" onClick={() => window.location.reload()} className="ms-3 min-h-11 font-semibold underline underline-offset-4">{t("إعادة المحاولة", "Retry")}</button>
            </div>
          )}

          <section aria-label={t("أرقامك", "Your numbers")} className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.label} href={card.href} className="group rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="flex items-center justify-between text-sm text-muted-foreground"><span>{card.label}</span><Icon className="h-4 w-4 text-primary" aria-hidden="true" /></div>
                  <p className="mt-3 text-2xl font-bold tabular-nums">{status === "loading" ? "…" : card.value}</p>
                </Link>
              );
            })}
          </section>

          <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-stretch">
            <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-bold"><Activity className="h-4 w-4 text-primary" aria-hidden="true" />{t("نشاطك خلال الأسبوع", "Your activity this week")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("يُحسب من نشاطك المسجّل.", "Based on your recorded activity.")}</p>
              <div className="mt-6 flex h-32 items-end gap-2 sm:gap-4" role="img" aria-label={t(`عدد الأنشطة في الأيام السبعة الأخيرة: ${weekly.map((d) => d.count).join("، ")}`, `Activities over the last 7 days: ${weekly.map((d) => d.count).join(", ")}`)}>
                {weekly.map((day, index) => (
                  <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="flex h-full w-full items-end">
                      <div className={`w-full rounded-t-lg ${day.count ? "bg-primary" : "bg-muted"}`} style={{ height: `${day.height}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground">{day.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-bold"><Activity className="h-4 w-4 text-primary" aria-hidden="true" />{t("آخر نشاطاتك", "Recent activity")}</h2>
              {activity.length ? (
                <ul className="mt-4 space-y-1">
                  {activity.slice(0, 6).map((item) => {
                    const Icon = activityIcon(item.kind);
                    return (
                      <li key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm">{item.text}</span><span className="block text-xs text-muted-foreground">{timeAgoAr(item.ts)}</span></span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm leading-6 text-muted-foreground">{t("ابدأ رحلتك! ستظهر نشاطاتك هنا.", "Start your journey! Your activity will appear here.")}</p>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold"><Zap className="h-4 w-4 text-primary" aria-hidden="true" />{t("ابدأ من هنا", "Quick access")}</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {quick.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href + item.label} href={item.href} className="group flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-background p-3 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                    <span className="min-w-0"><span className="block text-sm font-semibold">{item.label}</span><span className="block truncate text-xs text-muted-foreground">{item.desc}</span></span>
                  </Link>
                );
              })}
            </div>
          </section>

          <footer className="px-1 text-xs text-muted-foreground">SaTool · {t("مساحة تعلم الأمن السيبراني", "Cybersecurity learning space")}</footer>
        </main>
      </div>
    </div>
  );
}
