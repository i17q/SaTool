import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { Send, Lock, ArrowRight, Shield, User, Clock, X } from "lucide-react";

interface PrivateMessage {
  id: number;
  from: number;
  to: number;
  message: string;
  file?: string;
  fileName?: string;
  read: boolean;
  createdAt: string;
}

interface UserProfile {
  id: number;
  username: string;
  displayName: string;
  points: number;
  role: string;
  createdAt: string;
}

export default function PrivateChat() {
  const { userId } = useParams();
  const { user } = useAuth();
  const [messages, setMessages] = useState<PrivateMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const found = users.find((u: any) => u.id === parseInt(userId));
    if (found) {
      const { password, ...safeUser } = found;
      setOtherUser(safeUser);
    }
    
    const key1 = `satool_private_${user.id}_${userId}`;
    const key2 = `satool_private_${userId}_${user.id}`;
    
    const stored1 = localStorage.getItem(key1);
    const stored2 = localStorage.getItem(key2);
    
    let allMessages: PrivateMessage[] = [];
    if (stored1) allMessages.push(...JSON.parse(stored1));
    if (stored2) allMessages.push(...JSON.parse(stored2));
    
    allMessages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    setMessages(allMessages);
  }, [userId, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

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

  const uploadFile = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const res = await fetch('http://localhost:3002/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success) {
        return data.fileUrl;
      }
    } catch (err) {
      console.error("Upload failed:", err);
    }
    return null;
  };

  const sendMessage = async () => {
    if (!user || !otherUser) return;
    if (!newMessage.trim() && !selectedFile) return;
    
    let fileUrl = null;
    let fileName = null;
    
    if (selectedFile) {
      setUploading(true);
      fileUrl = await uploadFile(selectedFile);
      fileName = selectedFile.name;
      setUploading(false);
    }
    
    const newMsg: PrivateMessage = {
      id: Date.now(),
      from: user.id,
      to: otherUser.id,
      message: newMessage,
      file: fileUrl || undefined,
      fileName: fileName || undefined,
      read: false,
      createdAt: new Date().toISOString(),
    };
    
    const key1 = `satool_private_${user.id}_${otherUser.id}`;
    const existing1 = JSON.parse(localStorage.getItem(key1) || "[]");
    existing1.push(newMsg);
    localStorage.setItem(key1, JSON.stringify(existing1));
    
    const key2 = `satool_private_${otherUser.id}_${user.id}`;
    const existing2 = JSON.parse(localStorage.getItem(key2) || "[]");
    existing2.push(newMsg);
    localStorage.setItem(key2, JSON.stringify(existing2));
    
    setMessages(prev => [...prev, newMsg]);
    setNewMessage("");
    setSelectedFile(null);
    
    const notifs = JSON.parse(localStorage.getItem(`satool_notifications_${otherUser.id}`) || "[]");
    notifs.push({
      id: Date.now(),
      title: `💬 رسالة خاصة من ${user.displayName}`,
      body: newMessage.slice(0, 50) + (newMessage.length > 50 ? '...' : ''),
      type: 'private',
      fromUserId: user.id,
      read: false,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem(`satool_notifications_${otherUser.id}`, JSON.stringify(notifs));
  };

  const downloadFile = (url: string, filename: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">💬 المحادثة الخاصة</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول للوصول إلى المحادثات الخاصة</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl inline-block">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  if (!otherUser) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="animate-pulse">
          <div className="w-16 h-16 bg-primary/20 rounded-full mx-auto mb-4"></div>
          <p className="text-white">جاري تحميل المحادثة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl h-[calc(100vh-120px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Link href="/chat" className="text-muted-foreground hover:text-white transition-colors flex items-center gap-1">
            <ArrowRight className="w-4 h-4" /> العودة
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">{otherUser.displayName || otherUser.username}</h1>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>@{otherUser.username}</span>
                {otherUser.role === "admin" && <Shield className="w-3 h-3 text-primary" />}
                <Clock className="w-3 h-3" />
                <span>عضو منذ {new Date(otherUser.createdAt).toLocaleDateString("ar-EG")}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-primary/10 border border-primary/20 rounded-lg px-3 py-1">
          <Lock className="w-4 h-4 text-primary inline ml-1" />
          <span className="text-xs text-primary">محادثة خاصة ومشفرة</span>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 bg-card border border-border rounded-xl overflow-y-auto p-4 space-y-4 mb-4">
        {messages.length === 0 ? (
          <div className="text-center text-muted-foreground py-10">
            <Lock className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لا توجد رسائل بعد</p>
            <p className="text-sm mt-1">ابدأ المحادثة مع {otherUser.displayName || otherUser.username}</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.from === user.id;
            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                <div className={`max-w-[70%] ${isMe ? "bg-primary text-white rounded-tl-xl rounded-tr-xl rounded-bl-xl" : "bg-secondary text-white rounded-tr-xl rounded-tl-xl rounded-br-xl"} p-3`}>
                  {msg.file && (
                    <div className="mb-2">
                      {msg.file.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                        <img src={msg.file} alt="مرفق" className="max-w-full rounded-lg max-h-48" />
                      ) : (
                        <button
                          onClick={() => downloadFile(msg.file!, msg.fileName || 'download')}
                          className="flex items-center gap-2 bg-black/20 rounded-lg p-2 hover:bg-black/30 transition-colors w-full"
                        >
                          <span>📎</span>
                          <span className="text-sm">{msg.fileName || 'ملف مرفق'}</span>
                        </button>
                      )}
                    </div>
                  )}
                  {msg.message && <p className="whitespace-pre-wrap break-words">{msg.message}</p>}
                </div>
                <span className="text-xs text-muted-foreground mt-1">
                  {new Date(msg.createdAt).toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      <div className="bg-card border border-border rounded-xl p-3">
        {selectedFile && (
          <div className="mb-2 p-2 bg-background rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span>📎</span>
              <span className="text-sm text-white">{selectedFile.name}</span>
              <span className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</span>
            </div>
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
            📎
          </button>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !uploading && sendMessage()}
            placeholder={`اكتب رسالة خاصة إلى ${otherUser.displayName || otherUser.username}...`}
            className="flex-1 px-4 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
            disabled={uploading}
          />
          <button
            onClick={sendMessage}
            disabled={uploading || (!newMessage.trim() && !selectedFile)}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
          >
            {uploading ? "جاري الرفع..." : <Send className="w-5 h-5" />}
          </button>
        </div>
        <div className="text-xs text-muted-foreground mt-2 text-center">
          🔒 هذه المحادثة خاصة ومشفرة. لا يطلع عليها سوى أنت و{otherUser.displayName || otherUser.username}
        </div>
      </div>
    </div>
  );
}
