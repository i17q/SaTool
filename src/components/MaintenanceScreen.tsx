import { useEffect, useState } from "react";
import { Link } from "wouter";
import { CalendarDays, Clock, Timer, Zap, Layers, Settings, Check, Loader2, Hourglass, Flag, RefreshCw, Info, Heart, Home, Send, Youtube, MessageCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { serverNow, refreshMaintenance, sectionOf, type MaintenanceStatus } from "@/lib/maintenance";

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("ar", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "غير محدد");

function span(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
  return [d && `${d} يوم`, h && `${h} ساعة`, mi && `${mi} دقيقة`].filter(Boolean).join(" و ") || "أقل من دقيقة";
}

// the picture at the top: a window with code, a gear and a barrier
function Illustration() {
  return (
    <svg viewBox="0 0 320 170" className="mx-auto h-36 w-auto md:h-44" role="img" aria-label="الموقع تحت الصيانة">
      <defs>
        <linearGradient id="mw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a2024" /><stop offset="1" stopColor="#120c0f" /></linearGradient>
        <linearGradient id="mr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5a5f" /><stop offset="1" stopColor="#b3212b" /></linearGradient>
        <radialGradient id="mg" cx="50%" cy="100%" r="60%"><stop offset="0" stopColor="#ef4444" stopOpacity=".45" /><stop offset="1" stopColor="#ef4444" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="160" cy="150" rx="140" ry="16" fill="url(#mg)" />
      <rect x="60" y="14" width="190" height="124" rx="12" fill="url(#mw)" stroke="#5b3a40" strokeWidth="1.5" />
      <circle cx="76" cy="28" r="4" fill="#ef4444" /><circle cx="90" cy="28" r="4" fill="#ef4444" opacity=".7" /><circle cx="104" cy="28" r="4" fill="#ef4444" opacity=".45" />
      <rect x="74" y="44" width="92" height="66" rx="8" fill="#241a1e" stroke="#4a3035" />
      <text x="120" y="88" textAnchor="middle" fontFamily="monospace" fontSize="30" fontWeight="700" fill="#ef4444">&lt;/&gt;</text>
      <g transform="translate(206 78)">
        <circle r="30" fill="#8d8d93" /><circle r="12" fill="#1a1215" />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x="-6" y="-38" width="12" height="14" rx="3" fill="#a5a5ab" transform={`rotate(${i * 45})`} />)}
      </g>
      <g transform="translate(34 90)">
        <path d="M0 62 L12 0 L24 62 Z" fill="url(#mr)" /><rect x="-6" y="60" width="42" height="8" rx="3" fill="#2a1a1d" />
        <rect x="3" y="20" width="18" height="7" fill="#fff" opacity=".9" /><rect x="1" y="38" width="22" height="7" fill="#fff" opacity=".9" />
      </g>
      <g transform="translate(228 106)">
        <rect x="0" y="0" width="70" height="20" rx="3" fill="#f5f5f5" />
        {[0, 1, 2, 3].map((i) => <polygon key={i} points={`${i * 18 + 4},0 ${i * 18 + 16},0 ${i * 18 + 8},20 ${i * 18 - 4},20`} fill="#dc2626" />)}
        <rect x="8" y="20" width="5" height="26" fill="#444" /><rect x="57" y="20" width="5" height="26" fill="#444" />
      </g>
    </svg>
  );
}

export default function MaintenanceScreen({ status, section }: { status: MaintenanceStatus; section?: string }) {
  const { user } = useAuth();
  const [now, setNow] = useState(serverNow());
  useEffect(() => { const t = setInterval(() => setNow(serverNow()), 1000); return () => clearInterval(t); }, []);

  const end = status.endAt ? Date.parse(status.endAt) : null, start = status.startAt ? Date.parse(status.startAt) : null;
  const left = end === null ? null : Math.max(0, end - now);
  // when the clock reaches zero ask the server: it opens the site by itself
  useEffect(() => { if (left === 0) { const t = setTimeout(() => refreshMaintenance().then(() => window.location.reload()), 1500); return () => clearTimeout(t); } }, [left]);

  const sec = section ? sectionOf(status, section) : undefined;
  const name = status.mode === "full" || !sec ? "الموقع" : sec.label;
  const title = status.title || `${name} في الصيانة`;
  const parts = left === null ? null : { d: Math.floor(left / 86400000), h: Math.floor((left % 86400000) / 3600000), m: Math.floor((left % 3600000) / 60000), s: Math.floor((left % 60000) / 1000) };
  const progress = status.progress;
  const links = [
    { k: "discord", label: "Discord", Icon: MessageCircle }, { k: "telegram", label: "Telegram", Icon: Send },
    { k: "youtube", label: "YouTube", Icon: Youtube }, { k: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
  ].filter((l) => status.links[l.k]);

  return (
    <div dir="rtl" className="force-dark relative min-h-screen overflow-hidden bg-[#0a0508] px-4 pb-10 pt-5 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(220,38,38,0.28),transparent_60%),radial-gradient(ellipse_at_100%_100%,rgba(185,28,28,0.25),transparent_50%),radial-gradient(ellipse_at_0%_60%,rgba(153,27,27,0.2),transparent_45%)]" />
      <div className="relative mx-auto max-w-3xl">
        <header className="flex items-center justify-between gap-3">
          {status.mode === "partial" ? <Link href="/" className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"><Home className="h-4 w-4" />العودة للرئيسية</Link> : <span className="w-24" />}
          <div className="flex items-center gap-2 text-2xl font-extrabold">
            <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden><polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill="#dc2626" /><text x="20" y="27" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff" fontFamily="sans-serif">S</text></svg>
            SaTool
          </div>
          <span className="flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />وضع الصيانة</span>
        </header>

        <section className="mt-6 text-center">
          <Illustration />
          <h1 className="mt-4 text-3xl font-extrabold md:text-5xl">{title}</h1>
          <p className="mx-auto mt-3 max-w-xl whitespace-pre-line text-base text-white/70 md:text-lg">{status.message}</p>
        </section>

        {parts && (
          <section aria-label="الوقت المتبقي" className="mt-7 grid grid-cols-4 gap-2 md:gap-4">
            {([["أيام", parts.d, CalendarDays], ["ساعات", parts.h, Clock], ["دقائق", parts.m, Timer], ["ثواني", parts.s, Zap]] as const).map(([label, n, Icon]) => (
              <div key={label} className="rounded-2xl border border-red-500/20 bg-white/[0.03] px-2 py-4 text-center shadow-[0_0_30px_rgba(220,38,38,0.08)]">
                <div className="text-3xl font-extrabold tabular-nums text-red-400 md:text-5xl" dir="ltr">{pad(n)}</div>
                <div className="mt-1 flex items-center justify-center gap-1 text-xs text-white/70 md:text-sm"><Icon className="h-3.5 w-3.5" />{label}</div>
              </div>
            ))}
          </section>
        )}

        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-white/70"><Layers className="h-4 w-4" />التقدم</span>
            <b>{progress}% مكتمل</b>
          </div>
          <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-l from-red-400 to-red-600 transition-all duration-700" style={{ width: `${progress}%` }} />
          </div>
        </section>

        {status.updates.length > 0 && (
          <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 md:p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400"><Settings className="h-5 w-5" /></span>ما الذي نعمل عليه حالياً؟</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {status.updates.map((u, i) => (
                <li key={i} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${u.done ? "bg-green-500/15 text-green-400" : "bg-red-500/10 text-red-400"}`}>{u.done ? <Check className="h-5 w-5" /> : <Loader2 className="h-5 w-5 animate-spin" />}</span>
                  <span className="text-sm">{u.text}<span className="block text-xs text-white/50">{u.done ? "تم" : "قيد العمل"}</span></span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-3">
          {[
            [Hourglass, "مدة الصيانة", start !== null && end !== null ? `حوالي ${span(end - start)}` : "غير محددة"],
            [RefreshCw, "آخر تحديث", fmt(status.updatedAt)],
            [Flag, "وقت الانتهاء المتوقع", fmt(status.endAt)],
          ].map(([Icon, label, value]) => {
            const I = Icon as typeof Hourglass;
            return <div key={String(label)} className="flex items-center gap-3 bg-[#0e070a] px-4 py-3"><I className="h-5 w-5 shrink-0 text-red-400" /><div className="text-sm"><div className="font-bold">{String(label)}</div><div className="text-white/60">{String(value)}</div></div></div>;
          })}
        </section>

        <p className="mx-auto mt-4 flex max-w-xl items-center justify-center gap-2 rounded-full border border-red-500/20 bg-red-500/5 px-4 py-2 text-center text-xs text-white/70 md:text-sm"><Info className="h-4 w-4 shrink-0 text-red-400" />قد يتغير وقت الانتهاء إذا احتجنا إلى تحسينات إضافية.</p>

        <footer className="mt-6 text-center">
          <p className="flex items-center justify-center gap-2 text-white/80">شكراً لصبركم ودعمكم المستمر <Heart className="h-4 w-4 fill-red-500 text-red-500" /></p>
          <p className="mt-1 text-sm text-white/50">فريق SaTool</p>
          {links.length > 0 && (
            <div className="mt-4 flex justify-center gap-3">
              {links.map(({ k, label, Icon }) => <a key={k} href={status.links[k]} target="_blank" rel="noopener noreferrer" aria-label={label} className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:bg-red-500/20"><Icon className="h-5 w-5" /></a>)}
            </div>
          )}
          {!user && <Link href="/login" className="mt-5 inline-block text-xs text-white/40 underline hover:text-white/70">دخول الإدارة</Link>}
        </footer>
      </div>
    </div>
  );
}
