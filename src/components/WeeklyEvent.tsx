import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";
import { AlertTriangle, Check, CheckCircle, ChevronLeft, Clock, Trophy, Upload, Users, X, Zap, Medal, Hourglass } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api, errorMessage } from "@/lib/api";
import { setBalance } from "@/lib/server-sync";
import { logActivity } from "@/lib/activity";

interface EventData {
  id: string;
  title: string;
  description: string;
  challenge: string;
  startsAt: string;
  endsAt: string;
  rewardPoints: number;
  badge: string;
  participationPoints: number;
  submissionPoints: number;
  steps: { title: string; description: string; conditions: string[] }[];
}
interface Entry { hasFile?: boolean; fileName?: string; id: number; status: "pending" | "approved" | "rejected"; score: number | null; bonus: number; pointsAwarded: number; submittedAt: string }
interface Payload { event: EventData | null; status?: "upcoming" | "active" | "ended"; participants?: number; leaderboard?: { name: string; score: number; bonus: number }[] }

const TEXT_FILE = /\.(py|js|ts|java|c|cpp|txt|sql|json|md|sh|php)$/i;
const pad = (n: number) => String(n).padStart(2, "0");

function useCountdown(target: number | null) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (target == null) return;
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [target]);
  const s = Math.floor(left / 1000);
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60, done: target != null && left === 0 };
}

// The weekly event lives on the server: the admin publishes it, entries and points are decided there.
export default function WeeklyEvent({ variant = "card" }: { variant?: "card" | "page" }) {
  const { user } = useAuth();
  const [data, setData] = useState<Payload | null>(null);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [code, setCode] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string>("");

  const load = useCallback(async () => {
    try {
      setData(await api<Payload>("GET", "/api/events/weekly"));
      if (user) setEntry((await api<{ entry: Entry | null }>("GET", "/api/events/weekly/mine")).entry);
      else setEntry(null);
    } catch { /* keep what we have */ }
    setLoaded(true);
  }, [user?.id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  const ev = data?.event || null;
  const status = data?.status;
  const target = ev ? Date.parse(status === "upcoming" ? ev.startsAt : ev.endsAt) : null;
  const cd = useCountdown(target);
  const near = status === "active" && ev != null && Date.parse(ev.endsAt) - Date.now() < 3 * 86400_000;

  if (!loaded) return variant === "page" ? <p className="text-center text-muted-foreground py-16">جارٍ التحميل...</p> : null;
  if (!ev) {
    return variant === "page" ? (
      <div className="bg-card border border-border rounded-2xl p-10 text-center">
        <Zap className="w-10 h-10 mx-auto mb-3 text-muted-foreground/40" />
        <p className="font-bold">لا يوجد حدث أسبوعي حالياً</p>
        <p className="text-sm text-muted-foreground mt-1">سيظهر الحدث الجديد هنا فور نشره وسيصلك إشعار.</p>
      </div>
    ) : null;
  }

  const total = ev.participationPoints + ev.submissionPoints;
  const steps = ev.steps.length ? ev.steps : [{ title: "تقديم المشاركة", description: ev.challenge || ev.description, conditions: [] }];
  const lastStep = steps.length; // the submission form is one step after the instructions

  const closeModal = () => { setOpen(false); setStep(0); setCode(""); setFile(null); setError(""); };

  const submit = async () => {
    if (!user) return;
    setBusy(true); setError("");
    try {
      let body = code;
      if (file && TEXT_FILE.test(file.name) && file.size <= 100_000) body = `${body}\n\n// ---- ${file.name} ----\n${await file.text()}`;
      let fileData = "";
      if (file) {
        if (file.size > 1_500_000) { setError("حجم الملف أكبر من 1.5 ميغابايت"); setBusy(false); return; }
        const buf = new Uint8Array(await file.arrayBuffer());
        let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        fileData = btoa(bin);
      }
      const r = await api<{ entry: Entry; points: number; awarded: number }>("POST", "/api/events/weekly/submit", { code: body, fileName: file?.name || "", fileData });
      setBalance(r.points);
      setEntry(r.entry);
      logActivity(user.id, "other", `شاركت في حدث الأسبوع: ${ev.title}`);
      setDone(r.awarded > 0 ? `تم تسجيل مشاركتك وحصلت على ${r.awarded} نقطة` : "تم تسجيل مشاركتك");
      closeModal();
      load();
    } catch (e) {
      setError(errorMessage(e));
    } finally { setBusy(false); }
  };

  const statusChip = status === "upcoming"
    ? <span className="text-xs bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded-full">يبدأ قريباً</span>
    : status === "ended"
      ? <span className="text-xs bg-white/10 text-muted-foreground px-2 py-0.5 rounded-full">انتهى</span>
      : near ? <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">ينتهي قريباً</span>
        : <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">مفتوح للمشاركة</span>;

  const entryChip = entry && (
    entry.status === "approved" ? <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1"><CheckCircle className="w-3 h-3" /> مقبولة{entry.score != null ? ` — ${entry.score}/100` : ""}</span>
      : entry.status === "rejected" ? <span className="text-xs bg-red-500/20 text-red-300 px-2 py-0.5 rounded-full">غير مقبولة</span>
        : <span className="text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1"><Hourglass className="w-3 h-3" /> قيد المراجعة</span>
  );

  const timer = status === "ended" ? null : (
    <div className={`flex items-center gap-2 rounded-xl px-4 py-2 ${near ? "bg-red-500/20 text-red-300" : "bg-white/5 text-muted-foreground"}`}>
      <Clock className="w-4 h-4" />
      <span className="text-xs">{status === "upcoming" ? "يبدأ بعد" : "ينتهي بعد"}</span>
      <span className="font-mono text-sm font-bold" dir="ltr">{cd.days}d {pad(cd.hours)}:{pad(cd.minutes)}:{pad(cd.seconds)}</span>
    </div>
  );

  const canJoin = status === "active" && !entry;
  const action = !user
    ? <Link href="/login" className="px-4 py-2 bg-primary text-white rounded-xl text-sm whitespace-nowrap">سجّل الدخول للمشاركة</Link>
    : canJoin
      ? <button onClick={() => setOpen(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-sm hover:bg-primary/90 whitespace-nowrap flex items-center gap-2"><Upload className="w-4 h-4" /> شارك الآن</button>
      : null;

  return (
    <>
      <section className={`rounded-2xl border p-6 ${near ? "border-red-500/40 bg-red-500/5" : "border-primary/20 bg-gradient-to-l from-primary/10 to-purple-500/10"}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={`p-2 rounded-xl ${near ? "bg-red-500/20 text-red-400" : "bg-primary/20 text-primary"}`}>
              {near ? <AlertTriangle className="w-6 h-6" /> : <Zap className="w-6 h-6" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-muted-foreground">حدث الأسبوع</span>
                {statusChip}{entryChip}
              </div>
              <h3 className="font-bold text-lg mt-1">{ev.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">{ev.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap flex-shrink-0">{timer}{action}
            {variant === "card" && <Link href="/contests" className="text-sm text-primary hover:underline">التفاصيل</Link>}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {(ev.rewardPoints > 0 || ev.badge) && (
            <span className="flex items-center gap-1 text-amber-400"><Trophy className="w-4 h-4" /> الجائزة: {ev.rewardPoints > 0 ? `${ev.rewardPoints} نقطة` : ""}{ev.rewardPoints > 0 && ev.badge ? " + " : ""}{ev.badge}</span>
          )}
          <span className="flex items-center gap-1 text-muted-foreground"><Users className="w-4 h-4" /> {data?.participants ?? 0} مشارك</span>
          {total > 0 && <span className="text-muted-foreground">المشاركة: {ev.participationPoints} نقطة{ev.submissionPoints > 0 ? ` + ${ev.submissionPoints} عند التسليم` : ""}</span>}
        </div>
        {done && <p className="mt-3 text-sm text-emerald-300 flex items-center gap-2"><Check className="w-4 h-4" /> {done}</p>}
        {entry && entry.bonus > 0 && <p className="mt-2 text-sm text-amber-300">حصلت على مكافأة إضافية: {entry.bonus} نقطة</p>}

        {variant === "page" && (
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <div className="md:col-span-2 space-y-4">
              {ev.challenge && (
                <div className="bg-black/20 rounded-xl p-4">
                  <h4 className="font-bold text-sm mb-1">التحدي</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{ev.challenge}</p>
                </div>
              )}
              {ev.steps.map((s, i) => (
                <div key={i} className="bg-black/20 rounded-xl p-4">
                  <h4 className="font-bold text-sm mb-1">{i + 1}. {s.title}</h4>
                  {s.description && <p className="text-sm text-muted-foreground mb-2">{s.description}</p>}
                  {s.conditions.length > 0 && (
                    <ul className="space-y-1">
                      {s.conditions.map((c, j) => <li key={j} className="text-sm text-muted-foreground flex gap-2"><span className="text-primary">•</span>{c}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
            <div className="bg-black/20 rounded-xl p-4 h-fit">
              <h4 className="font-bold text-sm mb-3 flex items-center gap-2"><Medal className="w-4 h-4 text-amber-400" /> المتصدرون</h4>
              {(data?.leaderboard?.length ?? 0) === 0 ? (
                <p className="text-xs text-muted-foreground">تظهر هنا المشاركات بعد مراجعتها وقبولها.</p>
              ) : (
                <ol className="space-y-2">
                  {data!.leaderboard!.map((l, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <span className="w-5 text-center font-bold text-amber-400">{i + 1}</span>
                      <span className="flex-1 truncate">{l.name}</span>
                      <span className="text-xs text-muted-foreground">{l.score}/100</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </section>

      {open && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={closeModal}>
          <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold">{ev.title}</h2>
              <button onClick={closeModal} className="text-muted-foreground hover:text-white" aria-label="إغلاق"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex items-center gap-2 mb-5">
              {[...steps, { title: "التسليم" }].map((_, i) => (
                <div key={i} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i === step ? "bg-primary text-white" : i < step ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-muted-foreground"}`}>
                    {i < step ? <Check className="w-4 h-4" /> : i + 1}
                  </div>
                  {i < steps.length && <div className={`w-10 h-0.5 ${i < step ? "bg-emerald-500/30" : "bg-white/10"}`} />}
                </div>
              ))}
            </div>

            {step < lastStep ? (
              <div className="mb-6">
                <h3 className="font-bold mb-1">{steps[step].title}</h3>
                <p className="text-sm text-muted-foreground mb-3">{steps[step].description}</p>
                {steps[step].conditions.length > 0 && (
                  <ul className="space-y-2 bg-white/5 rounded-xl p-4">
                    {steps[step].conditions.map((c, i) => <li key={i} className="text-sm text-muted-foreground flex gap-2"><span className="text-primary">•</span>{c}</li>)}
                  </ul>
                )}
              </div>
            ) : (
              <div className="mb-6 space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground block mb-1">الكود أو الحل</label>
                  <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={8} dir="ltr"
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary resize-none font-mono text-sm" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground block mb-1">أو ارفع ملفاً كاملاً (حتى 1.5 ميغابايت، يراه المشرف ويحمّله)</label>
                  <input type="file" accept=".py,.js,.ts,.java,.cpp,.c,.txt,.pdf,.zip,.sql,.json,.md,.sh,.php" onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white" />
                                  </div>
                {total > 0 && <p className="text-xs text-muted-foreground bg-white/5 rounded-xl p-3">تحصل فور التسليم على {total} نقطة ({ev.participationPoints} للمشاركة + {ev.submissionPoints} للتسليم)، وتُضاف مكافأة بعد المراجعة.</p>}
                {error && <p className="text-sm text-red-400">{error}</p>}
              </div>
            )}

            <div className="flex gap-3">
              {step > 0 && <button onClick={() => setStep(step - 1)} className="px-4 py-2 bg-white/5 rounded-xl flex items-center gap-1"><ChevronLeft className="w-4 h-4 rotate-180" /> رجوع</button>}
              {step < lastStep ? (
                <button onClick={() => setStep(step + 1)} className="flex-1 py-2.5 bg-primary text-white rounded-xl font-bold">التالي</button>
              ) : (
                <button onClick={submit} disabled={busy || (!code.trim() && !file)} className="flex-1 py-2.5 bg-primary text-white rounded-xl font-bold disabled:opacity-50">
                  {busy ? "جارٍ الإرسال..." : "إرسال المشاركة"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
