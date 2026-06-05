import { useAuth } from "@/lib/auth";
import { getUserRank } from "@/lib/security";
import DailyReward from "@/components/DailyReward";
import { Link } from "wouter";

export default function UserDashboard() {
  const { user } = useAuth();
  const rank = getUserRank(user?.points || 0);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">📊 لوحة تحكم المستخدم</h1>
      
      <div className={`bg-gradient-to-r ${rank.color} rounded-2xl p-6 text-white mb-8`}>
        <div className="flex items-center gap-4">
          <span className="text-5xl">{rank.icon}</span>
          <div>
            <p className="text-sm opacity-90">رتبتك</p>
            <p className="text-2xl font-bold">{rank.name}</p>
            <p className="text-xs opacity-80">{user?.points || 0} نقطة</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">🎁 الهدايا اليومية</h2>
          <DailyReward />
        </div>
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">📊 إحصائيات سريعة</h2>
          <div className="space-y-2">
            <p>🏆 النقاط: {user?.points || 0}</p>
            <p>📚 المستوى: {Math.floor((user?.points || 0) / 100) + 1}</p>
            <p>⭐ الرتبة: {rank.name}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 text-center">
        <Link href="/profile" className="text-primary">→ عرض الملف الشخصي الكامل</Link>
      </div>
    </div>
  );
}