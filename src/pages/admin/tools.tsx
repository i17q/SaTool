import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Trash2, Edit, Plus, Upload, Coins, Eye, Download } from "lucide-react";

import { parseOr } from "@/lib/safe-storage";
interface Tool {
  id: number;
  name: string;
  description: string;
  icon: string;
  categoryName: string;
  isPremium: boolean;
  isActive: boolean;
  slug: string;
  code: string;        // الكود المرفوع
  extension: string;   // امتداد الملف
  pointsCost: number;
}

const categories = ["شبكات", "أمان", "تطوير", "أدوات متقدمة"];

export default function AdminTools() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [tools, setTools] = useState<Tool[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [fileName, setFileName] = useState("");
  const [codeContent, setCodeContent] = useState("");
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    icon: "Globe",
    categoryName: "شبكات",
    isPremium: false,
    isActive: true,
    slug: "",
    pointsCost: 5,
  });

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  useEffect(() => {
    const stored = localStorage.getItem("satool_tools");
    if (stored) {
      setTools(parseOr<any>(stored, []));
    } else {
      const defaultTools: Tool[] = [
        {
          id: 1,
          name: "بحث IP",
          description: "اعرف معلومات أي عنوان IP",
          icon: "Globe",
          categoryName: "شبكات",
          isPremium: false,
          isActive: true,
          slug: "ip-lookup",
          code: "",
          extension: "",
          pointsCost: 0,
        },
        {
          id: 2,
          name: "مولد كلمة مرور",
          description: "أنشئ كلمات مرور قوية",
          icon: "Lock",
          categoryName: "أمان",
          isPremium: false,
          isActive: true,
          slug: "password-gen",
          code: "",
          extension: "",
          pointsCost: 0,
        },
      ];
      setTools(defaultTools);
      localStorage.setItem("satool_tools", JSON.stringify(defaultTools));
    }
  }, []);

  if (isLoading || !user || user.role !== "admin") return null;

  const saveTools = (newTools: Tool[]) => {
    setTools(newTools);
    localStorage.setItem("satool_tools", JSON.stringify(newTools));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    
    // تعيين الامتداد تلقائياً في slug
    setFormData(prev => ({ ...prev, slug: file.name.replace(/\.[^/.]+$/, "") }));

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setCodeContent(content);
    };
    reader.readAsText(file);
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.slug) {
      alert("يرجى إدخال اسم الأداة والرابط (slug)");
      return;
    }

    const extension = fileName.split(".").pop()?.toLowerCase() || "";

    if (editingId) {
      const updated = tools.map(tool =>
        tool.id === editingId ? {
          ...tool,
          name: formData.name,
          description: formData.description,
          icon: formData.icon,
          categoryName: formData.categoryName,
          isPremium: formData.isPremium,
          isActive: formData.isActive,
          slug: formData.slug,
          pointsCost: formData.pointsCost,
          code: codeContent,
          extension: extension,
        } : tool
      );
      saveTools(updated);
    } else {
      const newTool: Tool = {
        id: Date.now(),
        name: formData.name,
        description: formData.description,
        icon: formData.icon,
        categoryName: formData.categoryName,
        isPremium: formData.isPremium,
        isActive: formData.isActive,
        slug: formData.slug,
        pointsCost: formData.pointsCost,
        code: codeContent,
        extension: extension,
      };
      saveTools([...tools, newTool]);
    }
    resetForm();
  };

  const handleEdit = (tool: Tool) => {
    setFormData({
      name: tool.name,
      description: tool.description,
      icon: tool.icon,
      categoryName: tool.categoryName,
      isPremium: tool.isPremium,
      isActive: tool.isActive,
      slug: tool.slug,
      pointsCost: tool.pointsCost || 5,
    });
    setCodeContent(tool.code || "");
    setFileName(tool.extension ? `${tool.slug}.${tool.extension}` : "");
    setEditingId(tool.id);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذه الأداة؟")) {
      saveTools(tools.filter(tool => tool.id !== id));
    }
  };

  const handleToggleActive = (id: number, currentActive: boolean) => {
    const updated = tools.map(tool =>
      tool.id === id ? { ...tool, isActive: !currentActive } : tool
    );
    saveTools(updated);
  };

  const downloadToolCode = (tool: Tool) => {
    if (!tool.code) {
      alert("لا يوجد كود مرفوع لهذه الأداة");
      return;
    }
    const blob = new Blob([tool.code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${tool.slug}.${tool.extension || "txt"}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      icon: "Globe",
      categoryName: "شبكات",
      isPremium: false,
      isActive: true,
      slug: "",
      pointsCost: 5,
    });
    setCodeContent("");
    setFileName("");
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-muted-foreground hover:text-white transition-colors">
            ← العودة
          </Link>
          <h1 className="text-3xl font-bold text-white">إدارة الأدوات (مع رفع ملفات)</h1>
        </div>
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2 hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" /> أداة جديدة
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
            {editingId ? "تعديل الأداة" : "إضافة أداة جديدة"}
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">اسم الأداة</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                placeholder="مثال: أداة تحليل النصوص"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">الرابط (slug)</label>
              <input
                type="text"
                value={formData.slug}
                onChange={e => setFormData({ ...formData, slug: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                placeholder="my-tool"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">الوصف</label>
              <input
                type="text"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">القسم</label>
              <select
                value={formData.categoryName}
                onChange={e => setFormData({ ...formData, categoryName: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">الأيقونة</label>
              <input
                type="text"
                value={formData.icon}
                onChange={e => setFormData({ ...formData, icon: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
                placeholder="Globe, Shield, Zap, Lock"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">تكلفة النقاط (إذا مميزة)</label>
              <input
                type="number"
                min="0"
                value={formData.pointsCost}
                onChange={e => setFormData({ ...formData, pointsCost: parseInt(e.target.value) })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              />
            </div>
            <div className="flex items-center gap-4 pt-6">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isPremium}
                  onChange={e => setFormData({ ...formData, isPremium: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">أداة مميزة (مدفوعة)</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm">مفعلة</span>
              </label>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">رفع ملف الأداة</label>
            <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/50 transition-colors">
              <input
                type="file"
                accept=".py,.js,.ts,.sh,.bat,.php,.rb,.go,.rs,.html,.css,.json,.xml,.yaml,.sql,.txt"
                onChange={handleFileUpload}
                className="hidden"
                id="tool-file-upload"
              />
              <label
                htmlFor="tool-file-upload"
                className="cursor-pointer flex flex-col items-center gap-2"
              >
                <Upload className="w-10 h-10 text-muted-foreground" />
                <span className="text-muted-foreground">اضغط لرفع ملف الكود</span>
                {fileName && <span className="text-xs text-primary">تم رفع: {fileName}</span>}
                <span className="text-xs text-muted-foreground">يدعم جميع الصيغ: .py, .js, .ts, .sh, .php, .html, .json, .xml, .sql, .yaml, .txt</span>
              </label>
            </div>
          </div>

          {codeContent && (
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">محتوى الملف (قابل للتعديل)</label>
              <textarea
                rows={8}
                value={codeContent}
                onChange={e => setCodeContent(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white font-mono text-sm"
                dir="ltr"
              />
            </div>
          )}

          <button
            onClick={handleSubmit}
            className="mt-2 px-6 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90"
          >
            {editingId ? "تحديث الأداة" : "إضافة الأداة"}
          </button>
        </div>
      )}

      {/* جدول الأدوات */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-secondary/50">
            <tr>
              <th className="p-4">الاسم</th>
              <th className="p-4">القسم</th>
              <th className="p-4">النوع</th>
              <th className="p-4">الحالة</th>
              <th className="p-4">ملف</th>
              <th className="p-4 text-left">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tools.map(tool => (
              <tr key={tool.id} className="hover:bg-secondary/20">
                <td className="p-4 font-medium">{tool.name}</td>
                <td className="p-4 text-muted-foreground">{tool.categoryName}</td>
                <td className="p-4">
                  {tool.isPremium ? (
                    <span className="flex items-center gap-1 text-xs bg-amber-500/10 text-amber-400 px-2 py-1 rounded">
                      <Coins className="w-3 h-3" /> {tool.pointsCost} نقطة
                    </span>
                  ) : (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">مجانية</span>
                  )}
                </td>
                <td className="p-4">
                  <button
                    onClick={() => handleToggleActive(tool.id, tool.isActive)}
                    className={`px-2 py-1 rounded text-xs ${tool.isActive ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}
                  >
                    {tool.isActive ? "نشط" : "معطل"}
                  </button>
                </td>
                <td className="p-4">
                  {tool.code ? (
                    <button
                      onClick={() => downloadToolCode(tool)}
                      className="text-blue-400 hover:text-blue-300"
                      title="تحميل الملف"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  ) : (
                    <span className="text-xs text-muted-foreground">لا يوجد</span>
                  )}
                </td>
                <td className="p-4 text-left">
                  <button onClick={() => handleEdit(tool)} className="p-1 text-blue-400 hover:text-blue-300">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(tool.id)} className="p-1 text-red-400 hover:text-red-300">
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