import { logActivity } from "@/lib/activity";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";

import { api, errorMessage } from "@/lib/api";
import { Shield } from "lucide-react";
interface Message {
  id: number;
  channelId: string;
  userId: number;
  userName: string;
  userRole: string;
  content: string;
  timestamp: string;
  replyTo?: number;
  reactions: { [emoji: string]: number[] };
  edited: boolean;
}

const channels = [
  { id: "general", name: "الدردشة العامة", description: "نقاشات عامة مع المجتمع", role: "all", icon: "👥" },
  { id: "support", name: "الدعم والمساعدة", description: "اسأل واحصل على مساعدة من الأعضاء", role: "all", icon: "🎧" },
  { id: "lessons", name: "مناقشة الدروس", description: "ناقش الدورات والدروس", role: "all", icon: "📖" },
  { id: "security", name: "الأمن السيبراني", description: "نقاشات الأمن السيبراني", role: "all", icon: "🛡️" },
  { id: "programming", name: "البرمجة", description: "أسئلة ونقاشات البرمجة", role: "all", icon: "💻" },
  { id: "projects", name: "المشاريع", description: "شارك مشاريعك واحصل على آراء", role: "all", icon: "📚" },
  { id: "ideas", name: "أفكار واقتراحات", description: "اقترح تطويرات للمنصة", role: "all", icon: "💡" },
];

export default function ChatPage() {
  const { user, addPoints } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [currentChannel, setCurrentChannel] = useState("general");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editMessage, setEditMessage] = useState<Message | null>(null);
  const [notification, setNotification] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [online, setOnline] = useState<{ count: number; users: { id: number; name: string; role: string }[]; roles: Record<"admin" | "moderator" | "trainer", { id: number; name: string; online: boolean }[]>; members: { total: number; online: number } }>({ count: 0, users: [], roles: { admin: [], moderator: [], trainer: [] }, members: { total: 0, online: 0 } });
  const [sending, setSending] = useState(false);
  const [offline, setOffline] = useState(false);

  const flash = (text: string) => { setNotification(text); setTimeout(() => setNotification(""), 2500); };

  const loadMessages = async () => {
    if (!user) { setMessages([]); return; }
    try {
      const r = await api<{ messages: Message[] }>("GET", `/api/chat/${currentChannel}`);
      setMessages(r.messages);
      setOffline(false);
    } catch { setOffline(true); /* keep the last list and say so, instead of failing silently */ }
  };

  const loadOnline = async () => {
    if (!user) return;
    try { setOnline(await api("GET", "/api/chat/online")); } catch { /* ignore */ }
  };

  useEffect(() => {
    setMessages([]);
    loadMessages();
    const interval = setInterval(loadMessages, 3000);
    // catch up immediately when the tab or window comes back
    const wake = () => { if (document.visibilityState === "visible") { loadMessages(); loadOnline(); } };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", wake); window.removeEventListener("focus", wake); window.removeEventListener("online", wake); };
  }, [currentChannel, user?.id]);

  const lastId = messages.length ? messages[messages.length - 1].id : 0;
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [lastId, currentChannel]);

  useEffect(() => {
    loadOnline();
    const interval = setInterval(loadOnline, 20000);
    return () => clearInterval(interval);
  }, [user?.id]);

  const sendMessage = async () => {
    if (!user) { alert("⚠️ يجب تسجيل الدخول أولاً"); return; }
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      if (editMessage) {
        await api("PATCH", `/api/chat/messages/${editMessage.id}`, { content: text });
        setEditMessage(null);
        flash("✏️ تم تعديل الرسالة");
      } else {
        await api("POST", `/api/chat/${currentChannel}`, { content: text, replyTo: replyTo?.id });
        setReplyTo(null);
        logActivity(user.id, "other", "أرسلت رسالة في الدردشة");
      }
      setInput("");
      await loadMessages();
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (e) {
      flash(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (message: Message) => {
    try {
      await api("DELETE", `/api/chat/messages/${message.id}`);
      flash("🗑️ تم حذف الرسالة");
      await loadMessages();
    } catch (e) { flash(errorMessage(e)); }
  };

  const addReaction = async (messageId: number, emoji: string) => {
    try {
      await api("POST", `/api/chat/messages/${messageId}/react`, { emoji });
      await loadMessages();
    } catch (e) { flash(errorMessage(e)); }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
  };

  const emojis = ["😀", "😂", "❤️", "👍", "😮", "😢", "🎉", "🔥", "⭐", "💯"];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex gap-6 flex-col md:flex-row">
        {/* الشات */}
        <div className="flex-1 min-w-0 order-2 md:order-none bg-card border border-border rounded-xl overflow-hidden flex flex-col h-[calc(100dvh-16rem)] min-h-[380px] md:h-[70vh]">
          {offline && <div role="alert" className="bg-red-500/15 text-red-400 text-xs px-4 py-2 border-b border-red-500/30">لا يوجد اتصال بالسيرفر حالياً، قد لا تصلك الرسائل الجديدة. نعيد المحاولة تلقائياً.</div>}
          <div className="bg-secondary/20 px-4 py-3 border-b border-border">
            <h2 className="font-bold">{channels.find(c => c.id === currentChannel)?.name}</h2>
            <p className="text-xs text-muted-foreground">{channels.find(c => c.id === currentChannel)?.description}</p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map(msg => {
              const replyMsg = msg.replyTo ? messages.find(m => m.id === msg.replyTo) : null;
              return (
                <div key={msg.id} className={`flex flex-col ${msg.userId === user?.id ? "items-end" : "items-start"}`}>
                  {replyMsg && (
                    <div className="text-xs text-muted-foreground mb-1 mr-12">
                      ↳ رداً على {replyMsg.userName}: {replyMsg.content.substring(0, 50)}
                    </div>
                  )}
                  <div className={`max-w-[85%] md:max-w-[70%] ${msg.userId === user?.id ? "bg-primary/20" : "bg-secondary/20"} rounded-2xl p-3`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-sm">{msg.userName}</span>
                      <span className="text-xs text-muted-foreground">{formatTime(msg.timestamp)}</span>
                      {msg.edited && <span className="text-xs text-muted-foreground">(معدل)</span>}
                      {msg.userRole === "admin" && <span className="text-xs bg-red-500/20 text-red-400 px-1 rounded">الإدارة</span>}
                      {msg.userRole === "moderator" && <span className="text-xs bg-amber-500/20 text-amber-400 px-1 rounded">مشرف</span>}
                      {msg.userRole === "trainer" && <span className="text-xs bg-sky-500/20 text-sky-400 px-1 rounded">مدرب</span>}
                    </div>
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                    <div className="flex gap-1 mt-2">
                      {Object.entries(msg.reactions).map(([emoji, users]) => (
                        <button key={emoji} className="text-xs bg-secondary/30 px-1 rounded" onClick={() => addReaction(msg.id, emoji)}>
                          {emoji} {users.length}
                        </button>
                      ))}
                      <button className="text-xs text-muted-foreground hover:text-white" onClick={() => setReplyTo(msg)}>↩️</button>
                      {msg.userId === user?.id && (
                        <button className="text-xs text-muted-foreground hover:text-white" onClick={() => { setEditMessage(msg); setInput(msg.content); }}>✏️</button>
                      )}
                      {(msg.userId === user?.id || user?.role === "admin" || user?.role === "moderator") && (
                        <button className="text-xs text-muted-foreground hover:text-white" onClick={() => deleteMessage(msg)}>🗑️</button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {replyTo && (
            <div className="bg-secondary/20 px-3 py-2 text-sm flex justify-between">
              <span>↳ رداً على: {replyTo.content.substring(0, 50)}</span>
              <button onClick={() => setReplyTo(null)} className="text-muted-foreground">✖</button>
            </div>
          )}

          {editMessage && (
            <div className="bg-yellow-500/20 px-3 py-2 text-sm flex justify-between">
              <span>✏️ تعديل الرسالة</span>
              <button onClick={() => { setEditMessage(null); setInput(""); }} className="text-muted-foreground">✖</button>
            </div>
          )}

          <div className="p-3 md:p-4 border-t border-border flex items-center gap-2">
            <div className="relative">
              <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} aria-label="الرموز التعبيرية" className="px-3 py-2 bg-secondary rounded-lg shrink-0">😀</button>
              {showEmojiPicker && (
                <div className="absolute bottom-full mb-2 bg-card border border-border rounded-lg p-2 grid grid-cols-5 gap-1 z-10">
                  {emojis.map(emoji => (
                    <button key={emoji} onClick={() => { setInput(input + emoji); setShowEmojiPicker(false); }} className="text-xl hover:bg-secondary p-1 rounded">
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && sendMessage()}
              maxLength={1000}
              placeholder={user ? "اكتب رسالتك..." : "سجّل الدخول للمشاركة في الدردشة"}
              className="flex-1 min-w-0 px-4 py-2 bg-background border border-border rounded-lg outline-none focus:ring-2 focus:ring-primary"
              disabled={!user}
            />
            <button onClick={sendMessage} disabled={!user || sending || !input.trim()} className="shrink-0 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
              {sending ? "..." : "إرسال"}
            </button>
          </div>
        </div>
        {/* الأشخاص والأدوار (يمين) */}
        <div className="md:w-60 bg-card border border-border rounded-xl p-4 h-fit order-3 md:order-first">
          <h2 className="font-bold mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
            الأشخاص ({online.count} متصل)
          </h2>
          {!user ? (
            <p className="text-xs text-muted-foreground">سجّل الدخول لرؤية المتصلين</p>
          ) : online.users.length === 0 ? (
            <p className="text-xs text-muted-foreground">لا أحد متصل حالياً</p>
          ) : (
            <ul className="space-y-2">
              {online.users.map((u) => (
                <li key={u.id} className="flex items-center gap-2 text-sm">
                  <span className="relative w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold">
                    {(u.name || "?").slice(0, 1).toUpperCase()}
                    <span className="absolute -bottom-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-card" />
                  </span>
                  <span className="flex-1 truncate">{u.name}</span>
                  <span className="text-[10px] text-green-400">متصل</span>
                </li>
              ))}
            </ul>
          )}
          {online.count > online.users.length && (
            <p className="text-xs text-muted-foreground mt-2">+{online.count - online.users.length} متصلين آخرين</p>
          )}

          <div className="border-t border-border my-4" />
          <h2 className="font-bold mb-3 flex items-center gap-2"><Shield className="w-4 h-4 text-primary" /> الأدوار</h2>
          <div className="space-y-3">
            {([
              ["admin", "الإدارة", "text-red-400"],
              ["moderator", "المشرفون", "text-amber-400"],
              ["trainer", "المدربون", "text-sky-400"],
            ] as const).map(([key, label, color]) => (
              <div key={key}>
                <div className={`text-xs font-bold mb-1 ${color}`}>{label} ({online.roles[key].length})</div>
                {online.roles[key].length === 0 ? (
                  <p className="text-xs text-muted-foreground">—</p>
                ) : (
                  <ul className="space-y-1">
                    {online.roles[key].map((m) => (
                      <li key={m.id} className="flex items-center gap-2 text-sm">
                        <span className={`w-2 h-2 rounded-full ${m.online ? "bg-green-500" : "bg-muted-foreground/40"}`} />
                        <span className="truncate">{m.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            <div>
              <div className="text-xs font-bold mb-1 text-primary">الأعضاء ({online.members.total})</div>
              <p className="text-xs text-muted-foreground">{online.members.online} متصل الآن</p>
            </div>
          </div>
        </div>
        {/* القنوات */}
        <div className="md:w-60 h-fit bg-card border border-border rounded-xl p-3 md:p-4 order-1 md:order-none">
          <h2 className="text-xl font-bold mb-4 hidden md:block">💬 الدردشات</h2>
          <div className="flex md:block gap-2 md:space-y-2 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
            {channels.map(ch => (
              <button
                key={ch.id}
                onClick={() => { setCurrentChannel(ch.id); setReplyTo(null); setEditMessage(null); }}
                className={`shrink-0 md:w-full text-right px-4 py-2 min-h-[44px] rounded-lg transition flex items-center gap-2 whitespace-nowrap md:whitespace-normal ${currentChannel === ch.id ? "bg-primary text-white" : "hover:bg-secondary"}`}
              >
                <span>{ch.icon}</span>
                <div className="flex-1">
                  <span>{ch.name}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>

      {notification && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-900 border border-primary/50 rounded-lg px-6 py-3 shadow-xl z-50 animate-bounce">
          <p className="text-primary">{notification}</p>
        </div>
      )}
    </div>
  );
}