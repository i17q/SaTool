// واجهة البيانات للمستخدم
interface UserData {
  id: number;
  username: string;
  displayName: string;
  role: string;
  points: number;
  completedCourses: number[];
  courseProgress: Record<number, number>;
  purchasedTools: number[];
  achievements: string[];
  tasks: {
    daily: string[];
    oneTime: string[];
  };
  typingStats: {
    bestWpm: number;
    totalTime: number;
    totalTexts: number;
    points: number;
  };
  plan: {
    planName: string;
    isPro: boolean;
    expiresAt: string | null;
  };
  referral: {
    code: string;
    count: number;
  };
}

// تصدير جميع بيانات المستخدم (للنسخ الاحتياطي)
export const exportAllData = (userId: number) => {
  const allData: any = {
    // بيانات المستخدم الأساسية
    user: JSON.parse(localStorage.getItem('app_user') || '{}'),
    points: localStorage.getItem(`user_points_${userId}`),
    
    // الدورات
    completedCourses: localStorage.getItem(`completed_courses_${userId}`),
    courseProgress: {} as Record<string, string>,
    
    // الأدوات
    purchasedTools: localStorage.getItem(`satool_purchased_tools_${userId}`),
    
    // الإنجازات والنشاطات
    achievements: localStorage.getItem(`user_achievements_${userId}`),
    activities: localStorage.getItem(`recent_activities_${userId}`),
    certificates: localStorage.getItem(`certificates_${userId}`),
    
    // تدريب الكتابة
    typingBestWpm: localStorage.getItem('typing_best_wpm'),
    typingTotalTime: localStorage.getItem('typing_total_time'),
    typingTotalTexts: localStorage.getItem('typing_total_texts'),
    typingPoints: localStorage.getItem('typing_points'),
    
    // الاشتراك والخطة
    userPlan: localStorage.getItem(`satool_user_plan_${userId}`),
    
    // ألعاب الروليت
    roulettePoints: localStorage.getItem('roulette_points'),
    rouletteSpins: localStorage.getItem('roulette_spins'),
    
    // الإشعارات
    notifications: localStorage.getItem(`notifications_${userId}`),
    
    // تاريخ التصدير
    exportedAt: new Date().toISOString(),
    userId: userId
  };
  
  // جلب تقدم جميع الدورات (1-100)
  for (let i = 1; i <= 100; i++) {
    const progress = localStorage.getItem(`course_progress_${userId}_${i}`);
    if (progress) {
      allData.courseProgress[i] = progress;
    }
  }
  
  // جلب المهام اليومية (آخر 7 أيام)
  const dailyTasks: Record<string, string[]> = {};
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toDateString();
    const tasks = localStorage.getItem(`daily_tasks_${dateStr}_${userId}`);
    if (tasks) {
      dailyTasks[dateStr] = JSON.parse(tasks);
    }
  }
  allData.dailyTasks = dailyTasks;
  
  // جلب المهام لمرة واحدة
  allData.oneTimeTasks = localStorage.getItem(`one_time_tasks_${userId}`);
  
  // جلب إحصائيات الروليت
  allData.rouletteStats = {
    points: localStorage.getItem(`roulette_points`),
    spins: localStorage.getItem(`roulette_spins`),
    lastDate: localStorage.getItem(`roulette_date`)
  };
  
  return allData;
};

// استيراد البيانات (استعادة النسخة الاحتياطية)
export const importAllData = (userId: number, data: any) => {
  // استعادة بيانات المستخدم الأساسية
  if (data.user) {
    localStorage.setItem('app_user', JSON.stringify(data.user));
  }
  
  // استعادة النقاط
  if (data.points) {
    localStorage.setItem(`user_points_${userId}`, data.points);
  }
  
  // استعادة بيانات الدورات
  if (data.completedCourses) {
    localStorage.setItem(`completed_courses_${userId}`, data.completedCourses);
  }
  
  // استعادة تقدم الدورات
  if (data.courseProgress) {
    Object.entries(data.courseProgress).forEach(([courseId, progress]) => {
      localStorage.setItem(`course_progress_${userId}_${courseId}`, progress as string);
    });
  }
  
  // استعادة الأدوات المشتراة
  if (data.purchasedTools) {
    localStorage.setItem(`satool_purchased_tools_${userId}`, data.purchasedTools);
  }
  
  // استعادة الإنجازات
  if (data.achievements) {
    localStorage.setItem(`user_achievements_${userId}`, data.achievements);
  }
  
  // استعادة النشاطات
  if (data.activities) {
    localStorage.setItem(`recent_activities_${userId}`, data.activities);
  }
  
  // استعادة الشهادات
  if (data.certificates) {
    localStorage.setItem(`certificates_${userId}`, data.certificates);
  }
  
  // استعادة إحصائيات الكتابة
  if (data.typingBestWpm) localStorage.setItem('typing_best_wpm', data.typingBestWpm);
  if (data.typingTotalTime) localStorage.setItem('typing_total_time', data.typingTotalTime);
  if (data.typingTotalTexts) localStorage.setItem('typing_total_texts', data.typingTotalTexts);
  if (data.typingPoints) localStorage.setItem('typing_points', data.typingPoints);
  
  // استعادة خطة الاشتراك
  if (data.userPlan) {
    localStorage.setItem(`satool_user_plan_${userId}`, data.userPlan);
    const plan = JSON.parse(data.userPlan);
    localStorage.setItem('pro_subscription', plan.isPro ? 'true' : 'false');
  }
  
  // استعادة إحصائيات الروليت
  if (data.roulettePoints) localStorage.setItem('roulette_points', data.roulettePoints);
  if (data.rouletteSpins) localStorage.setItem('roulette_spins', data.rouletteSpins);
  
  // استعادة الإشعارات
  if (data.notifications) {
    localStorage.setItem(`notifications_${userId}`, data.notifications);
  }
  
  // استعادة المهام اليومية
  if (data.dailyTasks) {
    Object.entries(data.dailyTasks).forEach(([date, tasks]) => {
      localStorage.setItem(`daily_tasks_${date}_${userId}`, JSON.stringify(tasks));
    });
  }
  
  // استعادة المهام لمرة واحدة
  if (data.oneTimeTasks) {
    localStorage.setItem(`one_time_tasks_${userId}`, data.oneTimeTasks);
  }
  
  // استعادة إحصائيات الروليت المتقدمة
  if (data.rouletteStats) {
    if (data.rouletteStats.lastDate) {
      localStorage.setItem(`roulette_date`, data.rouletteStats.lastDate);
    }
  }
  
  // إضافة نشاط الاستيراد
  const activities = JSON.parse(localStorage.getItem(`recent_activities_${userId}`) || '[]');
  activities.unshift(`📥 تم استيراد نسخة احتياطية بتاريخ ${new Date().toLocaleDateString()}`);
  localStorage.setItem(`recent_activities_${userId}`, JSON.stringify(activities.slice(0, 20)));
  
  // تحديث نقاط المستخدم في localStorage العام
  const allUsers = JSON.parse(localStorage.getItem('app_users') || '[]');
  const userIndex = allUsers.findIndex((u: any) => u.id === userId);
  if (userIndex !== -1 && data.points) {
    allUsers[userIndex].points = parseInt(data.points);
    localStorage.setItem('app_users', JSON.stringify(allUsers));
  }
  
  console.log('✅ تم استيراد البيانات بنجاح');
};

// تصدير بيانات عامة (أدوات المجتمع، الشات)
export const exportPublicData = () => {
  return {
    communityTools: localStorage.getItem('community_tools'),
    chatMessages: {
      general: localStorage.getItem('chat_messages_general'),
      tech: localStorage.getItem('chat_messages_tech'),
      vip: localStorage.getItem('chat_messages_vip'),
      bot: localStorage.getItem('chat_messages_bot')
    },
    chatWarnings: localStorage.getItem('chat_warnings'),
    chatBannedUsers: localStorage.getItem('chat_banned_users'),
    exportedAt: new Date().toISOString()
  };
};

// استيراد بيانات عامة
export const importPublicData = (data: any) => {
  if (data.communityTools) {
    localStorage.setItem('community_tools', data.communityTools);
  }
  if (data.chatMessages) {
    if (data.chatMessages.general) localStorage.setItem('chat_messages_general', data.chatMessages.general);
    if (data.chatMessages.tech) localStorage.setItem('chat_messages_tech', data.chatMessages.tech);
    if (data.chatMessages.vip) localStorage.setItem('chat_messages_vip', data.chatMessages.vip);
    if (data.chatMessages.bot) localStorage.setItem('chat_messages_bot', data.chatMessages.bot);
  }
  if (data.chatWarnings) localStorage.setItem('chat_warnings', data.chatWarnings);
  if (data.chatBannedUsers) localStorage.setItem('chat_banned_users', data.chatBannedUsers);
  
  console.log('✅ تم استيراد البيانات العامة بنجاح');
};

// حفظ البيانات محلياً
export const saveUserDataLocally = (userId: number, data: Partial<UserData>) => {
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined) {
      localStorage.setItem(`${key}_${userId}`, JSON.stringify(value));
    }
  });
};

// جلب البيانات المحلية
export const loadUserDataLocally = (userId: number): Partial<UserData> => {
  const keys = ['completedCourses', 'courseProgress', 'purchasedTools', 'achievements', 'tasks', 'typingStats', 'plan', 'referral'];
  const data: any = {};
  keys.forEach(key => {
    const value = localStorage.getItem(`${key}_${userId}`);
    if (value) data[key] = JSON.parse(value);
  });
  return data;
};

// حذف جميع بيانات المستخدم
export const clearUserData = (userId: number) => {
  const keys = [
    `user_points_${userId}`,
    `completed_courses_${userId}`,
    `satool_purchased_tools_${userId}`,
    `user_achievements_${userId}`,
    `recent_activities_${userId}`,
    `certificates_${userId}`,
    `satool_user_plan_${userId}`,
    `notifications_${userId}`,
    `one_time_tasks_${userId}`
  ];
  
  // حذف تقدم الدورات
  for (let i = 1; i <= 100; i++) {
    localStorage.removeItem(`course_progress_${userId}_${i}`);
  }
  
  // حذف المهام اليومية (آخر 7 أيام)
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    localStorage.removeItem(`daily_tasks_${date.toDateString()}_${userId}`);
  }
  
  keys.forEach(key => localStorage.removeItem(key));
  
  console.log(`🗑️ تم حذف جميع بيانات المستخدم ${userId}`);
};

export default {
  exportAllData,
  importAllData,
  exportPublicData,
  importPublicData,
  saveUserDataLocally,
  loadUserDataLocally,
  clearUserData
};