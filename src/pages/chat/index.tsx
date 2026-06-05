import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import BotMaker from "@/components/BotMaker";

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

interface Warning {
  userId: number;
  count: number;
  until: number;
}

const channels = [
  { id: "general", name: "🌍 عام", description: "نقاشات عامة", role: "all", icon: "🌍" },
  { id: "tech", name: "💻 تقنية", description: "نقاشات تقنية وبرمجية", role: "all", icon: "💻" },
  { id: "vip", name: "🔒 VIP", description: "للأعضاء المميزين فقط", role: "pro", icon: "🔒" },
  { id: "bot", name: "🤖 أوامر", description: "أوامر البوت", role: "all", icon: "🤖" },
  { id: "botmaker", name: "🤖 Bot Maker", description: "إنشاء وإدارة البوتات الخاصة بك", role: "pro", icon: "⚙️" }
];

// الكلمات الممنوعة
const bannedWords = ["شتيمة1", "شتيمة2", "سب", "قذر", "وسخ", "عيب", "حرام", "كفر", "شرك"];
const bannedPatterns = [
  { pattern: /https?:\/\/[^\s]+/g, type: "link" },
  { pattern: /www\.[^\s]+/g, type: "link" },
  { pattern: /\.(com|net|org|info|xyz|site|live|tech)/gi, type: "domain" }
];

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
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [bannedUsers, setBannedUsers] = useState<{ userId: number; until: number }[]>([]);
  const [stats, setStats] = useState({ messagesToday: 0, activeUsers: 0, warningsToday: 0 });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isPro = localStorage.getItem("pro_subscription") === "true" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    loadMessages();
    loadOnlineUsers();
    loadWarnings();
    loadBannedUsers();
    loadStats();
    const interval = setInterval(() => {
      loadMessages();
      loadOnlineUsers();
      loadStats();
    }, 5000);
    return () => clearInterval(interval);
  }, [currentChannel, user]);

  const loadMessages = () => {
    const saved = localStorage.getItem(`chat_messages_${currentChannel}`);
    if (saved) {
      setMessages(JSON.parse(saved));
    } else {
      const demo: Message[] = [
        {
          id: 1,
          channelId: "general",
          userId: 1,
          userName: "Admin",
          userRole: "admin",
          content: "مرحباً بكم في شات SaTool! 🎉",
          timestamp: new Date().toISOString(),
          reactions: {},
          edited: false
        }
      ];
      setMessages(demo);
      localStorage.setItem(`chat_messages_${currentChannel}`, JSON.stringify(demo));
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

  const loadWarnings = () => {
    const saved = localStorage.getItem("chat_warnings");
    if (saved) {
      setWarnings(JSON.parse(saved));
    }
  };

  const loadBannedUsers = () => {
    const saved = localStorage.getItem("chat_banned_users");
    if (saved) {
      const banned = JSON.parse(saved);
      const now = Date.now();
      const activeBans = banned.filter((b: any) => b.until > now);
      setBannedUsers(activeBans);
      localStorage.setItem("chat_banned_users", JSON.stringify(activeBans));
    }
  };

  const loadStats = () => {
    const today = new Date().toDateString();
    const savedStats = localStorage.getItem(`chat_stats_${today}`);
    if (savedStats) {
      setStats(JSON.parse(savedStats));
    } else {
      setStats({ messagesToday: 0, activeUsers: 0, warningsToday: 0 });
    }
  };

  const saveStats = (newStats: typeof stats) => {
    const today = new Date().toDateString();
    localStorage.setItem(`chat_stats_${today}`, JSON.stringify(newStats));
    setStats(newStats);
  };

  const saveWarnings = (newWarnings: Warning[]) => {
    localStorage.setItem("chat_warnings", JSON.stringify(newWarnings));
    setWarnings(newWarnings);
  };

  const saveMessages = (newMessages: Message[]) => {
    localStorage.setItem(`chat_messages_${currentChannel}`, JSON.stringify(newMessages));
    setMessages(newMessages);
  };

  const addNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(""), 3000);
  };

  const checkContent = (content: string, userId: number, userName: string): { allowed: boolean; message: string | null } => {
    const banned = bannedUsers.find(b => b.userId === userId);
    if (banned && banned.until > Date.now()) {
      return { allowed: false, message: `🚫 أنت مطرود من الشات حتى ${new Date(banned.until).toLocaleTimeString()}` };
    }

    for (const bp of bannedPatterns) {
      if (bp.pattern.test(content)) {
        return { allowed: false, message: `⚠️ @${userName}، ممنوع نشر ${bp.type === "link" ? "الروابط" : "النطاقات"} في شات SaTool!` };
      }
    }

    for (const word of bannedWords) {
      if (content.toLowerCase().includes(word.toLowerCase())) {
        return { allowed: false, message: `⚠️ @${userName}، ممنوع استخدام الكلمات الممنوعة في شات SaTool!` };
      }
    }

    return { allowed: true, message: null };
  };

  const addWarning = (userId: number, userName: string) => {
    const existing = warnings.find(w => w.userId === userId);
    let newWarnings: Warning[];
    let warningCount = 1;
    
    if (existing) {
      warningCount = existing.count + 1;
      newWarnings = warnings.map(w => 
        w.userId === userId ? { ...w, count: warningCount, until: Date.now() + 30 * 60 * 1000 } : w
      );
    } else {
      newWarnings = [...warnings, { userId, count: 1, until: Date.now() + 30 * 60 * 1000 }];
    }
    
    saveWarnings(newWarnings);
    
    const newStats = { ...stats, warningsToday: stats.warningsToday + 1 };
    saveStats(newStats);
    
    if (warningCount >= 3) {
      const banUntil = Date.now() + 5 * 60 * 1000;
      const newBanned = [...bannedUsers, { userId, until: banUntil }];
      setBannedUsers(newBanned);
      localStorage.setItem("chat_banned_users", JSON.stringify(newBanned));
      addNotification(`🚫 تم طرد @${userName} من الشات لمدة 5 دقائق (مخالفة متكررة)`);
      
      const botMessage: Message = {
        id: Date.now(),
        channelId: currentChannel,
        userId: 0,
        userName: "🤖 البوت الآلي",
        userRole: "bot",
        content: `🚫 @${userName} تم طرده من الشات لمدة 5 دقائق بسبب المخالفات المتكررة.`,
        timestamp: new Date().toISOString(),
        reactions: {},
        edited: false
      };
      const updated = [...messages, botMessage];
      saveMessages(updated);
    } else {
      addNotification(`⚠️ تحذير ${warningCount}/3 لـ @${userName}`);
      
      const botMessage: Message = {
        id: Date.now(),
        channelId: currentChannel,
        userId: 0,
        userName: "🤖 البوت الآلي",
        userRole: "bot",
        content: `⚠️ تحذير ${warningCount}/3 لـ @${userName}. ممنوع نشر المخالفات!`,
        timestamp: new Date().toISOString(),
        reactions: {},
        edited: false
      };
      const updated = [...messages, botMessage];
      saveMessages(updated);
    }
  };

  const sendMessage = () => {
    if (!user) {
      addNotification("⚠️ يجب تسجيل الدخول أولاً");
      return;
    }

    if (currentChannel === "vip" && !isPro && user?.role !== "admin") {
      addNotification("⚠️ هذه القناة للأعضاء المميزين فقط! اشترك في الخطة الاحترافية");
      return;
    }

    if (!input.trim() && !editMessage) return;

    if (!editMessage && currentChannel !== "botmaker") {
      const check = checkContent(input.trim(), user.id, user.displayName || user.username);
      if (!check.allowed) {
        addNotification(check.message || "مخالفة!");
        addWarning(user.id, user.displayName || user.username);
        setInput("");
        return;
      }
    }

    if (editMessage) {
      const updated = messages.map(m =>
        m.id === editMessage.id
          ? { ...m, content: input.trim(), edited: true, timestamp: new Date().toISOString() }
          : m
      );
      saveMessages(updated);
      setEditMessage(null);
      setInput("");
      addNotification("✏️ تم تعديل الرسالة");
      if (addPoints) addPoints(2);
      return;
    }

    let finalContent = input.trim();
    let isCommand = false;

    if (input.startsWith("/points")) {
      finalContent = `💰 رصيدك الحالي: ${user.points} نقطة`;
      isCommand = true;
    } else if (input.startsWith("/give")) {
      const parts = input.split(" ");
      const amount = parseInt(parts[1]);
      const targetName = parts[2]?.replace("@", "");
      if (amount && targetName && amount <= user.points) {
        if (removePoints) removePoints(amount);
        finalContent = `🎁 تم إهداء ${amount} نقطة إلى ${targetName}`;
        addNotification(`✅ تم إهداء ${amount} نقطة إلى ${targetName}`);
      } else {
        finalContent = `❌ خطأ: /give [نقاط] @مستخدم`;
      }
      isCommand = true;
    } else if (input.startsWith("/report")) {
      const targetName = input.split(" ")[1]?.replace("@", "");
      if (targetName) {
        finalContent = `📢 تم الإبلاغ عن @${targetName}، سيتم مراجعة البلاغ`;
        addNotification(`✅ تم الإبلاغ عن @${targetName}`);
        if (isAdmin) {
          addNotification(`👑 @${user.displayName} أنت مدير، يمكنك مراجعة البلاغات في لوحة الإدارة`);
        }
      } else {
        finalContent = `❌ خطأ: /report @مستخدم`;
      }
      isCommand = true;
    } else if (input.startsWith("/help")) {
      finalContent = `📖 أوامر الشات في SaTool:\n/points - عرض رصيدك\n/give [نقاط] @مستخدم - إهداء نقاط\n/report @مستخدم - الإبلاغ\n/help - هذه المساعدة\n/clear - مسح رسائلك\n/stats - إحصائيات الشات`;
      isCommand = true;
    } else if (input.startsWith("/clear")) {
      const userMessages = messages.filter(m => m.userId === user.id);
      const updated = messages.filter(m => m.userId !== user.id);
      saveMessages(updated);
      finalContent = `🧹 تم مسح ${userMessages.length} من رسائلك`;
      addNotification(finalContent);
      if (addPoints) addPoints(5);
      setInput("");
      return;
    } else if (input.startsWith("/stats")) {
      finalContent = `📊 إحصائيات اليوم:\n• رسائل: ${stats.messagesToday}\n• أعضاء نشطون: ${stats.activeUsers}\n• تحذيرات: ${stats.warningsToday}`;
      isCommand = true;
    } else if (input.startsWith("/me ")) {
      const action = input.substring(4);
      finalContent = `* ${user.displayName} ${action}`;
      isCommand = true;
    }

    const newMessage: Message = {
      id: Date.now(),
      channelId: currentChannel,
      userId: user.id,
      userName: user.displayName || user.username,
      userRole: user.role,
      content: finalContent,
      timestamp: new Date().toISOString(),
      replyTo: replyTo?.id,
      reactions: {},
      edited: false
    };

    const updated = [...messages, newMessage];
    saveMessages(updated);
    
    const newStats = { ...stats, messagesToday: stats.messagesToday + 1 };
    saveStats(newStats);
    
    setInput("");
    setReplyTo(null);
    if (!isCommand && addPoints) addPoints(5);
    scrollToBottom();
  };

  const deleteMessage = (message: Message) => {
    const timeSince = Date.now() - new Date(message.timestamp).getTime();
    if (timeSince > 5 * 60 * 1000 && user?.role !== "admin") {
      addNotification("⚠️ لا يمكن حذف الرسائل بعد 5 دقائق من إرسالها");
      return;
    }
    if (message.userId !== user?.id && user?.role !== "admin") {
      addNotification("⚠️ لا يمكنك حذف رسائل الآخرين");
      return;
    }
    const updated = messages.filter(m => m.id !== message.id);
    saveMessages(updated);
    addNotification("🗑️ تم حذف الرسالة");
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    if (file.size > 2 * 1024 * 1024) {
      addNotification("⚠️ حجم الملف لا يتجاوز 2 ميجابايت");
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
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
      const updated = [...messages, newMessage];
      saveMessages(updated);
      addNotification("📎 تم رفع الملف بنجاح");
      if (addPoints) addPoints(10);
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
                  {ch.id === "botmaker" && !isPro && user?.role !== "admin" && (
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
          <div className="bg-secondary/20 px-4 py-3 border-b border-border flex justify-between items-center">
            <div>
              <h2 className="font-bold">{channels.find(c => c.id === currentChannel)?.name}</h2>
              <p className="text-xs text-muted-foreground">{channels.find(c => c.id === currentChannel)?.description}</p>
            </div>
            {currentChannel === "general" && (
              <div className="text-xs bg-primary/20 px-2 py-1 rounded">
                🤖 البوت نشط | 🚫 ممنوع الروابط
              </div>
            )}
          </div>

          {currentChannel === "botmaker" ? (
            <div className="flex-1 overflow-y-auto p-4">
              <BotMaker />
            </div>
          ) : (
            <>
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
                  placeholder={currentChannel === "general" ? "اكتب رسالتك... (ممنوع الروابط والكلمات الممنوعة)" : "اكتب رسالتك... (/help للأوامر)"}
                  className="flex-1 px-4 py-2 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                  disabled={(currentChannel === "vip" && !isPro && user?.role !== "admin")}
                />
                <button onClick={sendMessage} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">إرسال</button>
              </div>
            </>
          )}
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