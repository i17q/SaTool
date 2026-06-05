import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";

const dailyTasks = [
  { id: "daily_login", name: "تسجيل الدخول اليومي", description: "سجل دخولك كل يوم واحصل على نقاط", points: 10, icon: "🔓" },
  { id: "daily_tool", name: "استخدم أداة شبكات", description: "نفذ أداة من قسم الشبكات", points: 15, icon: "🛠️" },
  { id: "daily_chat", name: "شارك في الشات", description: "اكتب رسالة في الشات العام", points: 5, icon: "💬" }
];

const oneTimeTasks = [
  { id: "complete_profile", name: "أكمل ملفك الشخصي", description: "أضف اسم عرض وصورة شخصية", points: 25, icon: "👤" },
  { id: "use_5_tools", name: "استخدم 5 أدوات", description: "نفذ 5 أدوات مختلفة", points: 50, icon: "🔧", required: 5 },
  { id: "register_account", name: "تسجيل حساب جديد", description: "أنشئ حساباً على المنصة", points: 100, icon: "📝" }
];

export default function TasksPage() {
  const { user, addPoints, removePoints } = useAuth();
  const [dailyCompleted, setDailyCompleted] = useState<string[]>([]);
  const [oneTimeCompleted, setOneTimeCompleted] = useState<string[]>([]);
  const [toolsUsed, setToolsUsed] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadTasks();
    loadToolsUsed();
  }, [user]);

  const loadTasks = () => {
    const today = new Date().toDateString();
    const savedDaily = localStorage.getItem(`daily_tasks_${today}_${user?.id}`);
    if (savedDaily) {
      setDailyCompleted(JSON.parse(savedDaily));
    } else {
      setDailyCompleted([]);
    }
    
    const savedOneTime = localStorage.getItem(`one_time_tasks_${user?.id}`);
    if (savedOneTime) {
      setOneTimeCompleted(JSON.parse(savedOneTime));
    } else {
      setOneTimeCompleted([]);
    }
  };

  const loadToolsUsed = () => {
    const savedTools = localStorage.getItem(`tools_used_${user?.id}`);
    if (savedTools) {
      setToolsUsed(parseInt(savedTools));
    }
  };

  const saveDailyTask = (taskId: string) => {
    const today = new Date().toDateString();
    const newCompleted = [...dailyCompleted, taskId];
    setDailyCompleted(newCompleted);
    localStorage.setItem(`daily_tasks_${today}_${user?.id}`, JSON.stringify(newCompleted));
  };

  const saveOneTimeTask = (taskId: string) => {
    const newCompleted = [...oneTimeCompleted, taskId];
    setOneTimeCompleted(newCompleted);
    localStorage.setItem(`one_time_tasks_${user?.id}`, JSON.stringify(newCompleted));
  };

  const updateToolsUsed = () => {
    const newCount = toolsUsed + 1;
    setToolsUsed(newCount);
    localStorage.setItem(`tools_used_${user?.id}`, newCount.toString());
    return newCount;
  };

  const addPointsToUser = (amount: number) => {
    if (!user) return;
    const currentPoints = parseInt(localStorage.getItem(`user_points_${user.id}`) || "0");
    const newPoints = currentPoints + amount;
    localStorage.setItem(`user_points_${user.id}`, newPoints.toString());
    
    const allUsers = JSON.parse(localStorage.getItem('app_users') || '[]');
    const userIndex = allUsers.findIndex((u: any) => u.id === user.id);
    if (userIndex !== -1) {
      allUsers[userIndex].points = newPoints;
      localStorage.setItem('app_users', JSON.stringify(allUsers));
    }
    
    const updatedUser = { ...user, points: newPoints };
    localStorage.setItem('app_user', JSON.stringify(updatedUser));
    
    if (addPoints) addPoints(amount);
  };

  const completeTask = (task: any, isDaily: boolean) => {
    if (!user) {
      setMessage("⚠️ يجب تسجيل الدخول أولاً!");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    if (isDaily) {
      if (dailyCompleted.includes(task.id)) {
        setMessage(`⚠️ لقد أكملت مهمة ${task.name} اليوم بالفعل!`);
        setTimeout(() => setMessage(""), 2000);
        return;
      }
      
      addPointsToUser(task.points);
      saveDailyTask(task.id);
      setMessage(`✅ +${task.points} نقطة! تم إكمال ${task.name}`);
      setTimeout(() => setMessage(""), 3000);
      
    } else {
      if (oneTimeCompleted.includes(task.id)) {
        setMessage(`⚠️ لقد أكملت مهمة ${task.name} سابقاً!`);
        setTimeout(() => setMessage(""), 2000);
        return;
      }
      
      if (task.id === "use_5_tools") {
        const newCount = updateToolsUsed();
        if (newCount >= 5) {
          addPointsToUser(task.points);
          saveOneTimeTask(task.id);
          setMessage(`✅ +${task.points} نقطة! تم إكمال ${task.name}`);
        } else {
          setMessage(`⚠️ تحتاج إلى استخدام ${5 - newCount} أدوات أخرى لإكمال هذه المهمة! (${newCount}/5)`);
        }
        setTimeout(() => setMessage(""), 3000);
        return;
      }
      
      addPointsToUser(task.points);
      saveOneTimeTask(task.id);
      setMessage(`✅ +${task.points} نقطة! تم إكمال ${task.name}`);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const resetDailyTasks = () => {
    const today = new Date().toDateString();
    localStorage.setItem(`daily_tasks_${today}_${user?.id}`, JSON.stringify([]));
    setDailyCompleted([]);
    setMessage("🔄 تم إعادة تعيين المهام اليومية");
    setTimeout(() => setMessage(""), 2000);
  };

  const completedCount = dailyCompleted.length;
  const totalDaily = dailyTasks.length;
  const totalEarned = (dailyCompleted.length * 10) + (oneTimeCompleted.length * 25);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-3">⭐ المهام اليومية</h1>
        <p className="text-muted-foreground">أكمل المهام واكسب النقاط لاستخدام الأدوات المميزة</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-4 text-center">
          <p className="text-sm opacity-90">رصيدك الحالي</p>
          <p className="text-3xl font-bold">{user?.points || 0}</p>
          <p className="text-xs opacity-80">نقطة</p>
        </div>
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-4 text-center">
          <p className="text-sm opacity-90">مكتملة اليوم</p>
          <p className="text-3xl font-bold">{completedCount} / {totalDaily}</p>
          <p className="text-xs opacity-80">مهمة يومية</p>
        </div>
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-4 text-center">
          <p className="text-sm opacity-90">مجموع ما كسبته</p>
          <p className="text-3xl font-bold">{totalEarned}</p>
          <p className="text-xs opacity-80">نقطة</p>
        </div>
        <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-2xl p-4 text-center">
          <p className="text-sm opacity-90">تقدم اليوم</p>
          <p className="text-3xl font-bold">{completedCount} من {totalDaily}</p>
          <p className="text-xs opacity-80">مهمة يومية</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 mb-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">📅 المهام اليومية <span className="text-sm text-muted-foreground">(تتجدد كل يوم)</span></h2>
          <button onClick={resetDailyTasks} className="text-xs text-muted-foreground hover:text-primary transition">🔄 إعادة تعيين</button>
        </div>
        <div className="space-y-3">
          {dailyTasks.map(task => {
            const isCompleted = dailyCompleted.includes(task.id);
            return (
              <div key={task.id} className={`flex justify-between items-center p-4 rounded-xl transition-all ${isCompleted ? "bg-green-500/10 border border-green-500/20" : "bg-secondary/20"}`}>
                <div className="flex items-center gap-4">
                  <div className="text-3xl">{task.icon}</div>
                  <div>
                    <h3 className="font-bold">{task.name}</h3>
                    <p className="text-sm text-muted-foreground">{task.description}</p>
                    <p className="text-xs text-primary mt-1">✨ +{task.points} نقطة</p>
                  </div>
                </div>
                <button
                  onClick={() => completeTask(task, true)}
                  disabled={isCompleted}
                  className={`px-5 py-2 rounded-lg font-medium transition ${
                    isCompleted 
                      ? "bg-green-500/20 text-green-400 cursor-default" 
                      : "bg-primary text-white hover:bg-primary/90"
                  }`}
                >
                  {isCompleted ? "✅ مكتملة" : "إتمام المهمة"}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-2xl font-bold mb-4">🏆 مهام لمرة واحدة <span className="text-sm text-muted-foreground">(تكسبها مرة واحدة فقط)</span></h2>
        <div className="space-y-3">
          {oneTimeTasks.map(task => {
            const isCompleted = oneTimeCompleted.includes(task.id);
            let statusText = "";
            let showProgress = false;
            let progressValue = 0;
            
            if (task.id === "use_5_tools") {
              showProgress = true;
              progressValue = toolsUsed;
              statusText = ` (${toolsUsed}/5)`;
            }
            
            return (
              <div key={task.id} className={`flex justify-between items-center p-4 rounded-xl transition-all ${isCompleted ? "bg-green-500/10 border border-green-500/20" : "bg-secondary/20"}`}>
                <div className="flex-1">
                  <div className="flex items-center gap-4">
                    <div className="text-3xl">{task.icon}</div>
                    <div>
                      <h3 className="font-bold">{task.name}{statusText}</h3>
                      <p className="text-sm text-muted-foreground">{task.description}</p>
                      <p className="text-xs text-primary mt-1">✨ +{task.points} نقطة</p>
                    </div>
                  </div>
                  {showProgress && !isCompleted && (
                    <div className="mt-2">
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${(progressValue / 5) * 100}%` }}></div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">تقدمك: {progressValue}/5 أدوات</p>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => completeTask(task, false)}
                  disabled={isCompleted}
                  className={`ml-4 px-5 py-2 rounded-lg font-medium transition ${
                    isCompleted 
                      ? "bg-green-500/20 text-green-400 cursor-default" 
                      : "bg-primary text-white hover:bg-primary/90"
                  }`}
                >
                  {isCompleted ? "✅ مكتملة" : "إتمام المهمة"}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {message && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-900 border border-primary/50 rounded-lg px-6 py-3 shadow-xl z-50 animate-bounce">
          <p className="text-primary">{message}</p>
        </div>
      )}
    </div>
  );
}