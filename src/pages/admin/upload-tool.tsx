import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Trash2, Edit, Plus, Coins } from "lucide-react";

import { parseOr } from "@/lib/safe-storage";
interface UploadedTool {
  id: number;
  name: string;
  description: string;
  language: string;
  code: string;
  isPremium: boolean;
  isActive: boolean;
  pointsCost: number;
  categoryName: string;
  createdAt: string;
}

const languageOptions = [
  { value: "python", label: "Python", icon: "🐍" },
  { value: "javascript", label: "JavaScript", icon: "📜" },
  { value: "html", label: "HTML", icon: "🌐" },
  { value: "css", label: "CSS", icon: "🎨" },
  { value: "bash", label: "Bash", icon: "⚡" },
  { value: "php", label: "PHP", icon: "🐘" },
  { value: "json", label: "JSON", icon: "📋" },
  { value: "text", label: "نص عادي", icon: "📝" },
];

export default function AdminUploadTool() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [uploadedTools, setUploadedTools] = useState<UploadedTool[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    language: "python",
    code: "",
    isPremium: false,
    isActive: true,
    pointsCost: 5,
    categoryName: "أدوات متقدمة",
  });

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  useEffect(() => {
    const stored = localStorage.getItem("satool_uploaded_tools");
    if (stored) {
      setUploadedTools(parseOr<any>(stored, []));
    }
  }, []);

  if (isLoading || !user || user.role !== "admin") return null;

  const saveTools = (newTools: UploadedTool[]) => {
    setUploadedTools(newTools);
    localStorage.setItem("satool_uploaded_tools", JSON.stringify(newTools));
    updateMainToolsList(newTools);
  };

  const updateMainToolsList = (uploaded: UploadedTool[]) => {
    const defaultTools = [
      { id: 1, name: "بحث IP", description: "اعرف معلومات أي عنوان IP", icon: "Globe", categoryName: "شبكات", isPremium: false, slug: "ip-lookup", pointsCost: 0 },
      { id: 2, name: "فحص DNS", description: "استعلم عن سجلات DNS", icon: "Activity", categoryName: "شبكات", isPremium: false, slug: "dns-lookup", pointsCost: 0 },
      { id: 3, name: "اختبار Ping", description: "اختبر سرعة الاستجابة", icon: "Zap", categoryName: "شبكات", isPremium: false, slug: "ping", pointsCost: 0 },
      { id: 4, name: "HTTP Headers", description: "اعرض ترويسات HTTP", icon: "Globe", categoryName: "تطوير", isPremium: false, slug: "http-headers", pointsCost: 0 },
      { id: 5, name: "مولد كلمة مرور", description: "أنشئ كلمات مرور قوية", icon: "Lock", categoryName: "أمان", isPremium: false, slug: "password-gen", pointsCost: 0 },
      { id: 6, name: "محرر JSON", description: "تحقق من صحة JSON", icon: "Terminal", categoryName: "تطوير", isPremium: false, slug: "json-editor", pointsCost: 0 },
    ];

    const uploadedAsTools = uploaded.filter(t => t.isActive).map(t => ({
      id: t.id,
      name: t.name,
      description: t.description,
      icon: "Terminal",
      categoryName: t.categoryName,
      isPremium: t.isPremium,
      slug: t.name.replace(/\s+/g, "_"),
      pointsCost: t.pointsCost,
    }));

    const allTools = [...defaultTools, ...uploadedAsTools];
    localStorage.setItem("satool_tools", JSON.stringify(allTools));
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.code) {
      alert("❌ يرجى إدخال اسم الأداة والكود");
      return;
    }

    if (editingId) {
      const updated = uploadedTools.map(tool =>
        tool.id === editingId ? { ...tool, ...formData } : tool
      );
      saveTools(updated);
      alert(`✅ تم تحديث الأداة "${formData.name}"`);
    } else {
      const newTool: UploadedTool = {
        id: Date.now(),
        ...formData,
        createdAt: new Date().toISOString(),
      };
      saveTools([...uploadedTools, newTool]);
      alert(`✅ تم نشر الأداة "${formData.name}" بنجاح`);
    }
    resetForm();
  };

  const handleEdit = (tool: UploadedTool) => {
    setFormData({
      name: tool.name,
      description: tool.description,
      language: tool.language,
      code: tool.code,
      isPremium: tool.isPremium,
      isActive: tool.isActive,
      pointsCost: tool.pointsCost,
      categoryName: tool.categoryName,
    });
    setEditingId(tool.id);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذه الأداة؟")) {
      saveTools(uploadedTools.filter(tool => tool.id !== id));
      alert("✅ تم حذف الأداة");
    }
  };

  const handleToggleActive = (id: number, currentActive: boolean) => {
    const updated = uploadedTools.map(tool =>
      tool.id === id ? { ...tool, isActive: !currentActive } : tool
    );
    saveTools(updated);
    alert(currentActive ? "⛔ تم تعطيل الأداة" : "✅ تم تفعيل الأداة");
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      language: "python",
      code: "",
      isPremium: false,
      isActive: true,
      pointsCost: 5,
      categoryName: "أدوات متقدمة",
    });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-muted-foreground hover:text-white">
            ← العودة
          </Link>
          <h1 className="text-3xl font-bold text-white">نشر أداة جديدة (كود نصي)</h1>
          <Link href="/publish" className="mt-1 inline-block text-sm text-primary">لرفع ملف (py, zip, rar, 7z) استخدم صفحة النشر الموحدة</Link>
        </div>
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2 hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> نشر أداة جديدة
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
            {editingId ? "تعديل الأداة" : "بيانات الأداة الجديدة"}
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">اسم الأداة</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                placeholder="مثال: أداة تحليل"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">الوصف</label>
              <input
                type="text"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                placeholder="وصف مختصر"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">لغة البرمجة</label>
              <select
                value={formData.language}
                onChange={e => setFormData({ ...formData, language: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              >
                {languageOptions.map(lang => (
                  <option key={lang.value} value={lang.value}>
                    {lang.icon} {lang.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">القسم</label>
              <input
                type="text"
                value={formData.categoryName}
                onChange={e => setFormData({ ...formData, categoryName: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                placeholder="أدوات متقدمة"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">تكلفة النقاط</label>
              <input
                type="number"
                min="0"
                value={formData.pointsCost}
                onChange={e => setFormData({ ...formData, pointsCost: parseInt(e.target.value) })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              />
            </div>
          </div>

          <div className="flex gap-4 mb-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isPremium}
                onChange={e => setFormData({ ...formData, isPremium: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-sm">⭐ أداة مميزة (مدفوعة)</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-sm">✅ منشورة (مفعلة)</span>
            </label>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">📝 الكود (اكتبه أو الصقه هنا)</label>
            <textarea
              rows={12}
              value={formData.code}
              onChange={e => setFormData({ ...formData, code: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white font-mono text-sm"
              placeholder="# اكتب الكود هنا
print('مرحبا بالعالم')

for i in range(10):
    print(i)"
              dir="ltr"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleSubmit}
              className="px-6 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90"
            >
              {editingId ? "تحديث ونشر" : "📤 نشر الأداة"}
            </button>
            <button
              onClick={resetForm}
              className="px-6 py-2 bg-secondary text-white rounded-lg hover:bg-secondary/80"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* قائمة الأدوات المنشورة */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="text-lg font-bold text-white">📦 الأدوات المنشورة</h2>
          <p className="text-sm text-muted-foreground">الأدوات التي تم نشرها (تظهر تلقائياً في الصفحة الرئيسية)</p>
        </div>
        
        {uploadedTools.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <p>📭 لا توجد أدوات منشورة حالياً</p>
            <p className="text-xs mt-2">اضغط على "نشر أداة جديدة"</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {uploadedTools.map(tool => (
              <div key={tool.id} className="p-4 hover:bg-secondary/20 transition-colors">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="font-bold text-white">{tool.name}</h3>
                    <p className="text-sm text-muted-foreground">{tool.description || "لا يوجد وصف"}</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      <span className="text-xs bg-secondary px-2 py-0.5 rounded">{tool.language}</span>
                      <span className="text-xs bg-secondary px-2 py-0.5 rounded">{tool.categoryName}</span>
                      {tool.isPremium && (
                        <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1">
                          <Coins className="w-3 h-3" /> {tool.pointsCost} نقطة
                        </span>
                      )}
                      {!tool.isActive && (
                        <span className="text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded">معطلة</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(tool)} className="p-2 text-blue-400 hover:text-blue-300" title="تعديل">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleToggleActive(tool.id, tool.isActive)} className={`p-2 transition-colors ${tool.isActive ? 'text-green-400' : 'text-gray-400'}`} title={tool.isActive ? "تعطيل" : "تفعيل"}>
                      {tool.isActive ? "🟢" : "🔴"}
                    </button>
                    <button onClick={() => handleDelete(tool.id)} className="p-2 text-red-400 hover:text-red-300" title="حذف">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}