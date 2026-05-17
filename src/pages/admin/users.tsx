import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Users, User, Coins, Edit2, Trash2, Shield, Crown, ArrowRight, Search, RefreshCw, CheckCircle, XCircle } from "lucide-react";

interface AppUser {
  id: number;
  username: string;
  displayName: string;
  points: number;
  role: "user" | "admin";
  createdAt: string;
  password?: string;
}

export default function AdminUsers() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPoints, setEditPoints] = useState(0);
  const [editRole, setEditRole] = useState<"user" | "admin">("user");
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = () => {
    const stored = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const safeUsers = stored.map((u: any) => {
      const { password, ...rest } = u;
      return rest;
    });
    setUsers(safeUsers);
  };

  const showMessage = (text: string, type: "success" | "error") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const updateUser = () => {
    if (!editingUser) return;
    
    const stored = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const updatedStored = stored.map((u: any) => {
      if (u.id === editingUser.id) {
        return {
          ...u,
          displayName: editName,
          points: editPoints,
          role: editRole,
        };
      }
      return u;
    });
    localStorage.setItem("satool_users", JSON.stringify(updatedStored));
    
    if (user && user.id === editingUser.id) {
      const updatedUser = { ...user, displayName: editName, points: editPoints, role: editRole };
      localStorage.setItem("satool_user", JSON.stringify(updatedUser));
    }
    
    loadUsers();
    setShowEditModal(false);
    setEditingUser(null);
    showMessage(`✅ تم تحديث المستخدم بنجاح`, "success");
  };

  const deleteUser = (userId: number) => {
    if (userId === 1) {
      showMessage("❌ لا يمكن حذف حساب الأدمن الرئيسي", "error");
      return;
    }
    
    if (confirm("هل أنت متأكد من حذف هذا المستخدم؟")) {
      const stored = JSON.parse(localStorage.getItem("satool_users") || "[]");
      const updatedStored = stored.filter((u: any) => u.id !== userId);
      localStorage.setItem("satool_users", JSON.stringify(updatedStored));
      
      localStorage.removeItem(`satool_purchased_tools_${userId}`);
      localStorage.removeItem(`satool_user_plan_${userId}`);
      
      loadUsers();
      showMessage(`✅ تم حذف المستخدم بنجاح`, "success");
    }
  };

  const toggleRole = (targetUser: AppUser) => {
    if (targetUser.id === 1) {
      showMessage("❌ لا يمكن تغيير صلاحية الأدمن الرئيسي", "error");
      return;
    }
    
    const newRole = targetUser.role === "admin" ? "user" : "admin";
    const stored = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const updatedStored = stored.map((u: any) => {
      if (u.id === targetUser.id) {
        return { ...u, role: newRole };
      }
      return u;
    });
    localStorage.setItem("satool_users", JSON.stringify(updatedStored));
    
    loadUsers();
    showMessage(`✅ تم تغيير صلاحية المستخدم إلى ${newRole === "admin" ? "أدمن" : "مستخدم"}`, "success");
  };

  const addPoints = (targetUser: AppUser, amount: number) => {
    const stored = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const updatedStored = stored.map((u: any) => {
      if (u.id === targetUser.id) {
        return { ...u, points: (u.points || 0) + amount };
      }
      return u;
    });
    localStorage.setItem("satool_users", JSON.stringify(updatedStored));
    
    if (user && user.id === targetUser.id) {
      const updatedUser = { ...user, points: (user.points || 0) + amount };
      localStorage.setItem("satool_user", JSON.stringify(updatedUser));
    }
    
    loadUsers();
    showMessage(`✅ تم إضافة ${amount} نقطة للمستخدم ${targetUser.displayName || targetUser.username}`, "success");
  };

  const openEditModal = (targetUser: AppUser) => {
    setEditingUser(targetUser);
    setEditName(targetUser.displayName || targetUser.username);
    setEditPoints(targetUser.points);
    setEditRole(targetUser.role);
    setShowEditModal(true);
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
    u.id.toString().includes(search)
  );

  if (isLoading || !user || user.role !== "admin") return null;

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-muted-foreground hover:text-white transition-colors">
            <ArrowRight className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-bold text-white">إدارة الأشخاص</h1>
        </div>
        <button onClick={loadUsers} className="px-3 py-1 bg-secondary text-white rounded-lg flex items-center gap-1 text-sm">
          <RefreshCw className="w-4 h-4" /> تحديث
        </button>
      </div>

      {message && (
        <div className={`fixed top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl shadow-lg ${
          message.type === "success" ? "bg-green-500/90 text-white" : "bg-red-500/90 text-white"
        }`}>
          {message.text}
        </div>
      )}

      {/* البحث */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-6">
        <div className="flex gap-3">
          <Search className="w-5 h-5 text-muted-foreground mt-2" />
          <input
            type="text"
            placeholder="ابحث بالاسم أو المعرف..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-3 py-2 bg-background border border-border rounded-lg text-white"
          />
        </div>
      </div>

      {/* قائمة المستخدمين */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5" /> قائمة المستخدمين
            </h2>
            <p className="text-sm text-muted-foreground">إدارة المستخدمين وتعديل صلاحياتهم ونقاطهم</p>
          </div>
          <span className="text-sm text-primary">عدد المستخدمين: {users.length}</span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-secondary/50">
              <tr>
                <th className="p-4">المعرف</th>
                <th className="p-4">اسم المستخدم</th>
                <th className="p-4">الاسم المعروض</th>
                <th className="p-4">النقاط</th>
                <th className="p-4">الصلاحية</th>
                <th className="p-4">تاريخ التسجيل</th>
                <th className="p-4 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredUsers.map(u => (
                <tr key={u.id} className="hover:bg-secondary/20">
                  <td className="p-4 font-mono text-sm">{u.id}</td>
                  <td className="p-4 font-medium">{u.username}</td>
                  <td className="p-4">{u.displayName || u.username}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="text-amber-400 flex items-center gap-1">
                        <Coins className="w-4 h-4" /> {u.points}
                      </span>
                      <button onClick={() => addPoints(u, 10)} className="text-xs px-1.5 py-0.5 bg-primary/20 text-primary rounded hover:bg-primary/30" title="إضافة 10 نقاط">
                        +10
                      </button>
                      <button onClick={() => addPoints(u, 100)} className="text-xs px-1.5 py-0.5 bg-primary/20 text-primary rounded hover:bg-primary/30" title="إضافة 100 نقطة">
                        +100
                      </button>
                    </div>
                   </td>
                  <td className="p-4">
                    {u.role === "admin" ? (
                      <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded flex items-center gap-1 w-fit">
                        <Shield className="w-3 h-3" /> أدمن
                      </span>
                    ) : (
                      <span className="text-xs bg-secondary text-muted-foreground px-2 py-1 rounded flex items-center gap-1 w-fit">
                        <User className="w-3 h-3" /> مستخدم
                      </span>
                    )}
                   </td>
                  <td className="p-4 text-sm text-muted-foreground">
                    {new Date(u.createdAt || Date.now()).toLocaleDateString("ar-EG")}
                   </td>
                  <td className="p-4 text-left">
                    <div className="flex gap-2">
                      <button onClick={() => openEditModal(u)} className="p-1.5 text-blue-400 hover:text-blue-300 transition-colors" title="تعديل">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => toggleRole(u)} className="p-1.5 text-amber-400 hover:text-amber-300 transition-colors" title="تغيير الصلاحية">
                        <Crown className="w-4 h-4" />
                      </button>
                      <button onClick={() => deleteUser(u.id)} className="p-1.5 text-red-400 hover:text-red-300 transition-colors" title="حذف">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                   </td>
                 </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredUsers.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            لا يوجد مستخدمين مطابقين للبحث
          </div>
        )}
      </div>

      {/* مودال التعديل */}
      {showEditModal && editingUser && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">تعديل المستخدم</h3>
              <button onClick={() => setShowEditModal(false)} className="text-muted-foreground hover:text-white">
                ✕
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-1">اسم المستخدم</label>
                <input type="text" value={editingUser.username} disabled className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-white mb-1">الاسم المعروض</label>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-white mb-1">النقاط</label>
                <input type="number" value={editPoints} onChange={(e) => setEditPoints(parseInt(e.target.value))} className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-white mb-1">الصلاحية</label>
                <select value={editRole} onChange={(e) => setEditRole(e.target.value as "user" | "admin")} className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white">
                  <option value="user">مستخدم عادي</option>
                  <option value="admin">أدمن</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={updateUser} className="flex-1 px-4 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90">
                  حفظ التغييرات
                </button>
                <button onClick={() => setShowEditModal(false)} className="flex-1 px-4 py-2 bg-secondary text-white rounded-lg hover:bg-secondary/80">
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}