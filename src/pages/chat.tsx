import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { 
  Send, 
  ArrowLeft, 
  MessageCircle, 
  Users, 
  User, 
  Circle, 
  WifiOff,
  Star,
  StarOff,
  X,
  Search,
  AtSign,
  Bot,
  Shield,
  Copy,
  Check,
  Gift,
  Inbox,
  Smile,
  Trash2,
  Link2,
  Landmark,
  MessageSquare,
  Image,
  File,
  Upload,
  Paperclip,
  Download,
  Eye,
  Calendar
} from "lucide-react";

interface Message {
  id: number;
  username: string;
  userId: number;
  text: string;
  timestamp: Date;
  isAdmin?: boolean;
  isPrivate?: boolean;
  recipientId?: number;
  mentions?: string[];
  isSystem?: boolean;
  reactions?: { [key: string]: number };
  deleted?: boolean;
  messageId?: string;
  isNote?: boolean;
  file?: {
    name: string;
    type: string;
    size: number;
    data: string;
    url?: string;
  };
  replyTo?: number;
}

interface OnlineUser {
  userId: number;
  username: string;
  lastActive: Date;
  isOnline: boolean;
  isAdmin?: boolean;
  bio?: string;
  joinedDate?: string;
  displayName?: string;
  points?: number;
}

interface Favorite {
  userId: number;
  username: string;
  addedAt: Date;
}

const REACTIONS = [
  { emoji: "👍", label: "أعجبني" },
  { emoji: "❤️", label: "حب" },
  { emoji: "😂", label: "ضحك" },
  { emoji: "😮", label: "مذهل" },
  { emoji: "😢", label: "حزين" },
  { emoji: "😡", label: "غاضب" }
];

const BotMessages = {
  welcome: ["👋 مرحباً بك في الدردشة!"],
  rules: ["📋 **قوانين الدردشة:**", "1️⃣ لا تشارك روابط", "2️⃣ احترم الأعضاء", "3️⃣ لا تستخدم ألفاظ غير لائقة"],
  help: ["🆘 **مساعد الدردشة:**", "• @username - للإشارة", "• /rules - القوانين", "• /help - المساعدة", "• /online - المتصلين"],
  spam: "🚫 ممنوع نشر الروابط!",
  mention: (username: string) => `🔔 تمت الإشارة إليك بواسطة @${username}`,
  gift: (sender: string, receiver: string, amount: number) => 
    `🎁 ${sender} أهدى ${amount} نقطة لـ ${receiver}!`
};

export default function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [isConnected, setIsConnected] = useState(true);
  const [selectedUser, setSelectedUser] = useState<OnlineUser | null>(null);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPrivateChat, setIsPrivateChat] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftAmount, setGiftAmount] = useState(0);
  const [giftLoading, setGiftLoading] = useState(false);
  const [showReactions, setShowReactions] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; messageId: number } | null>(null);
  const [showMyMessages, setShowMyMessages] = useState(false);
  const [fileInput, setFileInput] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentDate, setCurrentDate] = useState<string>("");

  // تحميل الرسائل من localStorage
  useEffect(() => {
    loadMessages();
    loadOnlineUsers();
    loadFavorites();
    
    setTimeout(() => {
      sendBotMessage(BotMessages.welcome[0]);
      setTimeout(() => sendBotMessage(BotMessages.rules.join('\n')), 1500);
    }, 1000);
    
    const interval = setInterval(() => {
      updateOnlineStatus();
      loadOnlineUsers();
    }, 30000);

    const handleOnline = () => setIsConnected(true);
    const handleOffline = () => setIsConnected(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // حفظ الرسائل عند التغيير
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('chat_messages', JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadFavorites = () => {
    try {
      const saved = localStorage.getItem('chat_favorites');
      if (saved) {
        const parsed = JSON.parse(saved);
        setFavorites(parsed.map((f: any) => ({
          ...f,
          addedAt: new Date(f.addedAt)
        })));
      }
    } catch (error) {
      console.error("Error loading favorites:", error);
    }
  };

  const loadOnlineUsers = () => {
    try {
      const saved = localStorage.getItem('online_users');
      if (saved) {
        const parsed = JSON.parse(saved);
        setOnlineUsers(parsed.map((u: any) => ({
          ...u,
          lastActive: new Date(u.lastActive)
        })));
      } else {
        const defaultUsers: OnlineUser[] = [
          { 
            userId: 1, 
            username: "Admin", 
            displayName: "Administrator",
            lastActive: new Date(), 
            isOnline: true, 
            isAdmin: true,
            bio: "مدير الموقع 🚀",
            joinedDate: "2024-01-01",
            points: 999999
          }
        ];
        setOnlineUsers(defaultUsers);
        localStorage.setItem('online_users', JSON.stringify(defaultUsers));
      }
    } catch (error) {
      console.error("Error loading online users:", error);
    }
  };

  const updateOnlineStatus = () => {
    if (!user) return;

    const updatedUsers = onlineUsers.map(u => {
      const timeDiff = Date.now() - new Date(u.lastActive).getTime();
      const isOnline = timeDiff < 300000;
      return { ...u, isOnline };
    });

    const currentUserIndex = updatedUsers.findIndex(u => u.userId === user.id);
    if (currentUserIndex !== -1) {
      updatedUsers[currentUserIndex] = {
        ...updatedUsers[currentUserIndex],
        username: user.username,
        displayName: user.displayName || user.username,
        lastActive: new Date(),
        isOnline: true,
        isAdmin: user.role === 'admin',
        points: user.points
      };
    } else {
      updatedUsers.push({
        userId: user.id,
        username: user.username,
        displayName: user.displayName || user.username,
        lastActive: new Date(),
        isOnline: true,
        isAdmin: user.role === 'admin',
        bio: "مستخدم جديد",
        joinedDate: new Date().toISOString().split('T')[0],
        points: user.points
      });
    }

    setOnlineUsers(updatedUsers);
    localStorage.setItem('online_users', JSON.stringify(updatedUsers));
  };

  const updateUserActivity = () => {
    if (!user) return;
    
    const updatedUsers = onlineUsers.map(u => {
      if (u.userId === user.id) {
        return { ...u, lastActive: new Date(), isOnline: true };
      }
      return u;
    });

    setOnlineUsers(updatedUsers);
    localStorage.setItem('online_users', JSON.stringify(updatedUsers));
  };

  const loadMessages = () => {
    try {
      const saved = localStorage.getItem('chat_messages');
      if (saved) {
        const parsed = JSON.parse(saved);
        const messagesWithDates = parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }));
        setMessages(messagesWithDates);
        updateDateSeparators(messagesWithDates);
      } else {
        const welcomeMessages: Message[] = [
          {
            id: 1,
            username: "Admin",
            userId: 1,
            text: "👋 مرحباً بك في غرفة الدردشة!",
            timestamp: new Date(),
            isAdmin: true,
            messageId: `msg_${Date.now()}`
          },
          {
            id: 2,
            username: "Admin",
            userId: 1,
            text: "💬 يمكنك التحدث مع المجتمع هنا",
            timestamp: new Date(Date.now() - 1000),
            isAdmin: true,
            messageId: `msg_${Date.now() + 1}`
          }
        ];
        setMessages(welcomeMessages);
        localStorage.setItem('chat_messages', JSON.stringify(welcomeMessages));
        updateDateSeparators(welcomeMessages);
      }
    } catch (error) {
      console.error("Error loading messages:", error);
    }
  };

  const updateDateSeparators = (msgs: Message[]) => {
    if (msgs.length === 0) {
      setCurrentDate("");
      return;
    }
    const lastMsg = msgs[msgs.length - 1];
    const date = lastMsg.timestamp.toLocaleDateString('ar-SA', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    setCurrentDate(date);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const sendBotMessage = (text: string) => {
    const botMessage: Message = {
      id: Date.now() + Math.random(),
      username: "🤖 Bot",
      userId: 0,
      text: text,
      timestamp: new Date(),
      isAdmin: true,
      isSystem: true,
      messageId: `msg_${Date.now()}`
    };
    
    const updatedMessages = [...messages, botMessage];
    setMessages(updatedMessages);
    localStorage.setItem('chat_messages', JSON.stringify(updatedMessages));
    updateDateSeparators(updatedMessages);
  };

  const hasLinks = (text: string): boolean => {
    const urlPattern = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,})/g;
    return urlPattern.test(text);
  };

  const extractMentions = (text: string): string[] => {
    const mentionPattern = /@(\w+)/g;
    const matches = text.match(mentionPattern);
    if (!matches) return [];
    return matches.map(m => m.substring(1));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024 * 1024) {
      alert('❌ حجم الملف يتجاوز 2GB');
      return;
    }

    setFileInput(file);
    setIsUploading(true);
    setUploadProgress(0);

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const newMessage: Message = {
        id: Date.now(),
        username: user?.displayName || user?.username || "مستخدم",
        userId: user?.id || 0,
        text: `📎 أرسل ملف: ${file.name}`,
        timestamp: new Date(),
        isAdmin: user?.role === 'admin',
        isPrivate: !!selectedUser,
        recipientId: selectedUser?.userId,
        messageId: `msg_${Date.now()}`,
        file: {
          name: file.name,
          type: file.type,
          size: file.size,
          data: dataUrl
        }
      };

      const updatedMessages = [...messages, newMessage];
      setMessages(updatedMessages);
      localStorage.setItem('chat_messages', JSON.stringify(updatedMessages));
      updateDateSeparators(updatedMessages);
      setIsUploading(false);
      setUploadProgress(100);
      setFileInput(null);
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    reader.onprogress = (event) => {
      if (event.total > 0) {
        const progress = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(progress);
      }
    };

    reader.readAsDataURL(file);
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <Image className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
  };

  const sendMessage = () => {
    if (!input.trim() || !user) return;
    if (loading) return;

    if (hasLinks(input)) {
      alert('🚫 ممنوع نشر الروابط في الدردشة!');
      sendBotMessage(BotMessages.spam);
      setInput("");
      return;
    }

    setLoading(true);

    const mentions = extractMentions(input);
    
    const newMessage: Message = {
      id: Date.now(),
      username: user.displayName || user.username,
      userId: user.id,
      text: input.trim(),
      timestamp: new Date(),
      isAdmin: user.role === 'admin',
      isPrivate: !!selectedUser,
      recipientId: selectedUser?.userId,
      mentions: mentions,
      messageId: `msg_${Date.now()}`
    };

    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    localStorage.setItem('chat_messages', JSON.stringify(updatedMessages));
    updateDateSeparators(updatedMessages);
    setInput("");
    setLoading(false);
    
    updateUserActivity();

    mentions.forEach(mention => {
      const mentionedUser = onlineUsers.find(u => 
        u.username.toLowerCase() === mention.toLowerCase()
      );
      if (mentionedUser && mentionedUser.userId !== user.id) {
        const mentionMessage: Message = {
          id: Date.now() + Math.random(),
          username: "🤖 Bot",
          userId: 0,
          text: BotMessages.mention(user.displayName || user.username),
          timestamp: new Date(),
          isAdmin: true,
          isSystem: true,
          messageId: `msg_${Date.now()}`
        };
        const updated = [...messages, newMessage, mentionMessage];
        setMessages(updated);
        localStorage.setItem('chat_messages', JSON.stringify(updated));
        updateDateSeparators(updated);
      }
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      
      if (input.trim().startsWith('/')) {
        const command = input.trim().toLowerCase();
        if (command === '/rules') {
          sendBotMessage(BotMessages.rules.join('\n'));
          setInput("");
          return;
        } else if (command === '/help') {
          sendBotMessage(BotMessages.help.join('\n'));
          setInput("");
          return;
        } else if (command === '/online') {
          const onlineCount = onlineUsers.filter(u => u.isOnline).length;
          sendBotMessage(`🟢 المتصلون الآن: ${onlineCount} عضو`);
          setInput("");
          return;
        }
      }
      
      sendMessage();
    }
    if (e.key !== "Enter") {
      updateUserActivity();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
  };

  const isOwnMessage = (message: Message) => {
    return user && message.userId === user.id;
  };

  const openUserProfile = (userData: OnlineUser) => {
    if (!userData) return;
    setSelectedUser(userData);
    setShowUserProfile(true);
  };

  const toggleFavorite = (userId: number) => {
    const isFavorite = favorites.some(f => f.userId === userId);
    if (isFavorite) {
      const updated = favorites.filter(f => f.userId !== userId);
      setFavorites(updated);
      localStorage.setItem('chat_favorites', JSON.stringify(updated));
    } else {
      const userData = onlineUsers.find(u => u.userId === userId);
      if (userData) {
        const newFavorite = {
          userId: userData.userId,
          username: userData.username,
          addedAt: new Date()
        };
        const updated = [...favorites, newFavorite];
        setFavorites(updated);
        localStorage.setItem('chat_favorites', JSON.stringify(updated));
      }
    }
  };

  const startPrivateChat = (userData: OnlineUser) => {
    if (!userData) return;
    setSelectedUser(userData);
    setIsPrivateChat(true);
    setShowUserProfile(false);
  };

  const exitPrivateChat = () => {
    setSelectedUser(null);
    setIsPrivateChat(false);
  };

  const copyUsername = (username: string) => {
    navigator.clipboard.writeText(`@${username}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGift = async () => {
    if (!user || !selectedUser) return;
    
    if (user.id === selectedUser.userId) {
      alert('❌ لا يمكنك إهداء نفسك!');
      return;
    }

    if (giftAmount <= 0) {
      alert('❌ الرجاء إدخال مبلغ صحيح');
      return;
    }

    if (user.points < giftAmount) {
      alert(`❌ رصيدك غير كافٍ. لديك ${user.points} نقطة`);
      return;
    }

    setGiftLoading(true);

    const receiverAmount = Math.floor(giftAmount * 0.8);
    const treasuryAmount = Math.floor(giftAmount * 0.2);

    try {
      const users = JSON.parse(localStorage.getItem('app_users') || '[]');
      const senderIndex = users.findIndex((u: any) => u.id === user.id);
      const receiverIndex = users.findIndex((u: any) => u.id === selectedUser.userId);

      if (senderIndex !== -1 && receiverIndex !== -1) {
        users[senderIndex].points -= giftAmount;
        users[receiverIndex].points += receiverAmount;
        
        localStorage.setItem('app_users', JSON.stringify(users));
        localStorage.setItem(`user_points_${user.id}`, (user.points - giftAmount).toString());
        localStorage.setItem(`user_points_${selectedUser.userId}`, (selectedUser.points + receiverAmount).toString());

        const treasury = parseInt(localStorage.getItem('treasury') || '0');
        localStorage.setItem('treasury', (treasury + treasuryAmount).toString());

        sendBotMessage(`🎁 ${user.displayName || user.username} أهدى ${giftAmount} نقطة لـ ${selectedUser.displayName || selectedUser.username}!`);

        const updatedSender = { ...user, points: user.points - giftAmount };
        const updatedReceiver = { ...selectedUser, points: selectedUser.points + receiverAmount };
        
        setOnlineUsers(onlineUsers.map(u => {
          if (u.userId === user.id) return { ...u, points: updatedSender.points };
          if (u.userId === selectedUser.userId) return { ...u, points: updatedReceiver.points };
          return u;
        }));
        
        setSelectedUser(updatedReceiver);
        alert(`✅ تم إهداء ${giftAmount} نقطة لـ ${selectedUser.displayName || selectedUser.username}!`);
        setShowGiftModal(false);
        setGiftAmount(0);
      }
    } catch (error) {
      console.error("Error sending gift:", error);
      alert('❌ حدث خطأ أثناء إرسال الهدية');
    }

    setGiftLoading(false);
  };

  const addReaction = (messageId: number, emoji: string) => {
    const updatedMessages = messages.map(msg => {
      if (msg.id === messageId) {
        const reactions = msg.reactions || {};
        const currentCount = reactions[emoji] || 0;
        reactions[emoji] = currentCount + 1;
        return { ...msg, reactions };
      }
      return msg;
    });
    setMessages(updatedMessages);
    localStorage.setItem('chat_messages', JSON.stringify(updatedMessages));
    setShowReactions(null);
  };

  const deleteMessage = (messageId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذه الرسالة؟')) return;
    
    const updatedMessages = messages.map(msg => {
      if (msg.id === messageId) {
        return { ...msg, deleted: true, text: '🗑️ تم حذف هذه الرسالة' };
      }
      return msg;
    });
    setMessages(updatedMessages);
    localStorage.setItem('chat_messages', JSON.stringify(updatedMessages));
    setContextMenu(null);
  };

  const copyMessageLink = (messageId: number) => {
    const link = `${window.location.origin}/chat#msg-${messageId}`;
    navigator.clipboard.writeText(link);
    alert('✅ تم نسخ رابط الرسالة');
    setContextMenu(null);
  };

  const handleContextMenu = (e: React.MouseEvent, messageId: number) => {
    e.preventDefault();
    const msg = messages.find(m => m.id === messageId);
    if (!msg || msg.userId !== user?.id) return;
    setContextMenu({ x: e.clientX, y: e.clientY, messageId });
  };

  const filteredUsers = onlineUsers.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.bio?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const favoriteUsers = filteredUsers.filter(u => 
    favorites.some(f => f.userId === u.userId)
  );

  const otherUsers = filteredUsers.filter(u => 
    !favorites.some(f => f.userId === u.userId)
  );

  const onlineCount = onlineUsers.filter(u => u.isOnline).length;

  const myMessages = messages.filter(msg => 
    msg.userId === user?.id && !msg.isNote
  );

  const activeMessages = messages.filter(msg => !msg.deleted);

  // عرض فاصل التاريخ
  const renderDateSeparator = (date: Date) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const msgDate = new Date(date);
    msgDate.setHours(0, 0, 0, 0);
    
    const todayStr = today.toDateString();
    const msgDateStr = msgDate.toDateString();
    
    let label = "";
    if (msgDateStr === todayStr) {
      label = "اليوم";
    } else if (msgDateStr === yesterday.toDateString()) {
      label = "أمس";
    } else {
      label = msgDate.toLocaleDateString('ar-SA', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
    }
    
    return (
      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-border"></div>
        <span className="text-xs text-muted-foreground flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {label}
        </span>
        <div className="flex-1 h-px bg-border"></div>
      </div>
    );
  };

  // تجميع الرسائل حسب التاريخ
  const groupMessagesByDate = (msgs: Message[]) => {
    const groups: { [key: string]: Message[] } = {};
    msgs.forEach(msg => {
      const date = new Date(msg.timestamp);
      date.setHours(0, 0, 0, 0);
      const key = date.toISOString();
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(msg);
    });
    return groups;
  };

  const messageGroups = groupMessagesByDate(activeMessages);

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl">
      {/* رأس الصفحة */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-muted-foreground hover:text-white transition">
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <MessageCircle className="w-7 h-7 text-cyan-400" />
              💬 الدردشة العامة
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Users className="w-3 h-3" />
              {onlineCount} متصل الآن
              {!isConnected && (
                <span className="text-red-400 flex items-center gap-1">
                  <WifiOff className="w-3 h-3" />
                  غير متصل
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {user && (
            <button
              onClick={() => setShowMyMessages(!showMyMessages)}
              className={`px-3 py-1.5 rounded-lg text-sm transition flex items-center gap-1 ${
                showMyMessages 
                  ? 'bg-primary/20 text-primary' 
                  : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
              }`}
            >
              <Inbox className="w-4 h-4" />
              رسائلي ({myMessages.length})
            </button>
          )}
          {user && (
            <div className="text-sm text-muted-foreground flex items-center gap-2">
              <Circle className={`w-2 h-2 ${isConnected ? 'text-green-400' : 'text-red-400'} fill-current`} />
              {user.displayName || user.username}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* قائمة المستخدمين */}
        <div className="lg:col-span-1 bg-card border border-border rounded-2xl p-4 h-[600px] overflow-y-auto">
          <div className="flex items-center gap-2 mb-3">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="بحث عن مستخدم..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-background border border-border rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="space-y-3">
            {favoriteUsers.length > 0 && (
              <div>
                <h4 className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                  <Star className="w-3 h-3 text-yellow-400" />
                  المفضلة ({favoriteUsers.length})
                </h4>
                {favoriteUsers.map((u) => (
                  <UserItem
                    key={u.userId}
                    user={u}
                    isFavorite={true}
                    onToggleFavorite={() => toggleFavorite(u.userId)}
                    onClick={() => openUserProfile(u)}
                  />
                ))}
              </div>
            )}

            {otherUsers.length > 0 && (
              <div>
                {favoriteUsers.length > 0 && (
                  <h4 className="text-xs text-muted-foreground mb-2">المستخدمين</h4>
                )}
                {otherUsers.map((u) => (
                  <UserItem
                    key={u.userId}
                    user={u}
                    isFavorite={false}
                    onToggleFavorite={() => toggleFavorite(u.userId)}
                    onClick={() => openUserProfile(u)}
                  />
                ))}
              </div>
            )}

            {filteredUsers.length === 0 && (
              <div className="text-center text-muted-foreground text-sm py-4">
                لا يوجد مستخدمين
              </div>
            )}
          </div>
        </div>

        {/* صندوق الرسائل */}
        <div className="lg:col-span-3 bg-card border border-border rounded-2xl overflow-hidden">
          {/* رأس المحادثة */}
          <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-secondary/10">
            <div className="flex items-center gap-2">
              {showMyMessages ? (
                <span className="font-bold flex items-center gap-2">
                  <Inbox className="w-5 h-5 text-primary" />
                  رسائلي ({myMessages.length})
                </span>
              ) : isPrivateChat && selectedUser ? (
                <>
                  <Circle className={`w-2 h-2 ${selectedUser.isOnline ? 'text-green-400' : 'text-gray-500'} fill-current`} />
                  <span className="font-bold">{selectedUser.displayName || selectedUser.username}</span>
                  <span className="text-xs text-muted-foreground">(@{selectedUser.username})</span>
                  <span className="text-xs text-muted-foreground">(محادثة خاصة)</span>
                  <button
                    onClick={exitPrivateChat}
                    className="text-xs text-red-400 hover:text-red-300 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <span className="font-bold">💬 الدردشة العامة</span>
              )}
            </div>
            {!showMyMessages && isPrivateChat && selectedUser && (
              <button
                onClick={() => openUserProfile(selectedUser)}
                className="text-xs text-primary hover:underline"
              >
                عرض الملف
              </button>
            )}
          </div>

          <div className="h-[500px] overflow-y-auto p-4 space-y-3" onClick={() => setContextMenu(null)}>
            {showMyMessages ? (
              // عرض رسائلي (الملاحظات)
              myMessages.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <Inbox className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>لا توجد رسائل خاصة</p>
                  <p className="text-sm">رسائلك ستظهر هنا</p>
                </div>
              ) : (
                myMessages.map((msg) => {
                  const own = isOwnMessage(msg);
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${own ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl p-3 ${
                          own
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary/30 text-foreground'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-bold text-sm">{msg.username}</span>
                          <span className="text-[10px] opacity-50">
                            {formatTime(msg.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              // عرض الرسائل العامة مع فواصل التاريخ
              Object.keys(messageGroups).length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>لا توجد رسائل</p>
                  <p className="text-sm">كن أول من يكتب! 💬</p>
                </div>
              ) : (
                Object.keys(messageGroups).map((dateKey, index) => {
                  const msgs = messageGroups[dateKey];
                  const date = new Date(dateKey);
                  return (
                    <div key={dateKey}>
                      {index > 0 && renderDateSeparator(date)}
                      {msgs.map((msg) => {
                        const own = isOwnMessage(msg);
                        const isBot = msg.userId === 0;
                        const reactions = msg.reactions || {};
                        const reactionKeys = Object.keys(reactions);
                        const hasFile = msg.file !== undefined && msg.file !== null;
                        
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${own ? 'justify-end' : 'justify-start'} relative group`}
                            onContextMenu={(e) => handleContextMenu(e, msg.id)}
                          >
                            <div
                              className={`max-w-[80%] rounded-2xl p-3 ${
                                own
                                  ? 'bg-primary text-primary-foreground'
                                  : isBot
                                  ? 'bg-purple-500/20 border border-purple-500/30 text-purple-400'
                                  : msg.isAdmin
                                  ? 'bg-amber-500/20 border border-amber-500/30 text-amber-400'
                                  : 'bg-secondary/30 text-foreground'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="font-bold text-sm">
                                  {isBot ? '🤖' : ''} 
                                  {msg.isAdmin && !isBot ? '🛡️' : ''} 
                                  {msg.username}
                                </span>
                                {msg.isAdmin && !isBot && (
                                  <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded">
                                    مشرف
                                  </span>
                                )}
                                {msg.isPrivate && (
                                  <span className="text-[10px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded">
                                    خاص
                                  </span>
                                )}
                                {msg.mentions && msg.mentions.length > 0 && (
                                  <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
                                    @{msg.mentions.join(', @')}
                                  </span>
                                )}
                                {hasFile && (
                                  <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded">
                                    📎 ملف
                                  </span>
                                )}
                                <span className="text-[10px] opacity-50">
                                  {formatTime(msg.timestamp)}
                                </span>
                              </div>
                              <p className="text-sm whitespace-pre-wrap break-words">
                                {msg.text}
                              </p>
                              
                              {hasFile && msg.file && (
                                <div className="mt-2 p-2 bg-background/30 rounded-lg flex items-center gap-2">
                                  {getFileIcon(msg.file.type)}
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium truncate">{msg.file.name}</p>
                                    <p className="text-[10px] text-muted-foreground">{formatFileSize(msg.file.size)}</p>
                                  </div>
                                  {msg.file.data && (
                                    <a 
                                      href={msg.file.data} 
                                      download={msg.file.name}
                                      className="p-1 hover:bg-secondary/30 rounded transition"
                                      title="تحميل"
                                    >
                                      <Download className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                              )}
                              
                              {reactionKeys.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {reactionKeys.map((emoji) => (
                                    <span key={emoji} className="text-xs bg-background/30 px-1.5 py-0.5 rounded-full">
                                      {emoji} {reactions[emoji]}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            {!msg.deleted && !showMyMessages && !msg.isNote && (
                              <button
                                onClick={() => setShowReactions(showReactions === msg.id ? null : msg.id)}
                                className="absolute -bottom-2 -right-2 opacity-0 group-hover:opacity-100 transition bg-card border border-border rounded-full p-1 hover:bg-secondary/30"
                              >
                                <Smile className="w-3 h-3 text-muted-foreground" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })
              )
            )}
            <div ref={messagesEndRef} />
          </div>

          {showReactions !== null && (
            <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-card border border-border rounded-xl shadow-2xl p-2 flex gap-1 z-50">
              {REACTIONS.map((r) => (
                <button
                  key={r.emoji}
                  onClick={() => addReaction(showReactions, r.emoji)}
                  className="p-2 hover:bg-secondary/30 rounded-lg transition text-xl"
                  title={r.label}
                >
                  {r.emoji}
                </button>
              ))}
              <button
                onClick={() => setShowReactions(null)}
                className="p-2 hover:bg-secondary/30 rounded-lg transition text-muted-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {contextMenu && (
            <div 
              className="fixed bg-card border border-border rounded-xl shadow-2xl p-1 z-50 min-w-[180px]"
              style={{ top: contextMenu.y, left: contextMenu.x }}
            >
              <button
                onClick={() => deleteMessage(contextMenu.messageId)}
                className="w-full px-3 py-2 text-sm text-red-400 hover:bg-red-500/20 rounded-lg transition flex items-center gap-2 text-right"
              >
                <Trash2 className="w-4 h-4" />
                حذف الرسالة
              </button>
              <button
                onClick={() => copyMessageLink(contextMenu.messageId)}
                className="w-full px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/30 rounded-lg transition flex items-center gap-2 text-right"
              >
                <Link2 className="w-4 h-4" />
                نسخ رابط الرسالة
              </button>
            </div>
          )}

          {user ? (
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <div className="flex-1 flex gap-2">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder={showMyMessages ? "📝 اكتب ملاحظة جديدة..." : isPrivateChat && selectedUser ? `اكتب رسالة خاصة لـ ${selectedUser.displayName || selectedUser.username}...` : "اكتب رسالتك..."}
                    className="flex-1 p-3 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary resize-none"
                    rows={2}
                    disabled={loading || !isConnected}
                  />
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                      title="رفع ملف"
                    >
                      <Paperclip className="w-5 h-5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                </div>
                <button
                  onClick={sendMessage}
                  disabled={loading || !input.trim() || !isConnected || showMyMessages}
                  className="px-5 py-2 bg-primary rounded-xl hover:bg-primary/90 transition disabled:opacity-50 flex items-center gap-2 self-end"
                >
                  <Send className="w-4 h-4" />
                  إرسال
                </button>
              </div>
              {isUploading && (
                <div className="mt-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Upload className="w-3 h-3 animate-pulse" />
                    جاري رفع الملف...
                    <span className="font-bold">{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-1 bg-secondary/20 rounded-full mt-1 overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                <span>
                  {showMyMessages ? (
                    "📝 ملاحظاتك الشخصية - لا تظهر للآخرين"
                  ) : isPrivateChat && selectedUser ? (
                    `🔒 محادثة خاصة مع ${selectedUser.displayName || selectedUser.username}`
                  ) : (
                    "💡 استخدم @ للإشارة، /rules للقوانين، /help للمساعدة"
                  )}
                </span>
                <span className="flex items-center gap-1">
                  <Bot className="w-3 h-3" />
                  بوت مساعد نشط
                </span>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center bg-secondary/10 border-t border-border">
              <p className="text-muted-foreground">
                🔐 يرجى{' '}
                <Link href="/login" className="text-primary hover:underline">
                  تسجيل الدخول
                </Link>
                {' '}للمشاركة في الدردشة
              </p>
            </div>
          )}
        </div>
      </div>

      {/* نافذة الملف الشخصي */}
      {showUserProfile && selectedUser && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <User className="w-6 h-6 text-primary" />
                ملف المستخدم
              </h2>
              <button
                onClick={() => setShowUserProfile(false)}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center text-2xl">
                  {selectedUser.displayName?.[0]?.toUpperCase() || selectedUser.username[0].toUpperCase()}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-lg">{selectedUser.displayName || selectedUser.username}</p>
                    <button
                      onClick={() => copyUsername(selectedUser.username)}
                      className="text-muted-foreground hover:text-white transition p-1"
                      title="نسخ اسم المستخدم"
                    >
                      {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <AtSign className="w-3 h-3" />
                    {selectedUser.username}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Circle className={`w-2 h-2 ${selectedUser.isOnline ? 'text-green-400' : 'text-gray-500'} fill-current`} />
                    <span className="text-sm text-muted-foreground">
                      {selectedUser.isOnline ? '🟢 متصل الآن' : '⚫ غير متصل'}
                    </span>
                  </div>
                </div>
              </div>

              {selectedUser.isAdmin && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2 text-center">
                  <span className="text-sm text-amber-400">🛡️ مشرف</span>
                </div>
              )}

              {selectedUser.bio && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">📝 نبذة</p>
                  <p className="text-sm">{selectedUser.bio}</p>
                </div>
              )}

              {selectedUser.joinedDate && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">📅 تاريخ الانضمام</p>
                  <p className="text-sm">{selectedUser.joinedDate}</p>
                </div>
              )}

              {selectedUser.points !== undefined && selectedUser.points !== null && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">⭐ النقاط</p>
                  <p className="text-sm font-bold text-amber-400">{selectedUser.points.toLocaleString()}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-4 border-t border-border">
                <button
                  onClick={() => {
                    if (user?.id === selectedUser.userId) {
                      alert('❌ لا يمكنك بدء محادثة مع نفسك');
                      return;
                    }
                    startPrivateChat(selectedUser);
                    setShowUserProfile(false);
                  }}
                  className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  محادثة خاصة
                </button>
                <button
                  onClick={() => {
                    if (user?.id === selectedUser.userId) {
                      alert('❌ لا يمكنك إهداء نفسك');
                      return;
                    }
                    setShowGiftModal(true);
                  }}
                  className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition flex items-center gap-2"
                >
                  <Gift className="w-4 h-4" />
                  إهداء نقاط
                </button>
                <button
                  onClick={() => toggleFavorite(selectedUser.userId)}
                  className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
                    favorites.some(f => f.userId === selectedUser.userId)
                      ? 'bg-yellow-500/20 text-yellow-400'
                      : 'bg-secondary/20 text-muted-foreground hover:bg-secondary/30'
                  }`}
                >
                  {favorites.some(f => f.userId === selectedUser.userId) ? (
                    <Star className="w-4 h-4 fill-current" />
                  ) : (
                    <StarOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* مودال إهداء النقاط */}
      {showGiftModal && selectedUser && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Gift className="w-6 h-6 text-green-400" />
                🎁 إهداء نقاط
              </h2>
              <button
                onClick={() => {
                  setShowGiftModal(false);
                  setGiftAmount(0);
                }}
                className="text-muted-foreground hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-secondary/10 rounded-xl p-3">
                <p className="text-sm text-muted-foreground">إلى:</p>
                <p className="font-bold">{selectedUser.displayName || selectedUser.username}</p>
                <p className="text-xs text-muted-foreground">@{selectedUser.username}</p>
              </div>

              <div>
                <label className="text-sm text-muted-foreground mb-1 block">
                  عدد النقاط للإهداء
                </label>
                <input
                  type="number"
                  value={giftAmount}
                  onChange={(e) => setGiftAmount(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary"
                  min={1}
                  max={user?.points || 0}
                  placeholder={`الحد الأقصى: ${user?.points || 0} نقطة`}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  ⚠️ سيتم خصم 20% كرسوم للموقع (80% تصل للمستلم)
                </p>
              </div>

              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                <p className="text-sm text-muted-foreground">ملخص:</p>
                <div className="flex justify-between text-sm mt-1">
                  <span>المبلغ المرسل:</span>
                  <span className="font-bold text-amber-400">{giftAmount} نقطة</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>يصل للمستلم (80%):</span>
                  <span className="font-bold text-green-400">{Math.floor(giftAmount * 0.8)} نقطة</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>رسوم الموقع (20%):</span>
                  <span className="font-bold text-blue-400">{Math.floor(giftAmount * 0.2)} نقطة</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowGiftModal(false);
                    setGiftAmount(0);
                  }}
                  className="flex-1 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleGift}
                  disabled={giftLoading || giftAmount <= 0 || !user || user.points < giftAmount}
                  className="flex-1 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:from-green-600 hover:to-emerald-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {giftLoading ? "جاري..." : <> <Gift className="w-4 h-4" /> إرسال الهدية </>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ======== مكون مستخدم ========
function UserItem({ user, isFavorite, onToggleFavorite, onClick }: any) {
  const handleClick = () => {
    if (onClick) {
      onClick(user);
    }
  };

  return (
    <div 
      className="flex items-center gap-2 p-2 rounded-lg hover:bg-secondary/20 transition cursor-pointer group"
      onClick={handleClick}
    >
      <Circle className={`w-2 h-2 ${user.isOnline ? 'text-green-400' : 'text-gray-500'} fill-current flex-shrink-0`} />
      <div className="flex-1 min-w-0">
        <span className="text-sm truncate block">{user.displayName || user.username}</span>
        <span className="text-[10px] text-muted-foreground">@{user.username}</span>
      </div>
      {user.isAdmin && (
        <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded flex-shrink-0">مشرف</span>
      )}
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (onToggleFavorite) onToggleFavorite();
        }}
        className="opacity-0 group-hover:opacity-100 transition flex-shrink-0"
      >
        {isFavorite ? (
          <Star className="w-3 h-3 text-yellow-400 fill-current" />
        ) : (
          <StarOff className="w-3 h-3 text-muted-foreground hover:text-yellow-400" />
        )}
      </button>
    </div>
  );
}