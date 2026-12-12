import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  Activity, Award, BookOpen, ChevronLeft, ChevronRight,
  Code2, Compass, Flame, Gamepad2, GraduationCap,
  LayoutDashboard, LogOut, MessageCircle, Rocket, Shield, Sparkles,
  Star, Target, Trophy, User, Users, Wallet, Wrench, Zap
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { readJSON } from "@/lib/safe-storage";
import { readActivity, activityDays, timeAgoAr } from "@/lib/activity";
import { COURSES_COUNT } from "@/pages/courses";

type ActivityItem = { id: string; kind: string; text: string; ts: number };

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [stats, setStats] = useState({
    completedCourses: 0, totalCourses: COURSES_COUNT, earnedPoints: 0,
    toolsPurchased: 0, gamesPlayed: 0, certificates: 0, level: 1,
    experience: 0, daysActive: 0, streakDays: 0, achievements: 0,
    totalAchievements: 0, rankName: "🥉 مبتدئ"
  });
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    const load = () => {
      const points = Number(user.points || 0);
      const courses = readJSON<any[]>(`completed_courses_${user.id}`, []);
      const tools = readJSON<any[]>(`satool_purchased_tools_${user.id}`, []);
      const achievementList = readJSON<any[]>(`user_achievements_${user.id}`, []);
      const certificates = readJSON<any[]>(`completed_certs_${user.id}`, []);
      const log = readActivity(user.id);
      const { days, streak } = activityDays(log);
      const ranks = [
        { name: "🥉 مبتدئ", min: 0 }, { name: "🥈 متعلم", min: 100 },
        { name: "🥇 محترف", min: 300 }, { name: "💎 خبير", min: 600 },
        { name: "👑 أسطورة", min: 1000 }, { name: "🌟 نجم", min: 2000 },
        { name: "🔥 أسطورة خارقة", min: 5000 }, { name: "👾 أسطورة مطلقة", min: 10000 }
      ];
      const rank = [...ranks].reverse().find(item => points >= item.min) || ranks[0];
      setStats({
        completedCourses: courses.length, totalCourses: COURSES_COUNT,
        earnedPoints: points, toolsPurchased: tools.length,
        gamesPlayed: log.filter(item => item.kind === "game").length,
        certificates: certificates.length, level: Math.floor(points / 100) + 1,
        experience: points % 100, daysActive: days, streakDays: streak,
        achievements: achievementList.filter(item => item?.achieved).length,
        totalAchievements: achievementList.length, rankName: rank.name
      });
      setRecentActivity(log.slice(0, 8));
      setLoading(false);
    };
    load();
    window.addEventListener("satool-activity", load);
    window.addEventListener("focus", load);
    return () => {
      window.removeEventListener("satool-activity", load);
      window.removeEventListener("focus", load);
    };
  }, [user]);

  const weeklyActivity = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));
      const count = recentActivity.filter(item => {
        const activityDate = new Date(item.ts);
        return activityDate.toDateString() === date.toDateString();
      }).length;
      return { label: date.toLocaleDateString(isAr ? "ar-AE" : "en", { weekday: "short" }), count };
    });
    const max = Math.max(1, ...days.map(day => day.count));
    return days.map(day => ({ ...day, height: Math.max(day.count ? 14 : 4, (day.count / max) * 100) }));
  }, [recentActivity, isAr]);

  const copy = {
    welcome: isAr ? "مرحباً بعودتك" : "Welcome back",
    subtitle: isAr ? "هذه مساحتك لمتابعة رحلتك في الأمن السيبراني" : "Your personal space to track your cybersecurity journey",
    overview: isAr ? "نظرة عامة" : "Overview",
    learning: isAr ? "التعلم" : "Learning",
    courses: isAr ? "الدورات" : "Courses",
    roadmap: isAr ? "خارطة التعلم" : "Learning roadmap",
    tools: isAr ? "الأدوات" : "Tools",
    challenges: isAr ? "التحديات" : "Challenges",
    community: isAr ? "المجتمع" : "Community",
    chat: isAr ? "المحادثات" : "Chat",
    profile: isAr ? "ملفي الشخصي" : "My profile",
    admin: isAr ? "الإدارة" : "Admin",
    level: isAr ? "المستوى" : "Level",
    points: isAr ? "النقاط" : "Points",
    rank: isAr ? "رتبتك الحالية" : "Current rank",
    xp: isAr ? "الخبرة للمستوى التالي" : "Experience to next level",
    progress: isAr ? "تقدمك التعليمي" : "Learning progress",
    completed: isAr ? "مكتمل" : "Completed",
    certificates: isAr ? "الشهادات" : "Certificates",
    streak: isAr ? "أيام الاستمرارية" : "Day streak",
    activeDays: isAr ? "أيام النشاط" : "Active days",
    toolsOwned: isAr ? "أدواتك" : "Your tools",
    games: isAr ? "الألعاب" : "Games",
    achievements: isAr ? "الإنجازات" : "Achievements",
    activity: isAr ? "نشاطك خلال الأسبوع" : "Your activity this week",
    recent: isAr ? "آخر نشاطاتك" : "Recent activity",
    noActivity: isAr ? "ابدأ رحلتك! ستظهر نشاطاتك هنا." : "Start your journey! Your activity will appear here.",
    quick: isAr ? "ابدأ من هنا" : "Quick access",
    viewAll: isAr ? "استكشف" : "Explore",
    logout: isAr ? "تسجيل الخروج" : "Sign out",
    command: isAr ? "مركز قيادة المتعلم" : "LEARNER COMMAND CENTER"
  };

  if (!user) {
    return <div className="min-h-[65vh] flex items-center justify-center px-4"><div className="satool-glass w-full max-w-md rounded-3xl p-8 text-center"><Shield className="mx-auto mb-4 h-12 w-12 text-cyan-400" /><h1 className="text-2xl font-bold mb-2">{isAr ? "يلزم تسجيل الدخول" : "Sign in required"}</h1><p className="text-muted-foreground mb-6">{isAr ? "سجل دخولك للوصول إلى لوحة التحكم." : "Sign in to access your dashboard."}</p><Link href="/login" className="inline-flex rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950">{isAr ? "تسجيل الدخول" : "Sign in"}</Link></div></div>;
  }

  const firstName = user.displayName || user.username || (isAr ? "متعلم" : "Learner");
  const progress = Math.round((stats.completedCourses / Math.max(stats.totalCourses, 1)) * 100);
  const nav = [
    { href: "/dashboard", label: copy.overview, icon: LayoutDashboard, active: true },
    { href: "/courses", label: copy.courses, icon: GraduationCap },
    { href: "/roadmap", label: copy.roadmap, icon: Compass },
    { href: "/tools", label: copy.tools, icon: Wrench },
    { href: "/challenges", label: copy.challenges, icon: Target },
    { href: "/chat", label: copy.chat, icon: MessageCircle },
    { href: "/profile", label: copy.profile, icon: User }
  ];
  const statsCards = [
    { label: copy.completed, value: `${stats.completedCourses}/${stats.totalCourses}`, note: `${progress}%`, icon: BookOpen, tone: "cyan" },
    { label: copy.points, value: stats.earnedPoints.toLocaleString(), note: stats.rankName, icon: Wallet, tone: "violet" },
    { label: copy.certificates, value: stats.certificates, note: isAr ? "إنجازات موثقة" : "Verified achievements", icon: Award, tone: "amber" },
    { label: copy.streak, value: stats.streakDays, note: isAr ? "واصل التقدم" : "Keep it going", icon: Flame, tone: "rose" }
  ];
  const activityIcon = (kind: string) => {
    if (kind === "course" || kind === "quiz") return BookOpen;
    if (kind === "cert") return Award;
    if (kind === "tool") return Wrench;
    if (kind === "game") return Gamepad2;
    if (kind === "points" || kind === "gift") return Star;
    return Activity;
  };

  return (
    <div dir={isAr ? "rtl" : "ltr"} className="satool-dashboard min-h-screen text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-[15%] h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute top-[38%] right-[-8rem] h-96 w-96 rounded-full bg-indigo-500/10 blur-[120px]" />
        <div className="absolute bottom-0 left-[35%] h-72 w-72 rounded-full bg-violet-500/10 blur-[110px]" />
      </div>

      <div className="relative mx-auto flex w-full max-w-[1600px] gap-5 px-3 py-4 sm:px-5 lg:px-7">
        <aside className="satool-sidebar hidden w-[250px] shrink-0 flex-col rounded-[28px] border border-white/10 bg-[#071321]/85 p-4 backdrop-blur-2xl lg:flex">
          <Link href="/dashboard" className="mb-8 flex items-center gap-3 rounded-2xl p-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20"><Shield size={23} /></div>
            <div><div className="text-lg font-black tracking-wide">SaTool</div><div className="text-[10px] tracking-[.22em] text-cyan-300/70">CYBER LEARNING</div></div>
          </Link>
          <div className="mb-3 px-3 text-[10px] font-bold tracking-[.2em] text-slate-500">{copy.learning.toUpperCase()}</div>
          <nav className="space-y-1.5">
            {nav.map(item => {
              const Icon = item.icon;
              return <Link key={item.href} href={item.href} className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition-all ${item.active ? "bg-gradient-to-r from-cyan-400/20 to-blue-500/10 text-cyan-200 ring-1 ring-cyan-300/20 shadow-lg shadow-cyan-950/20" : "text-slate-400 hover:bg-white/[.06] hover:text-white"}`}><Icon size={17} /><span className="flex-1">{item.label}</span>{item.active && <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#67e8f9]" />}</Link>;
            })}
          </nav>
          {user.role === "admin" && <Link href="/admin" className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-amber-200 hover:bg-amber-400/10"><Shield size={17} />{copy.admin}</Link>}
          <div className="mt-auto rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-cyan-400/10 to-indigo-500/10 p-4">
            <div className="mb-2 flex items-center gap-2 text-cyan-200"><Sparkles size={16} /><span className="text-xs font-bold">{isAr ? "استمر في التعلم" : "Keep learning"}</span></div>
            <p className="text-xs leading-6 text-slate-400">{isAr ? "كل درس تنهيه يقربك من هدفك في الأمن السيبراني." : "Every lesson brings you closer to your cybersecurity goals."}</p>
            <Link href="/roadmap" className="mt-3 flex items-center justify-between rounded-lg bg-cyan-300/10 px-3 py-2 text-xs font-semibold text-cyan-200">{copy.viewAll}{isAr ? <ChevronLeft size={14}/> : <ChevronRight size={14}/>}</Link>
          </div>
        </aside>

        <main className="min-w-0 flex-1 space-y-5 pb-8">
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-white/[.08] bg-[#081625]/70 px-4 py-3 backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200 lg:hidden"><Shield size={20}/></div>
              <div><div className="text-[10px] font-bold tracking-[.2em] text-cyan-300">{copy.command}</div><div className="text-sm text-slate-400">{new Date().toLocaleDateString(isAr ? "ar-AE" : "en", { weekday: "long", month: "long", day: "numeric" })}</div></div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/profile" className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-sm hover:bg-white/[.08]"><div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-300 to-indigo-500 text-xs font-black text-slate-950">{firstName.charAt(0).toUpperCase()}</div><span className="hidden max-w-28 truncate sm:inline">{firstName}</span></Link>
              <button onClick={logout} className="rounded-xl border border-rose-300/15 bg-rose-400/[.06] p-2.5 text-rose-200 transition hover:bg-rose-400/15" aria-label={copy.logout} title={copy.logout}><LogOut size={17}/></button>
            </div>
          </header>

          <nav className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {nav.map(item => { const Icon = item.icon; return <Link key={item.href} href={item.href} className={`sat-dash-chip flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs ${item.active ? "sat-dash-active border-cyan-300/30 bg-cyan-300/10 text-cyan-100" : "border-white/10 bg-white/[.03] text-slate-400"}`}><Icon size={14}/>{item.label}</Link>; })}
          </nav>

          <section className="relative overflow-hidden rounded-[30px] border border-cyan-300/20 bg-gradient-to-br from-[#0d2639] via-[#0a192b] to-[#11132c] p-5 shadow-2xl shadow-cyan-950/20 sm:p-7 lg:p-8">
            <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: "linear-gradient(rgba(103,232,249,.3) 1px,transparent 1px),linear-gradient(90deg,rgba(103,232,249,.3) 1px,transparent 1px)", backgroundSize: "32px 32px", maskImage: "linear-gradient(120deg,black,transparent 75%)" }} />
            <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border border-cyan-300/10 shadow-[0_0_90px_rgba(34,211,238,.12)]" />
            <div className="relative grid gap-7 xl:grid-cols-[1fr_280px] xl:items-center">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[.07] px-3 py-1.5 text-[11px] font-semibold text-emerald-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_9px_#6ee7b7]"/>{isAr ? "مساحتك التعليمية جاهزة" : "Your learning space is ready"}</div>
                <p className="text-sm text-slate-400">{copy.welcome}،</p>
                <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">{firstName}<span className="text-cyan-300">.</span></h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">{copy.subtitle}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/roadmap" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-blue-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/15 transition hover:-translate-y-0.5"><Rocket size={16}/>{isAr ? "تابع مسارك" : "Continue learning"}</Link>
                  <Link href="/challenges" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[.05] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"><Target size={16}/>{copy.challenges}</Link>
                </div>
              </div>
              <div className="rounded-3xl border border-white/10 bg-slate-950/35 p-5 backdrop-blur-xl">
                <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-400">{copy.rank}</span><Trophy className="text-amber-300" size={18}/></div>
                <div className="mt-3 text-2xl font-black">{stats.rankName}</div>
                <div className="mt-5 flex items-end justify-between"><div><div className="text-xs text-slate-500">{copy.level}</div><div className="text-4xl font-black text-cyan-200">{String(stats.level).padStart(2, "0")}</div></div><div className="text-end"><div className="text-xs text-slate-500">{copy.points}</div><div className="text-xl font-bold">{stats.earnedPoints.toLocaleString()}</div></div></div>
                <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400"><span>{copy.xp}</span><span>{stats.experience}/100 XP</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-blue-500 transition-all duration-700" style={{ width: `${stats.experience}%` }}/></div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {statsCards.map((card, index) => { const Icon = card.icon; return <div key={card.label} className="satool-glass group relative overflow-hidden rounded-2xl p-4 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/25 sm:p-5"><div className={`absolute -right-8 -top-8 h-24 w-24 rounded-full blur-3xl ${card.tone === "cyan" ? "bg-cyan-400/20" : card.tone === "violet" ? "bg-violet-400/20" : card.tone === "amber" ? "bg-amber-400/20" : "bg-rose-400/20"}`}/><div className="relative flex items-start justify-between gap-2"><div><p className="text-[11px] text-slate-400 sm:text-xs">{card.label}</p><p className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{loading ? "—" : card.value}</p></div><div className={`rounded-xl border p-2.5 ${card.tone === "cyan" ? "border-cyan-300/20 bg-cyan-300/10 text-cyan-200" : card.tone === "violet" ? "border-violet-300/20 bg-violet-300/10 text-violet-200" : card.tone === "amber" ? "border-amber-300/20 bg-amber-300/10 text-amber-200" : "border-rose-300/20 bg-rose-300/10 text-rose-200"}`}><Icon size={18}/></div></div><div className="relative mt-4 truncate text-[10px] text-slate-500 sm:text-xs">{card.note}</div></div>; })}
          </section>

          <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <div className="satool-glass rounded-3xl p-5 sm:p-6">
              <div className="mb-6 flex items-start justify-between gap-3"><div><div className="flex items-center gap-2 text-sm font-bold"><Activity size={17} className="text-cyan-300"/>{copy.activity}</div><p className="mt-1 text-xs text-slate-500">{isAr ? "ملخص من سجل نشاطك المسجل" : "Based on your recorded activity"}</p></div><span className="rounded-lg border border-cyan-300/15 bg-cyan-300/[.06] px-2.5 py-1 text-[10px] text-cyan-200">{isAr ? "آخر 7 أيام" : "Last 7 days"}</span></div>
              <div className="flex h-40 items-end gap-2 sm:gap-4">{weeklyActivity.map((day, index) => <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><div className="flex h-full w-full items-end rounded-lg bg-white/[.025] p-1"><div className="w-full rounded-md bg-gradient-to-t from-blue-600/70 to-cyan-300 shadow-[0_0_18px_rgba(34,211,238,.12)] transition-all" style={{ height: `${day.height}%` }}/></div><span className="text-[10px] text-slate-500">{day.label}</span></div>)}</div>
            </div>
            <div className="satool-glass rounded-3xl p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-bold"><Target size={17} className="text-violet-300"/>{copy.progress}</div><span className="text-xl font-black text-cyan-200">{progress}%</span></div>
              <div className="flex items-center gap-5">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#67e8f9 ${progress * 3.6}deg, rgba(255,255,255,.08) 0deg)` }}><div className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-[#0b1928]"><span className="text-xl font-black">{progress}%</span><span className="text-[9px] text-slate-500">{copy.completed}</span></div></div>
                <div className="min-w-0 flex-1"><div className="text-sm font-bold">{isAr ? "رحلتك التعليمية" : "Your learning journey"}</div><p className="mt-1 text-xs leading-5 text-slate-500">{isAr ? `أنهيت ${stats.completedCourses} من ${stats.totalCourses} دورة متاحة.` : `You completed ${stats.completedCourses} of ${stats.totalCourses} available courses.`}</p><Link href="/courses" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-100">{copy.courses}{isAr ? <ChevronLeft size={13}/> : <ChevronRight size={13}/>}</Link></div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2"><div className="rounded-xl border border-white/[.06] bg-white/[.025] p-3"><div className="text-[10px] text-slate-500">{copy.activeDays}</div><div className="mt-1 text-lg font-bold">{stats.daysActive}</div></div><div className="rounded-xl border border-white/[.06] bg-white/[.025] p-3"><div className="text-[10px] text-slate-500">{copy.achievements}</div><div className="mt-1 text-lg font-bold">{stats.achievements}/{stats.totalAchievements}</div></div></div>
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
            <div className="satool-glass rounded-3xl p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-bold"><Zap size={17} className="text-amber-300"/>{copy.quick}</div><span className="text-[10px] text-slate-500">SATOOL HUB</span></div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { href: "/courses", label: copy.courses, desc: isAr ? "تعلم خطوة بخطوة" : "Learn step by step", icon: BookOpen, color: "cyan" },
                  { href: "/tools", label: copy.tools, desc: isAr ? "مختبر الأدوات" : "Explore the toolkit", icon: Code2, color: "violet" },
                  { href: "/challenges", label: copy.challenges, desc: isAr ? "اختبر مهاراتك" : "Test your skills", icon: Target, color: "amber" },
                  { href: "/roadmap", label: copy.roadmap, desc: isAr ? "خطتك القادمة" : "Plan your next step", icon: Compass, color: "blue" },
                  { href: "/chat", label: copy.community, desc: isAr ? "تواصل مع المجتمع" : "Connect with learners", icon: Users, color: "green" },
                  { href: "/profile", label: copy.profile, desc: isAr ? "إنجازاتك وشهاداتك" : "Your profile & awards", icon: Trophy, color: "rose" }
                ].map(item => { const Icon = item.icon; return <Link key={item.href} href={item.href} className="group rounded-2xl border border-white/[.07] bg-white/[.025] p-3 transition hover:-translate-y-0.5 hover:border-cyan-300/20 hover:bg-white/[.05] sm:p-4"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/15 bg-cyan-300/[.07] text-cyan-200"><Icon size={17}/></div><div className="text-sm font-bold">{item.label}</div><div className="mt-1 text-[10px] text-slate-500">{item.desc}</div></Link>; })}
              </div>
            </div>
            <div className="satool-glass rounded-3xl p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-bold"><Activity size={17} className="text-cyan-300"/>{copy.recent}</div><span className="text-[10px] text-slate-500">{recentActivity.length} {isAr ? "أنشطة" : "events"}</span></div>
              {recentActivity.length ? <div className="space-y-1">{recentActivity.slice(0, 6).map(item => { const Icon = activityIcon(item.kind); return <div key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-white/[.035]"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-300/10 bg-cyan-300/[.06] text-cyan-200"><Icon size={16}/></div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-slate-200">{item.text}</p><p className="mt-1 text-[10px] text-slate-500">{timeAgoAr(item.ts)}</p></div></div>; })}</div> : <div className="flex min-h-36 flex-col items-center justify-center text-center"><div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[.04] text-slate-500"><Activity size={20}/></div><p className="text-xs text-slate-400">{copy.noActivity}</p><Link href="/courses" className="mt-3 text-xs font-semibold text-cyan-300">{copy.courses}</Link></div>}
            </div>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3 text-[10px] text-slate-600"><span>SaTool · {isAr ? "مساحة تعلم الأمن السيبراني" : "Cybersecurity learning space"}</span><span className="flex items-center gap-1"><Shield size={11}/> {isAr ? "تعلم بمسؤولية" : "Learn responsibly"}</span></footer>
        </main>
      </div>
      <style>{`
        .satool-dashboard { background: radial-gradient(ellipse at 18% 0%, rgba(14,116,144,.15), transparent 34%), radial-gradient(ellipse at 88% 45%, rgba(79,70,229,.12), transparent 35%), #050d18; }
        .satool-glass { background: linear-gradient(145deg, rgba(15,32,49,.82), rgba(8,20,34,.78)); border: 1px solid rgba(148,163,184,.12); box-shadow: 0 18px 50px rgba(0,0,0,.16), inset 0 1px 0 rgba(255,255,255,.035); backdrop-filter: blur(20px); }
        .satool-sidebar { min-height: calc(100vh - 2rem); position: sticky; top: 1rem; height: calc(100vh - 2rem); }
        @media (prefers-reduced-motion: reduce) { .satool-dashboard *, .satool-dashboard *::before, .satool-dashboard *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; animation-duration: .01ms !important; } }
      `}</style>
    </div>
  );
}
