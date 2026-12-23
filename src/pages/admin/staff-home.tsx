import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { canOpenAdminPath } from "@/lib/roles";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

// Home screen for moderators and trainers at /admin. Admin has its own home (pages/admin/index.tsx).
// Every request below is one the rank is allowed to call on the server (api/roles.js).
// Trainers get no member names, no emails and no financial figures.

function Kpi({ label, value, hint, href }: { label: string; value: number | string | undefined; hint?: string; href?: string }) {
  const body = (
    <>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-black tabular-nums text-cyan-200">{value === undefined ? "…" : typeof value === "number" ? value.toLocaleString("ar") : value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </>
  );
  return href ? <Link href={href} className={`${box} block transition hover:border-primary/40`}>{body}</Link> : <div className={box}>{body}</div>;
}

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? "الآن" : m < 60 ? `منذ ${m} دقيقة` : m < 1440 ? `منذ ${Math.round(m / 60)} ساعة` : `منذ ${Math.round(m / 1440)} يوم`;
};

// Shortcuts the moderator may open. Filtered by canOpenAdminPath, so nothing here is a dead link.
const STAFF_SHORTCUTS = [
  { href: "/admin/workspace", title: "مساحة العمل", desc: "مهامك وتقاريرك ومساعد رتبتك" },
  { href: "/admin/chat", title: "الدردشة", desc: "مراجعة البلاغات، حذف الرسالة، كتم العضو" },
  { href: "/admin/tickets", title: "تذاكر الدعم", desc: "الرد على طلبات الأعضاء ومتابعتها" },
  { href: "/admin/users", title: "الأعضاء", desc: "البحث عن عضو وحالة حسابه" },
  { href: "/admin/submissions", title: "التسليمات", desc: "مراجعة مشاركات المسابقات" },
  { href: "/admin/weekly-event", title: "حدث الأسبوع", desc: "نشر الحدث ومتابعة المشاركات" },
  { href: "/admin/learning", title: "أداء التعلّم", desc: "نسب الإكمال والدروس الأصعب" },
];

function ModeratorHome({ role }: { role: string }) {
  const [stats, setStats] = useState<{ users: number; newLast7: number; bannedUsers: number; openTickets: number; chatMessages: number } | null>(null);
  const [reports, setReports] = useState<{ id: number; channel: string; reporter: string | null; reportedName: string | null; snippet: string; reason: string; at: string }[] | null>(null);
  const [recentMembers, setRecentMembers] = useState<{ id: number; username: string; displayName: string; createdAt: string }[] | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const fail = (e: unknown) => setMsg(errorMessage(e));
    // The stats payload also carries financial totals. This screen reads only the member and moderation counts.
    api<{ users: number; newLast7: number; bannedUsers: number; openTickets: number; chatMessages: number }>("GET", "/api/admin/stats")
      .then((r) => setStats({ users: r.users, newLast7: r.newLast7, bannedUsers: r.bannedUsers, openTickets: r.openTickets, chatMessages: r.chatMessages }))
      .catch(fail);
    api<{ items: NonNullable<typeof reports> }>("GET", "/api/admin/chat/reports").then((r) => setReports(r.items)).catch(fail);
    api<{ users: { id: number; username: string; displayName: string; createdAt: string }[] }>("GET", "/api/admin/users")
      .then((r) => setRecentMembers([...r.users].sort((a, b) => b.id - a.id).slice(0, 5)))
      .catch(fail);
  }, []);

  const shortcuts = useMemo(() => STAFF_SHORTCUTS.filter((s) => canOpenAdminPath(role, s.href)), [role]);

  return (
    <AdminShell title="لوحة المودريتر" subtitle="ما يحتاج متابعتك الآن: بلاغات الدردشة، والتذاكر المفتوحة، وأحدث الأعضاء." msg={msg}>
      <section aria-label="مؤشرات المودريتر" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="بلاغات مفتوحة" value={reports?.length} hint="بانتظار قرارك في الدردشة" href="/admin/chat" />
        <Kpi label="تذاكر دعم مفتوحة" value={stats?.openTickets} href={canOpenAdminPath(role, "/admin/tickets") ? "/admin/tickets" : undefined} />
        <Kpi label="الأعضاء" value={stats?.users} hint={stats ? `+${stats.newLast7} خلال 7 أيام` : undefined} />
        <Kpi label="محظورون" value={stats?.bannedUsers} hint="حسابات موقوفة" />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${box} space-y-3`} aria-labelledby="reports-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="reports-title" className="font-bold">أحدث البلاغات</h2>
            <Link href="/admin/chat" className="text-sm text-cyan-300 hover:underline">فتح الدردشة</Link>
          </div>
          {reports === null && <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>}
          {reports && reports.length === 0 && <p className="text-sm text-muted-foreground">لا توجد بلاغات مفتوحة.</p>}
          {reports && reports.length > 0 && (
            <ul className="divide-y divide-border text-sm">
              {reports.slice(0, 5).map((r) => (
                <li key={r.id} className="space-y-1 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{r.reason || "بلاغ"}</span>
                    <span className="text-xs text-muted-foreground">{ago(r.at)}</span>
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{r.channel} · بلّغ عنه: {r.reportedName || "غير معروف"} · من: {r.reporter || "غير معروف"}</div>
                  {r.snippet && <div className="truncate rounded-lg bg-secondary/40 px-2 py-1 text-xs">{r.snippet}</div>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${box} space-y-3`} aria-labelledby="members-title">
          <h2 id="members-title" className="font-bold">أحدث الأعضاء</h2>
          {recentMembers === null && <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>}
          {recentMembers && recentMembers.length === 0 && <p className="text-sm text-muted-foreground">لا يوجد أعضاء بعد.</p>}
          {recentMembers && recentMembers.length > 0 && (
            <ul className="divide-y divide-border text-sm">
              {recentMembers.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0 truncate"><b>{m.displayName || m.username}</b> <span className="text-muted-foreground">@{m.username}</span></span>
                  <span className="shrink-0 text-xs text-muted-foreground">{new Date(m.createdAt).toLocaleDateString("ar")}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="shortcuts-title" className="space-y-3">
        <h2 id="shortcuts-title" className="font-bold">أدواتك</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((s) => (
            <Link key={s.href} href={s.href} className={`${box} block transition hover:border-primary/40`}>
              <div className="font-semibold">{s.title}</div>
              <div className="mt-1 text-xs text-muted-foreground">{s.desc}</div>
            </Link>
          ))}
        </div>
      </section>
      <p className="text-xs text-muted-foreground">لا تتوفر لك الإحصاءات المالية، ولا تغيير الرتب، ولا إعدادات النظام.</p>
    </AdminShell>
  );
}

interface TrainerTrack { id: string; title: string; published: boolean; ownerId: number | null }
interface TrainerLesson { id: string; trackId: string; published: boolean }
interface TrainerPerf { tracks: { id: string; lessons: { id: string; title: string; started: number; done: number }[] }[] }

function TrainerHome() {
  const [tracks, setTracks] = useState<TrainerTrack[] | null>(null);
  const [lessons, setLessons] = useState<TrainerLesson[] | null>(null);
  const [perf, setPerf] = useState<TrainerPerf | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const fail = (e: unknown) => setMsg(errorMessage(e));
    api<{ tracks: TrainerTrack[]; lessons: TrainerLesson[] }>("GET", "/api/admin/learn")
      .then((r) => { setTracks(r.tracks); setLessons(r.lessons); }).catch(fail);
    api<TrainerPerf>("GET", "/api/admin/learn/my-performance").then(setPerf).catch(fail);
  }, []);

  // Track rows with their lessons: content state from /learn, learner counts from /my-performance.
  const rows = useMemo(() => {
    if (!tracks || !lessons) return null;
    const perfLesson = new Map<string, { title: string; started: number; done: number }>();
    for (const t of perf?.tracks || []) for (const l of t.lessons) perfLesson.set(l.id, l);
    return tracks.map((t) => {
      const own = lessons.filter((l) => l.trackId === t.id);
      const items = own.map((l) => {
        const p = perfLesson.get(l.id);
        return { id: l.id, title: p?.title || l.id, published: l.published, started: p?.started ?? 0, done: p?.done ?? 0 };
      });
      const started = items.reduce((n, i) => n + i.started, 0);
      const done = items.reduce((n, i) => n + i.done, 0);
      return { track: t, items, started, done, published: items.filter((i) => i.published).length };
    });
  }, [tracks, lessons, perf]);

  const totals = useMemo(() => {
    if (!rows) return null;
    const started = rows.reduce((n, r) => n + r.started, 0);
    const done = rows.reduce((n, r) => n + r.done, 0);
    const lessonCount = rows.reduce((n, r) => n + r.items.length, 0);
    const publishedCount = rows.reduce((n, r) => n + r.published, 0);
    return { started, done, lessonCount, publishedCount, rate: started ? Math.round((done / started) * 100) : null };
  }, [rows]);

  return (
    <AdminShell title="لوحة المدرب" subtitle="إدارة مساراتك ودروسك ومتابعة تقدم المتعلمين فيها. لا تظهر أسماء المتعلمين." msg={msg}>
      <section aria-label="ملخص المدرب" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="دوراتي (المسارات)" value={tracks?.length} />
        <Kpi label="الدروس المنشورة" value={totals ? `${totals.publishedCount} / ${totals.lessonCount}` : undefined} hint="منشور من أصل الإجمالي" />
        <Kpi label="بدايات الدروس" value={totals?.started} hint="مرات بدء المتعلمين دروسك" />
        <Kpi label="نسبة الإكمال" value={totals ? (totals.rate === null ? "—" : `${totals.rate}%`) : undefined} hint={totals ? `${totals.done.toLocaleString("ar")} إنجاز` : undefined} />
      </section>

      <section aria-labelledby="courses-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="courses-title" className="font-bold">دوراتي ومحتواها</h2>
          <div className="flex gap-2">
            <Link href="/admin/learning" className={btn2}>تفاصيل الأداء</Link>
            <Link href="/admin/learn" className={btn2}>محرر المسارات والدروس</Link>
          </div>
        </div>

        {rows === null && <div className={box}><p className="text-sm text-muted-foreground">جارٍ التحميل…</p></div>}
        {rows && rows.length === 0 && (
          <div className={box}><p className="text-sm text-muted-foreground">لا توجد مسارات مسندة إليك بعد. يعيّن المشرف المالك لكل مسار.</p></div>
        )}

        {rows?.map((r) => {
          const rate = r.started ? Math.round((r.done / r.started) * 100) : null;
          return (
            <article key={r.track.id} className={`${box} space-y-3`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-bold">{r.track.title || r.track.id}</h3>
                  <p className="text-xs text-muted-foreground">{r.items.length} درس · {r.published} منشور · {r.items.length - r.published} مسودة</p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${r.track.published ? "bg-emerald-500/15 text-emerald-300" : "bg-secondary text-muted-foreground"}`}>{r.track.published ? "المسار منشور" : "المسار مسودة"}</span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>بدأ {r.started.toLocaleString("ar")} · أنجز {r.done.toLocaleString("ar")}</span>
                  <span className="font-semibold text-cyan-200">{rate === null ? "لا بيانات بعد" : `${rate}%`}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="نسبة الإكمال" aria-valuemin={0} aria-valuemax={100} aria-valuenow={rate ?? 0}>
                  <div className="h-full rounded-full bg-cyan-400" style={{ width: `${rate ?? 0}%` }} />
                </div>
              </div>

              {r.items.length > 0 && (
                <ul className="divide-y divide-border text-sm">
                  {r.items.map((i) => (
                    <li key={i.id} className="flex items-center justify-between gap-2 py-2">
                      <span className="min-w-0 truncate">{i.title}</span>
                      <div className="flex shrink-0 items-center gap-2 text-xs">
                        <span className="text-muted-foreground">{i.started} بدأ · {i.done} أنجز</span>
                        <span className={`rounded-full px-2 py-0.5 ${i.published ? "bg-emerald-500/15 text-emerald-300" : "bg-secondary text-muted-foreground"}`}>{i.published ? "منشور" : "مسودة"}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </section>
      <p className="text-xs text-muted-foreground">يمكنك تعديل المسارات المملوكة لك من محرر المسارات والدروس. لا يمكنك تعديل مسارات مدربين آخرين أو إعدادات الإدارة.</p>
    </AdminShell>
  );
}

export default function StaffHome() {
  const { user, isLoading } = useAuth();
  if (isLoading || !user) return null;
  return user.role === "trainer" ? <TrainerHome /> : <ModeratorHome role={user.role} />;
}
