import { useEffect, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, Clock, Flame, Gift, Target } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface Mission { id: string; period: "daily" | "weekly" | "monthly"; level: "easy" | "hard"; reward: number; target: number; title: string; desc: string; progress: number; done: boolean; claimed: boolean; resetsAt: string }
const GROUPS: { id: Mission["period"]; name: string }[] = [{ id: "daily", name: "مهام يومية" }, { id: "weekly", name: "مهام أسبوعية" }, { id: "monthly", name: "مهام شهرية" }];

function left(iso: string) {
  const ms = Math.max(0, new Date(iso).getTime() - Date.now());
  const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.floor((ms % 3600000) / 60000);
  return d ? `${d} يوم و${h} ساعة` : `${h} ساعة و${m} دقيقة`;
}

export default function TasksPage() {
  const { user, refreshUser } = useAuth() as any;
  const [list, setList] = useState<Mission[] | null>(null);
  const [msg, setMsg] = useState("");
  const load = () => api<{ missions: Mission[] }>("GET", "/api/missions").then((r) => setList(r.missions)).catch((e) => { setMsg(errorMessage(e)); setList([]); });
  useEffect(() => { if (user) load(); else setList([]); }, [user?.id]);
  const claim = async (m: Mission) => {
    try { const r = await api<{ reward: number }>("POST", `/api/missions/${m.id}/claim`); setMsg(`استلمت ${r.reward} نقطة من مهمة "${m.title}"`); refreshUser?.(); load(); }
    catch (e) { setMsg(errorMessage(e)); }
  };
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6" dir="rtl">
      <header><h1 className="text-2xl font-bold flex items-center gap-2"><Target className="w-7 h-7 text-primary" />المهام</h1>
        <p className="text-sm text-muted-foreground mt-1">مهام يومية وأسبوعية وشهرية بمكافآت نقاط. تُحسب من نشاطك الفعلي على المنصة، وأغلبها صعب عمداً.</p></header>
      {!user && <div className="rounded-2xl border p-6 text-center"><Link href="/login" className="text-primary">سجّل الدخول</Link> لعرض مهامك.</div>}
      {msg && <div className="rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm">{msg}</div>}
      {list === null && user && <div className="text-muted-foreground">جارٍ التحميل...</div>}
      {GROUPS.map((g) => {
        const items = (list || []).filter((m) => m.period === g.id);
        if (!items.length) return null;
        return (
          <section key={g.id} className="space-y-3">
            <div className="flex items-center justify-between"><h2 className="font-bold text-lg">{g.name}</h2><span className="text-xs text-muted-foreground inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />تتجدد بعد {left(items[0].resetsAt)}</span></div>
            {items.map((m) => (
              <div key={m.id} className={`rounded-2xl border p-4 ${m.claimed ? "opacity-60" : m.done ? "border-emerald-500/50 bg-emerald-500/5" : "bg-card"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><div className="font-semibold flex items-center gap-2">{m.title}
                    <span className={`text-[11px] rounded-full px-2 py-0.5 ${m.level === "hard" ? "bg-rose-500/15 text-rose-300" : "bg-emerald-500/15 text-emerald-300"}`}>{m.level === "hard" ? "صعبة" : "سهلة"}</span></div>
                    <p className="text-sm text-muted-foreground mt-1">{m.desc}</p></div>
                  <div className="text-amber-400 font-bold shrink-0 inline-flex items-center gap-1"><Gift className="w-4 h-4" />{m.reward}</div>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-all" style={{ width: `${(m.progress / m.target) * 100}%` }} /></div>
                  <span className="text-xs text-muted-foreground w-12 text-end">{m.progress}/{m.target}</span>
                  {m.claimed ? <span className="text-xs text-emerald-400 inline-flex items-center gap-1"><CheckCircle2 className="w-4 h-4" />تم الاستلام</span>
                    : <button disabled={!m.done} onClick={() => claim(m)} className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm disabled:opacity-40">استلم</button>}
                </div>
                {m.id.includes("streak") && <div className="mt-2 text-xs text-muted-foreground inline-flex items-center gap-1"><Flame className="w-3.5 h-3.5 text-orange-400" />تُحسب من المكافأة اليومية في الصفحة الرئيسية</div>}
              </div>))}
          </section>);
      })}
    </div>
  );
}
