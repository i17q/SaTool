import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Plus, Trash2, Copy, CheckCircle, Coins, Calendar, Crown } from "lucide-react";

interface RechargeCode {
  id: number;
  code: string;
  type: "points" | "plan";
  value: number; // عدد النقاط أو ID الخطة
  planName?: string;
  used: boolean;
  usedBy?: number;
  usedByUsername?: string;
  createdAt: string;
  expiresAt?: string;
}

const plansList = [
  { id: 1, name: "مجاني", points: 0 },
  { id: 2, name: "احترافي", points: 500 },
  { id: 3, name: "مدى الحياة", points: 2500 },
];

export default function AdminRechargeCodes() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [codes, setCodes] = useState<RechargeCode[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [rewardType, setRewardType] = useState<"points" | "plan">("points");
  const [pointsValue, setPointsValue] = useState(100);
  const [selectedPlanId, setSelectedPlanId] = useState(2);
  const [newQuantity, setNewQuantity] = useState(1);
  const [newExpiryHours, setNewExpiryHours] = useState(24);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  useEffect(() => {
    loadCodes();
  }, []);

  const loadCodes = () => {
    const stored = JSON.parse(localStorage.getItem("satool_recharge_codes") || "[]");
    setCodes(stored);
  };

  const generateCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const generateCodes = () => {
    const newCodes: RechargeCode[] = [];
    const now = new Date();
    
    for (let i = 0; i < newQuantity; i++) {
      const expiresAt = new Date(now);
      expiresAt.setHours(now.getHours() + newExpiryHours);
      
      if (rewardType === "points") {
        newCodes.push({
          id: Date.now() + i,
          code: generateCode(),
          type: "points",
          value: pointsValue,
          used: false,
          createdAt: new Date().toISOString(),
          expiresAt: expiresAt.toISOString(),
        });
      } else {
        const selectedPlan = plansList.find(p => p.id === selectedPlanId);
        newCodes.push({
          id: Date.now() + i,
          code: generateCode(),
          type: "plan",
          value: selectedPlanId,
          planName: selectedPlan?.name,
          used: false,
          createdAt: new Date().toISOString(),
          expiresAt: expiresAt.toISOString(),
        });
      }
    }
    const updated = [...codes, ...newCodes];
    setCodes(updated);
    localStorage.setItem("satool_recharge_codes", JSON.stringify(updated));
    
    const rewardText = rewardType === "points" ? `${pointsValue} نقطة` : `خطة ${plansList.find(p => p.id === selectedPlanId)?.name}`;
    setMessage({ text: `تم إنشاء ${newQuantity} كود بقيمة: ${rewardText} (صالحة ${newExpiryHours} ساعة)`, type: "success" });
    setTimeout(() => setMessage(null), 3000);
    setShowForm(false);
    resetForm();
  };

  const resetForm = () => {
    setRewardType("points");
    setPointsValue(100);
    setSelectedPlanId(2);
    setNewQuantity(1);
    setNewExpiryHours(24);
  };

  const deleteCode = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذا الكود؟")) {
      const updated = codes.filter(c => c.id !== id);
      setCodes(updated);
      localStorage.setItem("satool_recharge_codes", JSON.stringify(updated));
      loadCodes();
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  if (isLoading || !user || user.role !== "admin") return null;

  const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
  const getUserName = (userId: number) => {
    const u = users.find((u: any) => u.id === userId);
    return u ? u.displayName || u.username : "غير معروف";
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-muted-foreground hover:text-white">
            ← العودة
          </Link>
          <h1 className="text-2xl font-bold text-white">إدارة أكواد الشحن</h1>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2 hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" /> إنشاء أكواد جديدة
        </button>
      </div>

      {message && (
        <div className={`mb-4 p-3 rounded-lg ${message.type === "success" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
          {message.text}
        </div>
      )}

      {showForm && (
        <div className="bg-card border border-border rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-4">إنشاء أكواد شحن</h2>
          
          {/* اختيار نوع الجائزة */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">نوع الجائزة</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="points"
                  checked={rewardType === "points"}
                  onChange={() => setRewardType("points")}
                  className="w-4 h-4"
                />
                <span className="text-white">💰 نقاط</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="plan"
                  checked={rewardType === "plan"}
                  onChange={() => setRewardType("plan")}
                  className="w-4 h-4"
                />
                <span className="text-white">👑 خطة اشتراك</span>
              </label>
            </div>
          </div>

          {/* حقول حسب النوع */}
          {rewardType === "points" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-1">عدد النقاط</label>
                <input
                  type="number"
                  value={pointsValue}
                  onChange={(e) => setPointsValue(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                  min="10"
                  step="10"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">عدد الأكواد</label>
                <input
                  type="number"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                  min="1"
                  max="50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">صلاحية الكود (ساعات)</label>
                <input
                  type="number"
                  value={newExpiryHours}
                  onChange={(e) => setNewExpiryHours(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                  min="1"
                  max="720"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-1">الخطة</label>
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                >
                  {plansList.map(plan => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} ({plan.points} نقطة)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">عدد الأكواد</label>
                <input
                  type="number"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                  min="1"
                  max="50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">صلاحية الكود (ساعات)</label>
                <input
                  type="number"
                  value={newExpiryHours}
                  onChange={(e) => setNewExpiryHours(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                  min="1"
                  max="720"
                />
              </div>
            </div>
          )}
          
          <button onClick={generateCodes} className="px-6 py-2 bg-primary text-white rounded-lg font-bold">
            إنشاء {newQuantity} كود
          </button>
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="text-lg font-bold text-white">قائمة أكواد الشحن</h2>
          <p className="text-sm text-muted-foreground">الأكواد المنشأة (صلاحية محددة، تستخدم مرة واحدة)</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-secondary/50">
              <tr>
                <th className="p-4">الكود</th>
                <th className="p-4">الجائزة</th>
                <th className="p-4">الحالة</th>
                <th className="p-4">المستخدم</th>
                <th className="p-4">تاريخ الإنشاء</th>
                <th className="p-4">تنتهي بعد</th>
                <th className="p-4 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {codes.map((c) => {
                const isExpired = c.expiresAt && new Date(c.expiresAt) < new Date();
                return (
                  <tr key={c.id} className="hover:bg-secondary/20">
                    <td className="p-4 font-mono font-bold text-primary">{c.code}</td>
                    <td className="p-4">
                      {c.type === "points" ? (
                        <span className="flex items-center gap-1 text-amber-400">
                          <Coins className="w-4 h-4" /> {c.value} نقطة
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-primary">
                          <Crown className="w-4 h-4" /> خطة {c.planName}
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      {c.used ? (
                        <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded">مستخدم</span>
                      ) : isExpired ? (
                        <span className="text-xs bg-gray-500/20 text-gray-400 px-2 py-1 rounded">منتهي</span>
                      ) : (
                        <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">صالحة</span>
                      )}
                    </td>
                    <td className="p-4">
                      {c.usedBy ? getUserName(c.usedBy) : "-"}
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString("ar-EG")}
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {c.expiresAt ? (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {Math.max(0, Math.ceil((new Date(c.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60)))} ساعة
                        </span>
                      ) : "غير محدد"}
                    </td>
                    <td className="p-4 text-left">
                      <div className="flex gap-2">
                        <button onClick={() => copyCode(c.code)} className="p-1.5 text-blue-400 hover:text-blue-300" title="نسخ الكود">
                          {copied === c.code ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                        {!c.used && !isExpired && (
                          <button onClick={() => deleteCode(c.id)} className="p-1.5 text-red-400 hover:text-red-300" title="حذف">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {codes.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            لا توجد أكواد شحن. اضغط "إنشاء أكواد جديدة" لبدء إضافة أكواد.
          </div>
        )}
      </div>
    </div>
  );
}