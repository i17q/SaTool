import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { getNotifications, markNotificationAsRead, getUnreadCount } from "@/lib/security";

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [show, setShow] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 5000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const loadNotifications = () => {
    const nots = getNotifications(user?.id || 0);
    setNotifications(nots.slice(0, 20));
    setUnreadCount(getUnreadCount(user?.id || 0));
  };

  const markAsRead = (id: number) => {
    markNotificationAsRead(user?.id || 0, id);
    loadNotifications();
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "success": return "bg-green-500/20 border-green-500/50";
      case "error": return "bg-red-500/20 border-red-500/50";
      case "warning": return "bg-yellow-500/20 border-yellow-500/50";
      default: return "bg-blue-500/20 border-blue-500/50";
    }
  };

  return (
    <div className="relative">
      <button onClick={() => setShow(!show)} className="relative p-2 hover:bg-secondary rounded-lg transition">
        <span className="text-xl">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {show && (
        <div className="absolute left-0 top-full mt-2 w-80 bg-card border border-border rounded-xl shadow-xl z-50 max-h-96 overflow-y-auto">
          <div className="sticky top-0 bg-card p-3 border-b border-border font-bold">📢 الإشعارات</div>
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">لا توجد إشعارات</div>
          ) : (
            notifications.map(not => (
              <div key={not.id} className={`p-3 border-b border-border cursor-pointer hover:bg-secondary/20 ${!not.read ? "bg-primary/5" : ""}`} onClick={() => markAsRead(not.id)}>
                <div className={`p-2 rounded-lg border ${getTypeColor(not.type)}`}>
                  <h4 className="font-bold text-sm">{not.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1">{not.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(not.timestamp).toLocaleTimeString()}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}