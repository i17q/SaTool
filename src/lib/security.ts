// المصادقة الثنائية الحقيقية تُدار من الخادم عبر /api/auth/2fa.
// لا تستخدم محاكاة محلية أو Math.random للتحقق من رموز المصادقة.

// نظام الرتب
export const ranks = [
  { name: "🌱 مبتدئ", minPoints: 0, icon: "🌱", color: "from-green-500 to-emerald-500" },
  { name: "📚 دارس", minPoints: 500, icon: "📚", color: "from-blue-500 to-cyan-500" },
  { name: "⚡ محترف", minPoints: 2000, icon: "⚡", color: "from-purple-500 to-pink-500" },
  { name: "🔥 خبير", minPoints: 5000, icon: "🔥", color: "from-orange-500 to-red-500" },
  { name: "👑 أسطورة", minPoints: 10000, icon: "👑", color: "from-yellow-500 to-amber-500" },
  { name: "💎 خرافي", minPoints: 25000, icon: "💎", color: "from-cyan-500 to-blue-500" }
];

export const getUserRank = (points: number) => {
  let userRank = ranks[0];
  for (const rank of ranks) {
    if (points >= rank.minPoints) {
      userRank = rank;
    }
  }
  return userRank;
};

// نظام الإحالات
export const generateReferralCode = (userId: number): string => {
  const code = `SATOOL${userId}${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  localStorage.setItem(`referral_code_${userId}`, code);
  return code;
};

export const getReferralCode = (userId: number): string => {
  let code = localStorage.getItem(`referral_code_${userId}`);
  if (!code) {
    code = generateReferralCode(userId);
  }
  return code;
};

export const getReferralCount = (userId: number): number => {
  return parseInt(localStorage.getItem(`referral_count_${userId}`) || "0");
};

// سجل النشاطات
export const addActivity = (userId: number, activity: string) => {
  const activities = JSON.parse(localStorage.getItem(`activities_${userId}`) || "[]");
  activities.unshift({
    id: Date.now(),
    activity,
    timestamp: new Date().toISOString()
  });
  localStorage.setItem(`activities_${userId}`, JSON.stringify(activities.slice(0, 100)));
};

export const getActivities = (userId: number) => {
  return JSON.parse(localStorage.getItem(`activities_${userId}`) || "[]");
};

// إشعارات فورية
export const addNotification = (userId: number, title: string, message: string, type: "success" | "error" | "info" | "warning") => {
  const notifications = JSON.parse(localStorage.getItem(`notifications_${userId}`) || "[]");
  notifications.unshift({
    id: Date.now(),
    title,
    message,
    type,
    read: false,
    timestamp: new Date().toISOString()
  });
  localStorage.setItem(`notifications_${userId}`, JSON.stringify(notifications.slice(0, 50)));
};

export const getNotifications = (userId: number) => {
  return JSON.parse(localStorage.getItem(`notifications_${userId}`) || "[]");
};

export const markNotificationAsRead = (userId: number, notificationId: number) => {
  const notifications = getNotifications(userId);
  const updated = notifications.map((n: any) => 
    n.id === notificationId ? { ...n, read: true } : n
  );
  localStorage.setItem(`notifications_${userId}`, JSON.stringify(updated));
};

export const getUnreadCount = (userId: number): number => {
  return getNotifications(userId).filter((n: any) => !n.read).length;
};