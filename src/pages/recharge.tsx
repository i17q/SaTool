import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";

interface RechargeCode {
  code: string;
  points: number;
  expiresAt: string;
  used: boolean;
  usedBy?: number;
  usedAt?: string;
}

export default function RechargePage() {
  const { user, addPoints } = useAuth();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [codes, setCodes] = useState<RechargeCode[]>([]);
  const [newCode, setNewCode] = useState({ code: "", points: 100, expiresIn: 7 });
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("584262704288");

  useEffect(() => {
    loadCodes();
    loadWhatsappNumber();
  }, []);

  const loadCodes = () => {
    const saved = localStorage.getItem("recharge_codes");
    if (saved) {
      setCodes(JSON.parse(saved));
    } else {
      const defaultCodes = [
        { code: "SATOOL100", points: 100, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), used: false },
        { code: "SATOOL500", points: 500, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), used: false },
        { code: "WELCOME50", points: 50, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), used: false }
      ];
      setCodes(defaultCodes);
      localStorage.setItem("recharge_codes", JSON.stringify(defaultCodes));
    }
  };

  const loadWhatsappNumber = () => {
    const saved = localStorage.getItem("whatsapp_number");
    if (saved) {
      setWhatsappNumber(saved);
    }
  };

  const saveCodes = (newCodes: RechargeCode[]) => {
    localStorage.setItem("recharge_codes", JSON.stringify(newCodes));
    setCodes(newCodes);
  };

  const saveWhatsappNumber = (number: string) => {
    localStorage.setItem("whatsapp_number", number);
    setWhatsappNumber(number);
    setMessage("✅ تم تحديث رقم واتساب");
    setTimeout(() => setMessage(""), 2000);
  };

  const redeemCode = () => {
    if (!user) {
      setMessage("⚠️ يجب تسجيل الدخول أولاً");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    if (!code.trim()) {
      setMessage("⚠️ أدخل كود الشحن");
      return;
    }

    const foundCode = codes.find(c => c.code === code.toUpperCase());
    
    if (!foundCode) {
      setMessage("❌ كود الشحن غير صالح");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    if (foundCode.used) {
      setMessage("❌ هذا الكود مستخدم من قبل");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    if (new Date(foundCode.expiresAt) < new Date()) {
      setMessage("❌ انتهت صلاحية الكود");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    const updatedCodes = codes.map(c => 
      c.code === code.toUpperCase() 
        ? { ...c, used: true, usedBy: user.id, usedAt: new Date().toISOString() }
        : c
    );
    saveCodes(updatedCodes);

    if (addPoints) addPoints(foundCode.points);
    
    setMessage(`✅ تم شحن ${foundCode.points} نقطة بنجاح!`);
    setCode("");
    setTimeout(() => setMessage(""), 3000);
  };

  const addNewCode = () => {
    if (!newCode.code.trim()) {
      setMessage("⚠️ أدخل كود الشحن");
      return;
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + newCode.expiresIn);

    const newCodeObj: RechargeCode = {
      code: newCode.code.toUpperCase(),
      points: newCode.points,
      expiresAt: expiresAt.toISOString(),
      used: false
    };

    const updatedCodes = [...codes, newCodeObj];
    saveCodes(updatedCodes);
    setNewCode({ code: "", points: 100, expiresIn: 7 });
    setMessage(`✅ تم إضافة كود ${newCode.code.toUpperCase()}`);
    setTimeout(() => setMessage(""), 2000);
  };

  const deleteCode = (codeToDelete: string) => {
    const updatedCodes = codes.filter(c => c.code !== codeToDelete);
    saveCodes(updatedCodes);
    setMessage(`🗑️ تم حذف الكود ${codeToDelete}`);
    setTimeout(() => setMessage(""), 2000);
  };

  const getAvailableCodes = () => {
    return codes.filter(c => !c.used && new Date(c.expiresAt) > new Date());
  };

  const isAdmin = user?.role === "admin";

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">💰 شحن النقاط</h1>
        <p className="text-muted-foreground">يمكنك شحن نقاطك باستخدام كود شحن، أو طلب كود عبر واتساب</p>
      </div>

      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-6 text-center mb-8">
        <p className="text-sm opacity-90">رصيدك الحالي</p>
        <p className="text-4xl font-bold">{user?.points || 0}</p>
        <p className="text-xs opacity-80">نقطة</p>
      </div>

      {/* قسم إدارة الأكواد (للمدير فقط) */}
      {isAdmin && (
        <div className="bg-card border border-primary/30 rounded-2xl p-6 mb-8">
          <button 
            onClick={() => setShowAdminPanel(!showAdminPanel)}
            className="w-full text-right flex justify-between items-center"
          >
            <h2 className="text-xl font-bold">👑 إدارة أكواد الشحن</h2>
            <span>{showAdminPanel ? "▲" : "▼"}</span>
          </button>
          
          {showAdminPanel && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="الكود"
                  value={newCode.code}
                  onChange={(e) => setNewCode({...newCode, code: e.target.value.toUpperCase()})}
                  className="p-2 bg-background border border-border rounded-lg text-white"
                />
                <input
                  type="number"
                  placeholder="النقاط"
                  value={newCode.points}
                  onChange={(e) => setNewCode({...newCode, points: parseInt(e.target.value) || 0})}
                  className="p-2 bg-background border border-border rounded-lg text-white"
                />
                <select
                  value={newCode.expiresIn}
                  onChange={(e) => setNewCode({...newCode, expiresIn: parseInt(e.target.value)})}
                  className="p-2 bg-background border border-border rounded-lg text-white"
                >
                  <option value={1}>يوم واحد</option>
                  <option value={7}>7 أيام</option>
                  <option value={30}>30 يوم</option>
                  <option value={90}>90 يوم</option>
                </select>
                <button onClick={addNewCode} className="p-2 bg-primary rounded-lg hover:bg-primary/90">
                  ➕ إضافة كود
                </button>
              </div>
              
              <div className="mt-4">
                <h3 className="font-bold mb-2">📋 الأكواد الموجودة</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {codes.map(c => (
                    <div key={c.code} className="flex justify-between items-center p-2 bg-secondary/20 rounded-lg">
                      <div>
                        <code className="text-primary font-mono">{c.code}</code>
                        <span className="text-xs mx-2">🎁 {c.points} نقطة</span>
                        {c.used && <span className="text-xs text-red-400">✓ مستخدم</span>}
                        {!c.used && new Date(c.expiresAt) < new Date() && <span className="text-xs text-yellow-400">⏰ منتهي</span>}
                      </div>
                      <button onClick={() => deleteCode(c.code)} className="text-red-400 text-sm">🗑️</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* قسم إدخال الكود */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">🎫 أدخل كود الشحن</h2>
        <div className="flex gap-3">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="أدخل الكود"
            className="flex-1 p-3 bg-background border border-border rounded-lg text-white uppercase"
          />
          <button onClick={redeemCode} className="px-6 py-3 bg-primary rounded-lg font-bold hover:bg-primary/90">
            شحن
          </button>
        </div>
        {message && (
          <p className={`mt-3 text-center ${message.includes("✅") ? "text-green-400" : "text-red-400"}`}>
            {message}
          </p>
        )}
      </div>

      {/* الأكواد المتاحة */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">📋 الأكواد المتاحة</h2>
        <div className="space-y-3">
          {getAvailableCodes().map(c => (
            <div key={c.code} className="flex justify-between items-center p-3 bg-secondary/20 rounded-lg">
              <div>
                <code className="text-primary font-mono">{c.code}</code>
                <p className="text-xs text-muted-foreground">🎁 {c.points} نقطة</p>
                <p className="text-xs text-muted-foreground">📅 ينتهي: {new Date(c.expiresAt).toLocaleDateString("ar-EG")}</p>
              </div>
              <button onClick={() => setCode(c.code)} className="px-3 py-1 bg-primary/20 text-primary rounded-lg text-sm">
                استخدام
              </button>
            </div>
          ))}
        </div>
        {getAvailableCodes().length === 0 && (
          <p className="text-center text-muted-foreground py-4">لا توجد أكواد متاحة حالياً</p>
        )}
      </div>

      {/* رقم واتساب (قابل للتعديل من المدير) */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-4">📱 تواصل معنا</h2>
        {isAdmin ? (
          <div className="flex gap-3">
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="رقم واتساب (مثال: 971501234567)"
              className="flex-1 p-3 bg-background border border-border rounded-lg text-white"
            />
            <button onClick={() => saveWhatsappNumber(whatsappNumber)} className="px-4 py-2 bg-primary rounded-lg">
              حفظ
            </button>
          </div>
        ) : null}
        <a 
          href={`https://wa.me/${whatsappNumber}?text=أريد%20شراء%20نقاط%20SaTool`} 
          target="_blank" 
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition w-full justify-center mt-3"
        >
          📱 طلب كود عبر واتساب
        </a>
        <p className="text-xs text-muted-foreground text-center mt-3">
          رقم واتساب: {whatsappNumber}
        </p>
      </div>
    </div>
  );
}