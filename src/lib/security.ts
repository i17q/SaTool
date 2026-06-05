// نظام 2FA
export const generate2FASecret = () => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 8);
};

export const verify2FACode = (secret: string, code: string): boolean => {
  // محاكاة بسيطة - في الواقع تستخدم speakeasy
  const expected = Math.floor(Date.now() / 30000) % 1000000;
  return parseInt(code) === expected;
};

export const is2FAEnabled = (userId: number): boolean => {
  return localStorage.getItem(`2fa_enabled_${userId}`) === "true";
};

export const enable2FA = (userId: number, secret: string) => {
  localStorage.setItem(`2fa_enabled_${userId}`, "true");
  localStorage.setItem(`2fa_secret_${userId}`, secret);
};

export const disable2FA = (userId: number) => {
  localStorage.setItem(`2fa_enabled_${userId}`, "false");
  localStorage.removeItem(`2fa_secret_${userId}`);
};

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

export const addReferral = (userId: number, referredId: number) => {
  const count = getReferralCount(userId) + 1;
  localStorage.setItem(`referral_count_${userId}`, count.toString());
  addActivity(userId, `🎁 دعوت مستخدم جديد (${referredId}) وحصلت على 50 نقطة`);
  
  // إضافة نقاط للمُحيل
  const currentPoints = parseInt(localStorage.getItem(`user_points_${userId}`) || "0");
  localStorage.setItem(`user_points_${userId}`, (currentPoints + 50).toString());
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