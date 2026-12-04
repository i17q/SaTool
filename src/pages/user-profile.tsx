import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { Calendar, Lock, Shield } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { Avatar } from "@/components/Avatar";
import ProfileSummary, { LevelBar } from "@/components/profile/ProfileSummary";
import type { ProfileData } from "@/lib/learn";

const ROLE: Record<string, string> = { admin: "الإدارة", moderator: "مشرف", trainer: "مدرب", user: "عضو" };

export default function UserProfilePage() {
  const [, p] = useRoute("/u/:username");
  const [d, setD] = useState<ProfileData | null>(null);
  const [err, setErr] = useState<{ code?: string; text: string } | null>(null);
  useEffect(() => {
    setD(null); setErr(null);
    if (p?.username) api<ProfileData>("GET", `/api/users/${encodeURIComponent(p.username)}/profile`).then(setD).catch((e) => setErr({ code: e instanceof ApiError ? e.code : undefined, text: errorMessage(e) }));
  }, [p?.username]);

  if (err) return (
    <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3" dir="rtl">
      <Lock className="w-8 h-8 mx-auto text-muted-foreground" />
      <p>{err.code === "profile_private" ? "هذا الملف الشخصي خاص." : err.code === "unauthorized" ? "سجّل الدخول لعرض هذا الملف." : err.code === "not_found" ? "المستخدم غير موجود." : err.text}</p>
      {err.code === "unauthorized" && <Link href="/login" className="inline-block rounded-lg bg-primary px-5 py-2 text-sm text-primary-foreground">تسجيل الدخول</Link>}
    </div>
  );
  if (!d) return <div className="p-10 text-center text-muted-foreground">جارٍ التحميل...</div>;
  return (
    <div className="container mx-auto px-4 py-6 max-w-5xl space-y-5" dir="rtl">
      <section className="rounded-2xl border border-border p-5 md:p-7 flex flex-col sm:flex-row gap-5 items-center sm:items-start" style={{ background: "linear-gradient(135deg, hsl(var(--primary) / .14), hsl(var(--card)))" }}>
        <Avatar id={d.id} name={d.displayName || d.username} size={104} className="border-2 border-primary/50" />
        <div className="flex-1 min-w-0 text-center sm:text-start space-y-2">
          <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start"><h1 className="text-2xl font-extrabold break-words">{d.displayName || d.username}</h1><span className="px-2.5 py-0.5 rounded-full text-xs bg-secondary flex items-center gap-1"><Shield className="w-3 h-3" />{ROLE[d.role] || "عضو"}</span></div>
          <p className="text-sm text-muted-foreground"><bdi>@{d.username}</bdi></p>
          {d.bio && <p className="text-sm max-w-xl">{d.bio}</p>}
          <p className="text-sm text-muted-foreground flex items-center gap-1.5 justify-center sm:justify-start"><Calendar className="w-4 h-4" />عضو منذ {new Date(d.joinedAt).toLocaleDateString("ar-AE", { year: "numeric", month: "long" })}</p>
          <div className="flex justify-center sm:justify-start"><LevelBar p={d} /></div>
          {d.isMe && <Link href="/profile" className="inline-block text-sm text-primary">تعديل ملفي</Link>}
        </div>
      </section>
      <ProfileSummary p={d} />
    </div>
  );
}
