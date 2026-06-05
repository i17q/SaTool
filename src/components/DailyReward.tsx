import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { addPoints as addPointsToUser } from "@/lib/points";

export default function DailyReward() {
  const { user, addPoints } = useAuth();
  const [lastClaimed, setLastClaimed] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);
  const [canClaim, setCanClaim] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(`daily_reward_${user?.id}`);
    if (saved) {
      const { date, streak: savedStreak } = JSON.parse(saved);
      setLastClaimed(date);
      setStreak(savedStreak);
      
      const today = new Date().toDateString();
      if (date === today) {
        setCanClaim(false);
      } else {
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        if (date === yesterday) {
          setStreak(savedStreak + 1);
        } else {
          setStreak(1);
        }
        setCanClaim(true);
      }
    }
  }, [user]);

  const claimReward = () => {
    if (!user || !canClaim) return;
    
    const reward = Math.min(50 + streak * 10, 200);
    if (addPoints) addPoints(reward);
    if (addPointsToUser) addPointsToUser(reward, "مكافأة يومية");
    
    const today = new Date().toDateString();
    localStorage.setItem(`daily_reward_${user.id}`, JSON.stringify({
      date: today,
      streak: streak
    }));
    
    setLastClaimed(today);
    setCanClaim(false);
    alert(`🎁 حصلت على ${reward} نقطة! (${streak + 1} أيام متتالية)`);
  };

  if (!user) return null;

  return (
    <button
      onClick={claimReward}
      disabled={!canClaim}
      className={`px-4 py-2 rounded-lg font-medium transition ${
        canClaim
          ? "bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:opacity-90"
          : "bg-secondary text-muted-foreground cursor-not-allowed"
      }`}
    >
      {canClaim ? `🎁 مكافأة يومية (${streak + 1} أيام متتالية)` : "✅ تم الاستلام اليوم"}
    </button>
  );
}