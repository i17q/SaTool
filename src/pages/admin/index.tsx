import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { label, VERB } from "@/lib/audit-labels";
import AdminShell, { box, inp, btn, btn2, danger } from "@/components/admin/AdminShell";

// Admin home at /admin. Every number comes from an endpoint the admin rank may call.
// Screens are reached from the shell navigation, so this page links to them only from the
// alerts and search results, not from a second copy of the menu.

interface Stats {
  users: number; roles: Record<string, number>; newLast7: number; proUsers: number; totalPoints: number;
  bannedUsers: number; tools: number; categories: number; openTickets: number; chatMessages: number;
}
interface AdminUser { id: number; username: string; displayName: string; email: string; role: string; points: number; banned: boolean; createdAt: string }
interface Activity { id: number; who: string; method: string; path: string; at: string }

const ROLE_LABEL: Record<string, string> = { admin: "أدمن", moderator: "مشرف", trainer: "مدرب", user: "عضو" };

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? "الآن" : m < 60 ? `منذ ${m} دقيقة` : m < 1440 ? `منذ ${Math.round(m / 60)} ساعة` : `منذ ${Math.round(m / 1440)} يوم`;
};

function Kpi({ label: text, value, hint, href, tone = "cyan" }: { label: string; value: number | string | undefined; hint?: string; href?: string; tone?: "cyan" | "amber" | "rose" }) {
  const color = tone === "amber" ? "text-amber-300" : tone === "rose" ? "text-rose-300" : "text-cyan-200";
  const body = (
    <>
      <div className="text-xs text-muted-foreground">{text}</div>
      <div className={`mt-1 text-2xl font-black tabular-nums ${color}`}>{value === undefined ? "…" : typeof value === "number" ? value.toLocaleString("ar") : value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </>
  );
  return href ? <Link href={href} className={`${box} block transition hover:border-primary/40`}>{body}</Link> : <div className={box}>{body}</div>;
}

function PasswordDialog({ onClose, onDone }: { onClose: () => void; onDone: (m: string) => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!current) return setErr("أدخل كلمة المرور الحالية");
    if (next.length < 8) return setErr("كلمة المرور الجديدة 8 أحرف على الأقل");
    if (next !== confirm) return setErr("كلمتا المرور غير متطابقتين");
    setBusy(true);
    try {
      await api("POST", "/api/auth/change-password", { currentPassword: current, newPassword: next });
      onDone("تم تغيير كلمة المرور");
      onClose();
    } catch (e2) {
      setErr(errorMessage(e2));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="pw-title">
      <form onSubmit={submit} className={`${box} w-full max-w-md space-y-3`}>
        <h2 id="pw-title" className="text-lg font-bold">تغيير كلمة المرور</h2>
        <input className={inp} type="password" autoComplete="current-password" placeholder="كلمة المرور الحالية" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <input className={inp} type="password" autoComplete="new-password" placeholder="كلمة المرور الجديدة (8 أحرف على الأقل)" value={next} onChange={(e) => setNext(e.target.value)} />
        <input className={inp} type="password" autoComplete="new-password" placeholder="أعد كتابة كلمة المرور الجديدة" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        {err && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-2 text-sm text-red-300">{err}</p>}
        <div className="flex gap-2 pt-1">
          <button type="button" className={`${btn2} flex-1`} onClick={onClose}>إلغاء</button>
          <button type="submit" className={`${btn} flex-1`} disabled={busy}>{busy ? "جارٍ الحفظ…" : "حفظ"}</button>
        </div>
      </form>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const [, setLocation] = useLocation();
  const isAdmin = user?.role === "admin";
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [reports, setReports] = useState<number | undefined>(undefined);
  const [feed, setFeed] = useState<Activity[] | null>(null);
  const [treasury, setTreasury] = useState<number | undefined>(undefined);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [query, setQuery] = useState("");
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAdmin) setLocation("/");
  }, [isAdmin, isLoading, setLocation]);

  useEffect(() => {
    if (!isAdmin) return;
    const fail = (e: unknown) => setMsg(errorMessage(e));
    api<Stats>("GET", "/api/admin/stats").then(setStats).catch(fail);
    api<{ users: AdminUser[] }>("GET", "/api/admin/users").then((r) => setUsers(r.users)).catch(fail);
    api<{ items: unknown[] }>("GET", "/api/admin/chat/reports").then((r) => setReports(r.items.length)).catch(fail);
    api<{ balance: number }>("GET", "/api/admin/treasury").then((r) => setTreasury(r.balance)).catch(fail);
    api<{ items: Activity[] }>("GET", "/api/admin/audit?limit=8").then((r) => setFeed(r.items)).catch(() => setFeed([]));
  }, [isAdmin]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!users || !q) return [];
    return users.filter((u) => [u.username, u.displayName, u.email, String(u.id)].some((v) => (v || "").toLowerCase().includes(q))).slice(0, 8);
  }, [users, query]);

  const roleCounts = useMemo(() => Object.entries(stats?.roles || {}).sort((a, b) => b[1] - a[1]), [stats]);

  // The server checks the balance and direction again; the client check only saves a round trip.
  const moveTreasury = async (direction: 1 | -1) => {
    const n = Math.floor(Number(amount));
    if (!Number.isFinite(n) || n <= 0) return setMsg("أدخل مبلغاً صحيحاً أكبر من صفر");
    if (direction === 1 && user && (user.points ?? 0) < n) return setMsg(`رصيدك لا يكفي. المتاح ${user.points ?? 0} نقطة`);
    if (direction === -1 && treasury !== undefined && n > treasury) return setMsg(`رصيد الخزنة ${treasury} نقطة فقط`);
    setBusy(true);
    try {
      const r = await api<{ balance: number }>("POST", "/api/admin/treasury", { delta: direction * n });
      setTreasury(r.balance);
      setAmount("");
      setMsg(direction === 1 ? `أُضيف ${n} نقطة إلى الخزنة من رصيدك` : `سُحب ${n} نقطة من الخزنة إلى رصيدك`);
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading || !isAdmin) return null;

  return (
    <AdminShell
      title="لوحة الإدارة"
      subtitle="حالة المنصة والأعضاء والخزنة في مكان واحد. كل شاشة تفصيلية متاحة من القائمة أعلاه."
      msg={msg}
      actions={<>
        <button className={btn2} onClick={() => setShowPw(true)}>تغيير كلمة المرور</button>
        <button className={danger} onClick={() => { logout(); setLocation("/"); }}>تسجيل الخروج</button>
      </>}
    >
      <section aria-label="مؤشرات الأعضاء والنقاط" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="الأعضاء" value={stats?.users} hint={stats ? `+${stats.newLast7} خلال 7 أيام` : undefined} href="/admin/users" />
        <Kpi label="مشتركو PRO" value={stats?.proUsers} href="/admin/plans" />
        <Kpi label="إجمالي النقاط" value={stats?.totalPoints} href="/admin/points" />
        <Kpi label="رصيد الخزنة" value={treasury} tone="amber" hint="من الهدايا والمسابقات" />
      </section>

      <details className={`${box} space-y-3`}><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold"><span>التنبيهات والمتابعة</span><span className="text-xs font-normal text-muted-foreground">التذاكر والبلاغات والحسابات ⌄</span></summary>
      <section aria-label="ما يحتاج متابعة" className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="تذاكر الدعم المفتوحة" value={stats?.openTickets} href="/admin/tickets" tone="rose" />
        <Kpi label="بلاغات الدردشة المفتوحة" value={reports} href="/admin/chat" tone="rose" />
        <Kpi label="أعضاء محظورون" value={stats?.bannedUsers} href="/admin/users" tone="rose" />
        <Kpi label="الأدوات / الأقسام" value={stats ? `${stats.tools} / ${stats.categories}` : undefined} href="/admin/tools" />
      </section>

    </details>

      <details className={`${box} space-y-3`}><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold"><span>البحث وإدارة الأعضاء</span><span className="text-xs font-normal text-muted-foreground">بحث سريع وتوزيع الرتب ⌄</span></summary>
      <div className="mt-3 grid gap-4 lg:grid-cols-3">
        <section className={`${box} space-y-3 lg:col-span-2`} aria-labelledby="search-title">
          <div className="flex items-center justify-between gap-2">
            <h2 id="search-title" className="font-bold">بحث عن عضو</h2>
            <Link href="/admin/users" className="text-sm text-cyan-300 hover:underline">كل الأعضاء</Link>
          </div>
          <input className={inp} type="search" placeholder="اسم المستخدم أو الاسم أو البريد أو الرقم" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="بحث عن عضو" />
          {!users && <p className="text-sm text-muted-foreground">جارٍ تحميل الأعضاء…</p>}
          {users && query.trim() && matches.length === 0 && <p className="text-sm text-muted-foreground">لا يوجد عضو يطابق البحث.</p>}
          {matches.length > 0 && (
            <ul className="divide-y divide-border">
              {matches.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{u.displayName || u.username} <span className="font-normal text-muted-foreground">@{u.username}</span></div>
                    <div className="truncate text-xs text-muted-foreground">#{u.id} · {u.email || "بدون بريد"} · {u.points?.toLocaleString("ar") ?? 0} نقطة · انضم {new Date(u.createdAt).toLocaleDateString("ar")}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{ROLE_LABEL[u.role] || u.role}</span>
                    {u.banned && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-300">محظور</span>}
                    <Link href="/admin/users" className="rounded-lg border border-border px-2.5 py-1 text-xs hover:border-primary/40">فتح</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${box} space-y-3`} aria-labelledby="roles-title">
          <h2 id="roles-title" className="font-bold">توزيع الرتب</h2>
          {roleCounts.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد بيانات بعد.</p> : (
            <ul className="space-y-2 text-sm">
              {roleCounts.map(([role, n]) => (
                <li key={role} className="flex items-center justify-between rounded-xl bg-secondary/40 px-3 py-2">
                  <span>{ROLE_LABEL[role] || role}</span>
                  <span className="font-bold tabular-nums">{n.toLocaleString("ar")}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">الرتب تُغيَّر من شاشة الأعضاء، ويقتصر ذلك على الأدمن.</p>
        </section>
      </div>
      </details>

      <details className={`${box} space-y-3`} aria-labelledby="treasury-title">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold"><span>الخزنة والتحويلات</span><span className="text-xs font-normal text-muted-foreground">تفاصيل مالية داخلية ⌄</span></summary>
        <div className="mt-3 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="treasury-title" className="font-bold">خزنة الموقع</h2>
            <p className="text-xs text-muted-foreground">الرسوم المستقطعة من الهدايا والمسابقات. النقل بين حسابك والخزنة يتم على الخادم.</p>
          </div>
          <div className="text-left">
            <div className="text-3xl font-black tabular-nums text-amber-300">{treasury === undefined ? "…" : treasury.toLocaleString("ar")}</div>
            <div className="text-xs text-muted-foreground">نقطة في الخزنة · رصيدك {(user?.points ?? 0).toLocaleString("ar")}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input className={`${inp} max-w-[200px]`} type="number" min={1} inputMode="numeric" placeholder="المبلغ" aria-label="مبلغ النقل" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <button className={btn} disabled={busy || !amount} onClick={() => moveTreasury(1)}>إضافة من رصيدك</button>
          <button className={btn2} disabled={busy || !amount} onClick={() => moveTreasury(-1)}>سحب إلى رصيدك</button>
        </div>
        </div>
      </details>

      <details className={`${box} space-y-3`} aria-labelledby="activity-title">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold"><span>آخر العمليات الإدارية</span><span className="text-xs font-normal text-muted-foreground">عرض السجل المختصر ⌄</span></summary>
        <div className="mt-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="activity-title" className="font-bold">آخر العمليات الإدارية</h2>
          <Link href="/admin/audit" className="text-sm text-cyan-300 hover:underline">سجل التدقيق كاملاً</Link>
        </div>
        {feed === null && <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>}
        {feed && feed.length === 0 && <p className="text-sm text-muted-foreground">لا توجد عمليات إدارية مسجلة بعد.</p>}
        {feed && feed.length > 0 && (
          <ul className="divide-y divide-border text-sm">
            {feed.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 truncate"><b>{a.who}</b> · {VERB[a.method] || a.method} {label(a.path)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{ago(a.at)}</span>
              </li>
            ))}
          </ul>
        )}
        </div>
      </details>

      {showPw && <PasswordDialog onClose={() => setShowPw(false)} onDone={setMsg} />}
    </AdminShell>
  );
}
