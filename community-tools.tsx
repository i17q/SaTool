import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Search, Copy, Coins, User, Eye, Lock, Users as UsersIcon, ShoppingCart, CheckCircle } from "lucide-react";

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

// دالة لزيادة عدد المشتريات (مشتركة مع home.tsx)
const incrementToolPurchases = (toolId: number) => {
  const current = localStorage.getItem(`tool_purchases_${toolId}`);
  const newCount = (current ? parseInt(current) : 0) + 1;
  localStorage.setItem(`tool_purchases_${toolId}`, newCount.toString());
  
  // تحديث في satool_user_tools
  const communityTools = localStorage.getItem("satool_user_tools");
  if (communityTools) {
    const tools = JSON.parse(communityTools);
    const index = tools.findIndex((t: any) => t.id === toolId);
    if (index !== -1) {
      tools[index].uses = (tools[index].uses || 0) + 1;
      localStorage.setItem("satool_user_tools", JSON.stringify(tools));
    }
  }
  
  // تحديث في satool_uploaded_tools (أدوات الأدمن)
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
  const { user, removePoints, addPoints } = useAuth();
  const [tools, setTools] = useState<UserTool[]>([]);
  const [search, setSearch] = useState("");
  const [selectedTool, setSelectedTool] = useState<UserTool | null>(null);
  const [copied, setCopied] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [purchasedTools, setPurchasedTools] = useState<number[]>([]);

  // تحميل أدوات المجتمع
  const loadTools = () => {
    const stored = localStorage.getItem("satool_user_tools");
    const allTools = stored ? JSON.parse(stored) : [];
    setTools(allTools.filter((t: UserTool) => t.isPublic === true));
  };

  // تحميل الأدوات التي اشتراها المستخدم
  const loadPurchasedTools = () => {
    if (!user) return;
    const purchased = localStorage.getItem(`satool_purchased_tools_${user.id}`);
    if (purchased) {
      setPurchasedTools(JSON.parse(purchased));
    }
  };

  useEffect(() => {
    loadTools();
    loadPurchasedTools();
  }, [user]);

  // شراء الأداة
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
      alert("لقد اشتريت هذه الأداة بالفعل! يمكنك نسخ الكود مجاناً");
      setSelectedTool(tool);
      return;
    }
    
    if (user.points < tool.price) {
      alert(`⚠️ رصيدك غير كافٍ. تحتاج ${tool.price} نقطة`);
      return;
    }
    
    if (!confirm(`شراء أداة "${tool.name}" بـ ${tool.price} نقطة؟\nستنتقل النقاط إلى صاحب الأداة (${tool.username})`)) {
      return;
    }
    
    setPurchasing(true);
    
    // 1. خصم النقاط من المشتري
    removePoints(tool.price);
    
    // 2. إضافة النقاط لصاحب الأداة
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const updatedUsers = users.map((u: any) => {
      if (u.id === tool.userId) {
        return { ...u, points: (u.points || 0) + tool.price };
      }
      return u;
    });
    localStorage.setItem("satool_users", JSON.stringify(updatedUsers));
    
    // 3. تحديث أرباح صاحب الأداة
    const ownerEarnings = localStorage.getItem(`tool_earnings_${tool.userId}`) || "0";
    localStorage.setItem(`tool_earnings_${tool.userId}`, (parseInt(ownerEarnings) + tool.price).toString());
    
    // 4. زيادة عدد مرات الشراء للأداة (للأفضل مبيعاً)
    incrementToolPurchases(tool.id);
    
    // 5. زيادة عدد الاستخدامات في الأداة نفسها
    const stored = localStorage.getItem("satool_user_tools");
    const allTools = stored ? JSON.parse(stored) : [];
    const updatedTools = allTools.map((t: UserTool) => {
      if (t.id === tool.id) {
        return { ...t, uses: (t.uses || 0) + 1 };
      }
      return t;
    });
    localStorage.setItem("satool_user_tools", JSON.stringify(updatedTools));
    
    // 6. تسجيل أن المستخدم اشترى هذه الأداة
    const newPurchased = [...purchasedTools, tool.id];
    setPurchasedTools(newPurchased);
    localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify(newPurchased));
    
    setPurchasing(false);
    alert(`✅ تم شراء الأداة "${tool.name}" بنجاح!\nتم خصم ${tool.price} نقطة من رصيدك، وتم إضافتها لصاحب الأداة.`);
    
    // عرض الكود بعد الشراء
    setSelectedTool(tool);
    loadTools(); // تحديث القائمة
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
    tool.description.toLowerCase().includes(search.toLowerCase()) ||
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
        <p className="text-muted-foreground">أدوات أضافها مستخدمون آخرون - اشتري الأداة وانسخ الكود، وتنتقل النقاط إلى صاحبها</p>
      </div>

      <div className="relative mb-6">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
        <input type="text" placeholder="ابحث عن أداة أو مستخدم..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-4 pr-12 py-3 bg-card border border-border rounded-xl text-white" />
      </div>

      {selectedTool ? (
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <button onClick={() => setSelectedTool(null)} className="text-muted-foreground hover:text-white mb-4">← العودة للقائمة</button>
          <h2 className="text-2xl font-bold text-white mb-2">{selectedTool.name}</h2>
          <p className="text-muted-foreground mb-2">{selectedTool.description}</p>
          <div className="flex gap-2 mb-4">
            <span className="text-xs bg-secondary px-2 py-0.5 rounded">{selectedTool.language}</span>
            <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {selectedTool.price}</span>
            <span className="text-xs bg-secondary px-2 py-0.5 rounded flex items-center gap-1"><User className="w-3 h-3" /> {selectedTool.username}</span>
            <span className="text-xs bg-secondary px-2 py-0.5 rounded">📊 {selectedTool.uses} استخدام</span>
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 mb-4">
            <p className="text-sm text-green-400">✅ لقد اشتريت هذه الأداة! يمكنك نسخ الكود الآن.</p>
          </div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-white font-bold">الكود:</h3>
            <button onClick={copyCode} className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm flex items-center gap-1">
              {copied ? "✅ تم النسخ" : "📋 نسخ"}
            </button>
          </div>
          <pre className="bg-black p-4 rounded-lg overflow-x-auto text-sm text-green-400 whitespace-pre-wrap max-h-96">{selectedTool.code}</pre>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTools.map(tool => {
            const isPurchased = purchasedTools.includes(tool.id);
            const isOwner = user?.id === tool.userId;
            
            return (
              <div key={tool.id} className="bg-card border border-border rounded-2xl p-5 hover:border-primary/50 transition-all">
                <h3 className="text-lg font-bold text-white mb-1">{tool.name}</h3>
                <p className="text-muted-foreground text-sm line-clamp-2 mb-2">{tool.description}</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  <span className="text-xs bg-secondary px-2 py-0.5 rounded">{tool.language}</span>
                  <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {tool.price}</span>
                  <span className="text-xs bg-secondary px-2 py-0.5 rounded flex items-center gap-1"><User className="w-3 h-3" /> {tool.username}</span>
                  {isOwner && <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">👑 أداتك</span>}
                  {isPurchased && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">✅ تم الشراء</span>}
                </div>
                
                {isOwner ? (
                  <button className="w-full py-2 bg-secondary text-white rounded-lg text-sm font-bold opacity-50 cursor-not-allowed">
                    أداتك الخاصة
                  </button>
                ) : isPurchased ? (
                  <button onClick={() => setSelectedTool(tool)} className="w-full py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700">
                    📋 عرض الكود
                  </button>
                ) : (
                  <button 
                    onClick={() => purchaseTool(tool)} 
                    disabled={purchasing}
                    className="w-full py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 flex items-center justify-center gap-2"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    شراء ({tool.price} نقطة)
                  </button>
                )}
              </div>
            );
          })}
          {filteredTools.length === 0 && (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              لا توجد أدوات مجتمع حالياً
              <p className="text-sm mt-2">يمكنك إضافة أدواتك من ملفك الشخصي</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}