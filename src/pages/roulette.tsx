import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Trophy, Users, Clock, Gift, RefreshCw } from "lucide-react";

export default function RoulettePage() {
  const { user } = useAuth();
  const [rouletteData, setRouletteData] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState("");
  const [hasJoined, setHasJoined] = useState(false);
  const [countdownToStart, setCountdownToStart] = useState("");
  const [isDrawing, setIsDrawing] = useState(false);

  const loadData = () => {
    const saved = localStorage.getItem("satool_roulette_data");
    if (saved) {
      const data = JSON.parse(saved);
      setRouletteData(data);
      
      if (data.isActive && data.endTime) {
        const end = new Date(data.endTime).getTime();
        const now = Date.now();
        const diff = Math.max(0, end - now);
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${minutes}:${seconds.toString().padStart(2, '0')}`);
        
        // إذا انتهى الوقت ولم يتم السحب بعد
        if (diff <= 0 && !data.winner && data.participants?.length > 0 && !isDrawing) {
          autoDrawWinner(data);
        }
      } else {
        setTimeLeft("");
      }
      
      if (data.startTime && data.isActive) {
        const start = new Date(data.startTime).getTime();
        const now = Date.now();
        if (now < start) {
          const diff = start - now;
          const minutes = Math.floor(diff / 60000);
          const seconds = Math.floor((diff % 60000) / 1000);
          setCountdownToStart(`${minutes}:${seconds.toString().padStart(2, '0')}`);
        } else {
          setCountdownToStart("");
        }
      }
      
      if (user && data.participants) {
        setHasJoined(data.participants.some((p: any) => p.userId === user.id));
      }
    }
  };

  const autoDrawWinner = (data: any) => {
    if (isDrawing) return;
    setIsDrawing(true);
    
    if (data.participants.length === 0) {
      // لا يوجد مشاركين
      const updatedData = {
        ...data,
        isActive: false,
        winner: null,
        endTime: "",
        startTime: "",
      };
      localStorage.setItem("satool_roulette_data", JSON.stringify(updatedData));
      loadData();
      setIsDrawing(false);
      return;
    }
    
    const randomIndex = Math.floor(Math.random() * data.participants.length);
    const winner = data.participants[randomIndex];
    
    // إضافة النقاط للفائز
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const updatedUsers = users.map((u: any) => {
      if (u.id === winner.userId) {
        return { ...u, points: (u.points || 0) + data.prizePoints };
      }
      return u;
    });
    localStorage.setItem("satool_users", JSON.stringify(updatedUsers));
    
    // تحديث بيانات الروليت
    const updatedData = {
      ...data,
      isActive: false,
      winner: winner,
      endTime: "",
      startTime: "",
    };
    localStorage.setItem("satool_roulette_data", JSON.stringify(updatedData));
    loadData();
    setIsDrawing(false);
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 1000);
    return () => clearInterval(interval);
  }, []);

  const joinRoulette = () => {
    if (!user) {
      alert("يجب تسجيل الدخول أولاً");
      return;
    }
    if (!rouletteData || !rouletteData.isActive) {
      alert("الروليت غير نشط حالياً");
      return;
    }
    if (hasJoined) {
      alert("أنت مشترك بالفعل!");
      return;
    }
    
    const startTime = new Date(rouletteData.startTime).getTime();
    if (Date.now() < startTime) {
      alert("الروليت لم يبدأ بعد!");
      return;
    }
    
    const newParticipant = {
      userId: user.id,
      username: user.username,
      joinedAt: new Date().toISOString()
    };
    
    const updatedData = {
      ...rouletteData,
      participants: [...(rouletteData.participants || []), newParticipant]
    };
    localStorage.setItem("satool_roulette_data", JSON.stringify(updatedData));
    loadData();
    alert("✅ تم تسجيلك في الروليت!");
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-black text-white mb-2">🎰 الروليت العام</h1>
        <p className="text-muted-foreground">اشترك واربح نقاط!</p>
      </div>

      {isDrawing && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-card p-8 rounded-2xl text-center">
            <RefreshCw className="w-16 h-16 text-primary animate-spin mx-auto mb-4" />
            <p className="text-white text-xl">جاري سحب الفائز...</p>
          </div>
        </div>
      )}

      {rouletteData?.winner ? (
        <div className="bg-card border border-amber-500/30 rounded-2xl p-8 text-center">
          <Trophy className="w-20 h-20 text-amber-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">🎉 الفائز هو 🎉</h2>
          <p className="text-3xl font-black text-primary mb-2">{rouletteData.winner.username}</p>
          <p className="text-amber-400 text-lg">ربح {rouletteData.prizePoints} نقطة!</p>
          <Link href="/" className="inline-block mt-6 px-6 py-2 bg-primary text-white rounded-lg">العودة للرئيسية</Link>
        </div>
      ) : countdownToStart ? (
        <div className="bg-card border border-primary/30 rounded-2xl p-8 text-center">
          <Clock className="w-16 h-16 text-primary mx-auto mb-4 animate-pulse" />
          <h2 className="text-2xl font-bold text-white mb-2">⏳ يبدأ قريباً</h2>
          <p className="text-5xl font-black text-primary mb-4">{countdownToStart}</p>
          <p className="text-muted-foreground">ترقب بدء الروليت للمشاركة</p>
        </div>
      ) : rouletteData?.isActive ? (
        <div className="bg-card border border-primary/30 rounded-2xl p-8 text-center">
          <Gift className="w-16 h-16 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">🎲 الروليت نشط</h2>
          <p className="text-5xl font-black text-primary mb-2">{timeLeft}</p>
          <p className="text-muted-foreground mb-4">متبقي على السحب</p>
          <p className="text-amber-400 text-lg mb-4">🏆 الجائزة: {rouletteData?.prizePoints} نقطة</p>
          <p className="text-muted-foreground mb-4">👥 عدد المشاركين: {rouletteData?.participants?.length || 0}</p>
          {!hasJoined ? (
            <button onClick={joinRoulette} className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 text-lg">
              🎯 اشترك الآن
            </button>
          ) : (
            <div>
              <p className="text-green-500 mb-2">✅ أنت مشترك بالفعل! حظاً موفقاً</p>
              {timeLeft === "0:00" && <p className="text-amber-400">⏳ جاري سحب الفائز...</p>}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl p-8 text-center">
          <p className="text-muted-foreground">لا يوجد روليت نشط حالياً</p>
          <p className="text-sm text-muted-foreground mt-2">ترقب إعلان الإدارة</p>
        </div>
      )}
    </div>
  );
}