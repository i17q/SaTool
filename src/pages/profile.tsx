import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { User, Edit2, Trophy, MessageSquare, Code, Calendar, Coins, Crown, Clock, Image, Trash2, Copy, Check, Infinity, Plus, X, Globe, Lock as LockIcon, Save } from "lucide-react";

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

interface ContestWin {
  id: number;
  contestName: string;
  prize: number;
  wonAt: string;
}

export default function Profile() {
  const { user, isLoading, addPoints, removePoints } = useAuth();
  const [, setLocation] = useLocation();
  const [displayName, setDisplayName] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [myTools, setMyTools] = useState<UserTool[]>([]);
  const [contestWins, setContestWins] = useState<ContestWin[]>([]);
  const [userPlan, setUserPlan] = useState<any>(null);
  const [myReplies, setMyReplies] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"tools" | "replies" | "wins" | "subscriptions">("tools");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [showAddTool, setShowAddTool] = useState(false);
  const [newTool, setNewTool] = useState({
    name: "",
    description: "",
    code: "",
    language: "python",
    isPublic: true,
    price: 0,
  });

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    }
    if (user) {
      setDisplayName(user.displayName || user.username);
      loadUserData();
      loadProfileImage();
      loadUserPlan();
    }
  }, [user, isLoading]);

  const loadUserData = () => {
    if (!user) return;
    const stored = localStorage.getItem("satool_user_tools");
    const allTools = stored ? JSON.parse(stored) : [];
    setMyTools(allTools.filter((t: UserTool) => t.userId === user.id));
    const messages = JSON.parse(localStorage.getItem("satool_chat_messages") || "[]");
    setMyReplies(messages.filter((m: any) => m.userId === user.id).slice(-10));
    
    // جوائز تجريبية
    const wins = localStorage.getItem(`satool_contest_wins_${user.id}`);
    if (wins) {
      setContestWins(JSON.parse(wins));
    }
  };

  const loadUserPlan = () => {
    if (!user) return;
    const planKey = `satool_user_plan_${user.id}`;
    const savedPlan = localStorage.getItem(planKey);
    if (savedPlan) {
      setUserPlan(JSON.parse(savedPlan));
    } else {
      setUserPlan({ planName: "free", subscribedAt: new Date().toISOString(), expiresAt: null });
    }
  };

  const loadProfileImage = () => {
    if (!user) return;
    const savedImage = localStorage.getItem(`satool_profile_image_${user.id}`);
    if (savedImage) setProfileImage(savedImage);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const imageData = event.target?.result as string;
      setProfileImage(imageData);
      localStorage.setItem(`satool_profile_image_${user?.id}`, imageData);
      alert("✅ تم تحديث الصورة بنجاح");
    };
    reader.readAsDataURL(file);
  };

  const removeProfileImage = () => {
    setProfileImage(null);
    localStorage.removeItem(`satool_profile_image_${user?.id}`);
    alert("✅ تم إزالة الصورة");
  };

  const updateDisplayName = () => {
    if (!user) return;
    if (!displayName.trim()) {
      alert("الاسم لا يمكن أن يكون فارغاً");
      return;
    }
    const users = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const updatedUsers = users.map((u: any) => {
      if (u.id === user.id) return { ...u, displayName: displayName.trim() };
      return u;
    });
    localStorage.setItem("satool_users", JSON.stringify(updatedUsers));
    const updatedUser = { ...user, displayName: displayName.trim() };
    localStorage.setItem("satool_user", JSON.stringify(updatedUser));
    setIsEditing(false);
    alert("✅ تم تحديث الاسم بنجاح");
    window.location.reload();
  };

  const copyUserId = () => {
    if (user) {
      navigator.clipboard.writeText(user.id.toString());
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const deleteTool = (toolId: number) => {
    if (confirm("هل أنت متأكد من حذف هذه الأداة؟")) {
      const updated = myTools.filter(t => t.id !== toolId);
      setMyTools(updated);
      const stored = localStorage.getItem("satool_user_tools");
      const allTools = stored ? JSON.parse(stored) : [];
      const filtered = allTools.filter((t: UserTool) => t.id !== toolId);
      localStorage.setItem("satool_user_tools", JSON.stringify(filtered));
    }
  };

  const getPlanName = () => {
    if (!userPlan) return "مجاني";
    switch (userPlan.planName) {
      case "pro": return "احترافي";
      case "lifetime": return "مدى الحياة";
      default: return "مجاني";
    }
  };

  const getUserPlanType = (): "free" | "pro" | "lifetime" => {
    if (!userPlan) return "free";
    switch (userPlan.planName) {
      case "pro": return "pro";
      case "lifetime": return "lifetime";
      default: return "free";
    }
  };

  const canPublishPublic = getUserPlanType() === "pro" || getUserPlanType() === "lifetime";

  const addNewTool = () => {
    if (!user) return;
    if (!newTool.name || !newTool.code) {
      alert("يرجى إدخال اسم الأداة والكود");
      return;
    }
    
    const isPublic = canPublishPublic ? newTool.isPublic : false;
    
    const tool: UserTool = {
      id: Date.now(),
      name: newTool.name,
      description: newTool.description,
      code: newTool.code,
      language: newTool.language,
      isPublic: isPublic,
      price: newTool.price,
      userId: user.id,
      username: user.username,
      uses: 0,
      createdAt: new Date().toISOString(),
    };
    
    const stored = localStorage.getItem("satool_user_tools");
    const allTools = stored ? JSON.parse(stored) : [];
    allTools.push(tool);
    localStorage.setItem("satool_user_tools", JSON.stringify(allTools));
    
    setMyTools([...myTools, tool]);
    setShowAddTool(false);
    setNewTool({ name: "", description: "", code: "", language: "python", isPublic: true, price: 0 });
    alert(`✅ تم إضافة الأداة بنجاح! ${!canPublishPublic ? " (خاصة لأن خطتك مجانية)" : ""}`);
  };

  if (isLoading || !user) {
    return <div className="container mx-auto px-4 py-16 text-center text-white">جاري التحميل...</div>;
  }

  // التأكد من أن الرصيد رقم صحيح
  const userPoints = typeof user.points === 'number' && !isNaN(user.points) ? user.points : 0;

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      {/* بطاقة البروفايل */}
      <div className="bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl p-6 mb-8">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="relative">
            {profileImage ? (
              <img src={profileImage} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-primary" />
            ) : (
              <div className="w-20 h-20 bg-primary/30 rounded-full flex items-center justify-center">
                <User className="w-10 h-10 text-primary" />
              </div>
            )}
            <button onClick={() => fileInputRef.current?.click()} className="absolute -bottom-1 -right-1 p-1 bg-primary rounded-full text-white">
              <Image className="w-3 h-3" />
            </button>
            {profileImage && (
              <button onClick={removeProfileImage} className="absolute -bottom-1 -left-1 p-1 bg-red-500 rounded-full text-white">
                <Trash2 className="w-3 h-3" />
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} className="px-3 py-1 bg-background border border-border rounded-lg text-white" />
                  <button onClick={updateDisplayName} className="p-1 text-green-400">✅</button>
                  <button onClick={() => setIsEditing(false)} className="p-1 text-red-400">❌</button>
                </div>
              ) : (
                <>
                  <h1 className="text-2xl font-bold text-white">{displayName}</h1>
                  <button onClick={() => setIsEditing(true)} className="p-1 text-muted-foreground hover:text-white"><Edit2 className="w-4 h-4" /></button>
                </>
              )}
              <span className="text-xs bg-secondary px-2 py-0.5 rounded">@{user.username}</span>
              <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded flex items-center gap-1"><Crown className="w-3 h-3" /> {getPlanName()}</span>
            </div>
            <div className="flex gap-4 mt-3 text-sm text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1"><Coins className="w-4 h-4" /> {userPoints} نقطة</span>
              <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> عضو منذ {new Date(user.createdAt || Date.now()).toLocaleDateString("ar-EG")}</span>
              <span className="flex items-center gap-1 cursor-pointer hover:text-white" onClick={copyUserId}>🆔 المعرف: {user.id}{copiedId ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}</span>
            </div>
          </div>
        </div>
      </div>

      {/* تبويبات */}
      <div className="flex gap-2 border-b border-border mb-6 overflow-x-auto">
        <button onClick={() => setActiveTab("tools")} className={`px-4 py-2 font-medium ${activeTab === "tools" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}><Code className="w-4 h-4 inline ml-1" /> أدواتي ({myTools.length})</button>
        <button onClick={() => setActiveTab("replies")} className={`px-4 py-2 font-medium ${activeTab === "replies" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}><MessageSquare className="w-4 h-4 inline ml-1" /> ردودي ({myReplies.length})</button>
        <button onClick={() => setActiveTab("wins")} className={`px-4 py-2 font-medium ${activeTab === "wins" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}><Trophy className="w-4 h-4 inline ml-1" /> جوائزي ({contestWins.length})</button>
        <button onClick={() => setActiveTab("subscriptions")} className={`px-4 py-2 font-medium ${activeTab === "subscriptions" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}><Calendar className="w-4 h-4 inline ml-1" /> اشتراكاتي</button>
      </div>

      {/* محتوى التبويبات */}
      <div className="bg-card border border-border rounded-2xl p-6">
        {activeTab === "tools" && (
          <>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">📦 أدواتي</h2>
              <button onClick={() => setShowAddTool(true)} className="text-sm bg-primary text-white px-3 py-1 rounded-lg hover:bg-primary/90">➕ إضافة أداة جديدة</button>
            </div>
            
            {showAddTool && (
              <div className="bg-background rounded-xl p-4 mb-4">
                <h3 className="text-white font-bold mb-3">إضافة أداة جديدة</h3>
                {!canPublishPublic && (
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 mb-4">
                    <p className="text-sm text-amber-400">⚠️ خطتك المجانية تسمح فقط بنشر أدوات خاصة (تظهر لك فقط).</p>
                    <Link href="/plans" className="text-xs text-primary underline mt-1 inline-block">🚀 ترقية خطتي</Link>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                  <input type="text" placeholder="اسم الأداة" value={newTool.name} onChange={e => setNewTool({...newTool, name: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
                  <input type="text" placeholder="الوصف" value={newTool.description} onChange={e => setNewTool({...newTool, description: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
                  <select value={newTool.language} onChange={e => setNewTool({...newTool, language: e.target.value})} className="px-3 py-2 bg-background border border-border rounded-lg text-white">
                    <option value="python">Python</option>
                    <option value="javascript">JavaScript</option>
                    <option value="html">HTML</option>
                    <option value="css">CSS</option>
                    <option value="bash">Bash</option>
                  </select>
                  <input type="number" placeholder="سعر الاستخدام (نقاط)" value={newTool.price} onChange={e => setNewTool({...newTool, price: parseInt(e.target.value)})} className="px-3 py-2 bg-background border border-border rounded-lg text-white" />
                </div>
                {canPublishPublic ? (
                  <label className="flex items-center gap-2 mb-3">
                    <input type="checkbox" checked={newTool.isPublic} onChange={e => setNewTool({...newTool, isPublic: e.target.checked})} className="w-4 h-4" />
                    <span className="text-sm">عامة (تظهر في أدوات المجتمع)</span>
                  </label>
                ) : (
                  <div className="opacity-50 mb-3">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" disabled checked={false} className="w-4 h-4" />
                      <span className="text-sm">عامة (يتطلب خطة مميزة)</span>
                    </label>
                  </div>
                )}
                <textarea rows={6} placeholder="اكتب الكود هنا..." value={newTool.code} onChange={e => setNewTool({...newTool, code: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white font-mono text-sm mb-3" dir="ltr" />
                <div className="flex gap-2">
                  <button onClick={addNewTool} className="px-4 py-2 bg-primary text-white rounded-lg">إضافة</button>
                  <button onClick={() => setShowAddTool(false)} className="px-4 py-2 bg-secondary text-white rounded-lg">إلغاء</button>
                </div>
              </div>
            )}
            
            {myTools.length === 0 ? (
              <p className="text-muted-foreground">لم تقم بإضافة أي أدوات بعد</p>
            ) : (
              <div className="space-y-3">
                {myTools.map(tool => (
                  <div key={tool.id} className="bg-background rounded-xl p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-white">{tool.name}</h3>
                        <p className="text-sm text-muted-foreground">{tool.description}</p>
                        <div className="flex gap-2 mt-2">
                          <span className="text-xs bg-secondary px-2 py-0.5 rounded">{tool.language}</span>
                          {tool.isPublic ? <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">عامة</span> : <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded">خاصة</span>}
                          <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {tool.price}</span>
                          <span className="text-xs bg-secondary px-2 py-0.5 rounded">📊 {tool.uses} استخدام</span>
                        </div>
                      </div>
                      <button onClick={() => deleteTool(tool.id)} className="p-1 text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "replies" && (
          <>
            <h2 className="text-xl font-bold text-white mb-4">💬 آخر ردودي</h2>
            {myReplies.length === 0 ? <p className="text-muted-foreground">لا توجد ردود بعد</p> : myReplies.map((reply, i) => (
              <div key={i} className="bg-background rounded-xl p-4 mb-2"><p className="text-white">{reply.content}</p><span className="text-xs text-muted-foreground">{new Date(reply.createdAt).toLocaleString("ar-EG")}</span></div>
            ))}
          </>
        )}

        {activeTab === "wins" && (
          <>
            <h2 className="text-xl font-bold text-white mb-4">🏆 جوائز المسابقات</h2>
            {contestWins.length === 0 ? <p className="text-muted-foreground">لم تفز بأي مسابقة بعد</p> : contestWins.map(win => (
              <div key={win.id} className="bg-background rounded-xl p-4 flex justify-between"><div><h3 className="font-bold text-white">{win.contestName}</h3><span className="text-xs text-muted-foreground">{new Date(win.wonAt).toLocaleDateString("ar-EG")}</span></div><span className="text-amber-400 font-bold"><Coins className="w-4 h-4 inline" /> {win.prize}</span></div>
            ))}
          </>
        )}

        {activeTab === "subscriptions" && (
          <>
            <h2 className="text-xl font-bold text-white mb-4">📋 اشتراكاتي</h2>
            <div className="bg-background rounded-xl p-4">
              <div className="flex justify-between"><span className="text-muted-foreground">الخطة الحالية</span><span className="text-primary font-bold">{getPlanName()}</span></div>
              <div className="flex justify-between mt-2"><span className="text-muted-foreground">تاريخ الاشتراك</span><span className="text-white">{userPlan?.subscribedAt ? new Date(userPlan.subscribedAt).toLocaleDateString("ar-EG") : "غير محدد"}</span></div>
              {getPlanName() === "مجاني" && <Link href="/plans" className="mt-4 inline-block px-4 py-2 bg-primary text-white rounded-lg text-sm">🚀 ترقية خطتي</Link>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}