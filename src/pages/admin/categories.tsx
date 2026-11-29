import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Trash2, Edit, Plus } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
interface Category {
  id: number;
  name: string;
  description: string;
  icon: string;
}

export default function AdminCategories() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    icon: "Folder",
  });

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  useEffect(() => {
    let stored: Category[] | null = null;
    try {
      const p = readJSON<any>("satool_categories", null);
      if (Array.isArray(p)) stored = p;
    } catch { /* ignore */ }
    if (stored) {
      setCategories(stored);
    } else {
      const defaultCategories: Category[] = [
        { id: 1, name: "شبكات", description: "أدوات الشبكات", icon: "Globe" },
        { id: 2, name: "أمان", description: "أدوات الأمان", icon: "Shield" },
        { id: 3, name: "تطوير", description: "أدوات المطورين", icon: "Terminal" },
        { id: 4, name: "أدوات متقدمة", description: "أدوات احترافية", icon: "Zap" },
      ];
      setCategories(defaultCategories);
      localStorage.setItem("satool_categories", JSON.stringify(defaultCategories));
    }
  }, []);

  if (isLoading || !user || user.role !== "admin") return null;

  const saveCategories = (newCategories: Category[]) => {
    setCategories(newCategories);
    localStorage.setItem("satool_categories", JSON.stringify(newCategories));
    // تحديث قائمة الأقسام في localStorage للاستخدام العام
    localStorage.setItem("satool_categories_list", JSON.stringify(newCategories.map(c => c.name)));
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) return;

    if (editingId) {
      const updated = categories.map(cat =>
        cat.id === editingId ? { ...cat, ...formData } : cat
      );
      saveCategories(updated);
    } else {
      const newCategory: Category = {
        id: Date.now(),
        ...formData,
      };
      saveCategories([...categories, newCategory]);
    }
    resetForm();
  };

  const handleEdit = (cat: Category) => {
    setFormData({
      name: cat.name,
      description: cat.description,
      icon: cat.icon,
    });
    setEditingId(cat.id);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذا القسم؟")) {
      saveCategories(categories.filter(cat => cat.id !== id));
    }
  };

  const resetForm = () => {
    setFormData({ name: "", description: "", icon: "Folder" });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-muted-foreground hover:text-white">← العودة</Link>
          <h1 className="text-3xl font-bold text-white">إدارة الأقسام</h1>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2">
          <Plus className="w-4 h-4" /> قسم جديد
        </button>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-4">{editingId ? "تعديل القسم" : "قسم جديد"}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" placeholder="اسم القسم" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
            <input type="text" placeholder="الوصف" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
            <input type="text" placeholder="الأيقونة (Globe, Shield, Zap)" value={formData.icon} onChange={e => setFormData({...formData, icon: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
          </div>
          <button onClick={handleSubmit} className="mt-4 px-6 py-2 bg-primary text-white rounded-lg">{editingId ? "تحديث" : "إضافة"}</button>
          <button onClick={resetForm} className="mt-4 mr-2 px-6 py-2 bg-secondary text-white rounded-lg">إلغاء</button>
        </div>
      )}

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-secondary/50"><tr><th className="p-4">الاسم</th><th className="p-4">الوصف</th><th className="p-4 text-left">إجراءات</th></tr></thead>
          <tbody className="divide-y divide-border">
            {categories.map(cat => (
              <tr key={cat.id} className="hover:bg-secondary/20">
                <td className="p-4 font-medium">{cat.name}</td>
                <td className="p-4 text-muted-foreground">{cat.description}</td>
                <td className="p-4 text-left">
                  <button onClick={() => handleEdit(cat)} className="p-1 text-blue-400"><Edit className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(cat.id)} className="p-1 text-red-400"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}