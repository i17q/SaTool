import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

interface RechargeCode {
  code: string;
  points: number;
  planName?: string;
  expiresAt: string;
  used: boolean;
  usedBy?: string;
  usedAt?: string;
  createdAt: string;
}

export default function AdminRechargeCodesPage() {
  const { user } = useAuth();
  const [codes, setCodes] = useState<RechargeCode[]>([]);
  const [newCode, setNewCode] = useState({ code: "", points: 100, expiresIn: 24, type: "points" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadCodes();
  }, []);

  const loadCodes = () => {
    const saved = localStorage.getItem("recharge_codes");
    if (saved) {
      setCodes(JSON.parse(saved));
    } else {
      const defaultCodes: RechargeCode[] = [
        { code: "SATOOL100", points: 100, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), used: false, createdAt: new Date().toISOString() },
        { code: "SATOOL500", points: 500, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), used: false, createdAt: new Date().toISOString() }
      ];
      setCodes(defaultCodes);
      localStorage.setItem("recharge_codes", JSON.stringify(defaultCodes));
    }
  };

  const saveCodes = (newCodes: RechargeCode[]) => {
    localStorage.setItem("recharge_codes", JSON.stringify(newCodes));
    setCodes(newCodes);
  };

  const generateRandomCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const addCode = () => {
    let codeValue = newCode.code;
    if (!codeValue) {
      codeValue = generateRandomCode();
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + newCode.expiresIn);

    const newCodeObj: RechargeCode = {
      code: codeValue.toUpperCase(),
      points: newCode.type === "points" ? newCode.points : 0,
      planName: newCode.type === "plan" ? "احترافي" : undefined,
      expiresAt: expiresAt.toISOString(),
      used: false,
      createdAt: new Date().toISOString()
    };

    const updatedCodes = [...codes, newCodeObj];
    saveCodes(updatedCodes);
    setNewCode({ code: "", points: 100, expiresIn: 24, type: "points" });
    setMessage(`✅ تم إضافة كود ${codeValue.toUpperCase()}`);
    setTimeout(() => setMessage(""), 2000);
  };

  const deleteCode = (codeToDelete: string) => {
    if (confirm(`هل أنت متأكد من حذف الكود ${codeToDelete}؟`)) {
      const updatedCodes = codes.filter(c => c.code !== codeToDelete);
      saveCodes(updatedCodes);
      setMessage(`🗑️ تم حذف الكود ${codeToDelete}`);
      setTimeout(() => setMessage(""), 2000);
    }
  };

  const getStatusBadge = (code: RechargeCode) => {
    if (code.used) {
      return <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded">مستخدم</span>;
    }
    if (new Date(code.expiresAt) < new Date()) {
      return <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded">منتهي</span>;
    }
    return <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">صالحة</span>;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
  };

  const getHoursLeft = (expiresAt: string) => {
    const diff = new Date(expiresAt).getTime() - new Date().getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 0) return "منتهية";
    if (hours < 24) return `${hours} ساعة`;
    return `${Math.floor(hours / 24)} يوم`;
  };

  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-red-500">⛔ غير مصرح</h1>
        <p className="text-muted-foreground mt-2">هذه الصفحة للمدير فقط</p>
        <Link href="/" className="mt-4 inline-block text-primary">← العودة للرئيسية</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">🎫 إدارة أكواد الشحن</h1>
        <Link href="/admin" className="text-primary">← العودة للوحة</Link>
      </div>

      {message && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 bg-green-500/90 text-white rounded-lg px-6 py-3 z-50 animate-bounce">
          {message}
        </div>
      )}

      {/* إنشاء أكواد جديدة */}
      <div className="bg-card border border-primary/30 rounded-2xl p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">➕ إنشاء أكواد جديدة</h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="كود (اتركه عشوائي)"
            value={newCode.code}
            onChange={(e) => setNewCode({...newCode, code: e.target.value.toUpperCase()})}
            className="p-2 bg-background border border-border rounded-lg text-white"
          />
          <select
            value={newCode.type}
            onChange={(e) => setNewCode({...newCode, type: e.target.value})}
            className="p-2 bg-background border border-border rounded-lg text-white"
          >
            <option value="points">نقاط</option>
            <option value="plan">خطة احترافي</option>
          </select>
          {newCode.type === "points" && (
            <input
              type="number"
              placeholder="النقاط"
              value={newCode.points}
              onChange={(e) => setNewCode({...newCode, points: parseInt(e.target.value) || 0})}
              className="p-2 bg-background border border-border rounded-lg text-white"
            />
          )}
          <select
            value={newCode.expiresIn}
            onChange={(e) => setNewCode({...newCode, expiresIn: parseInt(e.target.value)})}
            className="p-2 bg-background border border-border rounded-lg text-white"
          >
            <option value={1}>1 ساعة</option>
            <option value={6}>6 ساعات</option>
            <option value={12}>12 ساعة</option>
            <option value={24}>24 ساعة</option>
            <option value={72}>3 أيام</option>
            <option value={168}>7 أيام</option>
          </select>
          <button onClick={addCode} className="p-2 bg-primary rounded-lg hover:bg-primary/90">
            ➕ إنشاء كود
          </button>
        </div>
      </div>

      {/* قائمة أكواد الشحن */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-4">📋 قائمة أكواد الشحن</h2>
        <p className="text-sm text-muted-foreground mb-4">الأكواد المنشأة (صلاحية محددة، تستخدم مرة واحدة)</p>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50">
              <tr>
                <th className="p-3 text-right">الكود</th>
                <th className="p-3 text-right">الجائزة</th>
                <th className="p-3 text-right">الحالة</th>
                <th className="p-3 text-right">المستخدم</th>
                <th className="p-3 text-right">تاريخ الإنشاء</th>
                <th className="p-3 text-right">تنتهي بعد</th>
                <th className="p-3 text-right">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {codes.map(code => (
                <tr key={code.code} className="border-t border-border">
                  <td className="p-3 font-mono text-primary">{code.code}</td>
                  <td className="p-3">
                    {code.planName ? `🎁 ${code.planName}` : `💰 ${code.points} نقطة`}
                  </td>
                  <td className="p-3">{getStatusBadge(code)}</td>
                  <td className="p-3">{code.usedBy || "-"}</td>
                  <td className="p-3">{formatDate(code.createdAt)}</td>
                  <td className="p-3">{getHoursLeft(code.expiresAt)}</td>
                  <td className="p-3">
                    <button onClick={() => deleteCode(code.code)} className="text-red-400 hover:text-red-300">
                      🗑️ حذف
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {codes.length === 0 && (
          <p className="text-center text-muted-foreground py-8">لا توجد أكواد شحن</p>
        )}
      </div>
    </div>
  );
}