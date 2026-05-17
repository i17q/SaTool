import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Send, User as UserIcon, Gift, X, Coins } from "lucide-react";

interface Message {
  id: number;
  userId: number;
  username: string;
  displayName: string;
  content: string;
  createdAt: string;
}

export default function Chat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState("");
  const [donating, setDonating] = useState<string | null>(null);
  const [donateAmount, setDonateAmount] = useState("10");
  const scrollRef = useRef<HTMLDivElement>(null);

  // تحميل الرسائل من localStorage
  useEffect(() => {
    const stored = localStorage.getItem("satool_chat_messages");
    if (stored) {
      setMessages(JSON.parse(stored));
    } else {
      const defaultMessages: Message[] = [
        {
          id: 1,
          userId: 1,
          username: "admin",
          displayName: "المدير",
          content: "مرحباً بكم في منصة SaTool! 🚀",
          createdAt: new Date().toISOString(),
        },
      ];
      setMessages(defaultMessages);
      localStorage.setItem("satool_chat_messages", JSON.stringify(defaultMessages));
    }
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // التحقق من تسجيل الدخول
  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">💬 الشات العام</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول للمشاركة في الشات</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  const sendMessage = () => {
    if (!user) return;
    if (!content.trim()) return;

    const newMessage: Message = {
      id: Date.now(),
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    };

    const updated = [...messages, newMessage];
    setMessages(updated);
    localStorage.setItem("satool_chat_messages", JSON.stringify(updated));
    setContent("");
  };

  const handleDonate = () => {
    if (!donating || !user) return;
    const amount = parseInt(donateAmount, 10);
    if (!amount || amount <= 0) return;

    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const targetUser = users.find((u: any) => u.username === donating);
    
    if (targetUser && user.points >= amount) {
      const senderPoints = user.points - amount;
      const receiverPoints = targetUser.points + amount;
      
      // تحديث المستخدم الحالي
      const currentUser = { ...user, points: senderPoints };
      localStorage.setItem("satool_user", JSON.stringify(currentUser));
      
      // تحديث في قائمة المستخدمين
      const updatedUsers = users.map((u: any) => {
        if (u.id === user.id) return { ...u, points: senderPoints };
        if (u.id === targetUser.id) return { ...u, points: receiverPoints };
        return u;
      });
      localStorage.setItem("satool_users", JSON.stringify(updatedUsers));
      
      // إضافة رسالة نظام
      const systemMessage: Message = {
        id: Date.now(),
        userId: 0,
        username: "system",
        displayName: "النظام",
        content: `🎁 تبرع ${user.displayName} بـ ${amount} نقطة لـ ${targetUser.displayName}`,
        createdAt: new Date().toISOString(),
      };
      const updatedMessages = [...messages, systemMessage];
      setMessages(updatedMessages);
      localStorage.setItem("satool_chat_messages", JSON.stringify(updatedMessages));
      
      // تحديث الصفحة ليعكس الرصيد الجديد
      window.location.reload();
    }
    setDonating(null);
    setDonateAmount("10");
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl h-[calc(100vh-140px)] flex flex-col">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">💬 الشات العام</h1>
          <p className="text-muted-foreground text-sm">تواصل مع أعضاء المنصة — اضغط <Gift className="inline w-4 h-4 text-amber-400" /> للتبرع بنقاط</p>
        </div>
      </div>

      {/* Donate Modal */}
      {donating && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Gift className="w-5 h-5 text-amber-400" /> تبرع بنقاط
              </h3>
              <button onClick={() => setDonating(null)} className="text-muted-foreground hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">تبرع بنقاطك لـ <span className="text-white font-bold">@{donating}</span></p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-white mb-1.5">عدد النقاط</label>
              <input
                type="number"
                min="1"
                value={donateAmount}
                onChange={e => setDonateAmount(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                dir="ltr"
              />
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Coins className="w-3 h-3" /> رصيدك: {user.points} نقطة
              </p>
            </div>
            <div className="flex gap-2">
              <button className="flex-1 px-4 py-2 border border-border rounded-lg hover:bg-secondary transition-colors" onClick={() => setDonating(null)}>
                إلغاء
              </button>
              <button className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors flex items-center justify-center gap-2" onClick={handleDonate}>
                <Gift className="w-4 h-4" /> تبرع الآن
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 bg-card border border-border rounded-xl flex flex-col overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const isMe = msg.userId === user.id;
            const isSystem = msg.userId === 0;
            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? "items-start" : isSystem ? "items-center" : "items-end"}`}>
                {!isSystem && (
                  <div className="flex items-center gap-2 mb-1 text-sm text-muted-foreground">
                    <UserIcon className="w-3 h-3" />
                    <span>{msg.displayName || msg.username}</span>
                    <span className="text-xs opacity-50">
                      {new Date(msg.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {!isMe && (
                      <button
                        onClick={() => setDonating(msg.username)}
                        title={`تبرع بنقاط لـ @${msg.username}`}
                        className="text-muted-foreground hover:text-amber-400 transition-colors opacity-60 hover:opacity-100"
                      >
                        <Gift className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
                <div className={`px-4 py-2 rounded-2xl max-w-[80%] ${
                  isSystem ? "bg-primary/20 text-primary text-center w-full" :
                  isMe ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-secondary text-secondary-foreground rounded-tl-none"
                }`}>
                  {msg.content}
                </div>
              </div>
            );
          })}
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground py-10">
              لا توجد رسائل بعد. كن أول من يكتب!
            </div>
          )}
        </div>

        <div className="p-4 bg-background border-t border-border">
          <div className="flex gap-2">
            <input
              type="text"
              className="flex-1 px-4 py-2 bg-card border border-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="اكتب رسالتك هنا..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />
            <button
              onClick={sendMessage}
              disabled={!content.trim()}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> إرسال
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}