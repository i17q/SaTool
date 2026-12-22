import { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";
import { Calendar, Award, ShoppingBag, Plus, Edit2, Shield, Crown, Coins, Flame, Camera, Trash2, Eye, EyeOff, LogOut, BookOpen, Trophy, Wrench, Rocket, Check, Lock } from "lucide-react";
import { exportAllData, importAllData } from "@/lib/sync";
import { api, errorMessage } from "@/lib/api";
import { Avatar, avatarChanged, shrinkImage } from "@/components/Avatar";
import { readJSON } from "@/lib/safe-storage";
import { readActivity, activityDays } from "@/lib/activity";
import { myCertificates, type StoredCert } from "@/lib/learn";
import LearnCertificate from "@/components/LearnCertificate";
import ProfileSummary, { LevelBar } from "@/components/profile/ProfileSummary";
import type { ProfileData } from "@/lib/learn";

type Tab = "overview" | "privacy" | "purchases" | "tools" | "files" | "certs" | "achievements" | "points" | "settings";
function MyFiles({ card }: { card: string }) {
  const [files, setFiles] = useState<{ id: number; name: string; type: string; size: number; updatedAt: string }[] | null>(null);
  const [limit, setLimit] = useState(0);
  useEffect(() => { api<{ files: any[]; limit: number }>("GET", "/api/files").then((r) => { setFiles(r.files); setLimit(r.limit); }).catch(() => setFiles([])); }, []);
  return (
    <div className={`${card} p-5`}>
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap"><h2 className="font-bold">ملفاتي {files ? `(${files.length} من ${limit})` : ""}</h2><Link href="/file-creator" className="px-3 py-1.5 bg-primary text-white rounded-lg text-sm flex items-center gap-1"><Plus className="w-4 h-4" />ملف جديد</Link></div>
      {files === null ? <p className="text-sm text-muted-foreground py-6 text-center">جارٍ التحميل</p> : files.length === 0 ? <p className="text-sm text-muted-foreground py-6 text-center">لا توجد ملفات محفوظة بعد. أنشئ ملفاً من منشئ الملفات.</p> : (
        <ul className="space-y-2">{files.map((f) => (
          <li key={f.id}><Link href={`/file-creator?open=${f.id}`} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/20 hover:bg-secondary/40"><Wrench className="w-5 h-5 text-primary shrink-0" /><span className="flex-1 min-w-0"><b className="block truncate">{f.name}</b><span className="text-xs text-muted-foreground">{f.type} · {f.size} بايت · {new Date(f.updatedAt).toLocaleDateString("ar")}</span></span></Link></li>
        ))}</ul>
      )}
    </div>
  );
}

const TABS: [Tab, string][] = [["overview", "نظرة عامة"], ["privacy", "الخصوصية والأجهزة"], ["purchases", "المشتريات"], ["tools", "أدواتي"], ["files", "ملفاتي"], ["certs", "الشهادات"], ["achievements", "الإنجازات"], ["points", "سجل النقاط"], ["settings", "الإعدادات"]];
const ROLE: Record<string, [string, string]> = {
  admin: ["الإدارة", "bg-red-500/20 text-red-400"], moderator: ["مشرف", "bg-amber-500/20 text-amber-400"],
  trainer: ["مدرب", "bg-sky-500/20 text-sky-400"], user: ["عضو", "bg-muted text-muted-foreground"],
};
const DEFAULT_TOOLS = [
  { id: 1, name: "بحث IP", icon: "🌐", pointsCost: 0 }, { id: 2, name: "فحص DNS", icon: "🔍", pointsCost: 0 }, { id: 3, name: "اختبار Ping", icon: "📡", pointsCost: 0 },
  { id: 4, name: "HTTP Headers", icon: "🌍", pointsCost: 0 }, { id: 5, name: "مولد كلمة مرور", icon: "🔐", pointsCost: 0 }, { id: 6, name: "محرر JSON", icon: "📝", pointsCost: 0 },
];
const ACT_ICON: Record<string, string> = { course: "📚", cert: "🎓", tool: "🛠️", game: "🎮", daily: "🎁", quiz: "❓", ai: "🤖", points: "🪙", gift: "💝", other: "•" };
const arr = (k: string): any[] => { const v = readJSON<any>(k, []); return Array.isArray(v) ? v : []; };
const ago = (ts: number) => {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "الآن"; if (m < 60) return `قبل ${m} دقيقة`;
  const h = Math.floor(m / 60); if (h < 24) return `قبل ${h} ساعة`;
  return new Date(ts).toLocaleDateString("ar-AE");
};
const reasonLabel = (r: string) => {
  if (r.startsWith("weekly event bonus")) return "مكافأة حدث الأسبوع";
  if (r.startsWith("weekly event")) return "المشاركة في حدث الأسبوع";
  if (r.startsWith("reward cert:")) return "اجتياز اختبار شهادة";
  if (r.startsWith("reward")) return "مكافأة";
  if (r.startsWith("gift from")) return "هدية نقاط وصلتك";
  if (r.startsWith("gift")) return "هدية أرسلتها";
  if (r.startsWith("code")) return "شحن بكود";
  return ({ "daily reward": "المكافأة اليومية", quiz: "اختبار", roulette: "العجلة", "guess game": "لعبة التخمين", "to treasury": "إيداع في الخزينة", "from treasury": "سحب من الخزينة", app: "عملية داخل الموقع", client: "عملية داخل الموقع" } as Record<string, string>)[r] || r || "عملية";
};

export default function ProfilePage() {
  const { user, logout, refreshUser, verifyEmail } = useAuth();
  const [avBusy, setAvBusy] = useState(false);
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<Tab>("overview");
  const [sum, setSum] = useState<ProfileData | null>(null);
  const [sessions, setSessions] = useState<{ id: string; device: string; ip: string; lastSeen: string; current: boolean }[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [tick, setTick] = useState(0);
  const [form, setForm] = useState({ displayName: "", bio: "", email: "" });
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pendingEmail, setPendingEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [entry, setEntry] = useState<any>(null);
  const [plog, setPlog] = useState<{ delta: number; reason: string; at: string }[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 3500); };
  const refresh = () => setTick((t) => t + 1);

  const [learnCerts, setLearnCerts] = useState<StoredCert[]>([]);
  const [learnDone, setLearnDone] = useState({ done: 0, total: 0 });
  const [learnCertView, setLearnCertView] = useState<StoredCert | null>(null);
  useEffect(() => {
    if (!user) return;
    myCertificates().then(setLearnCerts).catch(() => {});
    api<{ tracks: { lessons: number; done: number }[] }>("GET", "/api/learn/tracks").then((r) => setLearnDone({ done: r.tracks.reduce((n, t) => n + t.done, 0), total: r.tracks.reduce((n, t) => n + t.lessons, 0) })).catch(() => {});
  }, [user?.id]);
  useEffect(() => {
    if (!user) return;
    // the bio used to live only in this browser; carry it to the account once
    const old = (() => { try { return localStorage.getItem("profile_bio") || ""; } catch { return ""; } })();
    if (old && !user.bio) api("PATCH", "/api/profile/settings", { bio: old }).then(() => { try { localStorage.removeItem("profile_bio"); } catch { /* ignore */ } return refreshUser(); }).catch(() => {});
    setForm({ displayName: user.displayName || user.username, bio: user.bio || old, email: user.email || "" });
    api<ProfileData>("GET", "/api/profile/summary").then(setSum).catch(() => {});
    api<{ entry: any }>("GET", "/api/events/weekly/mine").then((r) => setEntry(r.entry)).catch(() => {});
  }, [user?.id]);
  useEffect(() => {
    if (tab === "privacy" && sessions === null) api<{ sessions: any[] }>("GET", "/api/auth/sessions").then((r) => setSessions(r.sessions)).catch(() => setSessions([]));
    if (tab === "points" && plog === null) api<{ items: any[] }>("GET", "/api/points/log").then((r) => setPlog(r.items)).catch(() => setPlog([]));
  }, [tab]);

  const d = useMemo(() => {
    if (!user) return null;
    const id = user.id;
    const purchasedIds: any[] = arr(`satool_purchased_tools_${id}`);
    const uploaded = arr("satool_uploaded_tools");
    const community = arr("satool_user_tools");
    const catalog = [...DEFAULT_TOOLS, ...uploaded.map((t) => ({ id: t.id, name: t.name, icon: "🧰", pointsCost: t.pointsCost ?? 5 })), ...community.map((t) => ({ id: t.id, name: t.name, icon: "🧩", pointsCost: t.price ?? 0 }))];
    const purchased = purchasedIds.map((pid) => catalog.find((t) => t.id === pid) || { id: pid, name: `أداة #${pid}`, icon: "🧰", pointsCost: 0 });
    const myTools = community.filter((t) => t.userId === id);
    const certs: { id: string; name: string; date: string }[] = []; // old self-awarded certificates were removed
    const lessons = learnDone.done;
    const practice = 0;
    const courses = arr(`completed_courses_${id}`).length;
    const acts = readActivity(id);
    const { streak } = activityDays(acts);
    let plan: any = {}; try { plan = JSON.parse(localStorage.getItem(`satool_user_plan_${id}`) || "{}"); } catch { /* ignore */ }
    return { purchased, myTools, certs, lessons, practice, courses, acts, streak, plan };
  }, [user?.id, tick, learnDone.done]);

  if (!user || !d) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">سجّل الدخول لعرض ملفك الشخصي</h1>
        <Link href="/login" className="mt-4 inline-block px-6 py-2.5 bg-primary text-white rounded-lg font-bold">تسجيل الدخول</Link>
      </div>
    );
  }

  const totalLessons = Math.max(learnDone.total, 1);
  const isPro = Boolean(d.plan?.isPro);
  const planName = d.plan?.planName === "elite" ? "النخبة" : d.plan?.planName === "pro" ? "احترافي" : d.plan?.planName === "basic" ? "أساسي" : "مجاني";
  const [roleName, roleCls] = ROLE[user.role] || ROLE.user;
  const since = user.createdAt ? new Date(user.createdAt).toLocaleDateString("ar-AE", { year: "numeric", month: "long", day: "numeric" }) : "";

  const ach = [
    { id: "start", icon: "🎉", name: "البداية", desc: "أنشأت حسابك", done: true, prog: "" },
    { id: "tool1", icon: "🛠️", name: "أول أداة", desc: "استخدم أداة واحدة", done: d.purchased.length >= 1, prog: `${Math.min(d.purchased.length, 1)}/1` },
    { id: "tool5", icon: "🧰", name: "صندوق الأدوات", desc: "استخدم 5 أدوات", done: d.purchased.length >= 5, prog: `${Math.min(d.purchased.length, 5)}/5` },
    { id: "lesson1", icon: "📖", name: "أول درس", desc: "أكمل درساً في خريطة التعلم", done: d.lessons >= 1, prog: `${Math.min(d.lessons, 1)}/1` },
    { id: "lesson10", icon: "🧠", name: "متعلّم مجتهد", desc: "أكمل 10 دروس", done: d.lessons >= 10, prog: `${Math.min(d.lessons, 10)}/10` },
    { id: "lessonAll", icon: "🗺️", name: "أنهيت الخريطة", desc: `أكمل كل الدروس (${totalLessons})`, done: d.lessons >= totalLessons, prog: `${Math.min(d.lessons, totalLessons)}/${totalLessons}` },
    { id: "practice5", icon: "🔬", name: "يد عملية", desc: "نفّذ 5 أنشطة عملية", done: d.practice >= 5, prog: `${Math.min(d.practice, 5)}/5` },
    { id: "course1", icon: "📚", name: "أول دورة", desc: "أكمل دورة تعليمية", done: d.courses >= 1, prog: `${Math.min(d.courses, 1)}/1` },
    { id: "cert1", icon: "🎓", name: "أول شهادة", desc: "اجتز اختبار شهادة", done: d.certs.length + learnCerts.length >= 1, prog: `${Math.min(d.certs.length + learnCerts.length, 1)}/1` },
    { id: "event", icon: "🏁", name: "مشارك في المسابقة", desc: "شارك في حدث الأسبوع", done: Boolean(entry), prog: entry ? "1/1" : "0/1" },
    { id: "eventwin", icon: "🥇", name: "حل مقبول", desc: "قُبلت مشاركتك في حدث الأسبوع", done: entry?.status === "approved", prog: entry?.status === "approved" ? "1/1" : "0/1" },
    { id: "streak7", icon: "🔥", name: "أسبوع متواصل", desc: "نشاط 7 أيام متتالية", done: d.streak >= 7, prog: `${Math.min(d.streak, 7)}/7` },
    { id: "pub", icon: "🧩", name: "مساهم", desc: "انشر أداة للمجتمع", done: d.myTools.length >= 1, prog: `${Math.min(d.myTools.length, 1)}/1` },
    { id: "pro", icon: "👑", name: "عضو محترف", desc: "اشترك في الخطة الاحترافية", done: isPro, prog: isPro ? "1/1" : "0/1" },
    { id: "p100", icon: "🪙", name: "100 نقطة", desc: "اجمع 100 نقطة", done: user.points >= 100, prog: `${Math.min(user.points, 100)}/100` },
    { id: "p1000", icon: "💎", name: "1000 نقطة", desc: "اجمع 1000 نقطة", done: user.points >= 1000, prog: `${Math.min(user.points, 1000)}/1000` },
  ];
  const achDone = ach.filter((a) => a.done).length;

  const saveName = async () => {
    const name = form.displayName.trim();
    if (!name) return flash(false, "الاسم مطلوب");
    try { await api("PATCH", "/api/auth/profile", { displayName: name }); await refreshUser(); flash(true, "تم حفظ الاسم"); } catch (e) { flash(false, errorMessage(e)); }
  };
  const saveBio = async () => { try { await api("PATCH", "/api/profile/settings", { bio: form.bio }); await refreshUser(); flash(true, "تم حفظ النبذة"); } catch (e) { flash(false, errorMessage(e)); } };
  const setPrivacy = async (patch: { privacy?: string; showActivity?: boolean }) => { try { await api("PATCH", "/api/profile/settings", patch); await refreshUser(); flash(true, "تم حفظ إعدادات الخصوصية"); } catch (e) { flash(false, errorMessage(e)); } };
  const endSession = async (id: string) => { try { await api("DELETE", `/api/auth/sessions/${id}`); setSessions((v) => (v || []).filter((x) => x.id !== id)); } catch (e) { flash(false, errorMessage(e)); } };
  const endOthers = async () => { try { await api("POST", "/api/auth/sessions/revoke-others"); setSessions((v) => (v || []).filter((x) => x.current)); flash(true, "تم تسجيل الخروج من الأجهزة الأخرى"); } catch (e) { flash(false, errorMessage(e)); } };
  const uploadAvatar = async (f?: File) => {
    if (!f || !user) return;
    setAvBusy(true);
    try {
      const data = await shrinkImage(f);
      const r = await api<{ avatarV: number }>("PUT", "/api/auth/avatar", { data });
      avatarChanged(user.id, r.avatarV); await refreshUser(); flash(true, "تم تحديث الصورة");
    } catch (e) { flash(false, e instanceof Error && e.message === "encode_failed" ? "تعذر معالجة الصورة" : errorMessage(e)); }
    finally { setAvBusy(false); }
  };
  const removeAvatar = async () => {
    if (!user) return;
    setAvBusy(true);
    try { await api("DELETE", "/api/auth/avatar"); avatarChanged(user.id, 0); await refreshUser(); flash(true, "حُذفت الصورة"); }
    catch (e) { flash(false, errorMessage(e)); }
    finally { setAvBusy(false); }
  };
  const saveEmail = async () => {
    try {
      const r = await api<{ emailVerificationRequired?: boolean }>("PATCH", "/api/auth/profile", { email: form.email.trim(), currentPassword: pw.current });
      if (r.emailVerificationRequired) {
        setPendingEmail(form.email.trim().toLowerCase());
        setEmailCode("");
        flash(true, "أرسلنا رمز تحقق إلى البريد الجديد. أدخل الرمز لإكمال التغيير.");
        return;
      }
      await refreshUser();
      flash(true, "تم حفظ البريد");
    } catch (e) { flash(false, errorMessage(e)); }
  };
  const verifyChangedEmail = async () => {
    if (!pendingEmail || !/^\\d{6}$/.test(emailCode.trim())) return flash(false, "أدخل رمز التحقق المكوّن من 6 أرقام");
    const ok = await verifyEmail(pendingEmail, emailCode.trim());
    if (!ok) return flash(false, "الرمز غير صحيح أو منتهي الصلاحية");
    setPendingEmail("");
    setEmailCode("");
    setPw({ current: "", next: "", confirm: "" });
    await refreshUser();
    flash(true, "تم تأكيد البريد وتحديث الجلسة");
  };
  const changePassword = async () => {
    if (pw.next.length < 8) return flash(false, "كلمة المرور الجديدة 8 أحرف على الأقل");
    if (pw.next !== pw.confirm) return flash(false, "تأكيد كلمة المرور غير مطابق");
    try { await api("POST", "/api/auth/change-password", { currentPassword: pw.current, newPassword: pw.next }); setPw({ current: "", next: "", confirm: "" }); flash(true, "تم تغيير كلمة المرور"); }
    catch (e) { flash(false, errorMessage(e)); }
  };

  const toggleToolPublic = (tid: any) => {
    const all = arr("satool_user_tools").map((t) => (t.id === tid && t.userId === user.id ? { ...t, isPublic: !t.isPublic } : t));
    localStorage.setItem("satool_user_tools", JSON.stringify(all)); refresh();
  };
  const deleteTool = (t: any) => {
    if (!confirm(`حذف "${t.name}" نهائياً؟`)) return;
    localStorage.setItem("satool_user_tools", JSON.stringify(arr("satool_user_tools").filter((x) => !(x.id === t.id && x.userId === user.id)))); refresh(); flash(true, "تم حذف الأداة");
  };
  const exportData = () => {
    const blob = new Blob([JSON.stringify(exportAllData(user.id), null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `satool_backup_${user.username}_${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  };
  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => {
      try { importAllData(user.id, JSON.parse(String(ev.target?.result))); flash(true, "تم الاستيراد، جارٍ تحديث الصفحة"); setTimeout(() => window.location.reload(), 1500); }
      catch { flash(false, "الملف غير صالح"); }
    };
    r.readAsText(f);
  };

  const card = "bg-card border border-border rounded-xl";
  const input = "w-full px-3 py-2.5 rounded-lg bg-background border border-border text-sm outline-none focus:border-primary";
  const stats: [any, string, any][] = [
    [user.points || 0, "رصيد النقاط", Coins], [d.certs.length + learnCerts.length, "شهادات", Award], [`${d.lessons}/${totalLessons}`, "دروس مكتملة", BookOpen],
    [d.purchased.length, "أدوات مستخدمة", ShoppingBag], [d.streak, "أيام متواصلة", Flame], [`${achDone}/${ach.length}`, "إنجازات", Trophy],
  ];

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 max-w-5xl">
      {msg && <div role="status" className={`fixed top-20 left-1/2 -translate-x-1/2 z-[90] px-5 py-3 rounded-xl text-white shadow-lg ${msg.ok ? "bg-green-600" : "bg-red-600"}`}>{msg.text}</div>}

      {/* header */}
      <section className="rounded-2xl p-5 md:p-7 mb-6 border border-border" style={{ background: "linear-gradient(135deg, rgba(59,130,246,.18), rgba(139,92,246,.14))" }}>
        <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
          <div className="relative shrink-0">
            <Avatar id={user.id} name={user.displayName || user.username} size={112} className="border-2 border-primary/50" />
            <button onClick={() => fileRef.current?.click()} className="absolute -bottom-1 -end-1 w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center shadow" aria-label="تغيير الصورة"><Camera className="w-4 h-4" /></button>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" disabled={avBusy} onChange={(e) => { uploadAvatar(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          <div className="flex-1 min-w-0 text-center sm:text-start">
            <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
              <h1 className="text-2xl font-extrabold break-words">{user.displayName || user.username}</h1>
              <span className={`px-2.5 py-0.5 rounded-full text-xs flex items-center gap-1 ${roleCls}`}><Shield className="w-3 h-3" />{roleName}</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs flex items-center gap-1 ${isPro ? "bg-amber-500/20 text-amber-400" : "bg-green-500/15 text-green-400"}`}><Crown className="w-3 h-3" />{planName}</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1"><bdi>@{user.username}</bdi></p>
            {user.bio && <p className="text-sm mt-2 max-w-xl">{user.bio}</p>}
          </div>
          <aside className="grid w-full gap-3 rounded-2xl border border-border/60 bg-background/40 p-4 text-sm sm:ms-auto sm:w-64 sm:shrink-0">
            <span className="flex items-center justify-between gap-2 text-muted-foreground"><span className="flex items-center gap-1.5"><Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />النقاط</span><span className="font-bold tabular-nums">{user.points || 0}</span></span>
            {d.streak > 0 && <span className="flex items-center justify-between gap-2 text-muted-foreground"><span className="flex items-center gap-1.5"><Flame className="h-4 w-4 text-orange-400" aria-hidden="true" />سلسلة الأيام</span><span className="font-bold tabular-nums">{d.streak}</span></span>}
            {since && <span className="flex items-center justify-between gap-2 text-muted-foreground"><span className="flex items-center gap-1.5"><Calendar className="h-4 w-4" aria-hidden="true" />عضو منذ</span><span className="text-end text-xs font-semibold">{since}</span></span>}
            <Link href={`/u/${user.username}`} className="mt-1 inline-flex min-h-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/20">عرض ملفي العام</Link>
          </aside>
        </div>
        {sum && <div className="mt-6 border-t border-border/60 pt-5"><LevelBar p={sum} /></div>}
      </section>


      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-border mb-5">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`shrink-0 px-4 min-h-[44px] text-sm font-medium border-b-2 transition ${tab === k ? "text-primary border-primary" : "text-muted-foreground border-transparent hover:text-foreground"}`}>{l}</button>
        ))}
      </div>

      {tab === "overview" && sum && <div className="mb-5"><ProfileSummary p={sum} /></div>}

      {tab === "overview" && (
        <div className="grid gap-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div className={`${card} p-5 sm:p-6`}>
              <h2 className="font-bold mb-3">تقدمك في خريطة التعلم</h2>
              <div className="h-2.5 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary" style={{ width: `${(d.lessons / totalLessons) * 100}%` }} /></div>
              <p className="text-xs text-muted-foreground mt-2">{d.lessons} من {learnDone.total} درساً مكتملاً في خريطة التعلم</p>
              <Link href="/roadmap" className="inline-flex min-h-[44px] items-center gap-1.5 mt-3 text-sm text-primary"><Rocket className="w-4 h-4" />تابع التعلم</Link>
            </div>
            <div className={`${card} p-5 sm:p-6`}>
              <h2 className="font-bold mb-2">حدث الأسبوع</h2>
              {entry ? <p className="text-sm">مشاركتك: <b>{entry.status === "approved" ? "مقبولة" : entry.status === "rejected" ? "غير مقبولة" : "قيد المراجعة"}</b>{entry.score != null && <> — التقييم {entry.score}/100</>}</p>
                : <p className="text-sm text-muted-foreground">لم تشارك بعد.</p>}
              <Link href="/contests" className="inline-flex min-h-[44px] items-center mt-2 text-sm text-primary">افتح المسابقة</Link>
            </div>
          </div>
          <div className={`${card} p-5 sm:p-6`}>
            <h2 className="font-bold mb-3">آخر نشاط</h2>
            {d.acts.length === 0 ? <p className="text-sm text-muted-foreground">لا يوجد نشاط بعد. جرّب أداة أو أكمل درساً.</p> : (
              <ul className="space-y-2.5">{d.acts.slice(0, 10).map((a) => (
                <li key={a.id} className="flex items-start gap-3 text-sm"><span className="w-8 h-8 rounded-lg bg-secondary/50 flex items-center justify-center shrink-0">{ACT_ICON[a.kind] || "•"}</span><span className="flex-1">{a.text}<span className="block text-xs text-muted-foreground">{ago(a.ts)}</span></span></li>
              ))}</ul>
            )}
          </div>
        </div>
      )}

      {tab === "privacy" && (
        <div className="space-y-5">
          <div className={`${card} p-5 space-y-3`}>
            <h2 className="font-bold">خصوصية الملف الشخصي</h2>
            {([["public", "عام", "يراه أي شخص حتى بدون حساب"], ["members", "للأعضاء", "يراه المسجلون في SaTool فقط"], ["private", "خاص", "أنت والإدارة فقط"]] as const).map(([v, l, h]) => (
              <label key={v} className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer ${(user.privacy || "members") === v ? "border-primary bg-primary/5" : ""}`}>
                <input type="radio" name="privacy" className="mt-1" checked={(user.privacy || "members") === v} onChange={() => setPrivacy({ privacy: v })} /><span><span className="block text-sm font-medium">{l}</span><span className="block text-xs text-muted-foreground">{h}</span></span>
              </label>
            ))}
            <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={user.showActivity !== false} onChange={(e) => setPrivacy({ showActivity: e.target.checked })} />إظهار سجل نشاطي للزوار (يبقى ظاهراً لك دائماً)</label>
          </div>
          <div className={`${card} p-5`}>
            <div className="flex items-center justify-between gap-2 flex-wrap mb-3"><h2 className="font-bold">الأجهزة المسجلة</h2>
              {sessions && sessions.length > 1 && <button onClick={endOthers} className="rounded-lg border px-3 py-1.5 text-xs hover:bg-secondary/40">تسجيل الخروج من كل الأجهزة الأخرى</button>}</div>
            {sessions === null ? <p className="text-sm text-muted-foreground">جارٍ التحميل...</p> : sessions.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد جلسات مسجلة. الجلسات التي بدأت قبل هذا التحديث لا تظهر هنا، وتنتهي تلقائياً، وتسجيل دخول جديد يضيف الجهاز للقائمة.</p> : (
              <ul className="space-y-2">{sessions.map((x) => (
                <li key={x.id} className="flex items-center gap-3 rounded-xl border p-3"><div className="flex-1 min-w-0"><div className="text-sm font-medium">{x.device || "جهاز"}{x.current && <span className="ms-2 rounded-full bg-green-500/15 px-2 py-0.5 text-xs text-green-400">هذا الجهاز</span>}</div><div className="text-xs text-muted-foreground" dir="ltr" style={{ textAlign: "right" }}>{x.ip} · {new Date(x.lastSeen).toLocaleString("ar-AE")}</div></div>
                  {!x.current && <button onClick={() => endSession(x.id)} className="rounded-lg border px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10">إنهاء</button>}</li>
              ))}</ul>
            )}
          </div>
        </div>
      )}

      {tab === "purchases" && (
        <div className={`${card} p-5`}>
          <div className="flex items-center justify-between mb-4"><h2 className="font-bold">الأدوات التي استخدمتها</h2><Link href="/tools" className="text-sm text-primary">تصفح الأدوات</Link></div>
          {d.purchased.length === 0 ? <p className="text-sm text-muted-foreground py-6 text-center">لم تستخدم أي أداة بعد.</p> : (
            <ul className="divide-y divide-border">{d.purchased.map((t: any) => (
              <li key={t.id} className="flex items-center gap-3 py-3"><span className="text-2xl">{t.icon}</span><span className="flex-1 font-medium">{t.name}</span><span className="text-xs text-muted-foreground">{t.pointsCost > 0 ? `${t.pointsCost} نقطة` : "مجانية"}</span></li>
            ))}</ul>
          )}
          <div className="mt-5 p-4 rounded-lg bg-secondary/30 flex items-center justify-between gap-3 flex-wrap">
            <span className="text-sm">الخطة الحالية: <b>{planName}</b>{d.plan?.expiresAt && <span className="text-muted-foreground"> — تنتهي {new Date(d.plan.expiresAt).toLocaleDateString("ar-AE")}</span>}</span>
            <Link href="/plans" className="text-sm text-primary">{isPro ? "إدارة الخطة" : "الترقية"}</Link>
          </div>
        </div>
      )}

      {tab === "files" && <MyFiles card={card} />}

      {tab === "tools" && (
        <div className={`${card} p-5`}>
          <div className="flex items-center justify-between mb-4 gap-2 flex-wrap"><h2 className="font-bold">أدواتي المنشورة</h2><Link href="/my-tools" className="px-3 py-1.5 bg-primary text-white rounded-lg text-sm flex items-center gap-1"><Plus className="w-4 h-4" />أداة جديدة</Link></div>
          {d.myTools.length === 0 ? <p className="text-sm text-muted-foreground py-6 text-center">لم تنشر أي أداة بعد.</p> : (
            <ul className="space-y-2">{d.myTools.map((t: any) => (
              <li key={t.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/20">
                <Wrench className="w-5 h-5 text-primary shrink-0" />
                <span className="flex-1 min-w-0"><b className="block truncate">{t.name}</b><span className="text-xs text-muted-foreground">{t.isPublic ? "عامة" : "خاصة بك"}</span></span>
                <button onClick={() => toggleToolPublic(t.id)} className="p-2 rounded-lg hover:bg-secondary/50" aria-label="تغيير الظهور">{t.isPublic ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
                <button onClick={() => deleteTool(t)} className="p-2 rounded-lg hover:bg-red-500/10 text-red-400" aria-label="حذف"><Trash2 className="w-4 h-4" /></button>
              </li>
            ))}</ul>
          )}
        </div>
      )}

      {tab === "certs" && (
        <div className={`${card} p-5`}>
          <h2 className="font-bold mb-4">شهاداتي</h2>
          {learnCerts.length > 0 && (
            <ul className="grid sm:grid-cols-2 gap-3 mb-4">{learnCerts.map((c) => (
              <li key={c.no} className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
                <Award className="w-6 h-6 text-amber-400 mb-2" /><b className="block">{c.title}</b>
                <span className="text-xs text-muted-foreground" dir="ltr">{c.no}</span>
                <button onClick={() => setLearnCertView(c)} className="mt-3 w-full min-h-[40px] rounded-lg bg-primary text-white text-sm font-bold">عرض الشهادة ورمز التحقق</button>
              </li>))}</ul>)}
          {learnCertView && <LearnCertificate info={learnCertView} onClose={() => setLearnCertView(null)} />}
          {learnCerts.length === 0 && <div className="text-center py-6"><p className="text-sm text-muted-foreground">لم تحصل على شهادة بعد.</p><Link href="/roadmap" className="inline-block mt-3 text-sm text-primary">ابدأ اختباراً</Link></div>}
        </div>
      )}

      {tab === "achievements" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ach.map((a) => (
            <div key={a.id} className={`${card} p-4 flex items-start gap-3 ${a.done ? "" : "opacity-60"}`}>
              <span className="text-3xl">{a.icon}</span>
              <div className="flex-1 min-w-0"><b className="block">{a.name}</b><span className="text-xs text-muted-foreground">{a.desc}</span></div>
              {a.done ? <Check className="w-5 h-5 text-green-400 shrink-0" /> : <span className="text-xs text-muted-foreground flex items-center gap-1 shrink-0"><Lock className="w-3 h-3" />{a.prog}</span>}
            </div>
          ))}
        </div>
      )}

      {tab === "points" && (
        <div className={`${card} p-5`}>
          <h2 className="font-bold mb-4">آخر حركات النقاط</h2>
          {plog === null ? <p className="text-sm text-muted-foreground">جارٍ التحميل...</p> : plog.length === 0 ? <p className="text-sm text-muted-foreground text-center py-6">لا توجد حركات بعد.</p> : (
            <ul className="divide-y divide-border">{plog.map((p, i) => (
              <li key={i} className="flex items-center gap-3 py-2.5 text-sm"><span className="flex-1">{reasonLabel(p.reason)}<span className="block text-xs text-muted-foreground">{new Date(p.at).toLocaleString("ar-AE")}</span></span><b className={p.delta >= 0 ? "text-green-400" : "text-red-400"} dir="ltr">{p.delta > 0 ? "+" : ""}{p.delta}</b></li>
            ))}</ul>
          )}
        </div>
      )}

      {tab === "settings" && (
        <div className="space-y-4">
          <div className={`${card} p-5 space-y-4`}>
            <h2 className="font-bold">معلومات الحساب</h2>
            <label className="block text-sm"><span className="block mb-1.5">الاسم الظاهر</span><span className="flex gap-2"><input className={input} value={form.displayName} maxLength={60} onChange={(e) => setForm({ ...form, displayName: e.target.value })} /><button onClick={saveName} className="px-4 rounded-lg bg-primary text-white text-sm shrink-0">حفظ</button></span></label>
            <label className="block text-sm"><span className="block mb-1.5">نبذة قصيرة</span><span className="flex gap-2"><input className={input} value={form.bio} maxLength={160} placeholder="اكتب سطراً عن نفسك" onChange={(e) => setForm({ ...form, bio: e.target.value })} /><button onClick={saveBio} className="px-4 rounded-lg bg-primary text-white text-sm shrink-0">حفظ</button></span></label>
            <label className="block text-sm"><span className="block mb-1.5">البريد الإلكتروني</span><span className="flex gap-2"><input className={input} type="email" dir="ltr" inputMode="email" value={form.email} placeholder="name@example.com" onChange={(e) => setForm({ ...form, email: e.target.value })} /><button onClick={saveEmail} className="px-4 rounded-lg bg-primary text-white text-sm shrink-0">حفظ</button></span><span className="block text-xs text-muted-foreground mt-1">تغيير البريد يتطلب كلمة المرور الحالية وتأكيد ملكية البريد الجديد؛ أدخل كلمة المرور في حقل «الحالية» أدناه.</span></label>
            {pendingEmail && <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2"><p className="text-sm">أدخل رمز التحقق المرسل إلى <bdi dir="ltr">{pendingEmail}</bdi>.</p><div className="flex gap-2"><input className={input} inputMode="numeric" maxLength={6} value={emailCode} onChange={(e) => setEmailCode(e.target.value.replace(/\\D/g, "").slice(0, 6))} placeholder="000000" /><button onClick={verifyChangedEmail} className="px-4 rounded-lg bg-primary text-white text-sm shrink-0">تأكيد البريد</button></div></div>}
            {user.avatarV ? <button onClick={removeAvatar} disabled={avBusy} className="text-sm text-red-400">إزالة الصورة الشخصية</button> : null}
          </div>
          <div className={`${card} p-5`}>
            <h2 className="font-bold mb-3">تغيير كلمة المرور</h2>
            <div className="grid md:grid-cols-3 gap-2 mb-3">
              <input type={showPw ? "text" : "password"} autoComplete="current-password" placeholder="الحالية" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className={input} />
              <input type={showPw ? "text" : "password"} autoComplete="new-password" placeholder="الجديدة (8 أحرف+)" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className={input} />
              <input type={showPw ? "text" : "password"} autoComplete="new-password" placeholder="تأكيد الجديدة" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className={input} />
            </div>
            <div className="flex items-center gap-4"><button onClick={changePassword} className="px-4 py-2 rounded-lg bg-primary text-white text-sm">تغيير</button><label className="text-sm flex items-center gap-2"><input type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} />إظهار</label></div>
          </div>
          <div className={`${card} p-5`}>
            <h2 className="font-bold mb-3">بياناتك</h2>
            <div className="flex flex-wrap gap-2">
              <button onClick={exportData} className="px-4 py-2 rounded-lg bg-secondary/60 text-sm">تصدير نسخة احتياطية</button>
              <label className="px-4 py-2 rounded-lg bg-secondary/60 text-sm cursor-pointer">استيراد نسخة<input type="file" accept=".json" className="hidden" onChange={importData} /></label>
              <button onClick={() => { logout(); setLocation("/login"); }} className="px-4 py-2 rounded-lg bg-red-500/15 text-red-400 text-sm flex items-center gap-2"><LogOut className="w-4 h-4" />تسجيل الخروج</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
