import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Coins, Send, History, ArrowRight, Search, Users, RefreshCw } from "lucide-react";

interface Transaction {
  id: number;
  type: "earned" | "transferred" | "donated" | "spent";
  amount: number;
  fromUsername?: string;
  toUsername: string;
  toUserId?: number;
  note?: string;
  createdAt: string;
}

interface User {
  id: number;
  username: string;
  displayName: string;
  points: number;
  role: string;
  createdAt?: string;
}

export default function AdminPoints() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [users, setUsers] = useState<User[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [toUserId, setToUserId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    // جلب جميع المستخدمين من localStorage
    let storedUsers = JSON.parse(localStorage.getItem("satool_users") || "[]");
    
    // عرض جميع المستخدمين (ما عدا الأدمن)
    const allUsers = storedUsers.filter((u: any) => u.username !== "admin");
    console.log("📋 جميع المستخدمين المسجلين:", allUsers);
    setUsers(allUsers);

    // جلب المعاملات
    const storedTransactions = JSON.parse(localStorage.getItem("satool_transactions") || "[]");
    setTransactions(storedTransactions);
  };

  const showMessage = (text: string, type: "success" | "error") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSearch = () => {
    if (!searchTerm.trim()) {
      setSelectedUser(null);
      return;
    }
    
    const found = users.find(u => 
      u.id.toString() === searchTerm || 
      u.username.toLowerCase() === searchTerm.toLowerCase() ||
      u.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    if (found) {
      setSelectedUser(found);
      setToUserId(found.id.toString());
      showMessage(`✅ تم العثور على المستخدم: ${found.displayName || found.username}`, "success");
    } else {
      setSelectedUser(null);
      showMessage(`❌ لم يتم العثور على مستخدم بـ: ${searchTerm}`, "error");
    }
  };

  const handleTransfer = () => {
    if (!toUserId && !selectedUser) {
      showMessage("❌ يرجى إدخال معرف المستخدم أو البحث عنه أولاً", "error");
      return;
    }
    
    const targetId = toUserId ? parseInt(toUserId) : selectedUser?.id;
    const targetUser = users.find(u => u.id === targetId);
    
    if (!targetUser) {
      showMessage("❌ المستخدم غير موجود", "error");
      return;
    }
    
    const amountNum = parseInt(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showMessage("❌ المبلغ يجب أن يكون أكبر من 0", "error");
      return;
    }
    
    setLoading(true);
    
    // إضافة نقاط للمستخدم
    let storedUsers = JSON.parse(localStorage.getItem("satool_users") || "[]");
    const updatedUsers = storedUsers.map((u: any) => {
      if (u.id === targetUser.id) {
        return { ...u, points: (u.points || 0) + amountNum };
      }
      return u;
    });
    localStorage.setItem("satool_users", JSON.stringify(updatedUsers));
    
    // تحديث القائمة المحلية
    setUsers(users.map(u => 
      u.id === targetUser.id ? { ...u, points: (u.points || 0) + amountNum } : u
    ));
    
    // تحديث المستخدم الحالي إذا كان هو نفسه
    if (user && user.id === targetUser.id) {
      const currentUser = { ...user, points: (user.points || 0) + amountNum };
      localStorage.setItem("satool_user", JSON.stringify(currentUser));
    }
    
    // تسجيل المعاملة
    const newTransaction: Transaction = {
      id: Date.now(),
      type: "transferred",
      amount: amountNum,
      fromUsername: user?.username,
      toUsername: targetUser.username,
      toUserId: targetUser.id,
      note: note || undefined,
      createdAt: new Date().toISOString(),
    };
    const updatedTransactions = [newTransaction, ...transactions];
    setTransactions(updatedTransactions);
    localStorage.setItem("satool_transactions", JSON.stringify(updatedTransactions));
    
    showMessage(`✅ تم تحويل ${amountNum} نقطة للمستخدم ${targetUser.displayName || targetUser.username}`, "success");
    
    // reset form
    setToUserId("");
    setAmount("");
    setNote("");
    setSearchTerm("");
    setSelectedUser(null);
    setLoading(false);
  };

  const refreshData = () => {
    loadData();
    showMessage("✅ تم تحديث البيانات", "success");
  };

  if (isLoading || !user || user.role !== "admin") return null;

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-muted-foreground hover:text-white transition-colors">
            <ArrowRight className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-bold text-white">إدارة النقاط</h1>
        </div>
        <button onClick={refreshData} className="px-3 py-1 bg-secondary text-white rounded-lg flex items-center gap-1 text-sm">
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

      {/* البحث عن مستخدم */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Search className="w-5 h-5 text-primary" /> البحث عن مستخدم
        </h2>
        <div className="flex gap-3 flex-wrap">
          <input
            type="text"
            placeholder="ابحث بـ ID أو اسم المستخدم"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 min-w-[200px] px-3 py-2 bg-background border border-border rounded-lg text-white"
          />
          <button onClick={handleSearch} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            بحث
          </button>
        </div>
        
        {selectedUser && (
          <div className="mt-4 p-3 bg-primary/10 border border-primary/20 rounded-lg">
            <p className="text-white">✅ المستخدم المحدد: <span className="text-primary font-bold">{selectedUser.displayName || selectedUser.username}</span></p>
            <p className="text-sm text-muted-foreground">ID: {selectedUser.id} | الرصيد الحالي: {selectedUser.points} نقطة</p>
          </div>
        )}
      </div>

      {/* نموذج التحويل */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-8">
        <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
          <Send className="w-5 h-5 text-primary" /> تحويل نقاط لمستخدم
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-white mb-1.5">معرف المستخدم (ID)</label>
            <input
              type="number"
              placeholder="مثال: 2"
              value={toUserId}
              onChange={(e) => setToUserId(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white mb-1.5">عدد النقاط</label>
            <input
              type="number"
              placeholder="100"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white mb-1.5">ملاحظة (اختياري)</label>
            <input
              type="text"
              placeholder="سبب التحويل"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white"
            />
          </div>
        </div>
        <button
          onClick={handleTransfer}
          disabled={loading}
          className="mt-4 px-6 py-2 bg-primary text-white rounded-lg flex items-center gap-2 hover:bg-primary/90 disabled:opacity-50"
        >
          <Coins className="w-4 h-4" /> {loading ? "جاري التحويل..." : "تحويل النقاط"}
        </button>
      </div>

      {/* قائمة المستخدمين - تظهر تلقائياً */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden mb-8">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5" /> قائمة المستخدمين
            </h2>
            <p className="text-sm text-muted-foreground">جميع المستخدمين المسجلين في المنصة (ما عدا الأدمن)</p>
          </div>
          <span className="text-sm text-primary">عدد المستخدمين: {users.length}</span>
        </div>
        <div className="divide-y divide-border max-h-64 overflow-y-auto">
          {users.length === 0 ? (
            <div className="px-6 py-8 text-center text-muted-foreground">
              لا يوجد مستخدمين غير الأدمن
              <p className="text-xs mt-2">سجل مستخدم جديد من صفحة التسجيل</p>
            </div>
          ) : (
            users.map(u => (
              <div key={u.id} className="px-6 py-3 flex items-center justify-between hover:bg-secondary/20">
                <div>
                  <span className="font-medium text-white">{u.displayName || u.username}</span>
                  <span className="text-xs text-muted-foreground mr-2">(ID: {u.id})</span>
                  <span className="text-xs text-muted-foreground mr-2">نقاط: {u.points}</span>
                  <span className="text-xs text-muted-foreground">عضو منذ: {new Date(u.createdAt || Date.now()).toLocaleDateString("ar-EG")}</span>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => {
                      setToUserId(String(u.id));
                      setSelectedUser(u);
                      setSearchTerm(u.id.toString());
                      setAmount("10");
                    }}
                    className="text-xs px-2 py-1 bg-primary/20 text-primary rounded hover:bg-primary/30"
                  >
                    ➕ إضافة 10 نقاط
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* سجل المعاملات */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold text-white">سجل المعاملات الأخيرة</h2>
        </div>
        <div className="divide-y divide-border max-h-80 overflow-y-auto">
          {transactions.length === 0 ? (
            <div className="px-6 py-10 text-center text-muted-foreground">لا توجد معاملات بعد</div>
          ) : (
            transactions.slice(0, 50).map(tx => (
              <div key={tx.id} className="px-6 py-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-sm font-bold text-blue-400 w-20">
                    {tx.type === "earned" ? "📈 مكتسبة" : tx.type === "transferred" ? "🔄 محولة" : tx.type === "donated" ? "🎁 تبرع" : "💸 منفقة"}
                  </span>
                  <span className="text-white font-mono text-sm flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-400" /> {tx.amount}
                  </span>
                  <span className="text-muted-foreground text-sm flex-1">
                    {tx.fromUsername ? `من ${tx.fromUsername} ` : ""}→ {tx.toUsername}
                  </span>
                  {tx.note && <span className="text-muted-foreground text-xs hidden md:block">📝 {tx.note}</span>}
                  <span className="text-xs text-muted-foreground">
                    {new Date(tx.createdAt).toLocaleDateString('ar-EG')}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}