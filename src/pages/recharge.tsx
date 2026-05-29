import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { CreditCard, Ticket, Coins, CheckCircle, AlertCircle, MessageCircle, Crown } from "lucide-react";

interface RechargeCode {
  id: number;
  code: string;
  type: "points" | "plan";
  value: number;
  planName?: string;
  used: boolean;
  usedBy?: number;
  createdAt: string;
  expiresAt?: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3002";

export default function RechargePage() {
  const { user, addPoints, updateUser } = useAuth();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [loading, setLoading] = useState(false);
  const [myRecharges, setMyRecharges] = useState<RechargeCode[]>([]);

  const plansList = [
    { id: 1, name: "مجاني", points: 0, planName: "free" },
    { id: 2, name: "احترافي", points: 500, planName: "pro" },
    { id: 3, name: "مدى الحياة", points: 2500, planName: "lifetime" },
  ];

  const activatePlan = (planId: number) => {
    const plan = plansList.find(p => p.id === planId);
    if (!plan) return false;
    
    const planKey = `satool_user_plan_${user?.id}`;
    localStorage.setItem(planKey, JSON.stringify({
      planName: plan.planName,
      planId: plan.id,
      subscribedAt: new Date().toISOString(),
      expiresAt: plan.planName === "lifetime" ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    }));
    
    return true;
  };

  useEffect(() => {
    if (!user) return;
    const stored = localStorage.getItem(`satool_recharges_${user.id}`);
    if (stored) {
      setMyRecharges(JSON.parse(stored));
    }
  }, [user]);

  const redeemCode = async () => {
    if (!user) {
      setMessage({ text: "يجب تسجيل الدخول أولاً", type: "error" });
      return;
    }
    if (!code.trim()) {
      setMessage({ text: "يرجى إدخال كود الشحن", type: "error" });
      return;
    }

    setLoading(true);
    setMessage(null);

    // جلب الأكواد من localStorage (مؤقت، سيتم ربطها بـ API لاحقاً)
    const storedCodes = JSON.parse(localStorage.getItem("satool_recharge_codes") || "[]");
    const foundCode = storedCodes.find((c: RechargeCode) => c.code === code.toUpperCase());

    if (!foundCode) {
      setMessage({ text: "❌ كود الشحن غير صالح", type: "error" });
      setLoading(false);
      return;
    }

    if (foundCode.used) {
      setMessage({ text: "❌ هذا الكود مستخدم بالفعل", type: "error" });
      setLoading(false);
      return;
    }

    if (foundCode.expiresAt && new Date(foundCode.expiresAt) < new Date()) {
      setMessage({ text: "❌ انتهت صلاحية الكود", type: "error" });
      setLoading(false);
      return;
    }

    let rewardText = "";
    if (foundCode.type === "points") {
      const success = await addPoints(foundCode.value);
      if (success) {
        rewardText = `${foundCode.value} نقطة`;
      } else {
        setMessage({ text: "❌ حدث خطأ في إضافة النقاط", type: "error" });
        setLoading(false);
        return;
      }
    } else {
      const success = activatePlan(foundCode.value);
      if (success) {
        rewardText = `خطة ${foundCode.planName}`;
      } else {
        setMessage({ text: "❌ حدث خطأ في تفعيل الخطة", type: "error" });
        setLoading(false);
        return;
      }
    }

    // تحديث حالة الكود
    const updatedCodes = storedCodes.map((c: RechargeCode) =>
      c.id === foundCode.id ? { ...c, used: true, usedBy: user.id, usedAt: new Date().toISOString() } : c
    );
    localStorage.setItem("satool_recharge_codes", JSON.stringify(updatedCodes));

    // تسجيل عملية الشحن للمستخدم
    const userRecharges = JSON.parse(localStorage.getItem(`satool_recharges_${user.id}`) || "[]");
    userRecharges.push({
      id: Date.now(),
      code: foundCode.code,
      type: foundCode.type,
      value: foundCode.value,
      planName: foundCode.planName,
      redeemedAt: new Date().toISOString()
    });
    localStorage.setItem(`satool_recharges_${user.id}`, JSON.stringify(userRecharges));
    setMyRecharges(userRecharges);

    setMessage({ text: `✅ تم شحن ${rewardText} بنجاح!`, type: "success" });
    setCode("");
    setLoading(false);
  };

  const whatsappNumber = "584262704288";
  const whatsappMessage = `مرحباً، أرغب في شحن نقاط في منصة ساتول\n👤 اسم المستخدم: ${user?.displayName || user?.username}\n🆔 المعرف (ID): ${user?.id}\n💰 النقاط المطلوبة: (أكتب المبلغ)\n📌 يرجى إرسال كود الشحن على هذا الرقم.`;
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">💰 شحن النقاط</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول لشحن النقاط</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl inline-block">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <h1 className="text-3xl font-bold text-white mb-2">💰 شحن النقاط</h1>
      <p className="text-muted-foreground mb-8">يمكنك شحن نقاطك باستخدام كود شحن، أو طلب كود عبر واتساب.</p>

      <div className="bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl p-6 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-muted-foreground text-sm">رصيدك الحالي</p>
            <p className="text-4xl font-black text-white">{user.points} <span className="text-lg">نقطة</span></p>
          </div>
          <Coins className="w-12 h-12 text-amber-400 opacity-50" />
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Ticket className="w-5 h-5" /> أدخل كود الشحن
        </h2>
        <div className="flex gap-3">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="مثال: GIFT100"
            className="flex-1 px-4 py-3 bg-background border border-border rounded-lg text-white text-center text-lg uppercase tracking-wider"
            maxLength={20}
          />
          <button
            onClick={redeemCode}
            disabled={loading || !code.trim()}
            className="px-6 py-3 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? "جاري..." : "شحن"}
          </button>
        </div>
        {message && (
          <div className={`mt-4 p-3 rounded-lg flex items-center gap-2 ${message.type === "success" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
            {message.type === "success" ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            {message.text}
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 mb-8">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-green-500" /> طلب شحن عبر واتساب
        </h2>
        <p className="text-muted-foreground mb-4">إذا لم يكن لديك كود، يمكنك التواصل مع المتجر مباشرة عبر واتساب وسيتم إرسال كود شحن لك.</p>
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-colors">
          <MessageCircle className="w-5 h-5" /> طلب شحن عبر واتساب
        </a>
        <p className="text-xs text-muted-foreground mt-3">سيتم فتح محادثة واتساب مع المتجر. أرسل طلبك وسيتم تزويدك بكود شحن صالح لمدة 24 ساعة.</p>
      </div>

      {myRecharges.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5" /> سجل الشحنات
          </h2>
          <div className="space-y-2">
            {myRecharges.slice(-5).reverse().map((r) => (
              <div key={r.id} className="flex justify-between items-center p-3 bg-secondary/30 rounded-lg">
                <div>
                  <p className="text-sm font-mono text-primary">{r.code}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    {r.type === "points" ? <><Coins className="w-3 h-3" /> {r.value} نقطة</> : <><Crown className="w-3 h-3" /> خطة {r.planName}</>}
                  </p>
                  <p className="text-xs text-muted-foreground">{new Date(r.redeemedAt).toLocaleDateString("ar-EG")}</p>
                </div>
                <div className="text-amber-400 font-bold flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" /> تم
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}