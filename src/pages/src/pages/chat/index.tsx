import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";
import { Hash, Lock, Plus, Users, Crown, Shield, Bell, Eye, Heart, ThumbsUp, User, MessageCircle } from "lucide-react";

interface Channel {
  id: number;
  name: string;
  type: "public" | "vip" | "private";
  createdBy: number;
  admins: number[];
  members?: number[];
  createdAt: string;
}

interface Notification {
  id: number;
  title: string;
  body: string;
  type: "channel" | "private";
  channelId?: number;
  fromUserId?: number;
  read: boolean;
  createdAt: string;
}

export default function ChatChannels() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelType, setNewChannelType] = useState<"public" | "vip">("public");

  // تحميل القنوات
  const loadChannels = () => {
    const stored = localStorage.getItem("satool_channels");
    if (stored) {
      setChannels(JSON.parse(stored));
    } else {
      const defaultChannels: Channel[] = [
        { id: 1, name: "عام", type: "public", createdBy: 1, admins: [1], createdAt: new Date().toISOString() },
        { id: 2, name: "تقنية", type: "public", createdBy: 1, admins: [1], createdAt: new Date().toISOString() },
        { id: 3, name: "VIP", type: "vip", createdBy: 1, admins: [1], createdAt: new Date().toISOString() },
      ];
      setChannels(defaultChannels);
      localStorage.setItem("satool_channels", JSON.stringify(defaultChannels));
    }
  };

  // تحميل المستخدمين
  const loadUsers = () => {
    const stored = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const safeUsers = stored.map((u: any) => {
      const { password, ...rest } = u;
      return rest;
    });
    setUsers(safeUsers.filter((u: any) => u.id !== user?.id));
  };

  // تحميل الإشعارات
  const loadNotifications = () => {
    if (!user) return;
    const stored = localStorage.getItem(`satool_notifications_${user.id}`);
    if (stored) {
      const notifs = JSON.parse(stored);
      setNotifications(notifs);
      setUnreadCount(notifs.filter((n: Notification) => !n.read).length);
    }
  };

  // تحديث البيانات
  useEffect(() => {
    loadChannels();
    loadUsers();
    loadNotifications();
    const interval = setInterval(loadNotifications, 5000);
    return () => clearInterval(interval);
  }, [user]);

  // تسجيل مشاهدة القنوات
  useEffect(() => {
    if (!user) return;
    channels.forEach(channel => {
      const viewKey = `channel_view_${channel.id}_${user.id}`;
      if (!localStorage.getItem(viewKey)) {
        localStorage.setItem(viewKey, "true");
        const currentViews = parseInt(localStorage.getItem(`channel_views_${channel.id}`) || "0");
        localStorage.setItem(`channel_views_${channel.id}`, (currentViews + 1).toString());
      }
    });
  }, [channels, user]);

  const markAsRead = (notifId: number, notif: Notification) => {
    const updated = notifications.map(n =>
      n.id === notifId ? { ...n, read: true } : n
    );
    setNotifications(updated);
    localStorage.setItem(`satool_notifications_${user?.id}`, JSON.stringify(updated));
    setUnreadCount(updated.filter(n => !n.read).length);
    
    if (notif.type === "channel" && notif.channelId) {
      setLocation(`/chat/${notif.channelId}`);
    } else if (notif.type === "private" && notif.fromUserId) {
      setLocation(`/chat/private/${notif.fromUserId}`);
    }
    setShowNotifications(false);
  };

  const createChannel = () => {
    if (!newChannelName.trim()) return;
    if (!user) return;
    
    const newChannel: Channel = {
      id: Date.now(),
      name: newChannelName,
      type: newChannelType,
      createdBy: user.id,
      admins: [user.id],
      createdAt: new Date().toISOString(),
    };
    
    const updated = [...channels, newChannel];
    setChannels(updated);
    localStorage.setItem("satool_channels", JSON.stringify(updated));
    setShowCreateModal(false);
    setNewChannelName("");
  };

  const canAccessChannel = (channel: Channel) => {
    if (!user) return false;
    if (user.role === "admin") return true;
    if (channel.type === "public") return true;
    if (channel.type === "vip") {
      const planKey = `satool_user_plan_${user.id}`;
      const saved = localStorage.getItem(planKey);
      if (saved) {
        const plan = JSON.parse(saved);
        return plan.planName === "pro" || plan.planName === "lifetime";
      }
      return false;
    }
    if (channel.type === "private") {
      return channel.members?.includes(user.id) || channel.admins?.includes(user.id);
    }
    return false;
  };

  const getChannelStats = (channelId: number) => {
    const views = parseInt(localStorage.getItem(`channel_views_${channelId}`) || "0");
    const messages = JSON.parse(localStorage.getItem(`satool_messages_${channelId}`) || "[]");
    const hearts = messages.reduce((acc: number, msg: any) => acc + msg.reactions.filter((r: any) => r.type === "heart").length, 0);
    const likes = messages.reduce((acc: number, msg: any) => acc + msg.reactions.filter((r: any) => r.type === "like").length, 0);
    return { views, hearts, likes, messagesCount: messages.length };
  };

  const getUserPlan = () => {
    const planKey = `satool_user_plan_${user?.id}`;
    const saved = localStorage.getItem(planKey);
    if (saved) {
      const plan = JSON.parse(saved);
      return plan.planName || "free";
    }
    return "free";
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">💬 الشات</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول للمشاركة</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl inline-block">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* رأس الصفحة */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-white">💬 الشات</h1>
        <div className="flex gap-3">
          {/* زر الجرس */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 bg-card border border-border rounded-lg hover:bg-secondary transition-colors relative"
            >
              <Bell className="w-5 h-5 text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            
            {showNotifications && (
              <div className="absolute left-0 top-full mt-2 w-96 bg-card border border-border rounded-xl shadow-xl z-50 max-h-96 overflow-y-auto">
                <div className="p-3 border-b border-border font-bold text-white">الإشعارات</div>
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">لا توجد إشعارات</div>
                ) : (
                  notifications.map(notif => (
                    <div
                      key={notif.id}
                      className={`p-3 border-b border-border cursor-pointer hover:bg-secondary transition-colors ${!notif.read ? 'bg-primary/10' : ''}`}
                      onClick={() => markAsRead(notif.id, notif)}
                    >
                      <p className="text-sm font-medium text-white">{notif.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">{notif.body}</p>
                      <span className="text-xs text-muted-foreground mt-1 block">
                        {new Date(notif.createdAt).toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          
          {/* زر إنشاء قناة */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2 hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> قناة جديدة
          </button>
        </div>
      </div>

      {/* القنوات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {channels.map((channel) => {
          const canAccess = canAccessChannel(channel);
          const isLocked = !canAccess;
          const stats = getChannelStats(channel.id);
          
          return (
            <Link
              key={channel.id}
              href={isLocked ? "#" : `/chat/${channel.id}`}
              className={`bg-card border border-border rounded-xl p-5 hover:border-primary/50 transition-all ${
                isLocked ? "opacity-60 cursor-not-allowed" : "hover:bg-secondary/50"
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                {channel.type === "vip" ? (
                  <Lock className="w-6 h-6 text-amber-400" />
                ) : channel.type === "private" ? (
                  <Users className="w-6 h-6 text-purple-400" />
                ) : (
                  <Hash className="w-6 h-6 text-primary" />
                )}
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white">{channel.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    {channel.type === "vip" ? "🔒 للأعضاء المميزين" : channel.type === "private" ? "🔒 خاصة" : "🌍 عام"}
                  </p>
                </div>
                {channel.admins.includes(user?.id || 0) && <Shield className="w-4 h-4 text-primary" />}
              </div>
              
              <div className="flex justify-around pt-3 border-t border-border">
                <div className="text-center">
                  <Eye className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                  <p className="text-xs font-bold text-white">{stats.views.toLocaleString()}</p>
                </div>
                <div className="text-center">
                  <Heart className="w-4 h-4 text-red-400 mx-auto mb-1" />
                  <p className="text-xs font-bold text-white">{stats.hearts.toLocaleString()}</p>
                </div>
                <div className="text-center">
                  <ThumbsUp className="w-4 h-4 text-green-400 mx-auto mb-1" />
                  <p className="text-xs font-bold text-white">{stats.likes.toLocaleString()}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* المستخدمون النشطون - محادثة خاصة */}
      <div className="mt-4">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Users className="w-5 h-5" /> مستخدمون نشطون
        </h2>
        <div className="bg-card border border-border rounded-xl p-4">
          {users.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">لا يوجد مستخدمين آخرين</p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {users.map((u) => (
                <Link
                  key={u.id}
                  href={`/chat/private/${u.id}`}
                  className="flex items-center gap-2 px-3 py-2 bg-secondary rounded-lg hover:bg-primary/20 transition-colors group"
                >
                  <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-white text-sm group-hover:text-primary transition-colors">
                    {u.displayName || u.username}
                  </span>
                  <MessageCircle className="w-3 h-3 text-muted-foreground group-hover:text-primary" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* مودال إنشاء قناة */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-white mb-4">إنشاء قناة جديدة</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">اسم القناة</label>
                <input
                  type="text"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                  placeholder="مثال: ألعاب"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">نوع القناة</label>
                <select
                  value={newChannelType}
                  onChange={(e) => setNewChannelType(e.target.value as "public" | "vip")}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                >
                  <option value="public">🌍 عامة (الجميع يرسل ويقرأ)</option>
                  <option value="vip">🔒 VIP (للأعضاء المميزين)</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={createChannel} className="flex-1 px-4 py-2 bg-primary text-white rounded-lg">
                  إنشاء
                </button>
                <button onClick={() => setShowCreateModal(false)} className="flex-1 px-4 py-2 bg-secondary text-white rounded-lg">
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
