import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Menu, MessageSquarePlus, Pencil, Send, Sparkles, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Link } from "wouter";
import { readJSON } from "@/lib/safe-storage";

interface Msg { id: number; role: "user" | "assistant"; content: string; error?: boolean }
interface Chat { id: string; name: string; updatedAt: number; messages: Msg[] }

const STORE = "ai_chats_v2";
const SUGGESTIONS = ["ابدأ معي تعلم Python من الصفر، خطوة بخطوة", "اختبر فهمي في أساسيات الشبكات بسؤال واحد كل مرة", "راجع هذا الكود واشرح لي الأخطاء وكيف أصلحها", "علّمني أساسيات Linux مع تمرين عملي", "اشرح لي مفهوم التشفير ثم أعطني تحدياً قصيراً", "ساعدني أبني خطة تعلم للأمن السيبراني"];

const load = (): Chat[] => readJSON<Chat[]>(STORE, []);
const save = (c: Chat[]) => { try { localStorage.setItem(STORE, JSON.stringify(c.slice(0, 40))); } catch { /* storage full */ } };
const fresh = (): Chat => ({ id: String(Date.now()), name: "محادثة جديدة", updatedAt: Date.now(), messages: [] });

function CodeBlock({ code }: { code: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div dir="ltr" className="my-2 overflow-hidden rounded-lg border border-border bg-black/40 text-left">
      <button onClick={() => { navigator.clipboard?.writeText(code); setOk(true); setTimeout(() => setOk(false), 1500); }} className="flex w-full items-center justify-end gap-1 border-b border-border px-2 py-1 text-xs text-muted-foreground hover:text-foreground">{ok ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}{ok ? "تم النسخ" : "نسخ الكود"}</button>
      <pre className="overflow-x-auto p-3 text-xs"><code>{code}</code></pre>
    </div>
  );
}

// plain text with ``` code fences; nothing else is interpreted, so model output can never inject markup
function Body({ text }: { text: string }) {
  return <>{text.split(/```/).map((part, i) => i % 2 ? <CodeBlock key={i} code={part.replace(/^[\w+-]*\n/, "").trimEnd()} /> : part.trim() ? <p key={i} className="whitespace-pre-wrap break-words text-sm leading-relaxed">{part.trim()}</p> : null)}</>;
}

export default function AiBotPage() {
  const [chats, setChats] = useState<Chat[]>(() => { const l = load(); return l.length ? l : [fresh()]; });
  const [cur, setCur] = useState(() => { try { return localStorage.getItem("ai_current") || ""; } catch { return ""; } });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ enabled: boolean; provider: string | null } | null>(null);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const chat = chats.find((c) => c.id === cur) ?? chats[0];

  useEffect(() => { api<{ enabled: boolean; provider: string | null }>("GET", "/api/ai/status").then(setStatus).catch(() => {}); }, []);
  useEffect(() => { save(chats); try { localStorage.setItem("ai_current", chat.id); } catch { /* ignore */ } }, [chats, chat.id]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [chat.messages.length, busy]);

  const patch = useCallback((id: string, fn: (c: Chat) => Chat) => setChats((all) => all.map((c) => (c.id === id ? fn(c) : c))), []);
  const newChat = () => { const c = fresh(); setChats((a) => [c, ...a]); setCur(c.id); setMenu(false); };
  const remove = (id: string) => setChats((a) => { const n = a.filter((c) => c.id !== id); return n.length ? n : [fresh()]; });

  const send = async (text: string) => {
    const q = text.trim(); if (!q || busy) return;
    const id = chat.id;
    const history = chat.messages.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content }));
    patch(id, (c) => ({ ...c, name: c.messages.length ? c.name : q.slice(0, 40), updatedAt: Date.now(), messages: [...c.messages, { id: Date.now(), role: "user", content: q }] }));
    setInput(""); setBusy(true);
    try {
      const r = await api<{ answer: string }>("POST", "/api/ai/ask", { question: q, history });
      patch(id, (c) => ({ ...c, messages: [...c.messages, { id: Date.now() + 1, role: "assistant", content: r.answer }] }));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      const msg = code === "rate_limited" ? "وصلت للحد الأقصى من الأسئلة هذه الساعة. حاول لاحقاً." : "تعذر الوصول للمساعد الآن. حاول مرة أخرى بعد قليل.";
      patch(id, (c) => ({ ...c, messages: [...c.messages, { id: Date.now() + 1, role: "assistant", content: msg, error: true }] }));
    }
    setBusy(false);
  };

  return (
    <div dir="rtl" className="mx-auto flex h-[calc(100dvh-7rem)] max-w-6xl gap-4 p-3 md:p-5">
      <aside className={`${menu ? "fixed inset-0 z-40 bg-background p-4" : "hidden"} w-full shrink-0 flex-col md:static md:flex md:w-64 md:p-0`}>
        <button onClick={newChat} className="mb-3 flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><MessageSquarePlus className="h-4 w-4" />محادثة جديدة</button>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {chats.map((c) => (
            <div key={c.id} className={`group flex items-center gap-1 rounded-lg px-2 py-2 text-sm ${c.id === chat.id ? "bg-primary/15" : "hover:bg-muted"}`}>
              {editing === c.id
                ? <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={() => { patch(c.id, (x) => ({ ...x, name: name.trim() || x.name })); setEditing(null); }} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} className="min-w-0 flex-1 rounded border border-border bg-background px-1" />
                : <button onClick={() => { setCur(c.id); setMenu(false); }} className="min-w-0 flex-1 truncate text-right">{c.name}</button>}
              <button aria-label="إعادة تسمية" onClick={() => { setEditing(c.id); setName(c.name); }} className="p-1 text-muted-foreground hover:text-foreground"><Pencil className="h-3 w-3" /></button>
              <button aria-label="حذف" onClick={() => remove(c.id)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-3 w-3" /></button>
            </div>
          ))}
        </div>
        <button onClick={() => setMenu(false)} className="mt-3 rounded-lg border border-border py-2 text-sm md:hidden">إغلاق</button>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card">
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <button aria-label="المحادثات" onClick={() => setMenu(true)} className="md:hidden"><Menu className="h-5 w-5" /></button>
            <Sparkles className="h-5 w-5 text-primary" />
            <div><h1 className="font-bold leading-tight">المدرب</h1><p className="text-xs text-muted-foreground">مدربك التفاعلي للبرمجة والأمن السيبراني — تعلّم بالتطبيق والتدرّج</p></div>
          </div>
          {status && <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${status.enabled ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>{status.enabled ? "المدرب متصل" : "معلومات المنصة فقط"}</span>}
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {chat.messages.length === 0 && (
            <div className="mx-auto max-w-xl py-6 text-center">
              <div className="mb-5 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-right">
                <p className="font-semibold">تعلّم بالممارسة، مو بالحفظ فقط</p>
                <p className="mt-1 text-sm text-muted-foreground">اطلب شرحاً مبسطاً، ثم تمريناً، وبعد إجابتك ستحصل على تصحيح وتلميحات. عند مراجعة الأكواد، شارك الأكواد التعليمية غير الحساسة فقط.</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <Link href="/python-lab" className="rounded-xl border border-border bg-card px-3 py-3 hover:border-primary/50">🐍 مختبر Python</Link>
                  <Link href="/labs" className="rounded-xl border border-border bg-card px-3 py-3 hover:border-primary/50">🧪 المختبرات</Link>
                  <Link href="/courses" className="rounded-xl border border-border bg-card px-3 py-3 hover:border-primary/50">📚 الدورات</Link>
                  <Link href="/roadmap" className="rounded-xl border border-border bg-card px-3 py-3 hover:border-primary/50">🧭 خريطة التعلم</Link>
                </div>
              </div>
              <p className="mb-4 text-muted-foreground">اختر بداية التدريب أو اكتب هدفك. سيشرح لك المدرب ثم يعطيك تمريناً مناسباً:</p>
              <div className="flex flex-wrap justify-center gap-2">{SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-border px-3 py-1.5 text-sm hover:bg-muted">{s}</button>)}</div>
              {status && !status.enabled && <p className="mt-4 text-xs text-amber-400">خدمة التدريب الذكي غير مفعّلة حالياً؛ يمكنك استخدام مختبر Python والدروس العملية، أو السؤال عن معلومات المنصة.</p>}
            </div>
          )}
          {chat.messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 ${m.role === "user" ? "bg-primary text-primary-foreground" : m.error ? "bg-destructive/10 text-destructive" : "bg-muted"}`}><Body text={m.content} /></div>
            </div>
          ))}
          {busy && <div className="flex justify-end"><div className="flex items-center gap-2 rounded-2xl bg-muted px-4 py-2.5 text-sm"><Loader2 className="h-4 w-4 animate-spin" />جارٍ الكتابة</div></div>}
          <div ref={end} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2 border-t border-border p-3">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }} rows={2} maxLength={2000} placeholder="اكتب سؤالك. Enter للإرسال وShift+Enter لسطر جديد" className="min-w-0 flex-1 resize-none rounded-xl border border-border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary" />
          <button disabled={busy || !input.trim()} className="flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4" />إرسال</button>
        </form>
      </section>
    </div>
  );
}
