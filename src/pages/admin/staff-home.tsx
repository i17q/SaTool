import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

// Home screen for moderators and trainers at /admin. Admin keeps the full dashboard.
// Every number comes from an endpoint the rank is allowed to call.

function Card({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className={box}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-black tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

function ModeratorHome() {
  const [reports, setReports] = useState<number | null>(null);
  const [recent, setRecent] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    api<{ items: unknown[] }>("GET", "/api/admin/chat/reports").then((r) => setReports(r.items.length)).catch((e) => setMsg(errorMessage(e)));
    api<{ messages: unknown[] }>("GET", "/api/admin/chat/messages").then((r) => setRecent(r.messages.length)).catch((e) => setMsg(errorMessage(e)));
  }, []);
  return (
    <AdminShell title="لوحة المشرف" subtitle="ما يحتاج متابعتك الآن في الدردشة. الكتم والحذف يسريان فوراً." msg={msg}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card label="بلاغات مفتوحة" value={reports ?? "…"} hint="بلاغات الأعضاء بانتظار قرارك" />
        <Card label="آخر الرسائل" value={recent ?? "…"} hint="الرسائل المعروضة في شاشة الدردشة" />
      </div>
      <section className={`${box} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className="font-bold">إدارة الدردشة</h2>
          <p className="text-sm text-muted-foreground">راجع البلاغات، واحذف الرسائل المخالفة، وكتم الأعضاء والمدربين عند الحاجة.</p>
        </div>
        <Link href="/admin/chat" className={btn2}>فتح الدردشة</Link>
      </section>
      <p className="text-xs text-muted-foreground">لا تتوفر لك الإحصاءات المالية، ولا تغيير الرتب، ولا إعدادات النظام.</p>
    </AdminShell>
  );
}

interface MyTrack { id: string; title: string; published: boolean; ownerId: number | null }
interface MyPerf { tracks: { id: string; lessons: { started: number; done: number }[] }[] }

function TrainerHome() {
  const [tracks, setTracks] = useState<MyTrack[] | null>(null);
  const [lessons, setLessons] = useState<{ published: boolean }[] | null>(null);
  const [perf, setPerf] = useState<MyPerf | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    api<{ tracks: MyTrack[]; lessons: { published: boolean }[] }>("GET", "/api/admin/learn")
      .then((r) => { setTracks(r.tracks); setLessons(r.lessons); }).catch((e) => setMsg(errorMessage(e)));
    api<MyPerf>("GET", "/api/admin/learn/my-performance").then(setPerf).catch((e) => setMsg(errorMessage(e)));
  }, []);
  const started = perf ? perf.tracks.flatMap((t) => t.lessons).reduce((n, l) => n + l.started, 0) : null;
  const done = perf ? perf.tracks.flatMap((t) => t.lessons).reduce((n, l) => n + l.done, 0) : null;
  return (
    <AdminShell title="لوحة المدرب" subtitle="مساراتك ودروسك وتقدم المتعلمين فيها. لا تُعرض أسماء المتعلمين." msg={msg}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card label="مساراتي" value={tracks?.length ?? "…"} />
        <Card label="دروسي المنشورة" value={lessons ? lessons.filter((l) => l.published).length : "…"} hint={lessons ? `من أصل ${lessons.length} درساً` : undefined} />
        <Card label="بدايات الدروس" value={started ?? "…"} hint="مجموع المرات التي بدأ فيها المتعلمون دروسك" />
        <Card label="دروس أُنجزت" value={done ?? "…"} hint="مجموع الإنجازات" />
      </div>
      <section className={`${box} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">مساراتي</h2>
          <div className="flex gap-2">
            <Link href="/admin/learning" className={btn2}>أداء المسارات</Link>
            <Link href="/admin/learn" className={btn2}>تحرير المسارات</Link>
          </div>
        </div>
        {tracks === null ? <p className="text-sm text-muted-foreground">جارٍ التحميل</p> : tracks.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد مسارات مسندة إليك بعد. يعيّن المشرف المالك لكل مسار.</p>
        ) : (
          <ul className="divide-y divide-border">
            {tracks.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="min-w-0 truncate">{t.title}</span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${t.published ? "bg-emerald-500/15 text-emerald-300" : "bg-secondary text-muted-foreground"}`}>{t.published ? "منشور" : "مسودة"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}

export default function StaffHome() {
  const { user, isLoading } = useAuth();
  if (isLoading || !user) return null;
  return user.role === "trainer" ? <TrainerHome /> : <ModeratorHome />;
}
