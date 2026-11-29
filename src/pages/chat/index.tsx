import { logActivity } from "@/lib/activity";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";

import { parseOr } from "@/lib/safe-storage";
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
  { id: "games", name: "الألعاب", description: "ألعاب وتحديات المجتمع", role: "all", icon: "🎮" },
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

  const isPro = localStorage.getItem("pro_subscription") === "true" || user?.role === "admin";

  useEffect(() => {
    loadMessages();
    const interval = setInterval(loadMessages, 3000);
    return () => clearInterval(interval);
  }, [currentChannel]);

  const loadMessages = () => {
    const saved = localStorage.getItem(`chat_messages_${currentChannel}`);
    if (saved) {
      setMessages(parseOr<any>(saved, []));
    } else {
      setMessages([]);
    }
  };

  const saveMessages = (newMessages: Message[]) => {
    localStorage.setItem(`chat_messages_${currentChannel}`, JSON.stringify(newMessages));
    setMessages(newMessages);
  };

  const sendMessage = () => {
    if (!user) {
      alert("⚠️ يجب تسجيل الدخول أولاً");
      return;
    }

    if (currentChannel === "vip" && !isPro && user?.role !== "admin") {
      alert("⚠️ هذه القناة للأعضاء المميزين فقط!");
      return;
    }

    if (!input.trim() && !editMessage) return;

    if (editMessage) {
      const updated = messages.map(m =>
        m.id === editMessage.id
          ? { ...m, content: input.trim(), edited: true, timestamp: new Date().toISOString() }
          : m
      );
      saveMessages(updated);
      setEditMessage(null);
      setInput("");
      setNotification("✏️ تم تعديل الرسالة");
      setTimeout(() => setNotification(""), 2000);
      return;
    }

    const newMessage: Message = {
      id: Date.now(),
      channelId: currentChannel,
      userId: user.id,
      userName: user.displayName || user.username,
      userRole: user.role,
      content: input.trim(),
      timestamp: new Date().toISOString(),
      replyTo: replyTo?.id,
      reactions: {},
      edited: false
    };

    const updated = [...messages, newMessage];
    saveMessages(updated);
    setInput("");
    setReplyTo(null);
    if (addPoints) addPoints(5);
    logActivity(user?.id, "other", "أرسلت رسالة في الدردشة");
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const deleteMessage = (message: Message) => {
    if (message.userId !== user?.id && user?.role !== "admin") {
      alert("⚠️ لا يمكنك حذف رسائل الآخرين");
      return;
    }
    const updated = messages.filter(m => m.id !== message.id);
    saveMessages(updated);
    setNotification("🗑️ تم حذف الرسالة");
    setTimeout(() => setNotification(""), 2000);
  };

  const addReaction = (messageId: number, emoji: string) => {
    const updated = messages.map(m => {
      if (m.id === messageId) {
        const reactions = { ...m.reactions };
        if (!reactions[emoji]) reactions[emoji] = [];
        if (!reactions[emoji].includes(user?.id || 0)) {
          reactions[emoji].push(user?.id || 0);
        }
        return { ...m, reactions };
      }
      return m;
    });
    saveMessages(updated);
    if (addPoints) addPoints(1);
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
  };

  const emojis = ["😀", "😂", "❤️", "👍", "😮", "😢", "🎉", "🔥", "⭐", "💯"];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex gap-6 flex-col md:flex-row">
        {/* القنوات */}
        <div className="md:w-64 bg-card border border-border rounded-xl p-4">
          <h2 className="text-xl font-bold mb-4">💬 الدردشات</h2>
          <div className="space-y-2">
            {channels.map(ch => (
              <button
                key={ch.id}
                onClick={() => { setCurrentChannel(ch.id); setReplyTo(null); setEditMessage(null); }}
                className={`w-full text-right px-4 py-2 rounded-lg transition flex items-center gap-2 ${currentChannel === ch.id ? "bg-primary text-white" : "hover:bg-secondary"}`}
              >
                <span>{ch.icon}</span>
                <div className="flex-1">
                  <span>{ch.name}</span>
                  {ch.id === "vip" && !isPro && user?.role !== "admin" && (
                    <span className="text-xs block text-muted-foreground">🔒 يتطلب اشتراك</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* الشات */}
        <div className="flex-1 bg-card border border-border rounded-xl overflow-hidden flex flex-col h-[70vh]">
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
                  <div className={`max-w-[70%] ${msg.userId === user?.id ? "bg-primary/20" : "bg-secondary/20"} rounded-2xl p-3`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-sm">{msg.userName}</span>
                      <span className="text-xs text-muted-foreground">{formatTime(msg.timestamp)}</span>
                      {msg.edited && <span className="text-xs text-muted-foreground">(معدل)</span>}
                      {msg.userRole === "admin" && <span className="text-xs bg-red-500/20 text-red-400 px-1 rounded">مدير</span>}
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
                        <>
                          <button className="text-xs text-muted-foreground hover:text-white" onClick={() => { setEditMessage(msg); setInput(msg.content); }}>✏️</button>
                          <button className="text-xs text-muted-foreground hover:text-white" onClick={() => deleteMessage(msg)}>🗑️</button>
                        </>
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

          <div className="p-4 border-t border-border flex gap-2">
            <div className="relative">
              <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="px-3 py-2 bg-secondary rounded-lg">😀</button>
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
              onKeyPress={(e) => e.key === "Enter" && sendMessage()}
              placeholder="اكتب رسالتك..."
              className="flex-1 px-4 py-2 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
              disabled={(currentChannel === "vip" && !isPro && user?.role !== "admin")}
            />
            <button onClick={sendMessage} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
              إرسال
            </button>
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