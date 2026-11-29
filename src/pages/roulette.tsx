import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Link } from "wouter";
import { Trophy, Dice1 as Dice, RefreshCw, Gift, Coins, Users, Crown, Clock } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
// جلب ترتيب المتصدرين
const getLeaderboard = () => {
  const users = readJSON<any>("app_users", []);
  const sorted = [...users].sort((a, b) => (b.points || 0) - (a.points || 0));
  return sorted.slice(0, 10).map((u, i) => ({
    rank: i + 1,
    id: u.id,
    username: u.username,
    displayName: u.displayName || u.username,
    points: u.points || 0,
    role: u.role,
  }));
};

export default function RoulettePage() {
  const { user, addPoints, removePoints } = useAuth();
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [activeGame, setActiveGame] = useState<"roulette" | "guess" | null>(null);
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  
  // روليت النقاط
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [rouletteResult, setRouletteResult] = useState<number | null>(null);
  const [rouletteUsed, setRouletteUsed] = useState(false);
  const [rouletteMessage, setRouletteMessage] = useState("");
  
  // تخمين الرقم
  const [secretNumber, setSecretNumber] = useState<number | null>(null);
  const [guess, setGuess] = useState("");
  const [guessMessage, setGuessMessage] = useState("");
  const [guessAttempts, setGuessAttempts] = useState(0);
  const [guessGameActive, setGuessGameActive] = useState(false);
  const [guessUsed, setGuessUsed] = useState(false);
  const [guessPrize, setGuessPrize] = useState(0);

  // تحميل ترتيب المتصدرين
  useEffect(() => {
    setLeaderboard(getLeaderboard());
    const interval = setInterval(() => {
      setLeaderboard(getLeaderboard());
    }, 5000);
    return () => clearInterval(interval);
  }, [user?.points]);

  // الحالات اليومية من الخادم
  useEffect(() => {
    if (!user) return;
    api<{ claims: Record<string, { claimedToday: boolean }> }>("GET", "/api/claims")
      .then(({ claims }) => {
        setRouletteUsed(!!claims.roulette?.claimedToday);
        setGuessUsed(!!claims.guess?.claimedToday);
      })
      .catch(() => {});
  }, [user?.id]);

  // تحديث الإحصائيات
  useEffect(() => {
    setLeaderboard(getLeaderboard());
  }, [lastUpdate]);

  // ==================== روليت النقاط ====================
  const spinRoulette = () => {
    if (rouletteUsed) {
      setRouletteMessage("⚠️ استخدمت الروليت اليوم! ارجع غداً.");
      setTimeout(() => setRouletteMessage(""), 3000);
      return;
    }
    
    if (!user) {
      setRouletteMessage("⚠️ يجب تسجيل الدخول أولاً");
      setTimeout(() => setRouletteMessage(""), 3000);
      return;
    }
    
    setRouletteSpinning(true);
    setRouletteResult(null);
    setRouletteMessage("");
    
    api<{ prize: number }>("POST", "/api/games/roulette")
      .then(({ prize }) => {
        setTimeout(() => {
          setRouletteResult(prize);
          setRouletteSpinning(false);
          setRouletteMessage(prize > 0 ? `🎉 ربحت ${prize} نقطة!` : `😢 للأسف، لم تربح شيئاً. حاول غداً!`);
          setRouletteUsed(true);
          setLastUpdate(Date.now());
          setTimeout(() => setRouletteMessage(""), 3000);
        }, 2000);
      })
      .catch(() => {
        setRouletteSpinning(false);
        setRouletteUsed(true);
        setRouletteMessage("⚠️ استخدمت الروليت اليوم! ارجع غداً.");
        setTimeout(() => setRouletteMessage(""), 3000);
      });
  };

  // ==================== تخمين الرقم ====================
  const startGuessGame = () => {
    if (guessUsed) {
      setGuessMessage("⚠️ استخدمت لعبة التخمين اليوم! ارجع غداً.");
      setTimeout(() => setGuessMessage(""), 3000);
      return;
    }
    
    if (!user) {
      setGuessMessage("⚠️ يجب تسجيل الدخول أولاً");
      setTimeout(() => setGuessMessage(""), 3000);
      return;
    }
    
    api("POST", "/api/games/guess/start")
      .then(() => {
        setSecretNumber(1);
        setGuessGameActive(true);
        setGuessMessage("");
        setGuess("");
        setGuessAttempts(0);
        setGuessPrize(100);
      })
      .catch(() => {
        setGuessUsed(true);
        setGuessMessage("⚠️ استخدمت لعبة التخمين اليوم! ارجع غداً.");
        setTimeout(() => setGuessMessage(""), 3000);
      });
  };

  const submitGuess = () => {
    if (!guessGameActive) return;
    const guessNum = parseInt(guess);
    if (isNaN(guessNum) || guessNum < 1 || guessNum > 100) {
      setGuessMessage("⚠️ أدخل رقماً بين 1 و 100");
      return;
    }

    api<{ result: string; attempts: number; reward?: number }>("POST", "/api/games/guess", { number: guessNum })
      .then((r) => {
        setGuessAttempts(r.attempts);
        if (r.result === "won") {
          setGuessMessage(`🎉 صحيح! ربحت ${r.reward} نقطة بعد ${r.attempts} محاولات!`);
          setGuessUsed(true);
          setGuessGameActive(false);
          setLastUpdate(Date.now());
          setTimeout(() => setGuessMessage(""), 3000);
        } else if (r.result === "lost") {
          setGuessMessage("😢 انتهت المحاولات (10). ابدأ لعبة جديدة.");
          setGuessGameActive(false);
        } else if (r.result === "higher") {
          setGuessMessage(`📈 الرقم أكبر... جرب مرة ثانية (${r.attempts}/10)`);
        } else {
          setGuessMessage(`📉 الرقم أصغر... جرب مرة ثانية (${r.attempts}/10)`);
        }
      })
      .catch(() => {
        setGuessMessage("⚠️ تعذر إكمال اللعبة. ابدأ من جديد.");
        setGuessGameActive(false);
      });
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">🎰 الروليت</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول للمشاركة</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl inline-block">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  const topThree = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* الألعاب */}
        <div className="lg:col-span-2">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-black text-white mb-2">🎰 الألعاب</h1>
            <p className="text-muted-foreground">شارك في الألعاب واكسب نقاط إضافية!</p>
          </div>

          {activeGame === null ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* خيار الروليت */}
              <div 
                onClick={() => setActiveGame("roulette")}
                className="bg-card border border-border rounded-2xl p-6 text-center hover:border-primary/50 hover:bg-secondary/50 transition-all cursor-pointer"
              >
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Gift className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">روليت النقاط</h2>
                <p className="text-muted-foreground text-sm">دور العجلة واربح حتى 500 نقطة</p>
                {rouletteUsed && <span className="text-xs text-green-500 mt-2 inline-block">✅ أُنجز اليوم</span>}
              </div>

              {/* خيار تخمين الرقم */}
              <div 
                onClick={() => setActiveGame("guess")}
                className="bg-card border border-border rounded-2xl p-6 text-center hover:border-primary/50 hover:bg-secondary/50 transition-all cursor-pointer"
              >
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Dice className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">تخمين الرقم</h2>
                <p className="text-muted-foreground text-sm">خمّن الرقم بين 1 و 100 واربح حتى 100 نقطة</p>
                {guessUsed && <span className="text-xs text-green-500 mt-2 inline-block">✅ أُنجز اليوم</span>}
              </div>
            </div>
          ) : (
            <div>
              <button 
                onClick={() => {
                  setActiveGame(null);
                  setRouletteMessage("");
                  setGuessMessage("");
                }}
                className="mb-6 text-muted-foreground hover:text-white transition-colors"
              >
                ← العودة للقائمة الرئيسية
              </button>

              {/* الروليت */}
              {activeGame === "roulette" && (
                <div className="bg-card border border-border rounded-2xl p-6 text-center">
                  <Gift className="w-16 h-16 text-primary mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-white mb-2">روليت النقاط</h2>
                  <p className="text-muted-foreground mb-6">دور العجلة واربح نقاط!</p>
                  
                  {rouletteSpinning ? (
                    <div className="py-12">
                      <RefreshCw className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
                      <p className="text-white">جاري الدوران...</p>
                    </div>
                  ) : rouletteResult !== null ? (
                    <div className="py-8">
                      <div className="text-6xl font-black text-primary mb-4">{rouletteResult}</div>
                      <p className="text-white text-lg">نقطة</p>
                    </div>
                  ) : rouletteUsed ? (
                    <div className="py-8">
                      <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">لقد استخدمت الروليت اليوم!</p>
                      <p className="text-sm text-muted-foreground mt-2">ارجع غداً</p>
                    </div>
                  ) : (
                    <button onClick={spinRoulette} className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90">
                      🎡 دوّر الآن
                    </button>
                  )}
                  
                  {rouletteMessage && (
                    <div className={`mt-4 p-3 rounded-lg ${rouletteMessage.includes("ربحت") ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                      {rouletteMessage}
                    </div>
                  )}
                </div>
              )}

              {/* تخمين الرقم */}
              {activeGame === "guess" && (
                <div className="bg-card border border-border rounded-2xl p-6 text-center">
                  <Dice className="w-16 h-16 text-primary mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-white mb-2">تخمين الرقم</h2>
                  <p className="text-muted-foreground mb-6">خمّن الرقم بين 1 و 100 واربح نقاط!</p>
                  
                  {guessGameActive ? (
                    <div>
                      <div className="mb-4 text-center">
                        <p className="text-4xl font-bold text-primary">{guessPrize}</p>
                        <p className="text-sm text-muted-foreground">الحد الأقصى للجائزة</p>
                      </div>
                      <input
                        type="number"
                        value={guess}
                        onChange={(e) => setGuess(e.target.value)}
                        placeholder="أدخل رقم بين 1 و 100"
                        className="w-full px-4 py-3 bg-background border border-border rounded-lg text-white text-center text-xl mb-4"
                      />
                      <button onClick={submitGuess} className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 mb-4">
                        خمّن ({guessAttempts}/10)
                      </button>
                      {guessMessage && (
                        <p className={`text-center ${guessMessage.includes("صحيح") ? "text-green-500" : guessMessage.includes("انتهت") ? "text-red-500" : "text-yellow-500"}`}>
                          {guessMessage}
                        </p>
                      )}
                    </div>
                  ) : guessUsed ? (
                    <div className="py-8">
                      <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">لقد استخدمت لعبة التخمين اليوم!</p>
                      <p className="text-sm text-muted-foreground mt-2">ارجع غداً</p>
                    </div>
                  ) : (
                    <button onClick={startGuessGame} className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90">
                      🎲 ابدأ التخمين
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ترتيب المتصدرين */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-border rounded-2xl p-6 sticky top-24">
            <div className="flex items-center gap-3 mb-6">
              <Trophy className="w-6 h-6 text-amber-400" />
              <h2 className="text-xl font-bold text-white">ترتيب المتصدرين</h2>
            </div>

            {leaderboard.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>لا يوجد لاعبين بعد</p>
                <p className="text-sm mt-2">كن أول من يشارك!</p>
              </div>
            ) : (
              <>
                {topThree.map((p) => (
                  <div key={p.rank} className="flex items-center justify-between p-3 mb-2 bg-secondary/30 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        p.rank === 1 ? "bg-amber-500/20 text-amber-400" :
                        p.rank === 2 ? "bg-gray-400/20 text-gray-400" :
                        "bg-orange-500/20 text-orange-400"
                      }`}>
                        {p.rank === 1 ? "👑" : p.rank === 2 ? "🥈" : "🥉"}
                      </div>
                      <div>
                        <p className="font-medium text-white">{p.displayName}</p>
                        <p className="text-xs text-muted-foreground">@{p.username}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-amber-400">
                      <Coins className="w-4 h-4" />
                      <span className="font-bold">{p.points.toLocaleString()}</span>
                    </div>
                  </div>
                ))}

                {rest.map((p) => (
                  <div key={p.rank} className="flex items-center justify-between p-2 text-sm hover:bg-secondary/20 rounded-lg transition-colors">
                    <div className="flex items-center gap-2">
                      <span className="w-6 text-muted-foreground">#{p.rank}</span>
                      <span className="text-white">{p.displayName}</span>
                    </div>
                    <div className="flex items-center gap-1 text-amber-400">
                      <Coins className="w-3 h-3" />
                      <span>{p.points.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </>
            )}

            {user && (
              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between p-2 bg-primary/10 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-primary" />
                    <span className="text-white">مرتبتك</span>
                  </div>
                  <div className="flex items-center gap-1 text-primary">
                    <Coins className="w-4 h-4" />
                    <span className="font-bold">{user.points.toLocaleString()} نقطة</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
