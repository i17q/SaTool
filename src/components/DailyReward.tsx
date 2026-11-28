import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

export default function DailyReward() {
  const { user } = useAuth();
  const [streak, setStreak] = useState(0);
  const [canClaim, setCanClaim] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    api<{ claims: Record<string, { claimedToday: boolean; streak: number }> }>("GET", "/api/claims")
      .then(({ claims }) => {
        const d = claims.daily;
        setCanClaim(!d?.claimedToday);
        setStreak(d?.streak ?? 0);
      })
      .catch(() => setCanClaim(false));
  }, [user?.id]);

  const claimReward = async () => {
    if (!user || !canClaim || busy) return;
    setBusy(true);
    try {
      const r = await api<{ reward: number; streak: number }>("POST", "/api/claims/daily");
      setStreak(r.streak);
      setCanClaim(false);
      alert(`🎁 حصلت على ${r.reward} نقطة! (${r.streak} أيام متتالية)`);
    } catch {
      setCanClaim(false);
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;

  return (
    <button
      onClick={claimReward}
      disabled={!canClaim || busy}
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
