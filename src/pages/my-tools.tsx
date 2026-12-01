import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Plus, Trash2, Edit, Copy, Eye, Coins } from "lucide-react";

import { parseOr } from "@/lib/safe-storage";
interface UserTool {
  id: number;
  name: string;
  description: string;
  code: string;
  language: string;
  isPublic: boolean;
  price: number;
  userId: number;
  username: string;
  uses: number;
  createdAt: string;
}

export default function MyTools() {
  const { user } = useAuth();
  const [myTools, setMyTools] = useState<UserTool[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    code: "",
    language: "python",
    isPublic: true,
    price: 0,
  });

  useEffect(() => {
    loadMyTools();
  }, [user]);

  const loadMyTools = () => {
    if (!user) return;
    const stored = localStorage.getItem("satool_user_tools");
    const allTools = stored ? parseOr<any>(stored, []) : [];
    setMyTools(allTools.filter((t: UserTool) => t.userId === user.id));
  };

  const saveTools = (tools: UserTool[]) => {
    const stored = localStorage.getItem("satool_user_tools");
    const allTools = stored ? parseOr<any>(stored, []) : [];
    const otherTools = allTools.filter((t: UserTool) => t.userId !== user?.id);
    localStorage.setItem("satool_user_tools", JSON.stringify([...otherTools, ...tools]));
    loadMyTools();
  };

  const handleSubmit = async () => {
    if (!user) return;
    if (!formData.name || !formData.code) {
      alert("يرجى إدخال اسم الأداة والكود");
      return;
    }

    if (editingId) {
      const updated = myTools.map(tool =>
        tool.id === editingId ? { ...tool, ...formData } : tool
      );
      saveTools(updated);
    } else {
      // free and basic plans publish one tool every 3 days (checked again by the server)
      try {
        const st = await api<{ allowed: boolean; nextAt: string | null }>("GET", "/api/economy/publish-status");
        if (!st.allowed) { alert(`لا يمكنك نشر أداة جديدة الآن. النشر متاح مرة كل 3 أيام للخطة المجانية والأساسية، والمتاح التالي: ${st.nextAt ? new Date(st.nextAt).toLocaleString("ar-AE") : ""}. اشترك في الخطة الاحترافية أو النخبة للنشر بلا انتظار.`); return; }
      } catch { /* offline: the server still enforces it */ }
      const newTool: UserTool = {
        id: Date.now(),
        ...formData,
        userId: user.id,
        username: user.username,
        uses: 0,
        createdAt: new Date().toISOString(),
      };
      saveTools([...myTools, newTool]);
    }
    resetForm();
    alert(editingId ? "✅ تم تحديث الأداة" : "✅ تم إضافة الأداة");
  };

  const handleEdit = (tool: UserTool) => {
    setFormData({
      name: tool.name,
      description: tool.description,
      code: tool.code,
      language: tool.language,
      isPublic: tool.isPublic,
      price: tool.price,
    });
    setEditingId(tool.id);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذه الأداة؟")) {
      saveTools(myTools.filter(tool => tool.id !== id));
    }
  };

  const copyCode = (code: string, id: number) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      code: "",
      language: "python",
      isPublic: true,
      price: 0,
    });
    setEditingId(null);
    setShowForm(false);
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">📦 أدواتي</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول لعرض أدواتك</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl">تسجيل الدخول</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">📦 أدواتي</h1>
          <p className="text-muted-foreground">أضف أدواتك الخاصة وشاركها مع المجتمع</p>
        </div>
        {!showForm ? (
          <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2">
            <Plus className="w-4 h-4" /> أداة جديدة
          </button>
        ) : (
          <button onClick={resetForm} className="px-4 py-2 bg-secondary text-white rounded-lg">إلغاء</button>
        )}
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-4">{editingId ? "تعديل الأداة" : "إضافة أداة جديدة"}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <input type="text" placeholder="اسم الأداة" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
            <input type="text" placeholder="الوصف" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
            <select value={formData.language} onChange={e => setFormData({...formData, language: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white">
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="html">HTML</option>
              <option value="css">CSS</option>
              <option value="bash">Bash</option>
            </select>
            <input type="number" placeholder="سعر الاستخدام (نقاط)" value={formData.price} onChange={e => setFormData({...formData, price: parseInt(e.target.value)})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
          <p className="text-xs text-muted-foreground mt-1">رسوم المنصة على كل عملية شراء بالنقاط: تحصل أنت على 90%، و5% للإدارة، و5% لخزنة المنصة. لا رسوم على شحن النقاط.</p>
          </div>
          <div className="flex gap-4 mb-4">
            <label className="flex items-center gap-2"><input type="checkbox" checked={formData.isPublic} onChange={e => setFormData({...formData, isPublic: e.target.checked})} className="w-4 h-4" /><span>عامة (يشوفها الجميع)</span></label>
          </div>
          <textarea rows={10} placeholder="اكتب الكود هنا..." value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white font-mono text-sm" dir="ltr" />
          <button onClick={handleSubmit} className="mt-4 px-6 py-2 bg-primary text-white rounded-lg font-bold">{editingId ? "تحديث" : "إضافة"}</button>
        </div>
      )}

      {myTools.length === 0 ? (
        <div className="bg-card border border-border rounded-2xl p-12 text-center">
          <p className="text-muted-foreground">لا توجد أدوات مضافة</p>
          <p className="text-sm text-muted-foreground mt-2">اضغط "أداة جديدة" لإضافة أول أداة</p>
        </div>
      ) : (
        <div className="space-y-4">
          {myTools.map(tool => (
            <div key={tool.id} className="bg-card border border-border rounded-2xl p-5">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="text-xl font-bold text-white">{tool.name}</h3>
                  <p className="text-muted-foreground text-sm">{tool.description}</p>
                  <div className="flex gap-2 mt-2">
                    <span className="text-xs bg-secondary px-2 py-0.5 rounded">{tool.language}</span>
                    {tool.isPublic ? <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">عامة</span> : <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded">خاصة</span>}
                    <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {tool.price}</span>
                    <span className="text-xs bg-secondary px-2 py-0.5 rounded">📊 {tool.uses} استخدام</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => copyCode(tool.code, tool.id)} className="p-2 text-blue-400 hover:text-blue-300" title="نسخ الكود">
                    {copiedId === tool.id ? "✅" : <Copy className="w-4 h-4" />}
                  </button>
                  <button onClick={() => handleEdit(tool)} className="p-2 text-green-400 hover:text-green-300" title="تعديل"><Edit className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(tool.id)} className="p-2 text-red-400 hover:text-red-300" title="حذف"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <pre className="bg-black p-3 rounded-lg overflow-x-auto text-xs text-green-400 max-h-40">{tool.code.substring(0, 300)}{tool.code.length > 300 ? "..." : ""}</pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}