import { Link } from "wouter";
import { Award, BarChart3, Boxes, MessageSquare, Trophy, Wrench, Flag, Code2, GraduationCap, Wrench as Tool } from "lucide-react";
import type { ProfileData } from "@/lib/learn";

const when = (iso: string) => new Date(iso).toLocaleDateString("ar-AE", { month: "short", day: "numeric" });
const card = "rounded-2xl border border-border bg-card";

export function LevelBar({ p }: { p: ProfileData }) {
  return (
    <div className="w-full max-w-md">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-bold">{p.tier.icon} المستوى {p.level.level} · {p.tier.name}</span>
        <span dir="ltr" className="text-muted-foreground">{p.level.xp} / {p.level.to} XP</span>
      </div>
      <div className="h-2 rounded-full bg-secondary overflow-hidden" role="progressbar" aria-valuenow={p.level.pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-primary transition-all" style={{ width: `${p.level.pct}%` }} /></div>
    </div>
  );
}

export default function ProfileSummary({ p }: { p: ProfileData }) {
  const stats: [any, string, any][] = [
    [p.level.xp, "نقاط XP", BarChart3], [`#${p.rank}`, `الترتيب من ${p.members}`, Trophy], [p.stats.certificates, "شهادات", Award],
    [p.stats.messages, "مشاركات الدردشة", MessageSquare], [p.stats.contests, "مسابقات", Flag], [p.stats.tools, "أدوات منشورة", Wrench],
  ];
  const all = [p.specs.main, ...p.specs.extra];
  const a = p.activity;
  const nothing = a && !a.messages.length && !a.tools.length && !a.contests.length && !a.certificates.length;
  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map(([v, l, I]) => <div key={l} className={`${card} p-4 text-center`}><I className="w-5 h-5 mx-auto text-primary mb-1" /><p className="text-xl font-extrabold" dir="ltr">{v}</p><p className="text-xs text-muted-foreground">{l}</p></div>)}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${card} p-5 sm:p-6`}>
          <h2 className="font-bold mb-4 flex items-center gap-2"><Boxes className="w-4 h-4 text-primary" />التخصصات</h2>
          <ul className="space-y-4">
            {all.map((s, i) => (
              <li key={s.id}>
                <Link href={`/specialization/${s.id}`} className="flex items-center gap-3 rounded-xl p-2 -m-2 hover:bg-secondary/40 transition-colors">
                  <span className="text-2xl" aria-hidden="true">{s.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-sm"><span className="font-medium truncate">{s.ar}</span><span className="shrink-0 text-xs text-muted-foreground">{i === 0 ? "الأساسي" : "إضافي"}</span></div>
                    <div className="h-1.5 rounded-full bg-secondary mt-2 overflow-hidden"><div className="h-full bg-primary" style={{ width: `${s.lessons ? (s.done / s.lessons) * 100 : 0}%` }} /></div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {p.specs.extra.length === 0 && <p className="text-xs text-muted-foreground mt-4">لا توجد تخصصات إضافية بعد.</p>}
        </section>

        <section className={`${card} p-5 sm:p-6 space-y-6`}>
          <div>
            <h2 className="font-bold mb-3 flex items-center gap-2"><Code2 className="w-4 h-4 text-primary" />المهارات المكتسبة</h2>
            {p.skills.length ? <div className="flex flex-wrap gap-2">{p.skills.map((k) => <span key={k} className="rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs">{k}</span>)}</div>
              : <p className="text-sm text-muted-foreground">تظهر المهارات عند إنجاز نصف دروس تخصص، أو 4 مهام في مختبر بايثون.</p>}
          </div>
          <div className="border-t border-border pt-6">
            <h2 className="font-bold mb-3 flex items-center gap-2"><Award className="w-4 h-4 text-primary" />الشارات</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {p.badges.map((b) => (
                <div key={b.id} className={`rounded-xl border p-3 text-center ${b.on ? "border-primary/40 bg-primary/5" : "border-border opacity-45"}`}><div className="text-3xl" aria-hidden="true">{b.icon}</div><div className="text-xs mt-1">{b.name}</div></div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-3">شارة المستوى الحالية: {p.tier.icon} {p.tier.name}، وتتغير مع تقدم الـ XP.</p>
          </div>
        </section>
      </div>

      {a && !nothing && (
        <section className={`${card} p-5`}>
          <h2 className="font-bold mb-3">سجل النشاط</h2>
          {nothing && <p className="text-sm text-muted-foreground">لا يوجد نشاط بعد.</p>}
          <ul className="space-y-2 text-sm">
            {a.certificates.map((c) => <li key={c.no} className="flex gap-2"><GraduationCap className="w-4 h-4 mt-0.5 text-primary shrink-0" /><span className="flex-1">حصل على شهادة: {c.title}</span><span className="text-xs text-muted-foreground">{when(c.at)}</span></li>)}
            {a.tools.map((t, i) => <li key={`t${i}`} className="flex gap-2"><Tool className="w-4 h-4 mt-0.5 text-primary shrink-0" /><span className="flex-1">نشر أداة: {t.name}{t.hasFile ? " (مع ملف)" : ""}</span><span className="text-xs text-muted-foreground">{when(t.at)}</span></li>)}
            {a.contests.map((c, i) => <li key={`c${i}`} className="flex gap-2"><Flag className="w-4 h-4 mt-0.5 text-primary shrink-0" /><span className="flex-1">شارك في مسابقة ({c.status === "approved" ? "مقبول" : c.status === "rejected" ? "غير مقبول" : "قيد المراجعة"})</span><span className="text-xs text-muted-foreground">{when(c.at)}</span></li>)}
            {a.messages.map((m, i) => <li key={`m${i}`} className="flex gap-2"><MessageSquare className="w-4 h-4 mt-0.5 text-primary shrink-0" /><span className="flex-1 truncate" dir="auto">{m.text}</span><span className="text-xs text-muted-foreground">{when(m.at)}</span></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
