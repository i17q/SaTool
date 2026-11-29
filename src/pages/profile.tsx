import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { User, Calendar, Award, ShoppingBag, Plus, Edit2, Star, TrendingUp, Shield, Crown, Coins } from "lucide-react";
import { exportAllData, importAllData } from "@/lib/sync";
import { api, errorMessage } from "@/lib/api";

import { readJSON, parseOr } from "@/lib/safe-storage";
// جلب جميع الأدوات من التخزين
const getAllToolsFromStorage = () => {
  const defaultTools = [
    { id: 1, name: "بحث IP", pointsCost: 0, icon: "🌐", category: "شبكات" },
    { id: 2, name: "فحص DNS", pointsCost: 0, icon: "🔍", category: "شبكات" },
    { id: 3, name: "اختبار Ping", pointsCost: 0, icon: "📡", category: "شبكات" },
    { id: 4, name: "HTTP Headers", pointsCost: 0, icon: "🌍", category: "تطوير" },
    { id: 5, name: "مولد كلمة مرور", pointsCost: 0, icon: "🔐", category: "أمان" },
    { id: 6, name: "محرر JSON", pointsCost: 0, icon: "📝", category: "تطوير" }
  ];
  
  const communityTools = localStorage.getItem("community_tools");
  const tools = communityTools ? parseOr<any>(communityTools, []) : [];
  return [...defaultTools, ...tools];
};

export default function ProfilePage() {
  const { user, addPoints } = useAuth();
  const [userTools, setUserTools] = useState<any[]>([]);
  const [purchasedTools, setPurchasedTools] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState("");
  const [activeTab, setActiveTab] = useState<"tools" | "purchased" | "achievements">("tools");

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || user.username);
      loadUserTools();
      loadPurchasedTools();
      loadAchievements();
    }
  }, [user]);

  const loadUserTools = () => {
    const communityTools = localStorage.getItem("community_tools");
    if (communityTools && user) {
      let tools = parseOr<any>(communityTools, []);
      tools = tools.filter((t: any) => t.sellerId === user.id);
      
      tools = tools.filter((t: any) => {
        const isPrivate = localStorage.getItem(`tool_private_${t.id}`) === "true";
        if (isPrivate && user?.role !== "admin") {
          return false;
        }
        return true;
      });
      
      setUserTools(tools);
    }
  };

  const loadPurchasedTools = () => {
    if (!user) return;
    const purchased = localStorage.getItem(`satool_purchased_tools_${user.id}`);
    if (purchased) {
      const purchasedIds = parseOr<any>(purchased, []);
      const allTools = getAllToolsFromStorage();
      const purchasedItems = allTools.filter((t: any) => purchasedIds.includes(t.id));
      setPurchasedTools(purchasedItems);
    }
  };

  const loadAchievements = () => {
    const saved = localStorage.getItem(`user_achievements_${user?.id}`);
    if (saved) {
      setAchievements(parseOr<any>(saved, []));
    } else {
      setAchievements([
        { id: "first_login", name: "🎉 البداية", description: "تسجيل الدخول لأول مرة", achieved: true, date: "2026-06-01" },
        { id: "first_purchase", name: "💰 أول شراء", description: "شراء أول أداة", achieved: purchasedTools.length > 0, date: purchasedTools.length > 0 ? new Date().toLocaleDateString() : null },
        { id: "first_tool", name: "🛠️ أول أداة", description: "نشر أول أداة في المجتمع", achieved: userTools.length > 0, date: userTools.length > 0 ? new Date().toLocaleDateString() : null },
        { id: "pro_subscriber", name: "👑 مشترك محترف", description: "الاشتراك في الخطة الاحترافية", achieved: localStorage.getItem("pro_subscription") === "true", date: null }
      ]);
    }
  };

  const updateProfile = async () => {
    if (!user) return;
    const name = displayName.trim();
    if (!name) { setMessage("❌ الاسم مطلوب"); setTimeout(() => setMessage(""), 3000); return; }
    try {
      await api("PATCH", "/api/auth/profile", { displayName: name });
      const updatedUser = { ...user, displayName: name };
      localStorage.setItem("app_user", JSON.stringify(updatedUser));
      setEditing(false);
      setMessage("✅ تم تحديث الملف الشخصي");
    } catch (e) {
      setMessage("❌ " + errorMessage(e));
    }
    setTimeout(() => setMessage(""), 3000);
  };

  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const changePassword = async () => {
    if (pw.next.length < 8) { setMessage("❌ كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل"); }
    else if (pw.next !== pw.confirm) { setMessage("❌ تأكيد كلمة المرور غير مطابق"); }
    else {
      try {
        await api("POST", "/api/auth/change-password", { currentPassword: pw.current, newPassword: pw.next });
        setPw({ current: "", next: "", confirm: "" });
        setMessage("✅ تم تغيير كلمة المرور");
      } catch (e) {
        setMessage("❌ " + errorMessage(e));
      }
    }
    setTimeout(() => setMessage(""), 3000);
  };

  const getMemberSince = () => {
    if (user?.username === "admin" || user?.role === "admin") {
      return "2026/5/16";
    }
    const users = readJSON<any>("app_users", []);
    const found = users.find((u: any) => u.id === user?.id);
    if (found && found.createdAt) {
      const date = new Date(found.createdAt);
      return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
    }
    const now = new Date();
    return `${now.getFullYear()}/${now.getMonth() + 1}/${now.getDate()}`;
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-red-500">⚠️ غير مسجل دخول</h1>
        <p className="text-muted-foreground mt-2">يجب تسجيل الدخول لعرض الملف الشخصي</p>
        <Link href="/login" className="mt-4 inline-block px-6 py-2 bg-primary text-white rounded-lg">تسجيل الدخول</Link>
      </div>
    );
  }

  const getPlanName = () => {
    const planKey = `satool_user_plan_${user.id}`;
    const saved = localStorage.getItem(planKey);
    if (saved) {
      const plan = parseOr<any>(saved, {});
      if (plan.planName === "pro") return "احترافي";
      if (plan.planName === "lifetime") return "مدى الحياة";
    }
    return "مجاني";
  };

  const handleExport = () => {
    const data = exportAllData(user.id);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `satool_backup_${user.username}_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('✅ تم تصدير بياناتك بنجاح!');
    setTimeout(() => setMessage(''), 2000);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          importAllData(user.id, data);
          setMessage('✅ تم استيراد البيانات بنجاح! سيتم تحديث الصفحة...');
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        } catch (err) {
          setMessage('❌ خطأ في الملف! تأكد من أنه ملف نسخ احتياطي صالح');
          setTimeout(() => setMessage(''), 3000);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {message && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 bg-green-500/90 text-white rounded-lg px-6 py-3 z-50 animate-bounce">
          {message}
        </div>
      )}

      <div className="bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl p-6 mb-8">
        <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
          <div className="w-24 h-24 bg-primary/30 rounded-full flex items-center justify-center text-4xl">
            {user.role === "admin" ? "👑" : "👤"}
          </div>
          <div className="flex-1 text-center md:text-right">
            <div className="flex flex-wrap items-center gap-2 justify-center md:justify-start">
              {editing ? (
                <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="px-3 py-1 bg-background border border-border rounded-lg text-white" />
              ) : (
                <h1 className="text-2xl font-bold text-white">{displayName}</h1>
              )}
              {user.role === "admin" && <span className="px-2 py-0.5 bg-red-500/20 text-red-400 rounded-full text-xs flex items-center gap-1"><Shield className="w-3 h-3" /> مدير</span>}
              <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 rounded-full text-xs">@{user.username}</span>
              <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full text-xs flex items-center gap-1"><Crown className="w-3 h-3" /> {getPlanName()}</span>
            </div>
            <div className="flex flex-wrap gap-4 mt-3 justify-center md:justify-start">
              <div className="flex items-center gap-1 text-sm text-muted-foreground"><Coins className="w-4 h-4 text-amber-400" /><span>{user.points || 0} نقطة</span></div>
              <div className="flex items-center gap-1 text-sm text-muted-foreground"><Calendar className="w-4 h-4" /><span>عضو منذ {getMemberSince()}</span></div>
              <div className="flex items-center gap-1 text-sm text-muted-foreground"><User className="w-4 h-4" /><span>🆔 المعرف: {user.id}</span></div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              {!editing ? (
                <button onClick={() => setEditing(true)} className="px-4 py-2 bg-secondary rounded-lg text-sm hover:bg-secondary/80 flex items-center gap-2"><Edit2 className="w-4 h-4" /> تعديل الملف</button>
              ) : (
                <>
                  <button onClick={updateProfile} className="px-4 py-2 bg-primary rounded-lg text-sm">حفظ</button>
                  <button onClick={() => setEditing(false)} className="px-4 py-2 bg-secondary rounded-lg text-sm">إلغاء</button>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={handleExport} className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-sm hover:bg-blue-500/30">
                📥 تصدير النسخة الاحتياطية
              </button>
              <label className="px-3 py-1 bg-green-500/20 text-green-400 rounded-lg text-sm hover:bg-green-500/30 cursor-pointer">
                📤 استيراد نسخة احتياطية
                <input type="file" accept=".json" className="hidden" onChange={handleImport} />
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-card border border-border rounded-xl p-4 text-center"><p className="text-2xl font-bold text-primary">{userTools.length}</p><p className="text-xs text-muted-foreground">أدواتي المنشورة</p></div>
        <div className="bg-card border border-border rounded-xl p-4 text-center"><p className="text-2xl font-bold text-primary">{purchasedTools.length}</p><p className="text-xs text-muted-foreground">الأدوات المشتراة</p></div>
        <div className="bg-card border border-border rounded-xl p-4 text-center"><p className="text-2xl font-bold text-primary">{achievements.filter(a => a.achieved).length}</p><p className="text-xs text-muted-foreground">الإنجازات المحققة</p></div>
        <div className="bg-card border border-border rounded-xl p-4 text-center"><p className="text-2xl font-bold text-primary">{user.points || 0}</p><p className="text-xs text-muted-foreground">رصيد النقاط</p></div>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 mb-8">
        <h3 className="font-bold mb-3">🔐 تغيير كلمة المرور</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-3">
          <input type="password" autoComplete="current-password" placeholder="كلمة المرور الحالية" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} className="px-3 py-2 bg-secondary rounded-lg text-sm" />
          <input type="password" autoComplete="new-password" placeholder="كلمة المرور الجديدة" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} className="px-3 py-2 bg-secondary rounded-lg text-sm" />
          <input type="password" autoComplete="new-password" placeholder="تأكيد كلمة المرور" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className="px-3 py-2 bg-secondary rounded-lg text-sm" />
        </div>
        <button onClick={changePassword} className="px-4 py-2 bg-primary rounded-lg text-sm">تغيير</button>
      </div>

      <div className="flex gap-4 mb-6 border-b border-border">
        <button onClick={() => setActiveTab("tools")} className={`pb-2 px-4 font-medium transition-colors ${activeTab === "tools" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>📦 أدواتي ({userTools.length})</button>
        <button onClick={() => setActiveTab("purchased")} className={`pb-2 px-4 font-medium transition-colors ${activeTab === "purchased" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>🛒 مشترياتي ({purchasedTools.length})</button>
        <button onClick={() => setActiveTab("achievements")} className={`pb-2 px-4 font-medium transition-colors ${activeTab === "achievements" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>🏆 جوائزي ({achievements.filter(a => a.achieved).length})</button>
      </div>

      {activeTab === "tools" && (
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">📦 أدواتي</h2>
            <Link href="/community-tools" className="px-3 py-1 bg-primary text-white rounded-lg text-sm flex items-center gap-1"><Plus className="w-4 h-4" /> إضافة أداة جديدة</Link>
          </div>
          {userTools.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground"><p className="text-6xl mb-3">📭</p><p>لم تقم بإضافة أي أدوات بعد</p><Link href="/community-tools" className="mt-3 inline-block text-primary text-sm">➕ انشر أول أداة لك</Link></div>
          ) : (
            <div className="space-y-3">
              {userTools.map(tool => {
                const isPrivate = localStorage.getItem(`tool_private_${tool.id}`) === "true";
                const canDelete = user?.role === "admin" || tool.sellerId === user?.id;
                const canTogglePrivacy = user?.role === "admin" || tool.sellerId === user?.id;
                
                const deleteTool = () => {
                  if (confirm(`هل أنت متأكد من حذف "${tool.name}"؟`)) {
                    const allTools = readJSON<any>("community_tools", []);
                    const filtered = allTools.filter((t: any) => t.id !== tool.id);
                    localStorage.setItem("community_tools", JSON.stringify(filtered));
                    loadUserTools();
                    setMessage(`🗑️ تم حذف "${tool.name}" بنجاح`);
                    setTimeout(() => setMessage(""), 2000);
                  }
                };
                
                const togglePrivacy = () => {
                  const newStatus = !isPrivate;
                  localStorage.setItem(`tool_private_${tool.id}`, newStatus.toString());
                  loadUserTools();
                  setMessage(newStatus ? `🔒 "${tool.name}" أصبح خاصاً (تظهر لك فقط)` : `🌍 "${tool.name}" أصبح عاماً (تظهر للجميع)`);
                  setTimeout(() => setMessage(""), 3000);
                };
                
                return (
                  <div key={tool.id} className="flex justify-between items-center p-3 bg-secondary/20 rounded-lg">
                    <div>
                      <h3 className="font-bold">{tool.name}</h3>
                      <p className="text-xs text-muted-foreground">{tool.description}</p>
                      <p className="text-xs text-primary mt-1">💰 {tool.price} نقطة | 👥 {tool.purchasedBy?.length || 0} مشتري</p>
                      {isPrivate && <span className="text-xs text-purple-400 mt-1 inline-block">🔒 خاص (تظهر لك فقط)</span>}
                    </div>
                    <div className="flex gap-2">
                      {canTogglePrivacy && (
                        <button onClick={togglePrivacy} className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded-lg text-sm hover:bg-purple-500/30">
                          {isPrivate ? "🌍 جعل عام" : "🔒 جعل خاص"}
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={deleteTool} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30">
                          🗑️ حذف
                        </button>
                      )}
                      <Link href={`/tool/community_${tool.id}`} className="px-3 py-1 bg-primary/20 text-primary rounded-lg text-sm">عرض</Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "purchased" && (
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">🛒 الأدوات المشتراة</h2>
          {purchasedTools.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground"><p className="text-6xl mb-3">🛍️</p><p>لم تقم بشراء أي أدوات بعد</p><Link href="/tools" className="mt-3 inline-block text-primary text-sm">🔍 تصفح الأدوات</Link></div>
          ) : (
            <div className="space-y-3">
              {purchasedTools.map(tool => (
                <div key={tool.id} className="flex justify-between items-center p-3 bg-secondary/20 rounded-lg">
                  <div><h3 className="font-bold">{tool.name}</h3><p className="text-xs text-muted-foreground">{tool.category}</p>{tool.sellerName && <p className="text-xs text-purple-400">👤 من {tool.sellerName}</p>}</div>
                  <Link href={`/tool/${tool.slug || tool.id}`} className="px-3 py-1 bg-primary/20 text-primary rounded-lg text-sm">عرض الكود</Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "achievements" && (
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-xl font-bold mb-4">🏆 الإنجازات</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {achievements.map(ach => (
              <div key={ach.id} className={`flex items-center gap-3 p-3 rounded-lg ${ach.achieved ? "bg-primary/10 border border-primary/30" : "bg-secondary/20 opacity-50"}`}>
                <div className="text-3xl">{ach.id === "first_login" ? "🎉" : ach.id === "first_purchase" ? "💰" : ach.id === "first_tool" ? "🛠️" : "👑"}</div>
                <div className="flex-1"><h3 className="font-bold">{ach.name}</h3><p className="text-xs text-muted-foreground">{ach.description}</p>{ach.achieved && ach.date && <p className="text-xs text-primary mt-1">📅 {ach.date}</p>}</div>
                {ach.achieved && <span className="text-green-400 text-sm">✅</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}