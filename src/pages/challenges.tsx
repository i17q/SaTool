import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Lock, MessageSquare, Send, Shield, Swords, Trophy, Users } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type TeamId = "blue" | "red";
interface TaskRow {
  id: string; kind: "solo" | "group"; title: string; desc: string; difficulty: number; points: number;
  questions?: number; done: boolean; locked?: boolean; iContributed?: boolean;
  parts?: { title: string; solvedBy: string | null; mine: boolean }[];
}
interface Overview {
  team: TeamId | null;
  teams: Record<TeamId, { id: TeamId; name: string; role: string; blurb: string }>;
  scores: Record<TeamId, { members: number; score: number }>;
  tasks: TaskRow[];
  leaderboard: { name: string; team: TeamId; points: number; tasks: number }[];
}
interface Msg { id: number; userId: number; userName: string; userRole: string; content: string; timestamp: string }

const COLOR: Record<TeamId, string> = { blue: "text-sky-400 border-sky-500/40 bg-sky-500/10", red: "text-rose-400 border-rose-500/40 bg-rose-500/10" };
const DIFF = ["", "سهلة", "متوسطة", "صعبة"];

function TeamIcon({ team, className }: { team: TeamId; className?: string }) {
  return team === "blue" ? <Shield className={className} /> : <Swords className={className} />;
}

function Chat({ channel, title }: { channel: string; title: string }) {
  const { user } = useAuth() as any;
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const load = useCallback(() => api<{ messages: Msg[] }>("GET", `/api/chat/${channel}`).then((r) => setMsgs(r.messages)).catch(() => {}), [channel]);
  useEffect(() => { setMsgs([]); load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length, channel]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = text.trim(); if (!content) return;
    setText(""); setErr("");
    try { await api("POST", `/api/chat/${channel}`, { content }); load(); } catch (x) { setErr(errorMessage(x)); setText(content); }
  };
  return (
    <div className="flex h-[26rem] flex-col rounded-xl border border-border bg-card">
      <div className="border-b border-border px-4 py-2 text-sm font-semibold">{title}</div>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {msgs.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">لا رسائل بعد. ابدأ المحادثة.</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`flex flex-col ${m.userId === user?.id ? "items-start" : "items-end"}`}>
            <span className="text-xs text-muted-foreground">{m.userName} · {new Date(m.timestamp).toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" })}</span>
            <span className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-1.5 text-sm ${m.userId === user?.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{m.content}</span>
          </div>
        ))}
        <div ref={end} />
      </div>
      {err && <p className="px-4 text-xs text-destructive">{err}</p>}
      <form onSubmit={send} className="flex gap-2 border-t border-border p-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="اكتب رسالة" className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
        <button className="rounded-lg bg-primary px-3 text-primary-foreground" aria-label="إرسال"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}

interface Detail { id: string; title: string; questions?: { q: string; options: string[] }[]; parts?: { index: number; title: string; taken: boolean; q: string; options: string[] }[] }

function TaskDialog({ task, onClose, onDone }: { task: TaskRow; onClose: () => void; onDone: (msg: string) => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [part, setPart] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<Detail>("GET", `/api/teams/tasks/${task.id}`).then((r) => { setD(r); if (r.questions) setAnswers(r.questions.map(() => -1)); }).catch((e) => setErr(errorMessage(e))); }, [task.id]);
  const submit = async () => {
    setBusy(true); setErr("");
    try {
      const body = d?.parts ? { part, answers: [answers[0] ?? -1] } : { answers };
      const r = await api<{ passed: boolean; right?: number; total?: number; reward?: number; completed?: boolean }>("POST", `/api/teams/tasks/${task.id}/submit`, body);
      if (!r.passed) setErr(r.total ? `أجبت ${r.right} من ${r.total} بشكل صحيح. تحتاج إلى الثلثين على الأقل، حاول بعد قليل.` : "إجابة غير صحيحة، حاول بعد قليل.");
      else onDone(d?.parts ? (r.completed ? `اكتملت المهمة الجماعية وحصلت على ${r.reward} نقطة` : "تم حل جزئك. بقية الأعضاء يكملون الأجزاء الباقية، وتصلك نقاطك عند اكتمال المهمة") : `أحسنت، حصلت على ${r.reward} نقطة`);
    } catch (e) { setErr(errorMessage(e)); }
    setBusy(false);
  };
  const ready = d?.parts ? part !== null && (answers[0] ?? -1) >= 0 : answers.length > 0 && answers.every((a) => a >= 0);
  const opts = (name: string, options: string[], value: number, set: (i: number) => void) => (
    <div className="mt-2 space-y-1.5">
      {options.map((o, i) => (
        <label key={i} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${value === i ? "border-primary bg-primary/10" : "border-border"}`}>
          <input type="radio" name={name} checked={value === i} onChange={() => set(i)} />{o}
        </label>
      ))}
    </div>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-background p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold">{task.title}</h3>
        {!d && !err && <p className="py-6 text-center text-sm text-muted-foreground">جارٍ التحميل</p>}
        {d?.questions?.map((q, i) => (
          <div key={i} className="mt-4"><p className="font-medium">{i + 1}. {q.q}</p>{opts(`q${i}`, q.options, answers[i], (v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x))))}</div>
        ))}
        {d?.parts && (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-muted-foreground">اختر جزءاً واحداً لم يُحل بعد. لا يمكنك حل أكثر من جزء، فالمهمة تحتاج 3 أعضاء مختلفين.</p>
            {d.parts.map((p) => (
              <div key={p.index} className={`rounded-lg border p-3 ${p.taken ? "opacity-50" : part === p.index ? "border-primary" : "border-border"}`}>
                <button disabled={p.taken} onClick={() => { setPart(p.index); setAnswers([-1]); }} className="w-full text-right font-medium">{p.title}{p.taken ? " (تم حله)" : ""}</button>
                {part === p.index && !p.taken && (<><p className="mt-2 text-sm">{p.q}</p>{opts("part", p.options, answers[0] ?? -1, (v) => setAnswers([v]))}</>)}
              </div>
            ))}
          </div>
        )}
        {err && <p className="mt-3 rounded-lg bg-destructive/10 p-2 text-sm text-destructive">{err}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm">إغلاق</button>
          {d && <button disabled={!ready || busy} onClick={submit} className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">{busy ? "جارٍ التحقق" : "تسليم"}</button>}
        </div>
      </div>
    </div>
  );
}

export default function ChallengesPage() {
  const { user, refreshUser } = useAuth() as any;
  const [ov, setOv] = useState<Overview | null>(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<TaskRow | null>(null);
  const [tab, setTab] = useState<"challenges" | "team">("challenges");
  const load = useCallback(() => api<Overview>("GET", "/api/teams/overview").then(setOv).catch((e) => setErr(errorMessage(e))), []);
  useEffect(() => {
    if (!user) { setOv(null); setErr(""); return; }
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load, user]);
  useEffect(() => { for (const k of ["season_tasks", "season_players", "team_scores", "user_team", "has_joined_team", "team_chat_messages", "help_requests"]) { try { localStorage.removeItem(k); } catch { /* ignore */ } } }, []);

  const join = async (team: TeamId) => {
    if (!confirm(`الانضمام إلى ${ov?.teams[team].name} نهائي ولا يمكن تغييره. متأكد؟`)) return;
    try { await api("POST", "/api/teams/join", { team }); setTab("team"); load(); } catch (e) { setErr(errorMessage(e)); }
  };

  if (!user) return (
    <div dir="rtl" className="mx-auto max-w-xl p-8 text-center">
      <h1 className="text-2xl font-bold">التحديات</h1>
      <p className="mt-3 text-muted-foreground">سجّل الدخول للانضمام إلى الفرق ومتابعة مهامك ونتائجك.</p>
      <a href="/login" className="mt-5 inline-flex rounded-lg bg-primary px-5 py-2 text-primary-foreground">تسجيل الدخول</a>
    </div>
  );
  if (!ov) return <div className="p-8 text-center text-muted-foreground">{err || "جارٍ التحميل"}</div>;
  const total = ov.scores.blue.score + ov.scores.red.score;
  const pct = total ? Math.round((ov.scores.blue.score / total) * 100) : 50;

  return (
    <div dir="rtl" className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-2xl font-bold">التحديات</h1>
        <p className="text-sm text-muted-foreground">فريقان يتنافسان على النقاط. أنجز مهامك الفردية بالترتيب وشارك في المهام الجماعية مع فريقك.</p>
      </header>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-sky-400">الأزرق: {ov.scores.blue.score} نقطة ({ov.scores.blue.members} عضو)</span>
          <span className="text-rose-400">الأحمر: {ov.scores.red.score} نقطة ({ov.scores.red.members} عضو)</span>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full bg-rose-500/60"><div className="bg-sky-500" style={{ width: `${pct}%` }} /></div>
      </section>

      {err && <p className="rounded-lg bg-destructive/10 p-2 text-sm text-destructive">{err}</p>}
      {note && <p className="rounded-lg bg-emerald-500/10 p-2 text-sm text-emerald-400">{note}</p>}

      {!ov.team ? (
        <section className="grid gap-4 md:grid-cols-2">
          {(["blue", "red"] as TeamId[]).map((t) => (
            <div key={t} className={`rounded-xl border p-5 ${COLOR[t]}`}>
              <TeamIcon team={t} className="h-8 w-8" />
              <h2 className="mt-2 text-xl font-bold">{ov.teams[t].name} ({ov.teams[t].role})</h2>
              <p className="mt-1 text-sm text-foreground/80">{ov.teams[t].blurb}</p>
              <p className="mt-2 text-xs text-muted-foreground">{ov.scores[t].members} عضو حالياً</p>
              <button onClick={() => join(t)} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">انضم لهذا الفريق</button>
            </div>
          ))}
          <p className="text-sm text-muted-foreground md:col-span-2">الاختيار نهائي. الدردشة العامة متاحة لكل المشتركين بعد الانضمام، ولكل فريق دردشة خاصة به.</p>
        </section>
      ) : (
        <>
          <div className={`flex items-center gap-3 rounded-xl border p-4 ${COLOR[ov.team]}`}>
            <TeamIcon team={ov.team} className="h-6 w-6" />
            <div><div className="font-bold">{ov.teams[ov.team].name}</div><div className="text-xs opacity-80">{ov.teams[ov.team].role}</div></div>
          </div>

          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-bold"><Users className="h-4 w-4" /> مهامك</h2>
            {ov.tasks.map((t) => (
              <div key={t.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {t.done ? <CheckCircle2 className="h-5 w-5 text-emerald-400" /> : t.locked ? <Lock className="h-5 w-5 text-muted-foreground" /> : null}
                    <h3 className="font-semibold">{t.title}</h3>
                    <span className="rounded bg-muted px-2 py-0.5 text-xs">{t.kind === "solo" ? "فردية" : "جماعية"}</span>
                    <span className="text-xs text-muted-foreground">{DIFF[t.difficulty]}</span>
                  </div>
                  <span className="text-sm font-medium">{t.points} نقطة{t.kind === "group" ? " لكل مشارك" : ""}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{t.desc}</p>
                {t.parts && (
                  <ul className="mt-2 space-y-1 text-sm">
                    {t.parts.map((p, i) => <li key={i} className={p.solvedBy ? "text-emerald-400" : "text-muted-foreground"}>{p.title}: {p.solvedBy ? `حلّه ${p.mine ? "أنت" : p.solvedBy}` : "متاح"}</li>)}
                  </ul>
                )}
                <div className="mt-3">
                  {t.done ? <span className="text-sm text-emerald-400">مكتملة</span>
                    : t.locked ? <span className="text-sm text-muted-foreground">تفتح بعد إكمال المهمة السابقة</span>
                    : t.kind === "group" && t.iContributed ? <span className="text-sm text-muted-foreground">ساهمت بجزئك، بانتظار بقية الفريق</span>
                    : <button onClick={() => { setNote(""); setOpen(t); }} className="rounded-lg bg-primary px-4 py-1.5 text-sm text-primary-foreground">ابدأ المهمة</button>}
                </div>
              </div>
            ))}
          </section>

          <section>
            <div className="mb-3 flex gap-2">
              {([["challenges", "الدردشة العامة", Users], ["team", "دردشة الفريق", MessageSquare]] as const).map(([id, label, Icon]) => (
                <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm ${tab === id ? "border-primary bg-primary/10" : "border-border"}`}><Icon className="h-4 w-4" />{label}</button>
              ))}
            </div>
            {tab === "challenges" ? <Chat channel="challenges" title="دردشة عامة لكل المشاركين" /> : <Chat channel={`team-${ov.team}`} title={`دردشة خاصة بـ ${ov.teams[ov.team].name}`} />}
          </section>
        </>
      )}

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-bold"><Trophy className="h-4 w-4" /> أفضل المشاركين</h2>
        {ov.leaderboard.length === 0 ? <p className="text-sm text-muted-foreground">لم يُكمل أحد تحدياً بعد.</p> : (
          <ol className="space-y-1.5 text-sm">
            {ov.leaderboard.map((r, i) => (
              <li key={i} className="flex items-center justify-between"><span>{i + 1}. {r.name} <span className={r.team === "blue" ? "text-sky-400" : "text-rose-400"}>({r.team === "blue" ? "أزرق" : "أحمر"})</span></span><span>{r.points} نقطة · {r.tasks} مهام</span></li>
            ))}
          </ol>
        )}
      </section>

      {open && <TaskDialog task={open} onClose={() => setOpen(null)} onDone={(m) => { setOpen(null); setNote(m); load(); refreshUser?.(); }} />}
    </div>
  );
}
