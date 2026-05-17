import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Search, Copy, Coins, User, ShoppingCart } from "lucide-react";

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

// دالة لزيادة عدد المشتريات
const incrementToolPurchases = (toolId: number) => {
  const current = localStorage.getItem(`tool_purchases_${toolId}`);
  const newCount = (current ? parseInt(current) : 0) + 1;
  localStorage.setItem(`tool_purchases_${toolId}`, newCount.toString());
  
  const adminTools = localStorage.getItem("satool_uploaded_tools");
  if (adminTools) {
    const tools = JSON.parse(adminTools);
    const index = tools.findIndex((t: any) => t.id === toolId);
    if (index !== -1) {
      tools[index].purchases = (tools[index].purchases || 0) + 1;
      localStorage.setItem("satool_uploaded_tools", JSON.stringify(tools));
    }
  }
};

export default function CommunityTools() {
  const { user, removePoints } = useAuth();
  const [tools, setTools] = useState<UserTool[]>([]);
  const [search, setSearch] = useState("");
  const [selectedTool, setSelectedTool] = useState<UserTool | null>(null);
  const [copied, setCopied] = useState(false);
  const [purchasedTools, setPurchasedTools] = useState<number[]>([]);

  const loadTools = () => {
    const stored = localStorage.getItem("satool_user_tools");
    const allTools = stored ? JSON.parse(stored) : [];
    setTools(allTools.filter((t: UserTool) => t.isPublic === true));
  };

  const loadPurchasedTools = () => {
    if (!user) return;
    const purchased = localStorage.getItem(`satool_purchased_tools_${user.id}`);
    setPurchasedTools(purchased ? JSON.parse(purchased) : []);
  };

  useEffect(() => {
    loadTools();
    loadPurchasedTools();
  }, [user]);

  const purchaseTool = (tool: UserTool) => {
    if (!user) {
      alert("يجب تسجيل الدخول أولاً");
      return;
    }
    
    if (user.id === tool.userId) {
      alert("لا يمكنك شراء أداتك الخاصة");
      return;
    }
    
    if (purchasedTools.includes(tool.id)) {
      setSelectedTool(tool);
      return;
    }
    
    if (tool.price > 0 && user.points < tool.price) {
      alert(`⚠️ رصيدك غير كافٍ. تحتاج ${tool.price} نقطة`);
      return;
    }
    
    if (!confirm(`شراء أداة "${tool.name}"${tool.price > 0 ? ` بـ ${tool.price} نقطة` : " مجاناً"}؟`)) {
      return;
    }
    
    // خصم النقاط إذا كانت مدفوعة
    if (tool.price > 0) {
      removePoints(tool.price);
      
      // إضافة النقاط لصاحب الأداة
      const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
      const updatedUsers = users.map((u: any) => {
        if (u.id === tool.userId) {
          return { ...u, points: (u.points || 0) + tool.price };
        }
        return u;
      });
      localStorage.setItem("satool_users", JSON.stringify(updatedUsers));
      
      const ownerEarnings = localStorage.getItem(`tool_earnings_${tool.userId}`) || "0";
      localStorage.setItem(`tool_earnings_${tool.userId}`, (parseInt(ownerEarnings) + tool.price).toString());
    }
    
    // زيادة عدد المشتريات
    incrementToolPurchases(tool.id);
    
    // ✅ إرسال إشعار لتحديث الصفحة الرئيسية
    window.dispatchEvent(new Event("toolsUpdated"));
    
    // زيادة عدد الاستخدامات
    const stored = localStorage.getItem("satool_user_tools");
    const allTools = stored ? JSON.parse(stored) : [];
    const updatedTools = allTools.map((t: UserTool) => {
      if (t.id === tool.id) {
        return { ...t, uses: (t.uses || 0) + 1 };
      }
      return t;
    });
    localStorage.setItem("satool_user_tools", JSON.stringify(updatedTools));
    
    // تسجيل الشراء
    const newPurchased = [...purchasedTools, tool.id];
    setPurchasedTools(newPurchased);
    localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify(newPurchased));
    
    alert(`✅ تم شراء "${tool.name}" بنجاح!`);
    setSelectedTool(tool);
    loadTools();
  };

  const copyCode = () => {
    if (selectedTool) {
      navigator.clipboard.writeText(selectedTool.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const filteredTools = tools.filter(tool =>
    tool.name.toLowerCase().includes(search.toLowerCase()) ||
    tool.username.toLowerCase().includes(search.toLowerCase())
  );

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">🌍 أدوات المجتمع</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول للمشاركة</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl">تسجيل الدخول</Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-black text-white mb-2">🌍 أدوات المجتمع</h1>
        <p className="text-muted-foreground">اشتري الأداة (حتى المجانية تحتاج شراء) ثم انسخ الكود</p>
      </div>

      <div className="relative mb-6">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
        <input type="text" placeholder="ابحث..." className="w-full pl-4 pr-10 py-2 bg-card border border-border rounded-lg text-white" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {selectedTool ? (
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <button onClick={() => setSelectedTool(null)} className="text-muted-foreground mb-4 inline-block">← العودة</button>
          <h2 className="text-2xl font-bold text-white">{selectedTool.name}</h2>
          <p className="text-muted-foreground mt-1">{selectedTool.description}</p>
          <div className="flex gap-3 my-3">
            <span className="text-xs bg-secondary px-2 py-0.5 rounded">{selectedTool.language}</span>
            {selectedTool.price > 0 ? <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {selectedTool.price}</span> : <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">🎁 مجاني</span>}
            <span className="text-xs bg-secondary px-2 py-0.5 rounded"><User className="w-3 h-3 inline" /> {selectedTool.username}</span>
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-2 mb-4 text-green-400 text-sm">✅ تم الشراء، يمكنك نسخ الكود</div>
          <div className="flex justify-between items-center mb-2"><h3 className="text-white font-bold">الكود:</h3><button onClick={copyCode} className="px-3 py-1 bg-blue-600 text-white rounded text-sm">{copied ? "تم النسخ ✅" : "نسخ 📋"}</button></div>
          <pre className="bg-black p-4 rounded-lg overflow-auto text-sm text-green-400 max-h-96">{selectedTool.code}</pre>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map(tool => {
            const isPurchased = purchasedTools.includes(tool.id);
            const isOwner = user.id === tool.userId;
            return (
              <div key={tool.id} className="bg-card border border-border rounded-2xl p-4 hover:border-primary/50 transition-all">
                <h3 className="text-lg font-bold text-white">{tool.name}</h3>
                <p className="text-muted-foreground text-sm my-1">{tool.description}</p>
                <div className="flex gap-2 text-xs my-2">
                  <span className="bg-secondary px-2 py-0.5 rounded">{tool.language}</span>
                  {tool.price > 0 ? <span className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {tool.price}</span> : <span className="bg-green-500/20 text-green-400 px-2 py-0.5 rounded">مجاني</span>}
                  <span className="bg-secondary px-2 py-0.5 rounded"><User className="w-3 h-3 inline" /> {tool.username}</span>
                </div>
                {isOwner ? <button className="w-full py-1.5 bg-secondary text-white rounded text-sm opacity-50 cursor-default">أداتك</button>
                : isPurchased ? <button onClick={() => setSelectedTool(tool)} className="w-full py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700">📋 عرض الكود</button>
                : <button onClick={() => purchaseTool(tool)} className="w-full py-1.5 bg-primary text-white rounded text-sm hover:bg-primary/80 flex items-center justify-center gap-2"><ShoppingCart className="w-3 h-3" /> {tool.price > 0 ? `شراء (${tool.price})` : "احصل عليها مجاناً"}</button>}
              </div>
            );
          })}
          {filteredTools.length === 0 && <div className="col-span-full text-center py-12 text-muted-foreground">لا توجد أدوات عامة حالياً</div>}
        </div>
      )}
    </div>
  );
}