import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Trash2, Edit, Plus, Coins } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
interface Plan {
  id: number;
  name: string;
  points: number;        // تغير من price إلى points
  period: "monthly" | "yearly" | "lifetime";
  features: string[];
  isActive: boolean;
  isPopular: boolean;
}

const defaultPlans: Plan[] = [
  {
    id: 1,
    name: "مجاني",
    points: 0,
    period: "monthly",
    features: ["5 أدوات يومياً", "دعم أساسي", "شات عام"],
    isActive: true,
    isPopular: false,
  },
  {
    id: 2,
    name: "احترافي",
    points: 500,
    period: "monthly",
    features: ["أدوات غير محدودة", "دعم أولوية", "شات خاص", "إحصائيات متقدمة"],
    isActive: true,
    isPopular: true,
  },
  {
    id: 3,
    name: "مدى الحياة",
    points: 2500,
    period: "lifetime",
    features: ["جميع الميزات مدى الحياة", "دعم VIP", "تحديثات مجانية"],
    isActive: true,
    isPopular: false,
  },
];

export default function AdminPlans() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [featuresText, setFeaturesText] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    points: 0,
    period: "monthly" as "monthly" | "yearly" | "lifetime",
    isActive: true,
    isPopular: false,
  });

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  useEffect(() => {
    let stored: Plan[] | null = null;
    try {
      const p = readJSON<any>("satool_plans", null);
      if (Array.isArray(p)) stored = p;
    } catch { /* ignore */ }
    if (stored) {
      setPlans(stored);
    } else {
      setPlans(defaultPlans);
      localStorage.setItem("satool_plans", JSON.stringify(defaultPlans));
    }
  }, []);

  if (isLoading || !user || user.role !== "admin") return null;

  const savePlans = (newPlans: Plan[]) => {
    setPlans(newPlans);
    localStorage.setItem("satool_plans", JSON.stringify(newPlans));
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) return;

    const features = featuresText.split("\n").filter(f => f.trim());

    if (editingId) {
      const updated = plans.map(plan =>
        plan.id === editingId ? { ...plan, ...formData, features } : plan
      );
      savePlans(updated);
    } else {
      const newPlan: Plan = {
        id: Date.now(),
        ...formData,
        features,
      };
      savePlans([...plans, newPlan]);
    }
    resetForm();
  };

  const handleEdit = (plan: Plan) => {
    setFormData({
      name: plan.name,
      points: plan.points,
      period: plan.period,
      isActive: plan.isActive,
      isPopular: plan.isPopular,
    });
    setFeaturesText(plan.features.join("\n"));
    setEditingId(plan.id);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذه الخطة؟")) {
      savePlans(plans.filter(plan => plan.id !== id));
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      points: 0,
      period: "monthly",
      isActive: true,
      isPopular: false,
    });
    setFeaturesText("");
    setEditingId(null);
    setShowForm(false);
  };

  const getPeriodText = (period: string) => {
    switch (period) {
      case "monthly": return "شهرياً";
      case "yearly": return "سنوياً";
      case "lifetime": return "مدى الحياة";
      default: return period;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-muted-foreground hover:text-white transition-colors">
            ← العودة
          </Link>
          <h1 className="text-3xl font-bold text-white">إدارة خطط النقاط</h1>
        </div>
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2 hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> خطة جديدة
          </button>
        ) : (
          <button onClick={resetForm} className="px-4 py-2 bg-secondary text-white rounded-lg hover:bg-secondary/80">
            إلغاء
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-4">
            {editingId ? "تعديل الخطة" : "إضافة خطة جديدة"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">اسم الخطة</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">عدد النقاط</label>
              <input
                type="number"
                value={formData.points}
                onChange={e => setFormData({ ...formData, points: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">الفترة</label>
              <select
                value={formData.period}
                onChange={e => setFormData({ ...formData, period: e.target.value as any })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              >
                <option value="monthly">شهرياً</option>
                <option value="yearly">سنوياً</option>
                <option value="lifetime">مدى الحياة</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">المميزات (كل ميزة في سطر)</label>
              <textarea
                rows={4}
                value={featuresText}
                onChange={e => setFeaturesText(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                placeholder="أداة 1&#10;أداة 2&#10;أداة 3"
              />
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">مفعلة</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isPopular}
                  onChange={e => setFormData({ ...formData, isPopular: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">الأكثر شعبية</span>
              </label>
            </div>
          </div>
          <button
            onClick={handleSubmit}
            className="mt-4 px-6 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90"
          >
            {editingId ? "تحديث" : "إضافة"}
          </button>
        </div>
      )}

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-secondary/50">
            <tr>
              <th className="p-4">الاسم</th>
              <th className="p-4">النقاط</th>
              <th className="p-4">الفترة</th>
              <th className="p-4">الحالة</th>
              <th className="p-4 text-left">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {plans.map(plan => (
              <tr key={plan.id} className="hover:bg-secondary/20">
                <td className="p-4 font-medium">
                  {plan.name}
                  {plan.isPopular && <span className="text-xs text-primary bg-primary/10 px-1 rounded mr-2">شائعة</span>}
                 </td>
                <td className="p-4">
                  <span className="flex items-center gap-1 text-amber-400">
                    <Coins className="w-4 h-4" /> {plan.points}
                  </span>
                </td>
                <td className="p-4">{getPeriodText(plan.period)}</td>
                <td className="p-4">
                  {plan.isActive ? (
                    <span className="text-green-500">نشطة</span>
                  ) : (
                    <span className="text-red-500">معطلة</span>
                  )}
                </td>
                <td className="p-4 text-left">
                  <button onClick={() => handleEdit(plan)} className="p-1 text-blue-400 hover:text-blue-300">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(plan.id)} className="p-1 text-red-400 hover:text-red-300">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}