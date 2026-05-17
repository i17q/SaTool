import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Star, CheckCircle2, Coins, Trophy, LogIn, Activity, MessageSquare, Gift, Zap } from "lucide-react";

interface Task {
  id: number;
  title: string;
  description: string;
  icon: string;
  pointsReward: number;
  taskType: "daily" | "once";
  completed: boolean;
}

const getIcon = (name: string) => {
  const icons: Record<string, React.ElementType> = {
    Star, LogIn, Activity, MessageSquare, Gift, Zap, Trophy
  };
  const Icon = icons[name] || Star;
  return <Icon className="w-6 h-6" />;
};

export default function Tasks() {
  const { user, addPoints } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([
    {
      id: 1,
      title: "تسجيل الدخول اليومي",
      description: "سجل دخولك كل يوم واحصل على نقاط",
      icon: "LogIn",
      pointsReward: 10,
      taskType: "daily",
      completed: false,
    },
    {
      id: 2,
      title: "استخدم أداة شبكات",
      description: "نفذ أداة من قسم الشبكات",
      icon: "Activity",
      pointsReward: 15,
      taskType: "daily",
      completed: false,
    },
    {
      id: 3,
      title: "شارك في الشات",
      description: "اكتب رسالة في الشات العام",
      icon: "MessageSquare",
      pointsReward: 5,
      taskType: "daily",
      completed: false,
    },
    {
      id: 4,
      title: "أكمل ملفك الشخصي",
      description: "أضف اسم عرض وصورة شخصية",
      icon: "Star",
      pointsReward: 25,
      taskType: "once",
      completed: false,
    },
    {
      id: 5,
      title: "استخدم 5 أدوات",
      description: "نفذ 5 أدوات مختلفة",
      icon: "Zap",
      pointsReward: 50,
      taskType: "once",
      completed: false,
    },
    {
      id: 6,
      title: "تسجيل حساب جديد",
      description: "أنشئ حساباً على المنصة",
      icon: "Gift",
      pointsReward: 100,
      taskType: "once",
      completed: false,
    },
  ]);

  const [completedToday, setCompletedToday] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);

  // تحميل حالة المهام من localStorage
  useEffect(() => {
    if (!user) return;
    
    const lastDate = localStorage.getItem("satool_tasks_date");
    const today = new Date().toDateString();
    
    // إعادة تعيين المهام اليومية إذا كان يوم جديد
    if (lastDate !== today) {
      localStorage.setItem("satool_tasks_date", today);
      const updatedTasks = tasks.map(t => 
        t.taskType === "daily" ? { ...t, completed: false } : t
      );
      setTasks(updatedTasks);
    } else {
      // تحميل الحالة المحفوظة
      const savedTasks = localStorage.getItem("satool_tasks");
      if (savedTasks) {
        const parsed = JSON.parse(savedTasks);
        setTasks(parsed);
        const dailyCompleted = parsed.filter((t: Task) => t.taskType === "daily" && t.completed).length;
        setCompletedToday(dailyCompleted);
      }
    }
    
    // تحميل مجموع النقاط المكتسبة
    const earned = localStorage.getItem("satool_total_earned");
    if (earned) setTotalEarned(parseInt(earned));
  }, [user]);

  const handleComplete = (taskId: number) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.completed) return;
    
    // إضافة النقاط
    addPoints(task.pointsReward);
    
    // تحديث حالة المهمة
    const updatedTasks = tasks.map(t =>
      t.id === taskId ? { ...t, completed: true } : t
    );
    setTasks(updatedTasks);
    localStorage.setItem("satool_tasks", JSON.stringify(updatedTasks));
    
    // تحديث الإحصائيات
    if (task.taskType === "daily") {
      setCompletedToday(prev => prev + 1);
    }
    setTotalEarned(prev => prev + task.pointsReward);
    localStorage.setItem("satool_total_earned", String(totalEarned + task.pointsReward));
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">المهام اليومية</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول لعرض المهام</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  const dailyTasks = tasks.filter(t => t.taskType === "daily");
  const onceTasks = tasks.filter(t => t.taskType === "once");
  const dailyCompletedCount = tasks.filter(t => t.taskType === "daily" && t.completed).length;

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">المهام اليومية</h1>
        <p className="text-muted-foreground">أكمل المهام واكسب النقاط لاستخدام الأدوات المميزة</p>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">رصيدك الحالي</p>
            <h3 className="text-2xl font-black text-primary">{user.points} نقطة</h3>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center text-green-500">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">مكتملة اليوم</p>
            <h3 className="text-2xl font-black text-white">{dailyCompletedCount} / {dailyTasks.length}</h3>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">مجموع ما كسبته</p>
            <h3 className="text-2xl font-black text-white">{totalEarned} نقطة</h3>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-card border border-border rounded-xl p-4 mb-8">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-white">تقدم اليوم</span>
          <span className="text-sm text-muted-foreground">{dailyCompletedCount} من {dailyTasks.length} مهمة يومية</span>
        </div>
        <div className="w-full bg-secondary rounded-full h-2.5">
          <div
            className="bg-primary h-2.5 rounded-full transition-all duration-500"
            style={{ width: dailyTasks.length ? `${(dailyCompletedCount / dailyTasks.length) * 100}%` : "0%" }}
          />
        </div>
      </div>

      {/* Daily Tasks */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Star className="w-5 h-5 text-amber-400" /> المهام اليومية
          <span className="text-sm font-normal text-muted-foreground">(تتجدد كل يوم)</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dailyTasks.map(task => (
            <div
              key={task.id}
              className={`bg-card border rounded-xl p-5 flex gap-4 items-start transition-all ${
                task.completed ? "border-primary/40 bg-primary/5" : "border-border"
              }`}
            >
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                task.completed ? "bg-primary/20 text-primary" : "bg-secondary text-muted-foreground"
              }`}>
                {task.completed ? <CheckCircle2 className="w-6 h-6" /> : getIcon(task.icon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className={`font-bold mb-1 ${task.completed ? "text-primary" : "text-white"}`}>{task.title}</h3>
                  <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                    +{task.pointsReward} نقطة
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{task.description}</p>
                {task.completed ? (
                  <span className="text-xs text-primary font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> تم إتمامها اليوم
                  </span>
                ) : (
                  <button
                    onClick={() => handleComplete(task.id)}
                    className="px-3 py-1.5 text-xs border border-primary/30 text-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
                  >
                    إتمام المهمة
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Once Tasks */}
      {onceTasks.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" /> مهام لمرة واحدة
            <span className="text-sm font-normal text-muted-foreground">(تكسبها مرة واحدة فقط)</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {onceTasks.map(task => (
              <div
                key={task.id}
                className={`bg-card border rounded-xl p-5 flex gap-4 items-start transition-all ${
                  task.completed ? "border-amber-500/40 bg-amber-500/5" : "border-border"
                }`}
              >
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                  task.completed ? "bg-amber-500/20 text-amber-400" : "bg-secondary text-muted-foreground"
                }`}>
                  {task.completed ? <CheckCircle2 className="w-6 h-6" /> : getIcon(task.icon)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`font-bold mb-1 ${task.completed ? "text-amber-400" : "text-white"}`}>{task.title}</h3>
                    <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                      +{task.pointsReward} نقطة
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{task.description}</p>
                  {task.completed ? (
                    <span className="text-xs text-amber-400 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> تم كسبها
                    </span>
                  ) : (
                    <button
                      onClick={() => handleComplete(task.id)}
                      className="px-3 py-1.5 text-xs border border-amber-500/30 text-amber-400 rounded-lg hover:bg-amber-500 hover:text-white transition-colors"
                    >
                      إتمام المهمة
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}