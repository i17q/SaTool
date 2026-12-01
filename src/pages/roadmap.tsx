import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Award, BookOpen, Clock, Layers, Lock, Rocket } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { LEVEL_COLOR, LEVEL_NAME, type TrackCard } from "@/lib/learn";

export default function RoadmapPage() {
  const { user } = useAuth();
  const [tracks, setTracks] = useState<TrackCard[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!user) { setTracks([]); return; }
    api<{ tracks: TrackCard[] }>("GET", "/api/learn/tracks").then((r) => setTracks(r.tracks)).catch((e) => { setErr(errorMessage(e)); setTracks([]); });
  }, [user]);

  const total = (tracks || []).reduce((n, t) => n + t.lessons, 0);
  const done = (tracks || []).reduce((n, t) => n + t.done, 0);
  const certs = (tracks || []).filter((t) => t.certified).length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6" dir="rtl">
      <header className="rounded-3xl border bg-gradient-to-br from-primary/20 via-card to-card p-6">
        <div className="flex items-center gap-3"><Rocket className="w-7 h-7 text-primary" /><h1 className="text-2xl font-bold">خريطة التعلم</h1></div>
        <p className="mt-2 text-sm text-muted-foreground max-w-2xl">مسارات منظمة تبدأ بالشرح ثم التفاعل والتطبيق والاختبار. أكمل الدروس بالترتيب، اجتز اختبار كل وحدة، ثم اجتز الاختبار النهائي لتحصل على شهادة المسار.</p>
        {user && tracks && tracks.length > 0 && (
          <div className="mt-4 max-w-md">
            <div className="flex justify-between text-xs text-muted-foreground mb-1"><span>{done} من {total} درساً مكتملاً</span><span>{certs} شهادة</span></div>
            <div className="h-2.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
          </div>
        )}
      </header>

      {!user && <div className="rounded-2xl border p-6 text-center"><Lock className="w-6 h-6 mx-auto mb-2 text-muted-foreground" /><p className="mb-3">سجّل الدخول لبدء التعلم وحفظ تقدمك.</p><Link href="/login" className="inline-block px-5 py-2 rounded-lg bg-primary text-primary-foreground">تسجيل الدخول</Link></div>}
      {err && <div className="text-sm text-rose-400">{err}</div>}
      {user && tracks === null && <div className="text-center text-muted-foreground py-10">جارٍ التحميل...</div>}
      {user && tracks && !tracks.length && !err && <div className="text-center text-muted-foreground py-10">لا توجد مسارات منشورة حالياً.</div>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(tracks || []).map((t) => {
          const pct = t.lessons ? Math.round((t.done / t.lessons) * 100) : 0;
          return (
            <Link key={t.id} href={`/roadmap/${t.id}`} className="group rounded-2xl border bg-card p-5 flex flex-col hover:border-primary transition">
              <div className="flex items-start justify-between gap-3">
                <div className="text-4xl">{t.icon}</div>
                <span className={`text-xs rounded-full border px-2.5 py-1 ${LEVEL_COLOR[t.level]}`}>{LEVEL_NAME[t.level]}</span>
              </div>
              <h2 className="mt-3 text-lg font-bold">{t.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground line-clamp-3">{t.description}</p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5" />{t.units} وحدات</span>
                <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" />{t.lessons} دروس</span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{Math.round(t.minutes / 60 * 10) / 10 || 1} ساعة</span>
              </div>
              <div className="mt-4 mt-auto pt-4">
                <div className="flex justify-between text-xs mb-1"><span>{t.certified ? "مكتمل" : pct ? "قيد التقدم" : "لم تبدأ"}</span><span>{pct}%</span></div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary" style={{ width: `${pct}%` }} /></div>
                {t.certified && <div className="mt-2 inline-flex items-center gap-1 text-xs text-amber-400"><Award className="w-4 h-4" />حصلت على الشهادة</div>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
