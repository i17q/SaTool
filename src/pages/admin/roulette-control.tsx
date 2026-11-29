import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useLocation, Link } from "wouter";

import { readJSON } from "@/lib/safe-storage";
interface Participant {
  userId: number;
  username: string;
  joinedAt: string;
}

export default function AdminRouletteControl() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [isActive, setIsActive] = useState(false);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [prizePoints, setPrizePoints] = useState(100);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [winner, setWinner] = useState<Participant | null>(null);
  const [countdown, setCountdown] = useState("");

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
    loadRouletteData();
  }, [user, isLoading]);

  const loadRouletteData = () => {
    let data: any = null;
    try { data = readJSON<any>("satool_roulette_data", null); } catch { /* ignore */ }
    if (data && typeof data === "object") {
      setIsActive(data.isActive || false);
      setStartTime(data.startTime || "");
      setEndTime(data.endTime || "");
      setPrizePoints(data.prizePoints || 100);
      setParticipants(data.participants || []);
      setWinner(data.winner || null);
    }
  };

  const saveRouletteData = (data: any) => {
    localStorage.setItem("satool_roulette_data", JSON.stringify(data));
    loadRouletteData();
  };

  const startRoulette = () => {
    if (!startTime || !endTime) {
      alert("يرجى تحديد وقت البداية والنهاية");
      return;
    }
    saveRouletteData({
      isActive: true,
      startTime,
      endTime,
      prizePoints,
      participants: [],
      winner: null,
    });
    alert("✅ تم بدء الروليت بنجاح");
  };

  const endRoulette = async () => {
    if (participants.length === 0) {
      alert("لا يوجد مشاركين للسحب");
      return;
    }
    const randomIndex = Math.floor(Math.random() * participants.length);
    const winner = participants[randomIndex];
    
    if (!Number.isInteger(prizePoints) || prizePoints <= 0) {
      alert("نقاط الجائزة غير صالحة");
      return;
    }

    // إضافة النقاط للفائز (يجب أن تنجح قبل إنهاء الروليت)
    try {
      await api("POST", `/api/admin/users/${winner.userId}/points`, { delta: prizePoints, reason: "roulette winner" });
    } catch {
      alert("⚠️ تعذر إضافة نقاط الفائز، لم يتم إنهاء الروليت");
      return;
    }

    saveRouletteData({
      isActive: false,
      startTime: "",
      endTime: "",
      prizePoints,
      participants: [],
      winner,
    });
    alert(`🎉 الفائز: ${winner.username} - ربح ${prizePoints} نقطة!`);
  };

  const clearWinner = () => {
    saveRouletteData({
      isActive: false,
      startTime: "",
      endTime: "",
      prizePoints: 100,
      participants: [],
      winner: null,
    });
  };

  if (isLoading || !user || user.role !== "admin") return null;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin" className="text-muted-foreground hover:text-white">← العودة</Link>
        <h1 className="text-3xl font-bold text-white">🎰 التحكم بالروليت العام</h1>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <h2 className="text-xl font-bold text-white mb-4">إعدادات الروليت</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">وقت البداية</label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              disabled={isActive}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">وقت النهاية</label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              disabled={isActive}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">نقاط الجائزة</label>
            <input
              type="number"
              value={prizePoints}
              onChange={e => setPrizePoints(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              disabled={isActive}
            />
          </div>
        </div>

        {!isActive ? (
          <button onClick={startRoulette} className="px-6 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700">
            🚀 بدء الروليت
          </button>
        ) : (
          <button onClick={endRoulette} className="px-6 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700">
            🏆 سحب الفائز وإنهاء الروليت
          </button>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-xl font-bold text-white mb-4">📋 حالة الروليت</h2>
        
        <div className="space-y-2 mb-4">
          <p className="text-white">الحالة: {isActive ? <span className="text-green-500">🟢 نشط</span> : <span className="text-red-500">🔴 متوقف</span>}</p>
          {startTime && <p className="text-white">بداية: {new Date(startTime).toLocaleString()}</p>}
          {endTime && <p className="text-white">نهاية: {new Date(endTime).toLocaleString()}</p>}
          <p className="text-white">🏆 نقاط الجائزة: <span className="text-amber-400 font-bold">{prizePoints}</span></p>
          <p className="text-white">👥 عدد المشاركين: <span className="text-primary font-bold">{participants.length}</span></p>
        </div>

        {winner && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 mt-4">
            <h3 className="text-lg font-bold text-amber-400 mb-2">🏆 الفائز الأخير</h3>
            <p className="text-white">الاسم: {winner.username}</p>
            <p className="text-white">ربح: {prizePoints} نقطة</p>
            <button onClick={clearWinner} className="mt-3 px-4 py-2 bg-primary text-white rounded-lg text-sm">مسح</button>
          </div>
        )}

        {participants.length > 0 && (
          <div className="mt-4">
            <h3 className="text-white font-bold mb-2">قائمة المشاركين:</h3>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {participants.map((p, i) => (
                <div key={p.userId} className="text-sm text-muted-foreground">{i+1}. {p.username}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}