import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  points: number;
  achieved: boolean;
}

export default function PointsSystem() {
  const { user, addPoints: addUserPoints } = useAuth();
  const [points, setPoints] = useState(0);
  const [level, setLevel] = useState(1);
  const [nextLevelPoints, setNextLevelPoints] = useState(100);
  const [achievements, setAchievements] = useState<Achievement[]>([
    { id: "first_login", name: "🎉 البداية", description: "تسجيل الدخول أول مرة", icon: "🎉", points: 10, achieved: false },
    { id: "first_course", name: "📚 أول دورة", description: "إكمال أول دورة تدريبية", icon: "📚", points: 50, achieved: false },
    { id: "first_command", name: "💻 أول أمر", description: "كتابة أول أمر في Terminal", icon: "💻", points: 20, achieved: false },
    { id: "speed_30", name: "⚡ سرعة 30", description: "الوصول لسرعة 30 كلمة في الدقيقة", icon: "⚡", points: 100, achieved: false },
    { id: "speed_50", name: "🚀 سرعة 50", description: "الوصول لسرعة 50 كلمة في الدقيقة", icon: "🚀", points: 200, achieved: false },
    { id: "nmap_master", name: "🔍 ماسح محترف", description: "استخدام Nmap 10 مرات", icon: "🔍", points: 150, achieved: false },
    { id: "challenge_7", name: "🏆 7 أيام", description: "إكمال 7 تحديات متتالية", icon: "🏆", points: 500, achieved: false },
    { id: "level_5", name: "⭐ المستوى 5", description: "الوصول للمستوى 5", icon: "⭐", points: 300, achieved: false },
    { id: "level_10", name: "👑 المستوى 10", description: "الوصول للمستوى 10", icon: "👑", points: 1000, achieved: false },
    { id: "typing_perfect", name: "✍️ إتقان الكتابة", description: "إكمال 100 نص تدريبي", icon: "✍️", points: 500, achieved: false }
  ]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<string[]>([]);

  useEffect(() => {
    loadPoints();
    loadAchievements();
    loadLeaderboard();
    loadRecentActivities();
  }, [user]);

  const loadPoints = () => {
    if (user) {
      const savedPoints = localStorage.getItem(`user_points_${user.id}`);
      let currentPoints = 0;
      if (savedPoints) {
        currentPoints = parseInt(savedPoints);
      } else {
        currentPoints = user.points || 0;
      }
      setPoints(currentPoints);
      const lvl = Math.floor(currentPoints / 100) + 1;
      setLevel(lvl);
      setNextLevelPoints((lvl + 1) * 100);
    }
  };

  const loadAchievements = () => {
    const saved = localStorage.getItem(`user_achievements_${user?.id}`);
    if (saved) {
      setAchievements(JSON.parse(saved));
    }
  };

  const loadLeaderboard = () => {
    const users = JSON.parse(localStorage.getItem('app_users') || '[]');
    const leaderboardData = users.map((u: any) => ({
      name: u.displayName || u.username,
      points: u.points || 0,
      level: Math.floor((u.points || 0) / 100) + 1,
      avatar: u.role === 'admin' ? '👑' : '👤'
    })).sort((a: any, b: any) => b.points - a.points).slice(0, 10);
    setLeaderboard(leaderboardData);
  };

  const loadRecentActivities = () => {
    const saved = localStorage.getItem(`recent_activities_${user?.id}`);
    if (saved) {
      setRecentActivities(JSON.parse(saved));
    } else {
      const mockActivities = ["🎉 تم تسجيل الدخول لأول مرة", "📚 تم إكمال دورة أساسيات الشبكات"];
      setRecentActivities(mockActivities);
      localStorage.setItem(`recent_activities_${user?.id}`, JSON.stringify(mockActivities));
    }
  };

  const addActivity = (activity: string) => {
    const newActivities = [activity, ...recentActivities.slice(0, 9)];
    setRecentActivities(newActivities);
    localStorage.setItem(`recent_activities_${user?.id}`, JSON.stringify(newActivities));
  };

  const addPoints = (amount: number, reason: string) => {
    if (!user) return;
    const currentPoints = parseInt(localStorage.getItem(`user_points_${user.id}`) || "0");
    const newPoints = currentPoints + amount;
    localStorage.setItem(`user_points_${user.id}`, newPoints.toString());
    setPoints(newPoints);
    
    const newLevel = Math.floor(newPoints / 100) + 1;
    if (newLevel > level) {
      setLevel(newLevel);
      addActivity(`🎉 رفعة! وصلت للمستوى ${newLevel}`);
    }
    
    addActivity(`✨ +${amount} نقطة: ${reason}`);
    if (addUserPoints) addUserPoints(amount);
    loadLeaderboard();
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-6 text-white">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm opacity-90">رصيدك الحالي</p>
            <p className="text-4xl font-bold">{points}</p>
            <p className="text-sm mt-2">نقطة</p>
          </div>
          <div className="text-center">
            <p className="text-sm opacity-90">المستوى</p>
            <p className="text-5xl font-bold">{level}</p>
          </div>
          <div className="text-right">
            <p className="text-sm opacity-90">المرتبة</p>
            <p className="text-4xl font-bold">#{leaderboard.findIndex(u => u.name === (user?.displayName || user?.username)) + 1 || "—"}</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="bg-white/20 rounded-full h-2 overflow-hidden">
            <div className="bg-yellow-400 h-full rounded-full transition-all" style={{ width: `${(points % 100)}%` }}></div>
          </div>
          <p className="text-xs mt-2 text-center">{points % 100}/100 نقطة للمستوى التالي</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-xl font-bold mb-4">🏅 الإنجازات</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {achievements.map(ach => (
            <div key={ach.id} className={`text-center p-3 rounded-lg transition-all ${ach.achieved ? "bg-primary/20 border border-primary/50" : "bg-secondary/20 opacity-50"}`}>
              <div className="text-3xl mb-1">{ach.icon}</div>
              <p className="text-sm font-medium">{ach.name}</p>
              <p className="text-xs text-muted-foreground mt-1">+{ach.points} نقطة</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-xl font-bold mb-4">🏆 لوحة المتصدرين</h2>
        <div className="space-y-2">
          {leaderboard.map((u, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg">
              <div className="flex items-center gap-3">
                <span className="text-xl font-bold text-primary w-8">#{idx + 1}</span>
                <span className="text-2xl">{u.avatar || "👤"}</span>
                <span className="font-medium">{u.name}</span>
              </div>
              <div className="flex gap-4">
                <span className="text-sm text-muted-foreground">مستوى {u.level}</span>
                <span className="font-bold text-primary">{u.points} نقطة</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-xl font-bold mb-4">📋 النشاطات الأخيرة</h2>
        <div className="space-y-2">
          {recentActivities.map((activity, idx) => (
            <div key={idx} className="text-sm text-muted-foreground p-2 border-b border-border last:border-0">
              {activity}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}