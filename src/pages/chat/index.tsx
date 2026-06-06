import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

interface Message {
  id: number;
  channelId: string;
  userId: number;
  userName: string;
  userRole: string;
  content: string;
  timestamp: string;
  replyTo?: number;
  file?: { name: string; url: string; type: string };
  reactions: { [emoji: string]: number[] };
  edited: boolean;
}

const channels = [
  { id: "general", name: "🌍 عام", description: "نقاشات عامة", role: "all", icon: "🌍" },
  { id: "tech", name: "💻 تقنية", description: "نقاشات تقنية وبرمجية", role: "all", icon: "💻" },
  { id: "vip", name: "🔒 VIP", description: "للأعضاء المميزين فقط", role: "pro", icon: "🔒" },
  { id: "bot", name: "🤖 أوامر", description: "أوامر البوت", role: "all", icon: "🤖" }
];

const API_URL = "";

export default function ChatPage() {
  const { user, addPoints, removePoints } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [currentChannel, setCurrentChannel] = useState("general");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editMessage, setEditMessage] = useState<Message | null>(null);
  const [notification, setNotification] = useState<string>("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<{ id: number; name: string; status: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isPro = localStorage.getItem("pro_subscription") === "true" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    loadMessages();
    loadOnlineUsers();
    const interval = setInterval(() => {
      loadMessages();
      loadOnlineUsers();
    }, 3000);
    return () => clearInterval(interval);
  }, [currentChannel, user]);

  const loadMessages = async () => {
    try {
      const response = await fetch(`${API_URL}/api/chat/messages/${currentChannel}`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (error) {
      console.error("Failed to load messages:", error);
    }
  };

  const loadOnlineUsers = () => {
    const users = JSON.parse(localStorage.getItem("app_users") || "[]");
    const online = users.slice(0, 5).map((u: any) => ({
      id: u.id,
      name: u.displayName || u.username,
      status: Math.random() > 0.3 ? "online" : "offline"
    }));
    setOnlineUsers(online);
  };

  const sendMessage = async () => {
    if (!user) {
      addNotification("⚠️ يجب تسجيل الدخول أولاً");
      return;
    }

    if (currentChannel === "vip" && !isPro && user?.role !== "admin") {
      addNotification("⚠️ هذه القناة للأعضاء المميزين فقط!");
      return;
    }

    if (!input.trim() && !editMessage) return;

    if (editMessage) {
      const updated = messages.map(m =>
        m.id === editMessage.id
          ? { ...m, content: input.trim(), edited: true, timestamp: new Date().toISOString() }
          : m
      );
      setMessages(updated);
      setEditMessage(null);
      setInput("");
      addNotification("✏️ تم تعديل الرسالة");
      return;
    }

    setLoading(true);
    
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

    try {
      const response = await fetch(`${API_URL}/api/chat/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMessage)
      });
      
      if (response.ok) {
        await loadMessages();
        setInput("");
        setReplyTo(null);
        if (addPoints) addPoints(5);
        scrollToBottom();
      } else {
        addNotification("❌ فشل في إرسال الرسالة");
      }
    } catch (error) {
      console.error("Failed to send message:", error);
      addNotification("❌ خطأ في الاتصال بالخادم");
    } finally {
      setLoading(false);
    }
  };

  const deleteMessage = async (message: Message) => {
    if (message.userId !== user?.id && user?.role !== "admin") {
      addNotification("⚠️ لا يمكنك حذف رسائل الآخرين");
      return;
    }
    try {
      const response = await fetch(`${API_URL}/api/chat/messages/${message.id}`, { method: 'DELETE' });
      if (response.ok) {
        await loadMessages();
        addNotification("🗑️ تم حذف الرسالة");
      }
    } catch (error) {
      console.error("Failed to delete message:", error);
    }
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
    setMessages(updated);
    if (addPoints) addPoints(1);
  };

  const addNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(""), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 2 * 1024 * 1024) {
      addNotification("⚠️ حجم الملف لا يتجاوز 2 ميجابايت");
      return;
    }
    const reader = new FileReader();
    reader.onload = async (event) => {
      const newMessage: Message = {
        id: Date.now(),
        channelId: currentChannel,
        userId: user.id,
        userName: user.displayName || user.username,
        userRole: user.role,
        content: `📎 ${file.name}`,
        timestamp: new Date().toISOString(),
        file: { name: file.name, url: event.target?.result as string, type: file.type },
        reactions: {},
        edited: false
      };
      
      try {
        const response = await fetch(`${API_URL}/api/chat/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newMessage)
        });
        if (response.ok) {
          await loadMessages();
          addNotification("📎 تم رفع الملف بنجاح");
          if (addPoints) addPoints(10);
        }
      } catch (error) {
        console.error("Failed to upload file:", error);
      }
    };
    reader.readAsDataURL(file);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
  };

  const emojis = ["😀", "😂", "❤️", "👍", "😮", "😢", "🎉", "🔥", "⭐", "💯"];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex gap-6 flex-col md:flex-row">
        {/* قائمة القنوات */}
        <div className="md:w-64 bg-card border border-border rounded-xl p-4">
          <h2 className="text-xl font-bold mb-4">💬 القنوات</h2>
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
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-muted-foreground mb-2">👥 مستخدمون نشطون</h3>
            <div className="space-y-2">
              {onlineUsers.map(u => (
                <div key={u.id} className="flex items-center gap-2 text-sm">
                  <span className={`w-2 h-2 rounded-full ${u.status === "online" ? "bg-green-500" : "bg-gray-500"}`}></span>
                  <span>{u.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* منطقة الشات */}
        <div className="flex-1 bg-card border border-border rounded-xl overflow-hidden flex flex-col h-[70vh]">
          <div className="bg-secondary/20 px-4 py-3 border-b border-border">
            <h2 className="font-bold">{channels.find(c => c.id === currentChannel)?.name}</h2>
            <p className="text-xs text-muted-foreground">{channels.find(c => c.id === currentChannel)?.description}</p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map(msg => {
              const replyMsg = msg.replyTo ? messages.find(m => m.id === msg.replyTo) : null;
              const isBot = msg.userId === 0;
              return (
                <div key={msg.id} className={`flex flex-col ${msg.userId === user?.id && !isBot ? "items-end" : "items-start"}`}>
                  {replyMsg && (
                    <div className="text-xs text-muted-foreground mb-1 mr-12">
                      ↳ رداً على {replyMsg.userName}: {replyMsg.content.substring(0, 50)}
                    </div>
                  )}
                  <div className={`max-w-[70%] ${isBot ? "bg-primary/10 border border-primary/30" : msg.userId === user?.id ? "bg-primary/20" : "bg-secondary/20"} rounded-2xl p-3`}>
                    <div className="flex items-center gap-2 mb-1">
                      {isBot ? (
                        <span className="font-bold text-sm text-primary">🤖 {msg.userName}</span>
                      ) : (
                        <>
                          <span className="font-bold text-sm">{msg.userName}</span>
                          <span className="text-xs text-muted-foreground">{formatTime(msg.timestamp)}</span>
                          {msg.edited && <span className="text-xs text-muted-foreground">(معدل)</span>}
                          {msg.userRole === "admin" && <span className="text-xs bg-red-500/20 text-red-400 px-1 rounded">مدير</span>}
                        </>
                      )}
                    </div>
                    {msg.file ? (
                      msg.file.type.startsWith("image/") ? (
                        <img src={msg.file.url} alt={msg.file.name} className="max-w-full rounded-lg max-h-48" />
                      ) : (
                        <a href={msg.file.url} download={msg.file.name} className="text-primary underline">📎 {msg.file.name}</a>
                      )
                    ) : (
                      <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                    )}
                    {!isBot && (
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
                    )}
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
            <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept="image/*,.pdf,.txt" />
            <button onClick={() => fileInputRef.current?.click()} className="px-3 py-2 bg-secondary rounded-lg">📎</button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && sendMessage()}
              placeholder="اكتب رسالتك... (/help للأوامر)"
              className="flex-1 px-4 py-2 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
              disabled={(currentChannel === "vip" && !isPro && user?.role !== "admin") || loading}
            />
            <button 
              onClick={sendMessage} 
              disabled={loading}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "جاري..." : "إرسال"}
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