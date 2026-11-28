import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { Send, Lock, Users, Heart, ThumbsUp, Crown, Shield, Plus, X, Upload, Eye } from "lucide-react";

interface Message {
  id: number;
  channelId: number;
  userId: number;
  username: string;
  displayName: string;
  message: string;
  image?: string;
  file?: { url: string; name: string; size: number };
  reactions: { userId: number; type: string }[];
  createdAt: string;
}

interface Channel {
  id: number;
  name: string;
  type: "public" | "vip" | "private";
  createdBy: number;
  admins: number[];
  members?: number[];
  createdAt: string;
}

export default function ChatRoom() {
  const { channelId } = useParams();
  const { user } = useAuth();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState({ views: 0, hearts: 0, likes: 0 });
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [newAdminUsername, setNewAdminUsername] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const channels = JSON.parse(localStorage.getItem("satool_channels") || "[]");
    const found = channels.find((c: Channel) => c.id === parseInt(channelId || "0"));
    setChannel(found);
  }, [channelId]);

  useEffect(() => {
    const stored = localStorage.getItem(`satool_messages_${channelId}`);
    if (stored) {
      setMessages(JSON.parse(stored));
    }
  }, [channelId]);

  useEffect(() => {
    if (!channel || !user) return;
    
    const viewKey = `channel_view_${channel.id}_${user.id}`;
    if (!localStorage.getItem(viewKey)) {
      localStorage.setItem(viewKey, "true");
      const currentViews = parseInt(localStorage.getItem(`channel_views_${channel.id}`) || "0");
      localStorage.setItem(`channel_views_${channel.id}`, (currentViews + 1).toString());
    }
    
    const views = parseInt(localStorage.getItem(`channel_views_${channel.id}`) || "0");
    const hearts = messages.reduce((acc, msg) => acc + msg.reactions.filter(r => r.type === "heart").length, 0);
    const likes = messages.reduce((acc, msg) => acc + msg.reactions.filter(r => r.type === "like").length, 0);
    setStats({ views, hearts, likes });
  }, [channel, user, messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const canSend = () => {
    if (!user) return false;
    if (user.role === "admin") return true;
    if (channel?.admins?.includes(user.id)) return true;
    if (channel?.type === "public") return true;
    return false;
  };

  const canAddAdmin = () => {
    if (!user) return false;
    if (user.role === "admin") return true;
    if (channel?.createdBy === user.id) return true;
    return false;
  };

  const canAccess = () => {
    if (!user) return false;
    if (user.role === "admin") return true;
    if (channel?.type === "public") return true;
    if (channel?.type === "vip") {
      const planKey = `satool_user_plan_${user.id}`;
      const saved = localStorage.getItem(planKey);
      if (saved) {
        const plan = JSON.parse(saved);
        return plan.planName === "pro" || plan.planName === "lifetime";
      }
      return false;
    }
    if (channel?.type === "private") {
      return channel?.members?.includes(user.id) || channel?.admins?.includes(user.id);
    }
    return false;
  };

  const addAdmin = () => {
    if (!newAdminUsername.trim()) return;
    
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const targetUser = users.find((u: any) => u.username === newAdminUsername);
    
    if (!targetUser) {
      alert("المستخدم غير موجود");
      return;
    }
    
    const channels = JSON.parse(localStorage.getItem("satool_channels") || "[]");
    const updatedChannels = channels.map((c: Channel) => {
      if (c.id === channel?.id) {
        return { ...c, admins: [...(c.admins || []), targetUser.id] };
      }
      return c;
    });
    localStorage.setItem("satool_channels", JSON.stringify(updatedChannels));
    setChannel(prev => prev ? { ...prev, admins: [...(prev.admins || []), targetUser.id] } : null);
    setShowAdminModal(false);
    setNewAdminUsername("");
  };

  const sendMessage = async () => {
    if (!user) return;
    if (!canSend()) {
      alert("⚠️ لا يمكنك إرسال رسائل في هذه القناة");
      return;
    }
    if (!newMessage.trim() && !imagePreview && !selectedFile) return;
    
    let fileData = null;
    if (selectedFile) {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL ?? ""}/api/upload`, {
          method: 'POST',
          body: formData
        });
        const data = await res.json();
        if (data.success) {
          fileData = { url: data.fileUrl, name: data.filename, size: data.size };
        }
      } catch (err) {
        console.error("Upload failed:", err);
      } finally {
        setUploading(false);
      }
    }
    
    const newMsg: Message = {
      id: Date.now(),
      channelId: parseInt(channelId || "0"),
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      message: newMessage,
      image: imagePreview || undefined,
      file: fileData || undefined,
      reactions: [],
      createdAt: new Date().toISOString(),
    };

    const updated = [...messages, newMsg];
    setMessages(updated);
    localStorage.setItem(`satool_messages_${channelId}`, JSON.stringify(updated));
    setNewMessage("");
    setImagePreview(null);
    setSelectedFile(null);
    
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    for (const member of users) {
      if (member.id !== user.id && canAccessForNotification(member.id)) {
        let notifs = JSON.parse(localStorage.getItem(`satool_notifications_${member.id}`) || "[]");
        notifs.push({
          id: Date.now(),
          title: `📢 ${channel?.name}`,
          body: `${user.displayName}: ${newMessage.slice(0, 50)}${newMessage.length > 50 ? '...' : ''}`,
          type: 'channel',
          channelId: parseInt(channelId || "0"),
          read: false,
          createdAt: new Date().toISOString()
        });
        localStorage.setItem(`satool_notifications_${member.id}`, JSON.stringify(notifs));
      }
    }
  };

  const canAccessForNotification = (userId: number) => {
    if (!channel) return false;
    if (channel.type === "public") return true;
    if (channel.type === "vip") {
      const planKey = `satool_user_plan_${userId}`;
      const saved = localStorage.getItem(planKey);
      if (saved) {
        const plan = JSON.parse(saved);
        return plan.planName === "pro" || plan.planName === "lifetime";
      }
      return false;
    }
    if (channel.type === "private") {
      return channel.members?.includes(userId) || channel.admins?.includes(userId);
    }
    return false;
  };

  const addReaction = (messageId: number, reactionType: string) => {
    if (!user) return;
    
    const updatedMessages = messages.map(msg => {
      if (msg.id === messageId) {
        const existingReaction = msg.reactions.find(r => r.userId === user.id && r.type === reactionType);
        if (existingReaction) {
          return { ...msg, reactions: msg.reactions.filter(r => !(r.userId === user.id && r.type === reactionType)) };
        } else {
          return { ...msg, reactions: [...msg.reactions, { userId: user.id, type: reactionType }] };
        }
      }
      return msg;
    });
    
    setMessages(updatedMessages);
    localStorage.setItem(`satool_messages_${channelId}`, JSON.stringify(updatedMessages));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024 * 1024) {
        alert("الملف كبير جداً (الحد الأقصى 15 جيجابايت)");
        return;
      }
      setSelectedFile(file);
    }
  };

  if (!channel) {
    return <div className="container mx-auto px-4 py-16 text-center text-white">جاري التحميل...</div>;
  }

  if (!canAccess()) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        {channel.type === "vip" ? (
          <>
            <Lock className="w-20 h-20 text-amber-400 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-white mb-4">🔒 قناة VIP</h1>
            <p className="text-muted-foreground mb-6">هذه القناة خاصة بالأعضاء المميزين فقط</p>
            <Link href="/plans" className="px-6 py-3 bg-primary text-white rounded-xl inline-block">
              🚀 ترقية خطتي
            </Link>
          </>
        ) : (
          <>
            <Lock className="w-20 h-20 text-red-400 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-white mb-4">🔒 قناة خاصة</h1>
            <p className="text-muted-foreground mb-6">ليس لديك صلاحية الوصول إلى هذه القناة</p>
            <Link href="/chat" className="px-6 py-3 bg-primary text-white rounded-xl inline-block">
              العودة للشات
            </Link>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl h-[calc(100vh-120px)] flex flex-col">
      {/* رأس القناة */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/chat" className="text-muted-foreground hover:text-white">← العودة</Link>
          <h1 className="text-2xl font-bold text-white">
            {channel.type === "vip" ? "🔒" : channel.type === "private" ? "👥" : "📢"} {channel.name}
          </h1>
          {channel.type === "vip" && <Lock className="w-5 h-5 text-amber-400" />}
          {channel.type === "private" && <Users className="w-5 h-5 text-purple-400" />}
          {channel.admins?.includes(user?.id || 0) && <span title="أدمن القناة"><Shield className="w-5 h-5 text-primary" /></span>}
        </div>
        <div className="flex gap-4">
          {canAddAdmin() && (
            <button
              onClick={() => setShowAdminModal(true)}
              className="px-3 py-1 bg-secondary text-white rounded-lg text-sm flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> إضافة أدمن
            </button>
          )}
        </div>
      </div>

      {/* إحصائيات القناة */}
      <div className="bg-card border border-border rounded-xl p-3 mb-4 flex justify-around">
        <div className="text-center">
          <Eye className="w-5 h-5 text-blue-400 mx-auto mb-1" />
          <p className="text-2xl font-bold text-white">{stats.views.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">مشاهدة</p>
        </div>
        <div className="text-center">
          <Heart className="w-5 h-5 text-red-400 mx-auto mb-1" />
          <p className="text-2xl font-bold text-white">{stats.hearts.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">تفاعل</p>
        </div>
        <div className="text-center">
          <ThumbsUp className="w-5 h-5 text-green-400 mx-auto mb-1" />
          <p className="text-2xl font-bold text-white">{stats.likes.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">إعجاب</p>
        </div>
      </div>

      {/* منطقة الرسائل */}
      <div ref={scrollRef} className="flex-1 bg-card border border-border rounded-xl overflow-y-auto p-4 space-y-4 mb-4">
        {messages.length === 0 ? (
          <div className="text-center text-muted-foreground py-10">لا توجد رسائل بعد. كن أول من يكتب!</div>
        ) : (
          messages.map(msg => {
            const isMe = msg.userId === user?.id;
            const reactionCount = (type: string) => msg.reactions.filter(r => r.type === type).length;
            
            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                <div className={`flex items-center gap-2 mb-1 text-sm ${isMe ? "flex-row-reverse" : ""}`}>
                  <span className="font-medium text-white flex items-center gap-1">
                    {msg.displayName || msg.username}
                    {msg.userId === channel.createdBy && <Crown className="w-3 h-3 text-amber-400" />}
                    {channel.admins?.includes(msg.userId) && msg.userId !== channel.createdBy && <Shield className="w-3 h-3 text-primary" />}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(msg.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <div className={`max-w-[70%] ${isMe ? "bg-primary text-white rounded-tl-xl rounded-tr-xl rounded-bl-xl" : "bg-secondary text-white rounded-tr-xl rounded-tl-xl rounded-br-xl"} p-3`}>
                  {msg.image && <img src={msg.image} alt="مرفق" className="max-w-full rounded-lg mb-2 max-h-48" />}
                  {msg.file && (
                    <a href={msg.file.url} download className="flex items-center gap-2 bg-black/20 rounded-lg p-2 mb-2 hover:bg-black/30 transition-colors">
                      <Upload className="w-4 h-4" />
                      <span className="text-sm">{msg.file.name}</span>
                      <span className="text-xs text-muted-foreground">{formatFileSize(msg.file.size)}</span>
                    </a>
                  )}
                  {msg.message && <p className="whitespace-pre-wrap break-words">{msg.message}</p>}
                </div>
                <div className={`flex gap-2 mt-1 ${isMe ? "justify-end" : "justify-start"}`}>
                  <button onClick={() => addReaction(msg.id, "heart")} className="text-xs text-muted-foreground hover:text-red-400 transition-colors">
                    ❤️ {reactionCount("heart") > 0 && reactionCount("heart")}
                  </button>
                  <button onClick={() => addReaction(msg.id, "like")} className="text-xs text-muted-foreground hover:text-blue-400 transition-colors">
                    👍 {reactionCount("like") > 0 && reactionCount("like")}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* منطقة إدخال الرسالة */}
      <div className="bg-card border border-border rounded-xl p-3">
        {imagePreview && (
          <div className="mb-2 relative inline-block">
            <img src={imagePreview} alt="Preview" className="h-20 rounded-lg" />
            <button onClick={() => setImagePreview(null)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs">
              ✕
            </button>
          </div>
        )}
        {selectedFile && !imagePreview && (
          <div className="mb-2 p-2 bg-background rounded-lg flex items-center justify-between">
            <span className="text-sm text-white">{selectedFile.name}</span>
            <button onClick={() => setSelectedFile(null)} className="text-red-400 hover:text-red-300">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 bg-secondary rounded-lg text-muted-foreground hover:text-white transition-colors"
            title="رفع ملف (حتى 15 جيجابايت)"
          >
            <Upload className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !uploading && sendMessage()}
            placeholder="اكتب رسالتك..."
            className="flex-1 px-4 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
            disabled={!canSend() || uploading}
          />
          <button onClick={sendMessage} disabled={!canSend() || uploading} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
            {uploading ? "جاري الرفع..." : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* مودال إضافة أدمن */}
      {showAdminModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-white mb-4">إضافة أدمن للقناة</h2>
            <input
              type="text"
              value={newAdminUsername}
              onChange={(e) => setNewAdminUsername(e.target.value)}
              placeholder="اسم المستخدم"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white mb-4"
            />
            <div className="flex gap-3">
              <button onClick={addAdmin} className="flex-1 px-4 py-2 bg-primary text-white rounded-lg">
                إضافة
              </button>
              <button onClick={() => setShowAdminModal(false)} className="flex-1 px-4 py-2 bg-secondary text-white rounded-lg">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}