import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";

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
  purchasedBy: number[];
}

export default function CommunityTools() {
  const { user, addPoints, removePoints } = useAuth();
  const [tools, setTools] = useState<CommunityTool[]>([]);
  const [selectedTool, setSelectedTool] = useState<CommunityTool | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState("");
  const [newTool, setNewTool] = useState({
    name: "",
    description: "",
    price: 10,
    category: "أداة",
    code: ""
  });

  // التحقق من الخطة الاحترافية
  const isProSubscribed = localStorage.getItem("pro_subscription") === "true" || user?.role === "admin";

  useEffect(() => {
    loadTools();
  }, []);

  const loadTools = () => {
    const saved = localStorage.getItem("community_tools");
    if (saved) {
      setTools(JSON.parse(saved));
    } else {
      const demo: CommunityTool[] = [
        {
          id: 1,
          name: "ماسح IP متقدم",
          description: "أداة متخصصة لفحص IP ومعرفة معلوماته",
          price: 50,
          sellerId: 1,
          sellerName: "Admin",
          code: "import requests\n\ndef scan_ip(ip):\n    response = requests.get(f'http://ip-api.com/json/{ip}')\n    return response.json()",
          category: "شبكات",
          createdAt: new Date().toISOString(),
          purchasedBy: []
        },
        {
          id: 2,
          name: "تشفير النصوص",
          description: "تشفير وفك تشفير النصوص بطرق متعددة",
          price: 30,
          sellerId: 1,
          sellerName: "Admin",
          code: "def encrypt(text, shift):\n    result = ''\n    for char in text:\n        result += chr(ord(char) + shift)\n    return result",
          category: "أمان",
          createdAt: new Date().toISOString(),
          purchasedBy: []
        }
      ];
      setTools(demo);
      localStorage.setItem("community_tools", JSON.stringify(demo));
    }
  };

  const saveTools = (newTools: CommunityTool[]) => {
    localStorage.setItem("community_tools", JSON.stringify(newTools));
    setTools(newTools);
  };

  const publishTool = () => {
    if (!user) {
      setMessage("⚠️ يجب تسجيل الدخول أولاً");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    if (!isProSubscribed) {
      setMessage("⚠️ النشر في أدوات المجتمع يتطلب الاشتراك في الخطة الاحترافية!");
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

    const updated = [...tools, tool];
    saveTools(updated);
    setShowForm(false);
    setNewTool({ name: "", description: "", price: 10, category: "أداة", code: "" });
    setMessage("✅ تم نشر الأداة بنجاح! ستظهر للجميع.");
    setTimeout(() => setMessage(""), 2000);
  };

  const purchaseTool = (tool: CommunityTool) => {
    if (!user) {
      setMessage("⚠️ يجب تسجيل الدخول أولاً");
      return;
    }

    if (tool.sellerId === user.id) {
      setMessage("⚠️ لا يمكنك شراء أداتك الخاصة!");
      return;
    }

    if (tool.purchasedBy.includes(user.id)) {
      setMessage("⚠️ لقد اشتريت هذه الأداة بالفعل!");
      return;
    }

    if ((user.points || 0) < tool.price) {
      setMessage(`⚠️ رصيدك غير كافٍ! تحتاج ${tool.price} نقطة`);
      return;
    }

    // خصم النقاط من المشتري
    if (removePoints) removePoints(tool.price);

    // إضافة النقاط للبائع
    const seller = tools.find(t => t.id === tool.id);
    if (seller) {
      const sellerPoints = parseInt(localStorage.getItem(`user_points_${seller.sellerId}`) || "0");
      localStorage.setItem(`user_points_${seller.sellerId}`, (sellerPoints + tool.price).toString());
    }

    // تحديث قائمة المشترين
    const updatedTools = tools.map(t => {
      if (t.id === tool.id) {
        return { ...t, purchasedBy: [...t.purchasedBy, user.id] };
      }
      return t;
    });
    saveTools(updatedTools);

    setMessage(`✅ تم شراء "${tool.name}" بنجاح! تم خصم ${tool.price} نقطة، وذهبت للبائع ${tool.sellerName}`);
    setTimeout(() => setMessage(""), 3000);
  };

  const getMyEarnings = () => {
    if (!user) return 0;
    const myTools = tools.filter(t => t.sellerId === user.id);
    let total = 0;
    myTools.forEach(tool => {
      total += tool.purchasedBy.length * tool.price;
    });
    return total;
  };

  const filteredTools = tools.filter(tool => {
    if (!user) return true;
    return true;
  });

  if (selectedTool) {
    const hasPurchased = selectedTool.purchasedBy.includes(user?.id || 0);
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
          <p className="text-yellow-400">⭐ النشر في أدوات المجتمع يتطلب الاشتراك في الخطة الاحترافية!</p>
          <Link href="/plans" className="text-primary text-sm underline">اشترك الآن</Link>
        </div>
      )}

      {showForm && (
        <div className="bg-card border border-primary/30 rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-bold mb-4">➕ نشر أداة جديدة</h2>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="اسم الأداة"
              value={newTool.name}
              onChange={(e) => setNewTool({...newTool, name: e.target.value})}
              className="w-full p-3 bg-background border border-border rounded-lg text-white"
            />
            <input
              type="text"
              placeholder="وصف الأداة"
              value={newTool.description}
              onChange={(e) => setNewTool({...newTool, description: e.target.value})}
              className="w-full p-3 bg-background border border-border rounded-lg text-white"
            />
            <div className="flex gap-4">
              <select
                value={newTool.category}
                onChange={(e) => setNewTool({...newTool, category: e.target.value})}
                className="flex-1 p-3 bg-background border border-border rounded-lg text-white"
              >
                <option>شبكات</option>
                <option>أمان</option>
                <option>تشفير</option>
                <option>تحليل</option>
                <option>أداة</option>
              </select>
              <input
                type="number"
                placeholder="السعر (نقاط)"
                value={newTool.price}
                onChange={(e) => setNewTool({...newTool, price: parseInt(e.target.value) || 0})}
                className="w-32 p-3 bg-background border border-border rounded-lg text-white"
              />
            </div>
            <textarea
              placeholder="كود الأداة"
              value={newTool.code}
              onChange={(e) => setNewTool({...newTool, code: e.target.value})}
              rows={8}
              className="w-full p-3 bg-background border border-border rounded-lg text-green-400 font-mono text-sm"
            />
            <button
              onClick={publishTool}
              disabled={!isProSubscribed}
              className="w-full py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 disabled:opacity-50"
            >
              نشر الأداة
            </button>
          </div>
        </div>
      )}

      {/* إحصائيات البائع */}
      {user && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mb-6 text-center">
          <p className="text-green-400">💰 أرباحك من بيع الأدوات: {getMyEarnings()} نقطة</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTools.map(tool => {
          const hasPurchased = tool.purchasedBy.includes(user?.id || 0);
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
              <button
                onClick={() => setSelectedTool(tool)}
                className="w-full mt-2 py-2 bg-primary/20 text-primary rounded-lg text-sm font-medium hover:bg-primary/30 transition"
              >
                {hasPurchased || isOwner ? "عرض الكود" : `شراء (${tool.price} نقطة)`}
              </button>
            </div>
          );
        })}
      </div>

      {filteredTools.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          لا توجد أدوات منشورة حالياً. كن أول من ينشر أداة!
        </div>
      )}

      {message && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-900 border border-primary/50 rounded-lg px-6 py-3 shadow-xl z-50">
          <p className="text-primary">{message}</p>
        </div>
      )}
    </div>
  );
}