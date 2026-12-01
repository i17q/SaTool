import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const COLORS = ["#6d5cff", "#1fb5ff", "#a24cff", "#2dd4bf", "#f59e0b", "#ec4899"];

export default function RoulettePage() {
  const { user, refreshUser } = useAuth() as any;
  const [prizes, setPrizes] = useState<number[]>([]);
  const [played, setPlayed] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [angle, setAngle] = useState(0);
  const [result, setResult] = useState<string>("");
  const turns = useRef(0);

  useEffect(() => {
    api<{ prizes: number[] }>("GET", "/api/games/roulette").then((r) => setPrizes(r.prizes)).catch(() => {});
    if (user) api<{ claims: Record<string, { claimedToday: boolean }> }>("GET", "/api/claims").then((r) => setPlayed(!!r.claims.roulette?.claimedToday)).catch(() => {});
  }, [user?.id]);

  const n = prizes.length || 1; const seg = 360 / n;
  const spin = async () => {
    if (!user || spinning || played) return;
    setSpinning(true); setResult("");
    try {
      const r = await api<{ prize: number; index: number }>("POST", "/api/games/roulette");
      turns.current += 1;
      // the pointer is at the top: bring the centre of the winning segment under it
      setAngle(turns.current * 360 * 5 - (r.index + 0.5) * seg);
      setTimeout(() => { setSpinning(false); setPlayed(true); setResult(r.prize > 0 ? `ربحت ${r.prize} نقطة` : "لم تربح هذه المرة، جرّب غداً"); refreshUser?.(); }, 4200);
    } catch (e) { setSpinning(false); const m = errorMessage(e); if (m.includes("already")) setPlayed(true); setResult(m.includes("already") ? "لعبت اليوم بالفعل، ارجع غداً" : m); }
  };
  const gradient = `conic-gradient(${prizes.map((_, i) => `${COLORS[i % COLORS.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(",")})`;

  return (
    <div className="max-w-md mx-auto px-4 py-6 text-center space-y-5" dir="rtl">
      <h1 className="text-2xl font-bold">عجلة الحظ اليومية</h1>
      <p className="text-sm text-muted-foreground">دورة واحدة كل يوم بتوقيت دبي. الجوائز من 5 إلى 100 نقطة، وقد لا تربح شيئاً.</p>
      <div className="relative mx-auto" style={{ width: "min(80vw, 320px)", aspectRatio: "1" }}>
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-x-[12px] border-x-transparent border-t-[24px] border-t-amber-400" />
        <div className="w-full h-full rounded-full border-4 border-amber-400/70 shadow-2xl relative overflow-hidden" style={{ background: gradient, transform: `rotate(${angle}deg)`, transition: spinning ? "transform 4.2s cubic-bezier(.12,.7,.1,1)" : "none" }}>
          {prizes.map((p, i) => (
            <span key={i} className="absolute left-1/2 top-1/2 font-bold text-white text-sm drop-shadow" style={{ transform: `rotate(${(i + 0.5) * seg}deg) translateY(-105px) translateX(-50%)`, transformOrigin: "0 0" }}>{p || "حظ"}</span>))}
        </div>
      </div>
      {!user ? <Link href="/login" className="inline-block px-6 py-3 rounded-xl bg-primary text-primary-foreground font-bold">سجّل الدخول للعب</Link>
        : <button onClick={spin} disabled={spinning || played} className="px-8 py-3 rounded-xl bg-primary text-primary-foreground font-bold disabled:opacity-40">{spinning ? "تدور..." : played ? "تم اللعب اليوم" : "أدِر العجلة"}</button>}
      {result && <div className="rounded-xl border border-primary/40 bg-primary/10 p-3 font-semibold">{result}</div>}
    </div>
  );
}
