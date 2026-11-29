import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useLanguage } from "@/components/Layout";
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
  Calendar,
  Sun,
  Moon,
  Laptop,
  ChevronDown,
  Book
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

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
  { emoji: "👍", labelAr: "أعجبني", labelEn: "Like" },
  { emoji: "❤️", labelAr: "حب", labelEn: "Love" },
  { emoji: "😂", labelAr: "ضحك", labelEn: "Laugh" },
  { emoji: "😮", labelAr: "مذهل", labelEn: "Amazing" },
  { emoji: "😢", labelAr: "حزين", labelEn: "Sad" },
  { emoji: "😡", labelAr: "غاضب", labelEn: "Angry" }
];

export default function ChatPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('chat_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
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

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('chat'));

  const userRef = useRef(user);
  userRef.current = user;

  // تطبيق الثيم
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(prefersDark ? 'dark' : 'light');
        root.style.colorScheme = prefersDark ? 'dark' : 'light';
        root.style.backgroundColor = prefersDark ? '#0a0a0a' : '#f5f5f5';
        root.style.color = prefersDark ? '#ffffff' : '#1a1a1a';
      } else if (theme === 'dark') {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
        root.style.backgroundColor = '#0a0a0a';
        root.style.color = '#ffffff';
      } else if (theme === 'light') {
        root.classList.add('light');
        root.style.colorScheme = 'light';
        root.style.backgroundColor = '#f5f5f5';
        root.style.color = '#1a1a1a';
      }
      localStorage.setItem('chat_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // تحميل الرسائل من localStorage
  useEffect(() => {
    loadMessages();
    loadOnlineUsers();
    loadFavorites();
    
    let welcomeTimer2: ReturnType<typeof setTimeout> | undefined;
    const welcomeTimer1 = setTimeout(() => {
      sendBotMessage(language === 'ar' ? "👋 مرحباً بك في الدردشة!" : "👋 Welcome to the chat!");
      welcomeTimer2 = setTimeout(() => sendBotMessage(language === 'ar' ? "📋 **قوانين الدردشة:**\n1️⃣ لا تشارك روابط\n2️⃣ احترم الأعضاء\n3️⃣ لا تستخدم ألفاظ غير لائقة" : "📋 **Chat Rules:**\n1️⃣ No sharing links\n2️⃣ Respect members\n3️⃣ No inappropriate language"), 1500);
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
      clearTimeout(welcomeTimer1);
      if (welcomeTimer2) clearTimeout(welcomeTimer2);
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [language]);

  // حفظ الرسائل عند التغيير
  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem('chat_messages', JSON.stringify(messages));
      } catch (error) {
        console.error("Error saving messages:", error);
      }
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
            bio: language === 'ar' ? "مدير الموقع 🚀" : "Site Admin 🚀",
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
    const user = userRef.current;
    if (!user) return;

    let currentUsers: OnlineUser[] = onlineUsers;
    try {
      const saved = localStorage.getItem('online_users');
      if (saved) currentUsers = JSON.parse(saved);
    } catch {
      currentUsers = onlineUsers;
    }

    const updatedUsers = currentUsers.map(u => {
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
        bio: language === 'ar' ? "مستخدم جديد" : "New user",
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

  useEffect(() => {
    // messages from other users arrive through the server sync
    const onStorage = (e: StorageEvent) => { if (e.key === 'chat_messages') loadMessages(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // ✅ إذا كانت الصيانة مفعلة على الدردشة (بعد جميع الـ hooks)
  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="chat" />;
  }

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
            text: language === 'ar' ? "👋 مرحباً بك في غرفة الدردشة!" : "👋 Welcome to the chat room!",
            timestamp: new Date(),
            isAdmin: true,
            messageId: `msg_${Date.now()}`
          },
          {
            id: 2,
            username: "Admin",
            userId: 1,
            text: language === 'ar' ? "💬 يمكنك التحدث مع المجتمع هنا" : "💬 You can chat with the community here",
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
    const date = lastMsg.timestamp.toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', { 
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
    
    setMessages(prev => [...prev, botMessage]);
    updateDateSeparators([botMessage]);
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
      alert(language === 'ar' ? '❌ حجم الملف يتجاوز 2GB' : '❌ File size exceeds 2GB');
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
        text: language === 'ar' ? `📎 أرسل ملف: ${file.name}` : `📎 Sent file: ${file.name}`,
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
      try {
        localStorage.setItem('chat_messages', JSON.stringify(updatedMessages));
        setMessages(updatedMessages);
        updateDateSeparators(updatedMessages);
      } catch {
        alert(language === 'ar' ? '❌ الملف كبير جداً للحفظ' : '❌ File is too large to store');
      }
      setIsUploading(false);
      setUploadProgress(100);
      setFileInput(null);
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    reader.onerror = () => {
      setIsUploading(false);
      setFileInput(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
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
      alert(language === 'ar' ? '🚫 ممنوع نشر الروابط في الدردشة!' : '🚫 No links allowed in chat!');
      sendBotMessage(language === 'ar' ? '🚫 ممنوع نشر الروابط!' : '🚫 No links allowed!');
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
          text: language === 'ar' ? `🔔 تمت الإشارة إليك بواسطة @${user.displayName || user.username}` : `🔔 You were mentioned by @${user.displayName || user.username}`,
          timestamp: new Date(),
          isAdmin: true,
          isSystem: true,
          messageId: `msg_${Date.now()}`
        };
        setMessages(prev => [...prev, mentionMessage]);
      }
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      
      if (input.trim().startsWith('/')) {
        const command = input.trim().toLowerCase();
        if (command === '/rules') {
          sendBotMessage(language === 'ar' ? "📋 **قوانين الدردشة:**\n1️⃣ لا تشارك روابط\n2️⃣ احترم الأعضاء\n3️⃣ لا تستخدم ألفاظ غير لائقة" : "📋 **Chat Rules:**\n1️⃣ No sharing links\n2️⃣ Respect members\n3️⃣ No inappropriate language");
          setInput("");
          return;
        } else if (command === '/help') {
          sendBotMessage(language === 'ar' ? "🆘 **مساعد الدردشة:**\n• @username - للإشارة\n• /rules - القوانين\n• /help - المساعدة\n• /online - المتصلين" : "🆘 **Chat Help:**\n• @username - mention\n• /rules - rules\n• /help - help\n• /online - online users");
          setInput("");
          return;
        } else if (command === '/online') {
          const onlineCount = onlineUsers.filter(u => u.isOnline).length;
          sendBotMessage(language === 'ar' ? `🟢 المتصلون الآن: ${onlineCount} عضو` : `🟢 Online now: ${onlineCount} members`);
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
    return date.toLocaleTimeString(language === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' });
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
      alert(language === 'ar' ? '❌ لا يمكنك إهداء نفسك!' : '❌ You cannot gift yourself!');
      return;
    }

    if (giftAmount <= 0) {
      alert(language === 'ar' ? '❌ الرجاء إدخال مبلغ صحيح' : '❌ Please enter a valid amount');
      return;
    }

    if (user.points < giftAmount) {
      alert(language === 'ar' ? `❌ رصيدك غير كافٍ. لديك ${user.points} نقطة` : `❌ Insufficient balance. You have ${user.points} points`);
      return;
    }

    setGiftLoading(true);

    const receiverAmount = Math.floor(giftAmount * 0.8);

    try {
      // الخادم ينفذ التحويل ويستقطع الرسوم (20%) للخزنة
      await api<{ points: number; received: number; fee: number }>("POST", "/api/points/transfer", {
        toUserId: selectedUser.userId,
        amount: giftAmount,
      });
      {
        sendBotMessage(`🎁 ${user.displayName || user.username} ${language === 'ar' ? 'أهدى' : 'gifted'} ${giftAmount} ${language === 'ar' ? 'نقطة' : 'points'} ${language === 'ar' ? 'لـ' : 'to'} ${selectedUser.displayName || selectedUser.username}!`);

        const updatedSender = { ...user, points: user.points - giftAmount };
        const updatedReceiver = { ...selectedUser, points: (selectedUser.points || 0) + receiverAmount };
        
        setOnlineUsers(onlineUsers.map(u => {
          if (u.userId === user.id) return { ...u, points: updatedSender.points };
          if (u.userId === selectedUser.userId) return { ...u, points: updatedReceiver.points };
          return u;
        }));
        
        setSelectedUser(updatedReceiver);
        alert(language === 'ar' ? `✅ تم إهداء ${giftAmount} نقطة لـ ${selectedUser.displayName || selectedUser.username}!` : `✅ Gifted ${giftAmount} points to ${selectedUser.displayName || selectedUser.username}!`);
        setShowGiftModal(false);
        setGiftAmount(0);
      }
    } catch (error) {
      console.error("Error sending gift:", error);
      alert(language === 'ar' ? '❌ تعذر إرسال الهدية. تحقق من رصيدك وحاول مرة أخرى' : '❌ Could not send the gift. Check your balance and try again');
    }

    setGiftLoading(false);
  };

  const addReaction = (messageId: number, emoji: string) => {
    const updatedMessages = messages.map(msg => {
      if (msg.id === messageId) {
        const reactions = { ...(msg.reactions || {}) };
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
    if (!confirm(language === 'ar' ? 'هل أنت متأكد من حذف هذه الرسالة؟' : 'Are you sure you want to delete this message?')) return;
    
    const updatedMessages = messages.map(msg => {
      if (msg.id === messageId) {
        return { ...msg, deleted: true, text: language === 'ar' ? '🗑️ تم حذف هذه الرسالة' : '🗑️ This message was deleted' };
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
    alert(language === 'ar' ? '✅ تم نسخ رابط الرسالة' : '✅ Message link copied');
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

  const activeMessages = messages.filter(msg =>
    !msg.deleted &&
    (!msg.isPrivate || msg.userId === user?.id || msg.recipientId === user?.id)
  );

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
      label = language === 'ar' ? "اليوم" : "Today";
    } else if (msgDateStr === yesterday.toDateString()) {
      label = language === 'ar' ? "أمس" : "Yesterday";
    } else {
      label = msgDate.toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', { 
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

  // ترجمات
  const tChat = {
    chatTitle: language === 'ar' ? '💬 الدردشة العامة' : '💬 Public Chat',
    onlineNow: language === 'ar' ? 'متصل الآن' : 'online now',
    disconnected: language === 'ar' ? 'غير متصل' : 'Disconnected',
    myMessages: language === 'ar' ? 'رسائلي' : 'My Messages',
    searchUsers: language === 'ar' ? 'بحث عن مستخدم...' : 'Search users...',
    noUsers: language === 'ar' ? 'لا يوجد مستخدمين' : 'No users found',
    privateChat: language === 'ar' ? 'محادثة خاصة' : 'Private chat',
    favorites: language === 'ar' ? 'المفضلة' : 'Favorites',
    users: language === 'ar' ? 'المستخدمين' : 'Users',
    typeMessage: language === 'ar' ? 'اكتب رسالتك...' : 'Type your message...',
    send: language === 'ar' ? 'إرسال' : 'Send',
    botActive: language === 'ar' ? 'بوت مساعد نشط' : 'Bot active',
    loginToChat: language === 'ar' ? 'يرجى تسجيل الدخول للمشاركة في الدردشة' : 'Please login to join the chat',
    noMessages: language === 'ar' ? 'لا توجد رسائل' : 'No messages',
    beFirst: language === 'ar' ? 'كن أول من يكتب! 💬' : 'Be the first to write! 💬',
    userProfile: language === 'ar' ? 'ملف المستخدم' : 'User Profile',
    online: language === 'ar' ? 'متصل الآن' : 'Online now',
    offline: language === 'ar' ? 'غير متصل' : 'Offline',
    adminBadge: language === 'ar' ? 'مشرف' : 'Admin',
    bio: language === 'ar' ? 'نبذة' : 'Bio',
    joined: language === 'ar' ? 'تاريخ الانضمام' : 'Joined',
    pointsLabel: language === 'ar' ? 'النقاط' : 'Points',
    privateChatWith: language === 'ar' ? 'محادثة خاصة مع' : 'Private chat with',
    giftPoints: language === 'ar' ? 'إهداء نقاط' : 'Gift Points',
    addToFavorites: language === 'ar' ? 'إضافة للمفضلة' : 'Add to favorites',
    removeFromFavorites: language === 'ar' ? 'إزالة من المفضلة' : 'Remove from favorites',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
  };

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      {/* ✅ خلفية متحركة */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-pink-900/20 animate-gradient-xy"></div>
      
      {/* جسيمات متحركة */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(25)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1.5 h-1.5 bg-primary/20 rounded-full animate-float"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animationDuration: `${3 + Math.random() * 5}s`,
              animationDelay: `${Math.random() * 5}s`,
              width: `${2 + Math.random() * 4}px`,
              height: `${2 + Math.random() * 4}px`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 container mx-auto px-4 py-6 max-w-6xl">
        {/* رأس الصفحة */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-muted-foreground hover:text-white transition">
              <ArrowLeft className="w-6 h-6" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <MessageCircle className="w-7 h-7 text-cyan-400" />
                {tChat.chatTitle}
              </h1>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Users className="w-3 h-3" />
                {onlineCount} {tChat.onlineNow}
                {!isConnected && (
                  <span className="text-red-400 flex items-center gap-1">
                    <WifiOff className="w-3 h-3" />
                    {tChat.disconnected}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* زر الثيم */}
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tChat.dark : theme === 'light' ? tChat.light : tChat.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tChat.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tChat.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tChat.system}
                  </button>
                </div>
              )}
            </div>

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
                {tChat.myMessages} ({myMessages.length})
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
          <div className="lg:col-span-1 bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-4 h-[600px] overflow-y-auto">
            <div className="flex items-center gap-2 mb-3">
              <Search className="w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder={tChat.searchUsers}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-background/50 border border-border rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="space-y-3">
              {favoriteUsers.length > 0 && (
                <div>
                  <h4 className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-400" />
                    {tChat.favorites} ({favoriteUsers.length})
                  </h4>
                  {favoriteUsers.map((u) => (
                    <UserItem
                      key={u.userId}
                      user={u}
                      isFavorite={true}
                      onToggleFavorite={() => toggleFavorite(u.userId)}
                      onClick={() => openUserProfile(u)}
                      language={language}
                    />
                  ))}
                </div>
              )}

              {otherUsers.length > 0 && (
                <div>
                  {favoriteUsers.length > 0 && (
                    <h4 className="text-xs text-muted-foreground mb-2">{tChat.users}</h4>
                  )}
                  {otherUsers.map((u) => (
                    <UserItem
                      key={u.userId}
                      user={u}
                      isFavorite={false}
                      onToggleFavorite={() => toggleFavorite(u.userId)}
                      onClick={() => openUserProfile(u)}
                      language={language}
                    />
                  ))}
                </div>
              )}

              {filteredUsers.length === 0 && (
                <div className="text-center text-muted-foreground text-sm py-4">
                  {tChat.noUsers}
                </div>
              )}
            </div>
          </div>

          {/* صندوق الرسائل */}
          <div className="lg:col-span-3 bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl overflow-hidden">
            {/* رأس المحادثة */}
            <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-secondary/10">
              <div className="flex items-center gap-2">
                {showMyMessages ? (
                  <span className="font-bold flex items-center gap-2">
                    <Inbox className="w-5 h-5 text-primary" />
                    {tChat.myMessages} ({myMessages.length})
                  </span>
                ) : isPrivateChat && selectedUser ? (
                  <>
                    <Circle className={`w-2 h-2 ${selectedUser.isOnline ? 'text-green-400' : 'text-gray-500'} fill-current`} />
                    <span className="font-bold">{selectedUser.displayName || selectedUser.username}</span>
                    <span className="text-xs text-muted-foreground">(@{selectedUser.username})</span>
                    <span className="text-xs text-muted-foreground">({tChat.privateChat})</span>
                    <button
                      onClick={exitPrivateChat}
                      className="text-xs text-red-400 hover:text-red-300 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <span className="font-bold">💬 {language === 'ar' ? 'الدردشة العامة' : 'Public Chat'}</span>
                )}
              </div>
              {!showMyMessages && isPrivateChat && selectedUser && (
                <button
                  onClick={() => openUserProfile(selectedUser)}
                  className="text-xs text-primary hover:underline"
                >
                  {language === 'ar' ? 'عرض الملف' : 'View Profile'}
                </button>
              )}
            </div>

            <div className="h-[500px] overflow-y-auto p-4 space-y-3" onClick={() => setContextMenu(null)}>
              {showMyMessages ? (
                myMessages.length === 0 ? (
                  <div className="text-center text-muted-foreground py-12">
                    <Inbox className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p>{language === 'ar' ? 'لا توجد رسائل خاصة' : 'No private messages'}</p>
                    <p className="text-sm">{language === 'ar' ? 'رسائلك ستظهر هنا' : 'Your messages will appear here'}</p>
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
                Object.keys(messageGroups).length === 0 ? (
                  <div className="text-center text-muted-foreground py-12">
                    <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p>{tChat.noMessages}</p>
                    <p className="text-sm">{tChat.beFirst}</p>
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
                                      {language === 'ar' ? 'مشرف' : 'Admin'}
                                    </span>
                                  )}
                                  {msg.isPrivate && (
                                    <span className="text-[10px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded">
                                      {language === 'ar' ? 'خاص' : 'Private'}
                                    </span>
                                  )}
                                  {msg.mentions && msg.mentions.length > 0 && (
                                    <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">
                                      @{msg.mentions.join(', @')}
                                    </span>
                                  )}
                                  {hasFile && (
                                    <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded">
                                      📎 {language === 'ar' ? 'ملف' : 'File'}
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
                                        title={language === 'ar' ? 'تحميل' : 'Download'}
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
                    title={language === 'ar' ? r.labelAr : r.labelEn}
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
                  {language === 'ar' ? 'حذف الرسالة' : 'Delete Message'}
                </button>
                <button
                  onClick={() => copyMessageLink(contextMenu.messageId)}
                  className="w-full px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/30 rounded-lg transition flex items-center gap-2 text-right"
                >
                  <Link2 className="w-4 h-4" />
                  {language === 'ar' ? 'نسخ رابط الرسالة' : 'Copy Message Link'}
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
                      placeholder={showMyMessages ? (language === 'ar' ? "📝 اكتب ملاحظة جديدة..." : "📝 Write a new note...") : isPrivateChat && selectedUser ? `${tChat.privateChatWith} ${selectedUser.displayName || selectedUser.username}...` : tChat.typeMessage}
                      className="flex-1 p-3 bg-background/50 border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary resize-none"
                      rows={2}
                      disabled={loading || !isConnected}
                    />
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                        title={language === 'ar' ? 'رفع ملف' : 'Upload File'}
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
                    {tChat.send}
                  </button>
                </div>
                {isUploading && (
                  <div className="mt-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Upload className="w-3 h-3 animate-pulse" />
                      {language === 'ar' ? 'جاري رفع الملف...' : 'Uploading file...'}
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
                      language === 'ar' ? "📝 ملاحظاتك الشخصية - لا تظهر للآخرين" : "📝 Your private notes - not visible to others"
                    ) : isPrivateChat && selectedUser ? (
                      `🔒 ${tChat.privateChatWith} ${selectedUser.displayName || selectedUser.username}`
                    ) : (
                      language === 'ar' ? "💡 استخدم @ للإشارة، /rules للقوانين، /help للمساعدة" : "💡 Use @ to mention, /rules for rules, /help for help"
                    )}
                  </span>
                  <span className="flex items-center gap-1">
                    <Bot className="w-3 h-3" />
                    {tChat.botActive}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center bg-secondary/10 border-t border-border">
                <p className="text-muted-foreground">
                  🔐 {tChat.loginToChat}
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
                  {tChat.userProfile}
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
                        title={language === 'ar' ? 'نسخ اسم المستخدم' : 'Copy username'}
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
                        {selectedUser.isOnline ? `🟢 ${tChat.online}` : `⚫ ${tChat.offline}`}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedUser.isAdmin && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-2 text-center">
                    <span className="text-sm text-amber-400">🛡️ {tChat.adminBadge}</span>
                  </div>
                )}

                {selectedUser.bio && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">📝 {tChat.bio}</p>
                    <p className="text-sm">{selectedUser.bio}</p>
                  </div>
                )}

                {selectedUser.joinedDate && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">📅 {tChat.joined}</p>
                    <p className="text-sm">{selectedUser.joinedDate}</p>
                  </div>
                )}

                {selectedUser.points !== undefined && selectedUser.points !== null && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">⭐ {tChat.pointsLabel}</p>
                    <p className="text-sm font-bold text-amber-400">{selectedUser.points.toLocaleString()}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-4 border-t border-border">
                  <button
                    onClick={() => {
                      if (user?.id === selectedUser.userId) {
                        alert(language === 'ar' ? '❌ لا يمكنك بدء محادثة مع نفسك' : '❌ You cannot start a chat with yourself');
                        return;
                      }
                      startPrivateChat(selectedUser);
                      setShowUserProfile(false);
                    }}
                    className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {language === 'ar' ? 'محادثة خاصة' : 'Private Chat'}
                  </button>
                  <button
                    onClick={() => {
                      if (user?.id === selectedUser.userId) {
                        alert(language === 'ar' ? '❌ لا يمكنك إهداء نفسك' : '❌ You cannot gift yourself');
                        return;
                      }
                      setShowGiftModal(true);
                    }}
                    className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition flex items-center gap-2"
                  >
                    <Gift className="w-4 h-4" />
                    {tChat.giftPoints}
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
                    {favorites.some(f => f.userId === selectedUser.userId) ? tChat.removeFromFavorites : tChat.addToFavorites}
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
                  🎁 {tChat.giftPoints}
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
                  <p className="text-sm text-muted-foreground">{language === 'ar' ? 'إلى:' : 'To:'}</p>
                  <p className="font-bold">{selectedUser.displayName || selectedUser.username}</p>
                  <p className="text-xs text-muted-foreground">@{selectedUser.username}</p>
                </div>

                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">
                    {language === 'ar' ? 'عدد النقاط للإهداء' : 'Points to gift'}
                  </label>
                  <input
                    type="number"
                    value={giftAmount}
                    onChange={(e) => setGiftAmount(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary"
                    min={1}
                    max={user?.points || 0}
                    placeholder={language === 'ar' ? `الحد الأقصى: ${user?.points || 0} نقطة` : `Max: ${user?.points || 0} points`}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    ⚠️ {language === 'ar' ? 'سيتم خصم 20% كرسوم للموقع (80% تصل للمستلم)' : '20% fee will be deducted (80% goes to the recipient)'}
                  </p>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                  <p className="text-sm text-muted-foreground">{language === 'ar' ? 'ملخص:' : 'Summary:'}</p>
                  <div className="flex justify-between text-sm mt-1">
                    <span>{language === 'ar' ? 'المبلغ المرسل:' : 'Sent amount:'}</span>
                    <span className="font-bold text-amber-400">{giftAmount} {language === 'ar' ? 'نقطة' : 'points'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>{language === 'ar' ? 'يصل للمستلم (80%):' : 'Recipient gets (80%):'}</span>
                    <span className="font-bold text-green-400">{Math.floor(giftAmount * 0.8)} {language === 'ar' ? 'نقطة' : 'points'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>{language === 'ar' ? 'رسوم الموقع (20%):' : 'Site fee (20%):'}</span>
                    <span className="font-bold text-blue-400">{Math.floor(giftAmount * 0.2)} {language === 'ar' ? 'نقطة' : 'points'}</span>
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
                    {language === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    onClick={handleGift}
                    disabled={giftLoading || giftAmount <= 0 || !user || user.points < giftAmount}
                    className="flex-1 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:from-green-600 hover:to-emerald-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {giftLoading ? (language === 'ar' ? 'جاري...' : 'Loading...') : (
                      <>
                        <Gift className="w-4 h-4" />
                        {language === 'ar' ? 'إرسال الهدية' : 'Send Gift'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* أنماط CSS */}
      <style>{`
        @keyframes gradient-xy {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-xy {
          background-size: 400% 400%;
          animation: gradient-xy 15s ease infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.3; }
          50% { transform: translateY(-30px) scale(1.5); opacity: 0.8; }
        }
        .animate-float {
          animation: float linear infinite;
        }
      `}</style>
    </div>
  );
}

// ======== مكون مستخدم ========
function UserItem({ user, isFavorite, onToggleFavorite, onClick, language }: any) {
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
        <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded flex-shrink-0">
          {language === 'ar' ? 'مشرف' : 'Admin'}
        </span>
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