import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";

import { parseOr } from "@/lib/safe-storage";
interface Bot {
  id: string;
  name: string;
  token: string;
  commands: BotCommand[];
  createdAt: string;
  isActive: boolean;
}

interface BotCommand {
  trigger: string;
  response: string;
  type: "text" | "image" | "points";
  pointsAmount?: number;
}

export default function BotMaker() {
  const { user, addPoints, removePoints } = useAuth();
  const [myBots, setMyBots] = useState<Bot[]>([]);
  const [selectedBot, setSelectedBot] = useState<Bot | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newBotName, setNewBotName] = useState("");
  const [newCommand, setNewCommand] = useState({ trigger: "", response: "", type: "text" as "text" | "points", pointsAmount: 0 });
  const [message, setMessage] = useState("");
  const [activeTab, setActiveTab] = useState<"myBots" | "marketplace">("myBots");

  // تكلفة إنشاء بوت
  const BOT_COST = 500;
  const isPro = localStorage.getItem("pro_subscription") === "true" || user?.role === "admin";

  useEffect(() => {
    loadMyBots();
  }, [user]);

  const loadMyBots = () => {
    const saved = localStorage.getItem(`user_bots_${user?.id}`);
    if (saved) {
      setMyBots(parseOr<any>(saved, []));
    }
  };

  const saveBots = (bots: Bot[]) => {
    localStorage.setItem(`user_bots_${user?.id}`, JSON.stringify(bots));
    setMyBots(bots);
  };

  const createBot = async () => {
    if (!user) {
      setMessage("⚠️ يجب تسجيل الدخول أولاً");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    if (!isPro && user?.role !== "admin") {
      setMessage("⚠️ إنشاء البوتات يتطلب الاشتراك في الخطة الاحترافية!");
      setTimeout(() => setMessage(""), 3000);
      return;
    }

    if (!newBotName.trim()) {
      setMessage("⚠️ أدخل اسم البوت");
      return;
    }

    const userPoints = parseInt(localStorage.getItem(`user_points_${user.id}`) || "0");
    if (userPoints < BOT_COST && user?.role !== "admin") {
      setMessage(`⚠️ تحتاج ${BOT_COST} نقطة لإنشاء بوت! رصيدك: ${userPoints}`);
      return;
    }

    if (user?.role !== "admin" && removePoints) {
      const charged = await removePoints(BOT_COST);
      if (!charged) {
        setMessage("⚠️ تعذر خصم النقاط. تحقق من رصيدك وحاول مرة أخرى");
        return;
      }
    }

    const newBot: Bot = {
      id: Date.now().toString(),
      name: newBotName.trim(),
      token: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 8),
      commands: [],
      createdAt: new Date().toISOString(),
      isActive: true
    };

    const updated = [...myBots, newBot];
    saveBots(updated);
    setNewBotName("");
    setIsCreating(false);
    setMessage(`✅ تم إنشاء البوت "${newBot.name}" بنجاح!`);
    setTimeout(() => setMessage(""), 3000);
  };

  const deleteBot = (botId: string) => {
    const updated = myBots.filter(b => b.id !== botId);
    saveBots(updated);
    setMessage("🗑️ تم حذف البوت");
    setTimeout(() => setMessage(""), 2000);
  };

  const addCommand = (botId: string) => {
    if (!newCommand.trigger.trim() || !newCommand.response.trim()) {
      setMessage("⚠️ أدخل الأمر والرد");
      return;
    }

    const updated = myBots.map(b => {
      if (b.id === botId) {
        return {
          ...b,
          commands: [...b.commands, { ...newCommand, id: Date.now().toString() }]
        };
      }
      return b;
    });
    saveBots(updated);
    setNewCommand({ trigger: "", response: "", type: "text", pointsAmount: 0 });
    setMessage("✅ تم إضافة الأمر");
    setTimeout(() => setMessage(""), 2000);
  };

  const deleteCommand = (botId: string, commandIndex: number) => {
    const updated = myBots.map(b => {
      if (b.id === botId) {
        return {
          ...b,
          commands: b.commands.filter((_, i) => i !== commandIndex)
        };
      }
      return b;
    });
    saveBots(updated);
    setMessage("🗑️ تم حذف الأمر");
    setTimeout(() => setMessage(""), 2000);
  };

  const toggleBot = (botId: string) => {
    const updated = myBots.map(b => {
      if (b.id === botId) {
        return { ...b, isActive: !b.isActive };
      }
      return b;
    });
    saveBots(updated);
    setMessage(updated.find(b => b.id === botId)?.isActive ? "✅ تم تفعيل البوت" : "⏸️ تم إيقاف البوت");
    setTimeout(() => setMessage(""), 2000);
  };

  const copyToken = (token: string) => {
    navigator.clipboard.writeText(token);
    setMessage("📋 تم نسخ التوكن");
    setTimeout(() => setMessage(""), 2000);
  };

  return (
    <div className="space-y-6">
      {/* رصيد واشتراك */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-4 text-white">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm opacity-90">رصيدك</p>
            <p className="text-2xl font-bold">{user?.points || 0} نقطة</p>
          </div>
          <div>
            <p className="text-sm opacity-90">تكلفة البوت</p>
            <p className="text-2xl font-bold">{BOT_COST} نقطة</p>
          </div>
          <div>
            {!isPro && user?.role !== "admin" && (
              <span className="text-xs bg-yellow-500/20 px-2 py-1 rounded">🔒 يتطلب اشتراك PRO</span>
            )}
            {isPro && <span className="text-xs bg-green-500/20 px-2 py-1 rounded">⭐ مشترك PRO</span>}
          </div>
        </div>
      </div>

      {/* تبويبات */}
      <div className="flex gap-4 border-b border-border">
        <button onClick={() => setActiveTab("myBots")} className={`pb-2 px-4 font-medium transition-colors ${activeTab === "myBots" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>
          🤖 بوتاتي ({myBots.length})
        </button>
        <button onClick={() => setActiveTab("marketplace")} className={`pb-2 px-4 font-medium transition-colors ${activeTab === "marketplace" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>
          🛒 متجر البوتات
        </button>
      </div>

      {activeTab === "myBots" && (
        <>
          {!isCreating ? (
            <button onClick={() => setIsCreating(true)} className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition">
              ➕ إنشاء بوت جديد ({BOT_COST} نقطة)
            </button>
          ) : (
            <div className="bg-card border border-primary/30 rounded-xl p-4">
              <h3 className="font-bold mb-3">إنشاء بوت جديد</h3>
              <input
                type="text"
                value={newBotName}
                onChange={(e) => setNewBotName(e.target.value)}
                placeholder="اسم البوت"
                className="w-full p-2 bg-background border border-border rounded-lg text-white mb-3"
              />
              <div className="flex gap-2">
                <button onClick={createBot} className="flex-1 px-3 py-2 bg-primary rounded-lg">إنشاء</button>
                <button onClick={() => setIsCreating(false)} className="flex-1 px-3 py-2 bg-secondary rounded-lg">إلغاء</button>
              </div>
            </div>
          )}

          {myBots.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-6xl mb-3">🤖</p>
              <p>ليس لديك بوتات بعد</p>
              <p className="text-sm mt-2">اضغط "إنشاء بوت جديد" لبدء رحلتك</p>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedBot ? (
                // تفاصيل البوت
                <div>
                  <button onClick={() => setSelectedBot(null)} className="text-primary mb-4">← العودة للقائمة</button>
                  <div className="bg-card border border-primary/30 rounded-2xl p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h2 className="text-2xl font-bold">{selectedBot.name}</h2>
                        <p className="text-xs text-muted-foreground">التوكن: {selectedBot.token.substring(0, 10)}...</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => copyToken(selectedBot.token)} className="px-3 py-1 bg-secondary rounded-lg text-sm">📋 نسخ التوكن</button>
                        <button onClick={() => toggleBot(selectedBot.id)} className={`px-3 py-1 rounded-lg text-sm ${selectedBot.isActive ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                          {selectedBot.isActive ? "✅ مفعل" : "❌ معطل"}
                        </button>
                        <button onClick={() => deleteBot(selectedBot.id)} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-lg text-sm">🗑️ حذف</button>
                      </div>
                    </div>

                    <h3 className="font-bold mb-3">➕ إضافة أمر جديد</h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-4">
                      <input type="text" placeholder="الأمر (مثال: /start)" value={newCommand.trigger} onChange={(e) => setNewCommand({ ...newCommand, trigger: e.target.value })} className="p-2 bg-background border border-border rounded-lg text-white" />
                      <input type="text" placeholder="الرد" value={newCommand.response} onChange={(e) => setNewCommand({ ...newCommand, response: e.target.value })} className="p-2 bg-background border border-border rounded-lg text-white" />
                      <select value={newCommand.type} onChange={(e) => setNewCommand({ ...newCommand, type: e.target.value as any })} className="p-2 bg-background border border-border rounded-lg text-white">
                        <option value="text">نص</option>
                        <option value="points">نقاط</option>
                      </select>
                      {newCommand.type === "points" && (
                        <input type="number" placeholder="عدد النقاط" value={newCommand.pointsAmount} onChange={(e) => setNewCommand({ ...newCommand, pointsAmount: parseInt(e.target.value) || 0 })} className="p-2 bg-background border border-border rounded-lg text-white" />
                      )}
                      <button onClick={() => addCommand(selectedBot.id)} className="p-2 bg-primary rounded-lg">➕ إضافة</button>
                    </div>

                    <h3 className="font-bold mb-3">📋 الأوامر ({selectedBot.commands.length})</h3>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {selectedBot.commands.map((cmd, idx) => (
                        <div key={idx} className="flex justify-between items-center p-3 bg-secondary/20 rounded-lg">
                          <div>
                            <code className="text-primary">{cmd.trigger}</code>
                            <p className="text-sm mt-1">{cmd.response}</p>
                            {cmd.type === "points" && <span className="text-xs text-amber-400">💰 +{cmd.pointsAmount} نقطة</span>}
                          </div>
                          <button onClick={() => deleteCommand(selectedBot.id, idx)} className="text-red-400">🗑️</button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                // قائمة البوتات
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {myBots.map(bot => (
                    <div key={bot.id} className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold">{bot.name}</h3>
                          <p className="text-xs text-muted-foreground">أوامر: {bot.commands.length}</p>
                          <p className="text-xs text-muted-foreground">تم الإنشاء: {new Date(bot.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className={`w-2 h-2 rounded-full ${bot.isActive ? "bg-green-500" : "bg-red-500"}`}></div>
                      </div>
                      <button onClick={() => setSelectedBot(bot)} className="w-full mt-3 py-2 bg-primary/20 text-primary rounded-lg text-sm">⚙️ إدارة البوت</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {activeTab === "marketplace" && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-6xl mb-3">🛒</p>
          <p>متجر البوتات قيد التطوير</p>
          <p className="text-sm mt-2">قريباً يمكنك شراء وبيع البوتات</p>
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