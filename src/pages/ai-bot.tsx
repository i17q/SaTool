import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Check, Copy, Image as ImageIcon, Loader2, Menu, MessageSquarePlus, Paperclip, Pencil, Send, Sparkles, Trash2, UserRound, WandSparkles, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { readJSON } from "@/lib/safe-storage";
import { fileToBase64 } from "@/components/chat/parts";

interface Msg { id: number; role: "user" | "assistant"; content: string; error?: boolean }
interface Chat { id: string; name: string; updatedAt: number; messages: Msg[] }
interface AiAttachment { id: number; name: string; mime: string; image: boolean; kind: "image" | "file" | "tool" }
interface SavedUpload { id: number; name: string; mime: string; kind: "image" | "file" | "tool"; size: number; updatedAt: string }

const STORE = "ai_chats_v2";
const SUGGESTIONS = ["ما الفرق بين الخطط وكم سعر كل خطة؟", "كيف أحصل على شهادة وكيف يتحقق منها غيري؟", "كيف أنشر أداة وأبيعها في المجتمع؟", "كيف أبدأ تعلم الأمن السيبراني من الصفر؟", "اشرح لي هجوم التصيّد وكيف أحمي نفسي منه", "اكتب لي سكربت بايثون يفحص قوة كلمة المرور"];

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

// Safe lightweight Markdown display: headings, bullets, emphasis and fenced code.
function InlineText({ value }: { value: string }) {
  return <>{value.split(/(\*\*.*?\*\*)/g).map((part, i) => part.startsWith("**") && part.endsWith("**")
    ? <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>
    : <span key={i}>{part}</span>)}</>;
}
function Body({ text }: { text: string }) {
  return <div className="space-y-2 text-sm leading-7">
    {text.split(/```/).map((part, i) => {
      if (i % 2) return <CodeBlock key={i} code={part.replace(/^[\w+-]*\n/, "").trimEnd()} />;
      return <div key={i} className="space-y-1">{part.trim().split("\n").map((line, j) => {
        const s = line.trim();
        if (!s) return <div key={j} className="h-1" />;
        if (s.startsWith("### ")) return <h3 key={j} className="pt-2 font-bold text-foreground"><InlineText value={s.slice(4)} /></h3>;
        if (s.startsWith("## ")) return <h2 key={j} className="pt-2 text-base font-bold text-foreground"><InlineText value={s.slice(3)} /></h2>;
        if (s.startsWith("# ")) return <h2 key={j} className="pt-2 text-lg font-bold text-foreground"><InlineText value={s.slice(2)} /></h2>;
        if (/^[-*] /.test(s)) return <div key={j} className="flex gap-2"><span className="text-primary">•</span><span><InlineText value={s.slice(2)} /></span></div>;
        if (/^\d+\. /.test(s)) return <div key={j}><InlineText value={s} /></div>;
        if (/^\|?\s*:?-{3,}/.test(s) && s.includes("|")) return null;
        if (s.startsWith("|") && s.endsWith("|")) {
          const cells = s.slice(1, -1).split("|").map((c) => c.trim());
          return <div key={j} className="overflow-x-auto rounded-md border border-border"><div className="flex min-w-max divide-x divide-border text-xs">{cells.map((c, k) => <span key={k} className="px-2 py-1 text-right"><InlineText value={c} /></span>)}</div></div>;
        }
        return <p key={j} className="whitespace-pre-wrap break-words"><InlineText value={s} /></p>;
      })}</div>;
    })}
  </div>;
}

export default function AiBotPage() {
  const [chats, setChats] = useState<Chat[]>(() => { const l = load(); return l.length ? l : [fresh()]; });
  const [cur, setCur] = useState(() => { try { return localStorage.getItem("ai_current") || ""; } catch { return ""; } });
  const [input, setInput] = useState("");
  const [attachment, setAttachment] = useState<AiAttachment | null>(null);
  const [uploads, setUploads] = useState<SavedUpload[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<{ enabled: boolean; provider: string | null } | null>(null);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const chat = chats.find((c) => c.id === cur) ?? chats[0];

  useEffect(() => { api<{ enabled: boolean; provider: string | null }>("GET", "/api/ai/status").then(setStatus).catch(() => {}); api<{ uploads: SavedUpload[] }>("GET", "/api/ai/uploads").then((r) => setUploads(r.uploads)).catch(() => {}); }, []);
  useEffect(() => { save(chats); try { localStorage.setItem("ai_current", chat.id); } catch { /* ignore */ } }, [chats, chat.id]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [chat.messages.length, busy]);

  const patch = useCallback((id: string, fn: (c: Chat) => Chat) => setChats((all) => all.map((c) => (c.id === id ? fn(c) : c))), []);
  const newChat = () => { const c = fresh(); setChats((a) => [c, ...a]); setCur(c.id); setMenu(false); };
  const remove = (id: string) => setChats((a) => { const n = a.filter((c) => c.id !== id); return n.length ? n : [fresh()]; });

  const pickAttachment = async (file?: File) => {
    if (!file || busy) return;
    const image = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    const pdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const sourceFile = ["js","jsx","ts","tsx","py","html","css","sql","xml","yaml","yml"].includes(ext);
    const textFile = ["txt","md","markdown","json","csv","js","jsx","ts","tsx","py","html","css","sql","xml","yaml","yml","log"].includes(ext);
    if (!image && !pdf && !textFile) { alert("الأنواع المدعومة: PNG/JPG/WebP وPDF وملفات النصوص والكود مثل TXT وMD وJSON وCSV وJS وPY."); return; }
    const max = image || pdf ? 600_000 : sourceFile ? 500_000 : 250_000;
    if (file.size > max) { alert("الحجم الأقصى لهذا النوع " + Math.round(max / 1024) + " ك.ب."); return; }
    setUploading(true);
    try {
      const data = await fileToBase64(file);
      const kind = image ? "image" : sourceFile ? "tool" : "file";
      const result = await api<{ upload: SavedUpload }>("POST", "/api/ai/uploads", { name: file.name, mime: image ? file.type : pdf ? "application/pdf" : (file.type || "text/plain"), data, kind });
      setUploads((all) => [result.upload, ...all.filter((x) => x.id !== result.upload.id)]);
      setAttachment({ id: result.upload.id, name: result.upload.name, mime: result.upload.mime, image, kind });
    } catch (e) { alert(e instanceof ApiError && e.code === "file_limit" ? "وصلت إلى حد الملفات المحفوظة في باقتك. احذف ملفاً قديماً ثم حاول مجدداً." : "تعذر حفظ الملف في حسابك."); }
    finally { setUploading(false); }
  };

  const deleteUpload = async (id: number) => {
    try {
      await api("DELETE", "/api/ai/uploads/" + id);
      setUploads((all) => all.filter((x) => x.id !== id));
      setAttachment((current) => current?.id === id ? null : current);
    } catch { alert("تعذر حذف الملف. حاول مرة أخرى."); }
  };

  const send = async (text: string) => {
    const q = text.trim(); const file = attachment;
    if ((!q && !file) || busy || uploading) return;
    const id = chat.id;
    const history = chat.messages.filter((m) => !m.error).map((m) => ({ role: m.role, content: m.content }));
    const shownQuestion = q + (file ? (q ? "\n" : "") + "📎 " + file.name : "");
    patch(id, (c) => ({ ...c, name: c.messages.length ? c.name : (q || file?.name || "محادثة جديدة").slice(0, 40), updatedAt: Date.now(), messages: [...c.messages, { id: Date.now(), role: "user", content: shownQuestion }] }));
    setInput(""); setAttachment(null); setBusy(true);
    try {
      const r = await api<{ answer: string }>("POST", "/api/ai/ask", { question: q, history, attachmentId: file?.id });
      patch(id, (c) => ({ ...c, messages: [...c.messages, { id: Date.now() + 1, role: "assistant", content: r.answer }] }));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      const msg = code === "rate_limited" ? "وصلت للحد الأقصى من الأسئلة هذه الساعة. حاول لاحقاً." : code === "image_provider_unavailable" ? "تحليل الصور وملفات PDF يحتاج مزوّداً يدعم قراءة المرفقات. تحقّق من إعداد المساعد وحاول مجدداً." : code === "unsupported_attachment" ? "نوع الملف غير مدعوم. استخدم صورة أو PDF أو ملفاً نصياً/برمجياً." : code === "attachment_too_large" ? "حجم الملف أكبر من الحد المسموح." : "تعذر الوصول للمساعد الآن. حاول مرة أخرى بعد قليل.";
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
        <div className="mt-4 border-t border-border pt-3">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold"><span>ملفاتي المحفوظة</span><span className="text-muted-foreground">{uploads.length}</span></div>
          <div className="max-h-36 space-y-1 overflow-y-auto">
            {uploads.length === 0 && <p className="py-2 text-xs text-muted-foreground">لا توجد ملفات محفوظة.</p>}
            {uploads.map((u) => <div key={u.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-muted">
              {u.kind === "image" ? <ImageIcon className="h-3.5 w-3.5 text-primary" /> : <Paperclip className="h-3.5 w-3.5 text-primary" />}
              <button type="button" onClick={() => setAttachment({ id: u.id, name: u.name, mime: u.mime, image: u.kind === "image", kind: u.kind })} className="min-w-0 flex-1 truncate text-right hover:text-primary">{u.name}</button>
              <button type="button" aria-label={"حذف " + u.name} onClick={() => void deleteUpload(u.id)} className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>)}
          </div>
        </div>
        <button onClick={() => setMenu(false)} className="mt-3 rounded-lg border border-border py-2 text-sm md:hidden">إغلاق</button>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card">
        <header className="relative flex items-center justify-between gap-3 overflow-hidden border-b border-border bg-gradient-to-l from-primary/10 via-card to-card px-4 py-4 md:px-6">
          <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex min-w-0 items-center gap-3">
            <button aria-label="المحادثات" onClick={() => setMenu(true)} className="grid min-h-[44px] min-w-[44px] place-items-center rounded-xl border border-border bg-background/70 p-2 md:hidden"><Menu className="h-5 w-5" /></button>
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20"><Bot className="h-6 w-6" /></div>
            <div className="min-w-0"><h1 className="text-lg font-bold leading-tight whitespace-nowrap">المساعد الذكي</h1><p className="mt-0.5 truncate text-xs text-muted-foreground">رفيقك في SaTool والبرمجة والأمن السيبراني</p></div>
          </div>
          {status && <span className={`relative hidden shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 sm:inline-flex text-xs font-medium ${status.enabled ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-500" : "border-amber-500/20 bg-amber-500/10 text-amber-500"}`}><span className={`h-1.5 w-1.5 rounded-full ${status.enabled ? "bg-emerald-500" : "bg-amber-500"}`} />{status.enabled ? "متصل" : "معلومات الموقع"}</span>}
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {chat.messages.length === 0 && (
            <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center py-8 text-center">
              <div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl border border-primary/20 bg-primary/10 text-primary shadow-inner"><WandSparkles className="h-8 w-8" /></div>
              <h2 className="text-xl font-bold">هلا! وش ودك نكتشف اليوم؟</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">اسألني عن SaTool، أو خلّنا نتعلم برمجة وأمن سيبراني، أو حتى نسولف. أقدر أتابع سياق حديثك وأكمل معك.</p>
              <div className="mt-7 grid w-full gap-2 sm:grid-cols-2">{SUGGESTIONS.slice(0, 4).map((s) => <button key={s} onClick={() => send(s)} className="group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border bg-background/60 px-4 py-3 text-right text-sm transition hover:border-primary/40 hover:bg-primary/5"><span>{s}</span><Sparkles className="h-4 w-4 shrink-0 text-primary/70 transition group-hover:scale-110" /></button>)}</div>
              {status && !status.enabled && <p className="mt-5 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-500">المساعد العام غير متصل حالياً؛ أستطيع الإجابة عن معلومات المنصة فقط.</p>}
            </div>
          )}
          {chat.messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === "user" ? "justify-start" : "justify-end"}`}>
              <div className={`flex min-w-0 max-w-[94%] items-end gap-2 sm:max-w-[84%] md:max-w-[78%] ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <div aria-hidden="true" className={`hidden h-8 w-8 shrink-0 place-items-center rounded-xl sm:grid ${m.role === "user" ? "bg-primary text-primary-foreground" : "border border-primary/20 bg-primary/10 text-primary"}`}>{m.role === "user" ? <UserRound className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
                <div dir="auto" className={`min-w-0 max-w-full break-words rounded-2xl px-4 py-3 text-[15px] shadow-sm [overflow-wrap:anywhere] ${m.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : m.error ? "rounded-bl-md bg-destructive/10 text-destructive" : "rounded-bl-md border border-border bg-background"}`}><Body text={m.content} /></div>
              </div>
            </div>
          ))}
          {uploading && <div className="flex justify-end"><div className="flex items-center gap-2 rounded-2xl border border-border bg-background px-4 py-3 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin text-primary" />يحفظ المرفق...</div></div>}
          {busy && <div className="flex justify-end"><div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-background px-4 py-3 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin text-primary" />يفكر ويكتب لك...</div></div>}
          <div ref={end} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="border-t border-border bg-card/90 p-3 md:p-4">
          <input ref={fileInput} type="file" hidden accept="image/png,image/jpeg,image/webp,application/pdf,.pdf,.txt,.md,.markdown,.json,.csv,.js,.jsx,.ts,.tsx,.py,.html,.css,.sql,.xml,.yaml,.yml,.log" onChange={(e) => { void pickAttachment(e.target.files?.[0]); e.target.value = ""; }} />
          {attachment && <div className="mx-auto mb-2 flex max-w-4xl items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs"><span className="text-primary">{attachment.image ? <ImageIcon className="h-4 w-4"/> : <Paperclip className="h-4 w-4"/>}</span><span className="min-w-0 flex-1 truncate">{attachment.name}</span><button type="button" aria-label="إزالة المرفق" onClick={() => setAttachment(null)} className="rounded-lg p-1 hover:bg-secondary"><X className="h-4 w-4"/></button></div>}
          <div className="mx-auto flex max-w-4xl items-end gap-2 rounded-2xl border border-border bg-background p-2 shadow-sm transition focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10">
            <button type="button" aria-label="إرفاق صورة أو ملف" title="إرفاق صورة أو ملف" disabled={busy || uploading} onClick={() => fileInput.current?.click()} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground hover:bg-secondary disabled:opacity-40"><Paperclip className="h-4 w-4"/></button>
            <textarea dir="auto" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }} rows={1} maxLength={2000} placeholder="اكتب رسالتك هنا..." className="max-h-36 min-h-11 min-w-0 flex-1 resize-y bg-transparent px-3 py-3 text-sm outline-none placeholder:text-muted-foreground" />
            <button aria-label="إرسال الرسالة" disabled={busy || uploading || (!input.trim() && !attachment)} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm transition hover:brightness-110 disabled:opacity-40"><Send className="h-4 w-4" /></button>
          </div>
          <p className="mx-auto mt-2 max-w-4xl text-center text-[10px] text-muted-foreground">صور PNG/JPG/WebP وملفات PDF حتى 600 ك.ب، وملفات نصية حتى 250 ك.ب، وملفات برمجية حتى 500 ك.ب. تحفظ الملفات في حسابك ويمكنك حذفها من القائمة. Enter للإرسال · Shift+Enter لسطر جديد</p>
        </form>
      </section>
    </div>
  );
}
