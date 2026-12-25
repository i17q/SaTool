import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useLocation } from "wouter";
import {
  Send, Image as ImageIcon, Paperclip, Code2, Smile, Pin, PinOff, Reply, Pencil, Trash2, Search, X, Plus, Users, MessageSquare,
  Flag, Headphones, BookOpen, Shield, Laptop, Layers, Lightbulb, Crown, Star, GraduationCap, Link2, FileText, BarChart3, Info, Hash,
} from "lucide-react";
import { logActivity } from "@/lib/activity";
import { useAuth } from "@/lib/auth";
import { api, errorMessage } from "@/lib/api";
import { Avatar, AttachmentView, RichText, roleBadge, timeOf, dayKey, dayLabel, fileToBase64, type ChatMessage } from "@/components/chat/parts";

const CHANNELS = [
  { id: "general", name: "الدردشة العامة", description: "نقاشات عامة مع المجتمع", Icon: Users },
  { id: "support", name: "الدعم والمساعدة", description: "اسأل واحصل على مساعدة من الأعضاء", Icon: Headphones },
  { id: "lessons", name: "مناقشة الدروس", description: "ناقش الدورات والدروس", Icon: BookOpen },
  { id: "security", name: "الأمن السيبراني", description: "نقاشات الأمن السيبراني", Icon: Shield },
  { id: "programming", name: "البرمجة", description: "أسئلة ونقاشات البرمجة", Icon: Laptop },
  { id: "projects", name: "المشاريع", description: "شارك مشاريعك واحصل على آراء", Icon: Layers },
  { id: "ideas", name: "أفكار واقتراحات", description: "اقترح تطويرات للمنصة", Icon: Lightbulb },
];
const EMOJIS = ["😀", "😂", "❤️", "👍", "😮", "😢", "🎉", "🔥", "⭐", "💯"];
const MAX_IMG = 600 * 1024, MAX_FILE = 500 * 1024;

interface Person { id: number; name: string; username?: string; role: string }
interface DmItem { channel: string; user: Person; online: boolean; unread: number; last: { content: string; at: string; mine: boolean } | null }
interface Online { count: number; users: Person[]; onlineIds?: number[]; roles: Record<"admin" | "moderator" | "trainer", { id: number; name: string; online: boolean }[]>; members: { total: number; online: number } }
interface Stats { messages: number; members: number; online: number; activeDays: number }
type Active = { kind: "channel"; id: string } | { kind: "dm"; channel: string; user: Person };
type Tab = "all" | "image" | "link" | "file";

const panel = "rounded-2xl border border-border bg-card/80 backdrop-blur";
const LINK_RE = /(?:https?:\/\/|www\.)\S+|(?:^|\s)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.(?:com|net|org|ae|io|dev|app|edu|gov|me|co|uk|us|info|site|tech)(?:\/\S*)?/i;

export default function ChatPage() {
  const { user } = useAuth();
  const [location] = useLocation();
  const [active, setActive] = useState<Active>({ kind: "channel", id: "general" });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pinned, setPinned] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [pending, setPending] = useState<{ name: string; mime: string; data: string; image: boolean } | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [reactFor, setReactFor] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [sending, setSending] = useState(false);
  const [offline, setOffline] = useState(false);
  const [online, setOnline] = useState<Online>({ count: 0, users: [], roles: { admin: [], moderator: [], trainer: [] }, members: { total: 0, online: 0 } });
  const [stats, setStats] = useState<Stats | null>(null);
  const [dms, setDms] = useState<DmItem[]>([]);
  const [picker, setPicker] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const rules = useMemo(() => { try { return String(JSON.parse(localStorage.getItem("site_settings") || "{}").chatRules || "").trim(); } catch { return ""; } }, []);
  const [directory, setDirectory] = useState<Person[]>([]);
  const [pickQ, setPickQ] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const imgInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const channel = active.kind === "channel" ? active.id : active.channel;
  const filtering = tab !== "all" || query.trim() !== "";
  const meta = active.kind === "channel" ? CHANNELS.find((c) => c.id === active.id)! : null;
  const staff = user?.role === "admin" || user?.role === "moderator";
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2500); };

  const load = useCallback(async () => {
    if (!user) { setMessages([]); setPinned([]); return; }
    const p = new URLSearchParams();
    if (tab !== "all") p.set("type", tab);
    if (query.trim()) p.set("q", query.trim());
    try {
      const r = await api<{ messages: ChatMessage[]; pinned: ChatMessage[] }>("GET", `/api/chat/${encodeURIComponent(channel)}${p.toString() ? `?${p}` : ""}`);
      setMessages(r.messages); setPinned(r.pinned); setOffline(false);
    } catch { setOffline(true); }
  }, [user, channel, tab, query]);

  const loadSide = useCallback(async () => {
    if (!user) return;
    try { setOnline(await api("GET", "/api/chat/online")); } catch { /* keep the last numbers */ }
    try { setStats(await api("GET", "/api/chat/stats")); } catch { /* ignore */ }
  }, [user]);

  const loadDms = useCallback(async () => {
    if (!user) return;
    try { setDms((await api<{ items: DmItem[] }>("GET", "/api/chat/dms")).items); } catch { /* ignore */ }
  }, [user]);

  // messages: poll, and catch up as soon as the tab or connection comes back
  useEffect(() => {
    setMessages([]); setPinned([]);
    const t = setTimeout(load, query ? 300 : 0);
    const iv = setInterval(load, 3000);
    const wake = () => { if (document.visibilityState === "visible") { load(); loadSide(); loadDms(); } };
    document.addEventListener("visibilitychange", wake); window.addEventListener("focus", wake); window.addEventListener("online", wake);
    return () => { clearTimeout(t); clearInterval(iv); document.removeEventListener("visibilitychange", wake); window.removeEventListener("focus", wake); window.removeEventListener("online", wake); };
  }, [load, loadSide, loadDms, query]);

  useEffect(() => { loadSide(); loadDms(); const a = setInterval(loadSide, 20000), b = setInterval(loadDms, 5000); return () => { clearInterval(a); clearInterval(b); }; }, [loadSide, loadDms]);

  // open a private chat from a link like /chat?dm=12
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("dm"));
    if (user && id) openDm(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, location]);

  const lastId = messages.length ? messages[messages.length - 1].id : 0;
  useEffect(() => { if (!filtering) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [lastId, channel, filtering]);

  // anything we are looking at in a private chat counts as read
  useEffect(() => {
    if (active.kind !== "dm" || !lastId) return;
    api("POST", `/api/chat/read/${encodeURIComponent(active.channel)}`, {}).then(loadDms).catch(() => {});
  }, [active, lastId, loadDms]);

  const select = (a: Active) => { setActive(a); setTab("all"); setQuery(""); setReplyTo(null); setEditing(null); setPending(null); setReactFor(null); };

  async function openDm(id: number) {
    try {
      const r = await api<{ channel: string; user: Person }>("GET", `/api/chat/dm-with/${id}`);
      select({ kind: "dm", channel: r.channel, user: r.user }); setPicker(false);
    } catch (e) { flash(errorMessage(e)); }
  }

  const openPicker = async () => {
    setPicker(true);
    if (directory.length) return;
    try {
      const r = await api<{ users: { id: number; username: string; displayName?: string; display_name?: string; role: string }[] }>("GET", "/api/users");
      setDirectory(r.users.filter((u) => u.id !== user?.id).map((u) => ({ id: u.id, username: u.username, name: u.displayName || u.display_name || u.username, role: u.role })));
    } catch (e) { flash(errorMessage(e)); }
  };

  const pickFile = async (f: File | undefined, image: boolean) => {
    if (!f) return;
    const isImg = ["image/png", "image/jpeg", "image/gif", "image/webp"].includes(f.type);
    if (image && !isImg) return flash("اختر صورة بصيغة PNG أو JPG أو GIF أو WebP");
    if ((isImg ? f.size > MAX_IMG : f.size > MAX_FILE)) return flash(`الحجم الأقصى ${isImg ? "600" : "500"} ك.ب`);
    try { setPending({ name: f.name, mime: isImg ? f.type : "application/octet-stream", data: await fileToBase64(f), image: isImg }); }
    catch { flash("تعذر قراءة الملف"); }
  };

  const send = async () => {
    if (!user) return;
    const text = input.trim();
    if (text && LINK_RE.test(text)) return flash("إرسال الروابط غير مسموح في الدردشة.");
    if ((!text && !pending) || sending) return;
    setSending(true);
    try {
      if (editing) {
        await api("PATCH", `/api/chat/messages/${editing.id}`, { content: text });
        setEditing(null); flash("تم تعديل الرسالة");
      } else {
        await api("POST", `/api/chat/${encodeURIComponent(channel)}`, { content: text, replyTo: replyTo?.id, attachment: pending ? { name: pending.name, mime: pending.mime, data: pending.data } : undefined });
        setReplyTo(null); setPending(null);
        logActivity(user.id, "other", "أرسلت رسالة في الدردشة");
      }
      setInput(""); setTab("all"); setQuery("");
      await load(); loadDms();
    } catch (e) { flash(errorMessage(e)); }
    finally { setSending(false); }
  };

  const act = async (fn: () => Promise<unknown>, okMsg?: string) => {
    try { await fn(); if (okMsg) flash(okMsg); await load(); } catch (e) { flash(errorMessage(e)); }
  };
  const remove = (m: ChatMessage) => { if (confirm("حذف هذه الرسالة؟")) act(() => api("DELETE", `/api/chat/messages/${m.id}`), "تم حذف الرسالة"); };
  const react = (m: ChatMessage, emoji: string) => { setReactFor(null); act(() => api("POST", `/api/chat/messages/${m.id}/react`, { emoji })); };
  const pin = (m: ChatMessage) => act(() => api("POST", `/api/chat/messages/${m.id}/pin`, {}), m.pinned ? "أُلغي التثبيت" : "تم تثبيت الرسالة");
  const report = (m: ChatMessage) => {
    const reason = prompt("سبب البلاغ (اختياري)");
    if (reason === null) return;
    act(() => api("POST", `/api/chat/messages/${m.id}/report`, { reason }), "وصل بلاغك للإدارة");
  };
  const canPin = active.kind === "dm" || staff;

  const onlineIds = useMemo(() => new Set(online.onlineIds ?? online.users.map((u) => u.id)), [online]);
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const unreadTotal = dms.reduce((n, d) => n + d.unread, 0);

  // ---------- pieces ----------
  const renderRow = (m: ChatMessage, prev?: ChatMessage) => {
    const mine = m.userId === user?.id;
    const badge = roleBadge(m.userRole);
    const rep = m.replyTo ? byId.get(m.replyTo) : undefined;
    const newDay = !prev || dayKey(prev.timestamp) !== dayKey(m.timestamp);
    const canDelete = mine || (staff && active.kind !== "dm");
    return (
      <>
        {newDay && !filtering && (
          <div className="my-3 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /><span className="rounded-full border border-border bg-secondary/40 px-3 py-0.5">{dayLabel(m.timestamp)}</span><span className="h-px flex-1 bg-border" />
          </div>
        )}
        <div className="group flex items-start gap-3">
          <Avatar id={m.userId} name={m.userName} size={38} />
          <div className="min-w-0 max-w-[88%] md:max-w-[75%]">
            <div className={`relative rounded-2xl rounded-tr-sm border px-3 py-2 ${mine ? "border-primary/40 bg-primary/15" : "border-border bg-secondary/30"} ${m.pinned ? "ring-1 ring-primary/40" : ""}`}>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold">{m.userName}</span>
                {badge && <span className={`rounded px-1.5 text-[11px] ${badge.cls}`}>{badge.text}</span>}
                <span className="text-[11px] text-muted-foreground" dir="ltr">{timeOf(m.timestamp)}</span>
                {m.edited && <span className="text-[11px] text-muted-foreground">(معدّلة)</span>}
                {m.pinned && <Pin className="h-3 w-3 text-primary" aria-label="مثبتة" />}
              </div>
              {m.replyTo && (
                <div className="mb-1 rounded-lg border-s-2 border-primary/60 bg-background/40 px-2 py-1 text-xs text-muted-foreground">
                  {rep ? <><b>{rep.userName}</b>: {(rep.content || (rep.kind === "image" ? "صورة" : "ملف")).slice(0, 70)}</> : "رسالة سابقة"}
                </div>
              )}
              {m.attachment && <div className="mb-1"><AttachmentView a={m.attachment} /></div>}
              {m.content && <div className="text-sm leading-relaxed"><RichText text={m.content} /></div>}
              {Object.keys(m.reactions).length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {Object.entries(m.reactions).map(([e, ids]) => (
                    <button key={e} onClick={() => react(m, e)} className={`rounded-full border px-2 py-0.5 text-xs ${ids.includes(user?.id ?? -1) ? "border-primary/60 bg-primary/20" : "border-border bg-background/40"}`}>{e} {ids.length}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1 text-muted-foreground md:opacity-0 md:transition md:group-hover:opacity-100 md:focus-within:opacity-100">
              <button aria-label="رد" title="رد" onClick={() => { setReplyTo(m); setEditing(null); }} className="rounded p-1.5 hover:bg-secondary hover:text-foreground"><Reply className="h-4 w-4" /></button>
              <div className="relative">
                <button aria-label="تفاعل" title="تفاعل" onClick={() => setReactFor(reactFor === m.id ? null : m.id)} className="rounded p-1.5 hover:bg-secondary hover:text-foreground"><Smile className="h-4 w-4" /></button>
                {reactFor === m.id && (
                  <div className="absolute start-0 top-full z-20 mt-1 grid grid-cols-5 gap-1 rounded-xl border border-border bg-card p-2 shadow-xl">
                    {EMOJIS.map((e) => <button key={e} onClick={() => react(m, e)} className="rounded p-1 text-lg hover:bg-secondary">{e}</button>)}
                  </div>
                )}
              </div>
              {canPin && <button aria-label={m.pinned ? "إلغاء التثبيت" : "تثبيت"} title={m.pinned ? "إلغاء التثبيت" : "تثبيت"} onClick={() => pin(m)} className="rounded p-1.5 hover:bg-secondary hover:text-foreground">{m.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}</button>}
              {mine && (!m.kind || m.kind === "text") && <button aria-label="تعديل" title="تعديل" onClick={() => { setEditing(m); setReplyTo(null); setInput(m.content); }} className="rounded p-1.5 hover:bg-secondary hover:text-foreground"><Pencil className="h-4 w-4" /></button>}
              {!mine && user && <button aria-label="إبلاغ" title="إبلاغ" onClick={() => report(m)} className="rounded p-1.5 hover:bg-secondary hover:text-amber-400"><Flag className="h-4 w-4" /></button>}
              {canDelete && <button aria-label="حذف" title="حذف" onClick={() => remove(m)} className="rounded p-1.5 hover:bg-secondary hover:text-red-400"><Trash2 className="h-4 w-4" /></button>}
            </div>
          </div>
        </div>
      </>
    );
  };

  const tabs: { id: Tab; label: string; Icon: typeof Hash }[] = [
    { id: "all", label: "الكل", Icon: MessageSquare }, { id: "image", label: "الوسائط", Icon: ImageIcon },
    { id: "link", label: "الروابط", Icon: Link2 }, { id: "file", label: "الملفات", Icon: FileText },
  ];

  const empty = filtering ? "لا توجد نتائج مطابقة" : active.kind === "dm" ? "ابدأ المحادثة بإرسال أول رسالة" : "لا توجد رسائل بعد، كن أول من يكتب";

  return (
    <div className="container mx-auto px-3 py-4 md:px-4 md:py-6">
      <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)_17rem]">
        {/* people, roles and numbers (right side) */}
        <aside className="order-3 min-w-0 space-y-4 lg:order-1">
          <section className={`${panel} p-4`}>
            <h2 className="mb-3 flex items-center gap-2 font-bold"><span className="h-2 w-2 rounded-full bg-green-500" />الأشخاص ({online.count} متصل)</h2>
            {!user ? <p className="text-xs text-muted-foreground">سجّل الدخول لرؤية المتصلين</p>
              : online.users.length === 0 ? <p className="text-xs text-muted-foreground">لا أحد متصل حالياً</p>
              : (
                <ul className="space-y-1">
                  {online.users.map((u) => (
                    <li key={u.id}>
                      <button disabled={u.id === user.id} onClick={() => openDm(u.id)} title={u.id === user.id ? undefined : "محادثة خاصة"} className="flex w-full items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-secondary/50 disabled:hover:bg-transparent">
                        <Avatar id={u.id} name={u.name} size={30} online />
                        <span className="flex-1 truncate text-start">{u.name}{u.id === user.id && " (أنت)"}</span>
                        <span className="text-[11px] text-green-400">متصل</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            {online.count > online.users.length && <p className="mt-2 text-xs text-muted-foreground">+{online.count - online.users.length} متصلين آخرين</p>}

            <div className="my-4 border-t border-border" />
            <h2 className="mb-3 flex items-center gap-2 font-bold"><Shield className="h-4 w-4 text-primary" />الأدوار</h2>
            <div className="space-y-3">
              {([["admin", "الإدارة", "text-red-400", Crown], ["moderator", "المشرفون", "text-amber-400", Star], ["trainer", "المدربون", "text-sky-400", GraduationCap]] as const).map(([key, label, color, Icon]) => (
                <div key={key}>
                  <div className={`mb-1 flex items-center gap-1.5 text-xs font-bold ${color}`}><Icon className="h-3.5 w-3.5" />{label} ({online.roles[key].length})</div>
                  {online.roles[key].length === 0 ? <p className="text-xs text-muted-foreground">لا يوجد</p> : (
                    <ul className="space-y-0.5">
                      {online.roles[key].map((m) => (
                        <li key={m.id}><button disabled={m.id === user?.id} onClick={() => openDm(m.id)} className="flex w-full items-center gap-2 rounded px-1 py-1 text-sm hover:bg-secondary/50 disabled:hover:bg-transparent">
                          <span className={`h-2 w-2 rounded-full ${onlineIds.has(m.id) ? "bg-green-500" : "bg-muted-foreground/40"}`} /><span className="truncate">{m.name}</span>
                        </button></li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-primary"><Users className="h-3.5 w-3.5" />الأعضاء ({online.members.total})</div>
                <p className="mt-1 text-xs text-muted-foreground">{online.members.online} متصل الآن</p>
              </div>
            </div>
          </section>

          <section className={`${panel} p-4`}>
            <h2 className="mb-3 flex items-center gap-2 font-bold"><BarChart3 className="h-4 w-4 text-primary" />إحصائيات الدردشة</h2>
            <div className="grid grid-cols-2 gap-2 text-center">
              {[["رسالة", stats?.messages], ["عضو", stats?.members], ["متصل الآن", stats?.online], ["يوم نشط", stats?.activeDays]].map(([label, n]) => (
                <div key={String(label)} className="rounded-xl border border-border bg-secondary/30 px-2 py-3">
                  <div className="text-xl font-bold tabular-nums">{n === undefined ? "–" : Number(n).toLocaleString("en")}</div>
                  <div className="text-xs text-muted-foreground">{label}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">أرقام القنوات العامة فقط، والمحادثات الخاصة غير محسوبة.</p>
          </section>
        </aside>

        {/* the conversation */}
        <main className={`${panel} order-2 min-w-0 flex h-[calc(100dvh-13rem)] min-h-[460px] flex-col overflow-hidden lg:h-[78vh]`}>
          {offline && <div role="alert" className="border-b border-red-500/30 bg-red-500/15 px-4 py-2 text-xs text-red-400">لا يوجد اتصال بالسيرفر حالياً، قد لا تصلك الرسائل الجديدة. نعيد المحاولة تلقائياً.</div>}

          <header className="flex items-center gap-3 border-b border-border bg-secondary/20 px-4 py-3">
            {active.kind === "dm"
              ? <Avatar id={active.user.id} name={active.user.name} size={42} online={onlineIds.has(active.user.id)} />
              : <span className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-primary/20 text-primary">{meta && <meta.Icon className="h-5 w-5" />}</span>}
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-bold">{active.kind === "dm" ? active.user.name : meta?.name}</h1>
              <p className="truncate text-xs text-muted-foreground">{active.kind === "dm" ? (onlineIds.has(active.user.id) ? "متصل الآن" : "غير متصل") + " • محادثة خاصة" : meta?.description}</p>
            </div>
            <button onClick={() => setRulesOpen((v) => !v)} aria-expanded={rulesOpen} aria-label="قوانين الدردشة" title="قوانين الدردشة" className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"><Info className="h-5 w-5" /></button>
          </header>

          {rulesOpen && (
            <div className="border-b border-border bg-secondary/20 px-4 py-3 text-sm">
              <b className="mb-1 block">قوانين الدردشة</b>
              {rules ? <p className="whitespace-pre-line text-muted-foreground">{rules}</p> : null}
              <p className="mt-1 text-xs text-muted-foreground">القنوات العامة يراها الجميع، والمحادثات الخاصة يراها طرفاها فقط.</p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
            {tabs.map(({ id, label, Icon }) => (
              <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition ${tab === id ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}><Icon className="h-3.5 w-3.5" />{label}</button>
            ))}
            <div className="relative ms-auto min-w-[10rem] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} maxLength={80} placeholder="بحث في الدردشة..." aria-label="بحث في الدردشة" className="w-full rounded-full border border-border bg-background py-1.5 pe-3 ps-9 text-sm outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>

          {pinned.length > 0 && (
            <div className="flex items-center gap-3 border-b border-border bg-primary/10 px-4 py-2 text-sm">
              <Pin className="h-4 w-4 shrink-0 text-primary" />
              <span className="shrink-0 font-bold text-primary">رسالة مثبتة</span>
              <span className="min-w-0 flex-1 truncate">{pinned[0].content || (pinned[0].kind === "image" ? "صورة" : "ملف")}</span>
              {pinned.length > 1 && <span className="shrink-0 text-xs text-muted-foreground">+{pinned.length - 1}</span>}
              {canPin && <button aria-label="إلغاء التثبيت" onClick={() => pin(pinned[0])} className="shrink-0 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>}
            </div>
          )}

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {!user ? <p className="py-10 text-center text-sm text-muted-foreground">سجّل الدخول للمشاركة في الدردشة</p>
              : messages.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{empty}</p>
              : messages.map((m, i) => <div key={m.id}>{renderRow(m, messages[i - 1])}</div>)}
            <div ref={endRef} />
          </div>

          {(replyTo || editing || pending) && (
            <div className="flex items-center justify-between gap-3 border-t border-border bg-secondary/20 px-4 py-2 text-sm">
              <span className="min-w-0 truncate">
                {editing ? "تعديل الرسالة" : replyTo ? <>رداً على <b>{replyTo.userName}</b>: {(replyTo.content || "مرفق").slice(0, 60)}</> : <>مرفق جاهز: <b dir="auto">{pending?.name}</b></>}
              </span>
              <button aria-label="إلغاء" onClick={() => { setReplyTo(null); if (editing) { setEditing(null); setInput(""); } setPending(null); }} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          )}

          <div className="relative flex items-center gap-2 border-t border-border p-3">
            <input ref={imgInput} type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={(e) => { pickFile(e.target.files?.[0], true); e.target.value = ""; }} />
            <input ref={fileInput} type="file" hidden onChange={(e) => { pickFile(e.target.files?.[0], false); e.target.value = ""; }} />
            <button aria-label="إرسال صورة" title="صورة" disabled={!user || !!editing} onClick={() => imgInput.current?.click()} className="hidden rounded-xl border border-border p-2.5 hover:bg-secondary disabled:opacity-40 sm:block"><ImageIcon className="h-5 w-5" /></button>
            <button aria-label="إرفاق ملف" title="ملف" disabled={!user || !!editing} onClick={() => fileInput.current?.click()} className="rounded-xl border border-border p-2.5 hover:bg-secondary disabled:opacity-40"><Paperclip className="h-5 w-5" /></button>
            <button aria-label="إدراج كود" title="كود" disabled={!user} onClick={() => setInput((v) => `${v}${v && !v.endsWith("\n") ? "\n" : ""}\`\`\`\n\n\`\`\``)} className="hidden rounded-xl border border-border p-2.5 hover:bg-secondary disabled:opacity-40 sm:block"><Code2 className="h-5 w-5" /></button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
              maxLength={1000}
              placeholder={user ? "اكتب رسالتك..." : "سجّل الدخول للمشاركة في الدردشة"}
              disabled={!user}
              className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary"
            />
            <div className="relative">
              <button aria-label="الرموز التعبيرية" onClick={() => setEmojiOpen((v) => !v)} disabled={!user} className="rounded-xl border border-border p-2.5 hover:bg-secondary disabled:opacity-40"><Smile className="h-5 w-5" /></button>
              {emojiOpen && (
                <div className="absolute bottom-full end-0 z-20 mb-2 grid grid-cols-5 gap-1 rounded-xl border border-border bg-card p-2 shadow-xl">
                  {EMOJIS.map((e) => <button key={e} onClick={() => { setInput((v) => v + e); setEmojiOpen(false); }} className="rounded p-1 text-xl hover:bg-secondary">{e}</button>)}
                </div>
              )}
            </div>
            <button aria-label="إرسال" onClick={send} disabled={!user || sending || (!input.trim() && !pending)} className="rounded-xl bg-primary p-2.5 text-primary-foreground hover:bg-primary/90 disabled:opacity-50"><Send className="h-5 w-5 -scale-x-100" /></button>
          </div>
          <p className="px-3 pb-2 text-center text-[11px] text-muted-foreground">الروابط غير مسموحة. لمناداة المساعد اكتب @SaTool ثم سؤالك، ولتنبيه عضو اكتب @اسم_المستخدم.</p>
        </main>

        {/* channels and private chats (left side) */}
        <aside className="order-1 min-w-0 space-y-4 lg:order-3">
          <section className={`${panel} p-3 md:p-4`}>
            <h2 className="mb-3 hidden items-center gap-2 text-lg font-bold lg:flex"><MessageSquare className="h-5 w-5 text-primary" />الدردشات</h2>
            <div className="flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:pb-0">
              {CHANNELS.map(({ id, name, Icon }) => {
                const on = active.kind === "channel" && active.id === id;
                return (
                  <button key={id} onClick={() => select({ kind: "channel", id })} className={`flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-start transition lg:w-full ${on ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
                    <Icon className="h-4 w-4" /><span>{name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={`${panel} p-3 md:p-4`}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold">المحادثات الخاصة{unreadTotal > 0 && <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">{unreadTotal}</span>}</h2>
              <button aria-label="محادثة جديدة" title="محادثة جديدة" disabled={!user} onClick={openPicker} className="rounded-lg border border-border p-1.5 hover:bg-secondary disabled:opacity-40"><Plus className="h-4 w-4" /></button>
            </div>
            {!user ? <p className="text-xs text-muted-foreground">سجّل الدخول لبدء محادثة خاصة</p>
              : dms.length === 0 && !(active.kind === "dm") ? <p className="text-xs text-muted-foreground">لا توجد محادثات بعد. اضغط + أو اضغط على اسم أي شخص متصل.</p>
              : (
                <ul className="space-y-1">
                  {active.kind === "dm" && !dms.some((d) => d.channel === active.channel) && (
                    <li><div className="flex items-center gap-2 rounded-xl bg-primary/15 px-2 py-2"><Avatar id={active.user.id} name={active.user.name} size={34} online={onlineIds.has(active.user.id)} /><span className="truncate text-sm">{active.user.name}</span></div></li>
                  )}
                  {dms.map((d) => (
                    <li key={d.channel}>
                      <button onClick={() => select({ kind: "dm", channel: d.channel, user: d.user })} className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-start transition ${active.kind === "dm" && active.channel === d.channel ? "bg-primary/15" : "hover:bg-secondary/50"}`}>
                        <Avatar id={d.user.id} name={d.user.name} size={34} online={onlineIds.has(d.user.id)} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{d.user.name}</span>
                          <span className="block truncate text-[11px] text-muted-foreground">{d.last ? `${d.last.mine ? "أنت: " : ""}${d.last.content}` : ""}</span>
                        </span>
                        {d.unread > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">{d.unread}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
          </section>
        </aside>
      </div>

      {picker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setPicker(false)}>
          <div role="dialog" aria-label="محادثة جديدة" className="flex max-h-[70vh] w-full max-w-sm flex-col rounded-2xl border border-border bg-card p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">محادثة خاصة جديدة</h3><button aria-label="إغلاق" onClick={() => setPicker(false)}><X className="h-4 w-4" /></button></div>
            <input autoFocus value={pickQ} onChange={(e) => setPickQ(e.target.value)} placeholder="ابحث بالاسم..." className="mb-3 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary" />
            <ul className="space-y-1 overflow-y-auto">
              {directory.filter((p) => (p.name + (p.username || "")).toLowerCase().includes(pickQ.trim().toLowerCase())).slice(0, 50).map((p) => (
                <li key={p.id}><button onClick={() => openDm(p.id)} className="flex w-full items-center gap-2 rounded-xl px-2 py-2 hover:bg-secondary/50"><Avatar id={p.id} name={p.name} size={32} online={onlineIds.has(p.id)} /><span className="truncate text-sm">{p.name}</span><span className="ms-auto text-xs text-muted-foreground" dir="ltr">@{p.username}</span></button></li>
              ))}
              {directory.length === 0 && <li className="py-4 text-center text-xs text-muted-foreground">جارٍ التحميل...</li>}
            </ul>
          </div>
        </div>
      )}

      {toast && <div role="status" className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-primary/50 bg-gray-900 px-6 py-3 text-sm text-primary shadow-xl">{toast}</div>}
    </div>
  );
}
