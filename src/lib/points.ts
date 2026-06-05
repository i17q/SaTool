// نظام النقاط المركزي
const POINTS_CONFIG = {
  // دورات
  complete_course: 50,
  complete_path: 200,
  
  // تدريب كتابة
  typing_complete: 20,
  typing_speed_30: 100,
  typing_speed_50: 200,
  typing_speed_70: 500,
  
  // تدريب أوامر
  first_command: 20,
  nmap_command: 10,
  metasploit_command: 30,
  sqlmap_command: 25,
  
  // تحديات
  daily_challenge: 50,
  challenge_streak_7: 500,
  
  // إنجازات
  level_5: 300,
  level_10: 1000,
  perfect_typing: 500
};

const ACHIEVEMENTS = {
  first_login: { name: "🎉 البداية", points: 10 },
  first_course: { name: "📚 أول دورة", points: 50 },
  first_command: { name: "💻 أول أمر", points: 20 },
  speed_30: { name: "⚡ سرعة 30", points: 100 },
  speed_50: { name: "🚀 سرعة 50", points: 200 },
  nmap_master: { name: "🔍 ماسح محترف", points: 150 },
  challenge_7: { name: "🏆 7 أيام", points: 500 },
  level_5: { name: "⭐ المستوى 5", points: 300 },
  level_10: { name: "👑 المستوى 10", points: 1000 },
  typing_perfect: { name: "✍️ إتقان الكتابة", points: 500 }
};

export function addPoints(amount: number, reason: string) {
  const currentPoints = parseInt(localStorage.getItem("user_points") || "0");
  const newPoints = currentPoints + amount;
  localStorage.setItem("user_points", newPoints.toString());
  
  const newLevel = Math.floor(newPoints / 100) + 1;
  localStorage.setItem("user_level", newLevel.toString());
  
  const activities = JSON.parse(localStorage.getItem("recent_activities") || "[]");
  activities.unshift(`✨ +${amount} نقطة: ${reason}`);
  localStorage.setItem("recent_activities", JSON.stringify(activities.slice(0, 20)));
  
  // تحديث لوحة المتصدرين
  updateLeaderboard(newPoints);
}

export function getPoints(): number {
  return parseInt(localStorage.getItem("user_points") || "0");
}

export function getLevel(): number {
  return Math.floor(getPoints() / 100) + 1;
}

export function unlockAchievement(achievementId: keyof typeof ACHIEVEMENTS) {
  const unlocked = JSON.parse(localStorage.getItem("unlocked_achievements") || "[]");
  if (!unlocked.includes(achievementId)) {
    unlocked.push(achievementId);
    localStorage.setItem("unlocked_achievements", JSON.stringify(unlocked));
    
    const achievement = ACHIEVEMENTS[achievementId];
    addPoints(achievement.points, `إنجاز: ${achievement.name}`);
    
    // إضافة نشاط الإنجاز
    const activities = JSON.parse(localStorage.getItem("recent_activities") || "[]");
    activities.unshift(`🏆 حصلت على إنجاز: ${achievement.name}`);
    localStorage.setItem("recent_activities", JSON.stringify(activities.slice(0, 20)));
  }
}

export function isAchievementUnlocked(achievementId: string): boolean {
  const unlocked = JSON.parse(localStorage.getItem("unlocked_achievements") || "[]");
  return unlocked.includes(achievementId);
}

function updateLeaderboard(newPoints: number) {
  const userName = localStorage.getItem("user_name") || "مستخدم";
  const leaderboard = JSON.parse(localStorage.getItem("leaderboard") || "[]");
  
  const existingIndex = leaderboard.findIndex((u: any) => u.name === userName);
  if (existingIndex !== -1) {
    leaderboard[existingIndex].points = newPoints;
    leaderboard[existingIndex].level = Math.floor(newPoints / 100) + 1;
  } else {
    leaderboard.push({
      name: userName,
      points: newPoints,
      level: Math.floor(newPoints / 100) + 1,
      avatar: "👤"
    });
  }
  
  leaderboard.sort((a: any, b: any) => b.points - a.points);
  localStorage.setItem("leaderboard", JSON.stringify(leaderboard.slice(0, 10)));
}

export default {
  addPoints,
  getPoints,
  getLevel,
  unlockAchievement,
  isAchievementUnlocked,
  POINTS_CONFIG,
  ACHIEVEMENTS
};