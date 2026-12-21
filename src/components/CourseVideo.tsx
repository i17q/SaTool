import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api, ApiError, errorMessage } from "@/lib/api";

// Plays a course only if the server returns its link. Paid courses return 403 for plans without access.
export default function CourseVideo({ courseId, title }: { courseId: number; title: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [locked, setLocked] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let alive = true;
    setUrl(null); setLocked(null); setErr("");
    api<{ url: string }>("GET", `/api/courses/${courseId}/video`)
      .then((r) => { if (alive) setUrl(r.url); })
      .catch((e: unknown) => {
        if (!alive) return;
        if (e instanceof ApiError && e.code === "plan_required") setLocked(e.data?.tier === "advanced" ? "advanced" : "paid"); else setErr(errorMessage(e));
      });
    return () => { alive = false; };
  }, [courseId]);

  if (locked) {
    return (
      <div className="aspect-video mb-6 rounded-xl border border-white/10 bg-black/40 flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="font-bold text-white">{locked === "advanced" ? "هذا الكورس المتقدم متاح لباقة Elite فقط." : "هذا الكورس متاح لمشتركي الباقة الأساسية أو أعلى."}</p>
        <p className="text-xs text-white/60">{locked === "advanced" ? "رقِّ اشتراكك إلى Elite لمشاهدته." : "اشترك في باقة مدفوعة لمشاهدته."}</p>
        <Link href="/plans" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500">عرض الباقات</Link>
      </div>
    );
  }
  if (err) return <div className="aspect-video mb-6 rounded-xl border border-white/10 flex items-center justify-center text-rose-400 text-sm p-6">{err}</div>;
  if (!url) return <div className="aspect-video mb-6 rounded-xl border border-white/10 flex items-center justify-center text-white/60 text-sm">جارٍ تحميل الفيديو...</div>;
  return (
    <div className="aspect-video mb-6">
      <iframe className="w-full h-full rounded-xl" src={url} title={title} allowFullScreen sandbox="allow-scripts allow-presentation allow-popups allow-popups-to-escape-sandbox"></iframe>
    </div>
  );
}
