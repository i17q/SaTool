import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

interface CommunityTool {
  id: number;
  name: string;
  description: string;
  price: number;
  sellerId: number;
  sellerName: string;
  code: string;
  category: string;
  createdAt: string;
  purchasedBy: { userId: number; userName: string; date: string }[];
}

const API_URL = "";

export default function CommunityTools() {  // <-- تأكد من وجود export default هنا
  const { user, addPoints, removePoints } = useAuth();
  const [tools, setTools] = useState<CommunityTool[]>([]);
  const [selectedTool, setSelectedTool] = useState<CommunityTool | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [newTool, setNewTool] = useState({
    name: "",
    description: "",
    price: 10,
    category: "أداة",
    code: ""
  });

  const isProSubscribed = localStorage.getItem("pro_subscription") === "true" || user?.role === "admin";

  useEffect(() => {
    loadTools();
  }, []);

  const loadTools = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/community-tools`);
      if (response.ok) {
        const data = await response.json();
        setTools(data);
      }
    } catch (error) {
      console.error("Failed to load tools:", error);
    } finally {
      setLoading(false);
    }
  };

  const publishTool = async () => {
    if (!user) {
      setMessage("⚠️ يجب تسجيل الدخول أولاً");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    if (!isProSubscribed) {
      setMessage("⚠️ النشر يتطلب الاشتراك في الخطة الاحترافية!");
      setTimeout(() => setMessage(""), 3000);
      return;
    }

    if (!newTool.name || !newTool.code) {
      setMessage("⚠️ اسم الأداة والكود مطلوبان");
      return;
    }

    const tool: CommunityTool = {
      id: Date.now(),
      name: newTool.name,
      description: newTool.description || "أداة مميزة من المجتمع",
      price: newTool.price,
      sellerId: user.id,
      sellerName: user.displayName || user.username,
      code: newTool.code,
      category: newTool.category,
      createdAt: new Date().toISOString(),
      purchasedBy: []
    };

    try {
      const response = await fetch(`${API_URL}/api/community-tools`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tool)
      });
      
      if (response.ok) {
        await loadTools();
        setShowForm(false);
        setNewTool({ name: "", description: "", price: 10, category: "أداة", code: "" });
        setMessage("✅ تم نشر الأداة بنجاح!");
        setTimeout(() => setMessage(""), 2000);
      }
    } catch (error) {
      setMessage("❌ فشل في نشر الأداة");
    }
  };

  const purchaseTool = async (tool: CommunityTool) => {
    if (!user) {
      setMessage("⚠️ يجب تسجيل الدخول أولاً");
      return;
    }

    if (tool.sellerId === user.id) {
      setMessage("⚠️ لا يمكنك شراء أداتك الخاصة!");
      return;
    }

    if (tool.purchasedBy.some(b => b.userId === user.id)) {
      setMessage("⚠️ لقد اشتريت هذه الأداة بالفعل!");
      return;
    }

    if ((user.points || 0) < tool.price) {
      setMessage(`⚠️ رصيدك غير كافٍ! تحتاج ${tool.price} نقطة`);
      return;
    }

    if (removePoints) removePoints(tool.price);

    try {
      const response = await fetch(`${API_URL}/api/community-tools/${tool.id}/buy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, userName: user.displayName || user.username })
      });
      
      if (response.ok) {
        await loadTools();
        setMessage(`✅ تم شراء "${tool.name}" بنجاح!`);
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (error) {
      setMessage("❌ فشل في شراء الأداة");
    }
  };

  const getMyEarnings = () => {
    if (!user) return 0;
    let total = 0;
    tools.forEach(tool => {
      if (tool.sellerId === user.id) {
        total += tool.purchasedBy.length * tool.price;
      }
    });
    return total;
  };

  if (loading) {
    return <div className="text-center py-16 text-muted-foreground">⏳ جاري تحميل الأدوات...</div>;
  }

  if (selectedTool) {
    const hasPurchased = selectedTool.purchasedBy.some(b => b.userId === user?.id);
    const isOwner = selectedTool.sellerId === user?.id;

    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <button onClick={() => setSelectedTool(null)} className="text-muted-foreground hover:text-white mb-6">
          ← العودة للأدوات
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold text-white mb-2">{selectedTool.name}</h1>
          <p className="text-muted-foreground mb-2">{selectedTool.description}</p>
          <div className="flex gap-2 mb-4">
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">{selectedTool.category}</span>
            <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">💰 {selectedTool.price} نقطة</span>
            <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded">👤 {selectedTool.sellerName}</span>
          </div>

          {(hasPurchased || isOwner || user?.role === 'admin') ? (
            <>
              <pre className="bg-black p-4 rounded-lg overflow-x-auto text-sm text-green-400 whitespace-pre-wrap max-h-96">
                {selectedTool.code}
              </pre>
              <button
                onClick={() => navigator.clipboard.writeText(selectedTool.code)}
                className="mt-4 px-4 py-2 bg-primary rounded-lg text-white hover:bg-primary/90"
              >
                📋 نسخ الكود
              </button>
            </>
          ) : (
            <div className="text-center p-8 bg-secondary/20 rounded-lg">
              <p className="text-muted-foreground mb-4">🔒 تحتاج إلى شراء هذه الأداة لرؤية الكود</p>
              <button
                onClick={() => purchaseTool(selectedTool)}
                className="px-6 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90"
              >
                💰 شراء ({selectedTool.price} نقطة)
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">🌍 أدوات المجتمع</h1>
          <p className="text-muted-foreground">أدوات منشورة من المستخدمين - اربح نقاط من بيع أدواتك</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
        >
          {showForm ? "✖ إغلاق" : "➕ نشر أداة"}
        </button>
      </div>

      {!isProSubscribed && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 mb-6 text-center">
          <p className="text-yellow-400">⭐ النشر يتطلب الاشتراك في الخطة الاحترافية!</p>
          <Link href="/plans" className="text-primary text-sm underline">اشترك الآن</Link>
        </div>
      )}

      {showForm && (
        <div className="bg-card border border-primary/30 rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">➕ نشر أداة جديدة</h2>
          <div className="space-y-4">
            <input type="text" placeholder="اسم الأداة" value={newTool.name} onChange={(e) => setNewTool({...newTool, name: e.target.value})} className="w-full p-3 bg-background border border-border rounded-lg text-white" />
            <input type="text" placeholder="وصف الأداة" value={newTool.description} onChange={(e) => setNewTool({...newTool, description: e.target.value})} className="w-full p-3 bg-background border border-border rounded-lg text-white" />
            <div className="flex gap-4">
              <select value={newTool.category} onChange={(e) => setNewTool({...newTool, category: e.target.value})} className="flex-1 p-3 bg-background border border-border rounded-lg text-white">
                <option>شبكات</option><option>أمان</option><option>تشفير</option><option>تحليل</option><option>أداة</option>
              </select>
              <input type="number" placeholder="السعر" value={newTool.price} onChange={(e) => setNewTool({...newTool, price: parseInt(e.target.value) || 0})} className="w-32 p-3 bg-background border border-border rounded-lg text-white" />
            </div>
            <textarea placeholder="كود الأداة" value={newTool.code} onChange={(e) => setNewTool({...newTool, code: e.target.value})} rows={8} className="w-full p-3 bg-background border border-border rounded-lg text-green-400 font-mono text-sm" />
            <button onClick={publishTool} disabled={!isProSubscribed} className="w-full py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 disabled:opacity-50">نشر الأداة</button>
          </div>
        </div>
      )}

      {user && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mb-6 text-center">
          <p className="text-green-400">💰 أرباحك من بيع الأدوات: {getMyEarnings()} نقطة</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tools.map(tool => {
          const hasPurchased = tool.purchasedBy.some(b => b.userId === user?.id);
          const isOwner = tool.sellerId === user?.id;
          return (
            <div key={tool.id} className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 transition-all">
              <h3 className="text-lg font-bold text-white mb-2">{tool.name}</h3>
              <p className="text-muted-foreground text-sm mb-2">{tool.description}</p>
              <div className="flex gap-2 mb-3 flex-wrap">
                <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">{tool.category}</span>
                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">💰 {tool.price} نقطة</span>
                <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded">👤 {tool.sellerName}</span>
                {hasPurchased && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">✅ تم الشراء</span>}
                {isOwner && <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded">👑 أداتك</span>}
              </div>
              <button onClick={() => setSelectedTool(tool)} className="w-full mt-2 py-2 bg-primary/20 text-primary rounded-lg text-sm font-medium hover:bg-primary/30 transition">
                {hasPurchased || isOwner ? "عرض الكود" : `شراء (${tool.price} نقطة)`}
              </button>
            </div>
          );
        })}
      </div>

      {tools.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">لا توجد أدوات منشورة حالياً. كن أول من ينشر أداة!</div>
      )}

      {message && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-900 border border-primary/50 rounded-lg px-6 py-3 shadow-xl z-50">
          <p className="text-primary">{message}</p>
        </div>
      )}
    </div>
  );
}  // <-- تأكد من وجود هذا القوس والإغلاق

// ❗最重要: تأكد من وجود هذا السطر في نهاية الملف
export default CommunityTools;