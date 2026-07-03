import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";
import { 
  Award, 
  BookOpen, 
  Wrench, 
  TrendingUp,
  Star,
  Calendar,
  BadgeCheck,
  Flame,
  Target,
  CheckCircle,
  LayoutDashboard,
  User,
  Edit2,
  Save,
  X,
  Camera,
  MapPin,
  Mail,
  Calendar as CalendarIcon,
  LogOut,
  UserCircle,
  Globe,
  Rocket,
  Clock,
  Lock,
  Users,
  Medal,
  ArrowLeft,
  Zap,
  Gift,
  Sparkles,
  BarChart3
} from "lucide-react";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    displayName: "",
    username: "",
    bio: "",
    location: "",
    avatar: "",
    email: "",
    joinedDate: "",
    website: "",
    github: "",
    twitter: ""
  });
  const [tempData, setTempData] = useState(profileData);
  const [stats, setStats] = useState({
    points: 0,
    level: 1,
    badges: 0,
    coursesCompleted: 0,
    toolsUsed: 0,
    streak: 0,
    challengesCompleted: 0,
    rank: "مبتدئ"
  });
  const [loading, setLoading] = useState(true);
  const [recentAchievements, setRecentAchievements] = useState([
    { id: 1, title: "أول تسجيل دخول", description: "سجلت دخولك لأول مرة", icon: <User className="w-5 h-5 text-green-500" />, date: "2026-07-03" },
  ]);

  const [allBadges, setAllBadges] = useState([
    { id: 1, name: "المتعلم الجديد", icon: "🌟", description: "أكملت أول دورة", earned: false },
    { id: 2, name: "صائد الأدوات", icon: "🔧", description: "استخدمت 5 أدوات", earned: false },
    { id: 3, name: "محارب التحديات", icon: "⚔️", description: "أكملت 3 تحديات", earned: false },
    { id: 4, name: "خبير بايثون", icon: "🐍", description: "أكملت 10 تمارين بايثون", earned: false },
    { id: 5, name: "أستاذ الأمن", icon: "🛡️", description: "أكملت شهادة Security+", earned: false },
    { id: 6, name: "المبرمج الذهبي", icon: "💻", description: "1000 نقطة مكتسبة", earned: true },
    { id: 7, name: "المتعلم المستمر", icon: "📚", description: "30 يوم متتالي", earned: false },
    { id: 8, name: "قائد المجتمع", icon: "👑", description: "شاركت 5 أدوات", earned: false },
  ]);

  const [weeklyRecommendations] = useState([
    { id: 1, title: "دورة: أساسيات الأمن السيبراني", description: "تعلم مفاهيم الأمن السيبراني من الصفر", type: "course", priority: "عالية", icon: <BookOpen className="w-4 h-4" /> },
    { id: 2, title: "أداة: Nmap - مسح الشبكات", description: "تعلم استخدام أداة Nmap لمسح الشبكات", type: "tool", priority: "متوسطة", icon: <Wrench className="w-4 h-4" /> },
    { id: 3, title: "شهادة: Security+ (الجزء الثاني)", description: "استكمل تحضيرك لشهادة Security+", type: "cert", priority: "عالية", icon: <Award className="w-4 h-4" /> },
    { id: 4, title: "تحدي: اختراق تطبيق ويب", description: "تحدي عملي في اختبار الاختراق", type: "challenge", priority: "متوسطة", icon: <Target className="w-4 h-4" /> },
    { id: 5, title: "مختبر: بايثون للأمن", description: "جرب كتابة سكريبتات بايثون أمنية", type: "lab", priority: "منخفضة", icon: <Zap className="w-4 h-4" /> },
  ]);

  const [roadmapData] = useState([
    { level: "مبتدئ", status: "completed", tasks: ["أساسيات البرمجة", "مقدمة في الشبكات", "مبادئ الأمن السيبراني"], progress: 100 },
    { level: "متوسط", status: "in-progress", tasks: ["أدوات الاختراق", "تحليل الثغرات", "أساسيات اختبار الاختراق"], progress: 65 },
    { level: "متقدم", status: "locked", tasks: ["اختبار الاختراق المتقدم", "تحليل البرمجيات الخبيثة", "الهندسة العكسية"], progress: 0 },
  ]);

  const labs = [
    { id: 1, title: "مختبر بايثون", description: "جرب كود Python مباشرة في المتصفح", icon: "🐍", level: "مبتدئ", color: "from-green-500/20 to-green-600/20" },
    { id: 2, title: "محاكي الشبكات", description: "تعلم أساسيات الشبكات والأمان", icon: "🌐", level: "متوسط", color: "from-blue-500/20 to-blue-600/20" },
    { id: 3, title: "تحليل الثغرات", description: "اكتشف الثغرات الأمنية في تطبيقات وهمية", icon: "🔍", level: "متقدم", color: "from-red-500/20 to-red-600/20" },
    { id: 4, title: "تشفير وفك تشفير", description: "جرب خوارزميات التشفير المختلفة", icon: "🔐", level: "مبتدئ", color: "from-purple-500/20 to-purple-600/20" },
  ];

  useEffect(() => {
    if (user) {
      loadProfile();
      loadStats();
      loadAchievements();
      loadBadges();
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadProfile = () => {
    if (!user) return;
    
    try {
      const savedProfile = localStorage.getItem(`user_profile_${user.id}`);
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        setProfileData(parsed);
        setTempData(parsed);
      } else {
        const defaultProfile = {
          displayName: user.displayName || user.username,
          username: user.username,
          bio: "مرحباً! أنا جديد في SaTool 🚀",
          location: "",
          avatar: "",
          email: user.email || "",
          joinedDate: new Date().toISOString().split('T')[0],
          website: "",
          github: "",
          twitter: ""
        };
        setProfileData(defaultProfile);
        setTempData(defaultProfile);
        localStorage.setItem(`user_profile_${user.id}`, JSON.stringify(defaultProfile));
      }
    } catch (error) {
      console.error("Error loading profile:", error);
    }
  };

  const loadStats = () => {
    if (!user) return;
    
    try {
      const userId = user.id;
      const points = parseInt(localStorage.getItem(`user_points_${userId}`) || "0");
      const completedChallenges = JSON.parse(localStorage.getItem(`completed_challenges_${userId}`) || "[]");
      const completedCourses = JSON.parse(localStorage.getItem(`completed_courses_${userId}`) || "[]");
      const usedTools = JSON.parse(localStorage.getItem(`used_tools_${userId}`) || "[]");
      const streak = parseInt(localStorage.getItem(`streak_${userId}`) || "0");

      const level = Math.floor(points / 100) + 1;
      let rank = "مبتدئ";
      if (points >= 10000) rank = "أسطوري";
      else if (points >= 5000) rank = "خبير";
      else if (points >= 2000) rank = "متقدم";
      else if (points >= 500) rank = "متوسط";

      let badges = 0;
      if (completedCourses.length > 0) badges++;
      if (usedTools.length >= 5) badges++;
      if (completedChallenges.length >= 3) badges++;
      if (points >= 500) badges++;
      if (points >= 1000) badges++;
      if (streak >= 30) badges++;

      setStats({
        points,
        level,
        badges,
        coursesCompleted: completedCourses.length,
        toolsUsed: usedTools.length,
        streak,
        challengesCompleted: completedChallenges.length,
        rank
      });
    } catch (error) {
      console.error("Error loading stats:", error);
    }
  };

  const loadAchievements = () => {
    // تحميل الإنجازات من localStorage
    try {
      const saved = localStorage.getItem(`achievements_${user?.id}`);
      if (saved) {
        setRecentAchievements(JSON.parse(saved));
      }
    } catch (error) {
      console.error("Error loading achievements:", error);
    }
  };

  const loadBadges = () => {
    try {
      const saved = localStorage.getItem(`badges_${user?.id}`);
      if (saved) {
        setAllBadges(JSON.parse(saved));
      }
    } catch (error) {
      console.error("Error loading badges:", error);
    }
  };

  const handleEdit = () => {
    setTempData(profileData);
    setIsEditing(true);
  };

  const handleSave = () => {
    if (!user) return;
    
    if (tempData.username !== profileData.username) {
      const users = JSON.parse(localStorage.getItem('app_users') || '[]');
      const exists = users.some((u: any) => 
        u.username.toLowerCase() === tempData.username.toLowerCase() && 
        u.id !== user.id
      );
      if (exists) {
        alert('❌ اسم المستخدم مستخدم بالفعل');
        return;
      }
    }

    setProfileData(tempData);
    localStorage.setItem(`user_profile_${user.id}`, JSON.stringify(tempData));
    setIsEditing(false);

    const users = JSON.parse(localStorage.getItem('app_users') || '[]');
    const userIndex = users.findIndex((u: any) => u.id === user.id);
    if (userIndex !== -1) {
      users[userIndex].username = tempData.username;
      users[userIndex].displayName = tempData.displayName;
      users[userIndex].email = tempData.email;
      localStorage.setItem('app_users', JSON.stringify(users));
    }

    alert('✅ تم تحديث الملف الشخصي بنجاح!');
    loadStats();
  };

  const handleCancel = () => {
    setTempData(profileData);
    setIsEditing(false);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempData({ ...tempData, avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="text-center py-12">
          <p className="text-muted-foreground">يرجى تسجيل الدخول أولاً</p>
          <Link href="/login" className="text-primary hover:underline">تسجيل الدخول</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* رأس الصفحة */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <LayoutDashboard className="w-8 h-8 text-primary" />
            Dashboard
          </h1>
          <p className="text-muted-foreground">
            مرحباً {profileData.displayName}! 👋 إليك ملخص تقدمك وإنجازاتك
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setLocation('/profile')}
            className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
          >
            <UserCircle className="w-4 h-4" />
            الملف الشخصي
          </button>
          <button
            onClick={logout}
            className="px-4 py-2 bg-red-500/20 text-red-400 rounded-xl text-sm hover:bg-red-500/30 transition flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            تسجيل الخروج
          </button>
        </div>
      </div>

      {/* الملف الشخصي المصغر */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-8">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          {/* الصورة */}
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center text-3xl overflow-hidden border-2 border-primary/30">
              {profileData.avatar ? (
                <img src={profileData.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl">{profileData.displayName?.[0]?.toUpperCase() || "👤"}</span>
              )}
            </div>
            {isEditing && (
              <button
                onClick={() => document.getElementById('avatarInput')?.click()}
                className="absolute bottom-0 right-0 p-1.5 bg-primary rounded-full hover:bg-primary/90 transition"
              >
                <Camera className="w-3 h-3" />
                <input
                  id="avatarInput"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </button>
            )}
          </div>

          {/* المعلومات */}
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-muted-foreground">الاسم المعروض</label>
                    <input
                      type="text"
                      value={tempData.displayName}
                      onChange={(e) => setTempData({ ...tempData, displayName: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">اسم المستخدم</label>
                    <input
                      type="text"
                      value={tempData.username}
                      onChange={(e) => setTempData({ ...tempData, username: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">البريد الإلكتروني</label>
                    <input
                      type="email"
                      value={tempData.email}
                      onChange={(e) => setTempData({ ...tempData, email: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">الموقع</label>
                    <input
                      type="text"
                      value={tempData.location}
                      onChange={(e) => setTempData({ ...tempData, location: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                      placeholder="مدينتك، دولتك..."
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">نبذة عنك</label>
                  <textarea
                    value={tempData.bio}
                    onChange={(e) => setTempData({ ...tempData, bio: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary resize-none"
                    placeholder="اكتب نبذة عنك..."
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-muted-foreground">الموقع الإلكتروني</label>
                    <input
                      type="text"
                      value={tempData.website}
                      onChange={(e) => setTempData({ ...tempData, website: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                      placeholder="https://example.com"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">GitHub</label>
                    <input
                      type="text"
                      value={tempData.github}
                      onChange={(e) => setTempData({ ...tempData, github: e.target.value })}
                      className="w-full px-3 py-1.5 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
                      placeholder="username"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    حفظ التغييرات
                  </button>
                  <button
                    onClick={handleCancel}
                    className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-lg text-sm hover:bg-secondary/30 transition flex items-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-xl font-bold">{profileData.displayName}</h2>
                  <span className="text-sm text-muted-foreground">@{profileData.username}</span>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    stats.rank === "أسطوري" ? "bg-purple-500/20 text-purple-400" :
                    stats.rank === "خبير" ? "bg-amber-500/20 text-amber-400" :
                    stats.rank === "متقدم" ? "bg-blue-500/20 text-blue-400" :
                    stats.rank === "متوسط" ? "bg-green-500/20 text-green-400" :
                    "bg-gray-500/20 text-gray-400"
                  }`}>
                    {stats.rank}
                  </span>
                  <button
                    onClick={handleEdit}
                    className="text-muted-foreground hover:text-white transition p-1 hover:bg-secondary/20 rounded"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
                {profileData.bio && (
                  <p className="text-sm text-muted-foreground mt-1">{profileData.bio}</p>
                )}
                <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                  {profileData.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {profileData.location}
                    </span>
                  )}
                  {profileData.website && (
                    <a href={profileData.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                      <Globe className="w-3 h-3" />
                      موقعي
                    </a>
                  )}
                  {profileData.github && (
                    <a href={`https://github.com/${profileData.github}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.205 11.387.6.113.82-.26.82-.58 0-.287-.01-1.05-.015-2.06-3.338.726-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.838 1.237 1.838 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.468-2.38 1.235-3.22-.123-.3-.535-1.52.117-3.16 0 0 1.008-.322 3.3 1.23.96-.267 1.98-.4 3-.405 1.02.005 2.04.138 3 .405 2.29-1.552 3.297-1.23 3.297-1.23.653 1.64.24 2.86.118 3.16.768.84 1.233 1.91 1.233 3.22 0 4.61-2.804 5.62-5.476 5.92.43.37.824 1.102.824 2.22 0 1.602-.015 2.894-.015 3.287 0 .322.216.698.825.58 4.766-1.588 8.2-6.086 8.2-11.386 0-6.627-5.373-12-12-12z"/></svg>
                      {profileData.github}
                    </a>
                  )}
                  <span className="flex items-center gap-1">
                    <CalendarIcon className="w-3 h-3" />
                    انضم في {profileData.joinedDate}
                  </span>
                  <span className="flex items-center gap-1">
                    <BadgeCheck className="w-3 h-3 text-amber-400" />
                    {stats.badges} شارة
                  </span>
                </div>
              </>
            )}
          </div>

          {/* رتبة + مستوى */}
          <div className="flex flex-col items-center gap-1 bg-secondary/10 px-6 py-3 rounded-xl flex-shrink-0">
            <span className="text-2xl font-bold text-amber-400">Lv.{stats.level}</span>
            <span className="text-xs text-muted-foreground">المستوى</span>
            <div className="w-32 h-1.5 bg-secondary/30 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"
                style={{ width: `${(stats.points % 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-muted-foreground">{stats.points} نقطة</span>
          </div>
        </div>
      </div>

      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4 mb-8">
        <StatCard icon={<Star className="w-5 h-5 text-yellow-500" />} label="النقاط" value={stats.points} color="yellow" />
        <StatCard icon={<TrendingUp className="w-5 h-5 text-green-500" />} label="المستوى" value={stats.level} color="green" />
        <StatCard icon={<BadgeCheck className="w-5 h-5 text-purple-500" />} label="الشارات" value={stats.badges} color="purple" />
        <StatCard icon={<CheckCircle className="w-5 h-5 text-blue-500" />} label="دورات مكتملة" value={stats.coursesCompleted} color="blue" />
        <StatCard icon={<Wrench className="w-5 h-5 text-orange-500" />} label="أدوات مستخدمة" value={stats.toolsUsed} color="orange" />
        <StatCard icon={<Flame className="w-5 h-5 text-red-500" />} label="أيام متتالية" value={stats.streak} color="red" />
        <StatCard icon={<Target className="w-5 h-5 text-cyan-500" />} label="تحديات مكتملة" value={stats.challengesCompleted} color="cyan" />
      </div>

      {/* المحتوى الرئيسي */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* العمود الأيسر (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Roadmap */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Rocket className="w-5 h-5 text-primary" />
                خريطة الطريق (Roadmap)
              </h2>
              <Link href="/roadmap" className="text-sm text-primary hover:underline flex items-center gap-1">
                عرض الكل <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
            <div className="space-y-3">
              {roadmapData.map((item, index) => (
                <RoadmapItem 
                  key={index}
                  level={item.level}
                  status={item.status as "completed" | "in-progress" | "locked"}
                  tasks={item.tasks}
                  progress={item.progress}
                />
              ))}
            </div>
          </div>

          {/* المختبرات التعليمية */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                مختبرات تعليمية
              </h2>
              <Link href="/labs" className="text-sm text-primary hover:underline flex items-center gap-1">
                ابدأ التجربة <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {labs.map((lab) => (
                <LabCard key={lab.id} {...lab} />
              ))}
            </div>
          </div>
        </div>

        {/* العمود الأيمن (1/3) */}
        <div className="space-y-6">
          {/* توصيات أسبوعية */}
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-bold">توصيات هذا الأسبوع</h2>
              <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full">جديد</span>
            </div>
            <div className="space-y-3">
              {weeklyRecommendations.map((rec) => (
                <div key={rec.id} className="p-3 bg-secondary/20 rounded-lg hover:bg-secondary/30 transition cursor-pointer">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">{rec.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{rec.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{rec.description}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          rec.priority === "عالية" 
                            ? "bg-red-500/20 text-red-400" 
                            : rec.priority === "متوسطة"
                            ? "bg-yellow-500/20 text-yellow-400"
                            : "bg-green-500/20 text-green-400"
                        }`}>
                          {rec.priority}
                        </span>
                        <span className="text-xs text-muted-foreground">{rec.type}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* الإنجازات الحديثة */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-primary" />
              أحدث الإنجازات
            </h2>
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {recentAchievements.map((ach) => (
                <div key={ach.id} className="flex items-center gap-3 p-2 bg-secondary/10 rounded-lg hover:bg-secondary/20 transition">
                  {ach.icon}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{ach.title}</p>
                    <p className="text-xs text-muted-foreground">{ach.description}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{ach.date}</span>
                </div>
              ))}
            </div>
          </div>

          {/* الشارات */}
          <div className="bg-card border border-border rounded-xl p-6">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
              <Medal className="w-5 h-5 text-primary" />
              شاراتي
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {allBadges.slice(0, 8).map((badge) => (
                <div 
                  key={badge.id} 
                  className={`p-2 rounded-lg text-center transition ${
                    badge.earned 
                      ? "bg-primary/20 border border-primary/30" 
                      : "bg-secondary/20 border border-border opacity-50"
                  }`}
                  title={badge.description}
                >
                  <div className="text-2xl">{badge.icon}</div>
                  <p className="text-[10px] mt-1 truncate">{badge.name}</p>
                </div>
              ))}
            </div>
            <Link href="/badges" className="text-xs text-primary hover:underline block text-center mt-3">
              عرض جميع الشارات →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ======== مكونات مساعدة ========

function StatCard({ icon, label, value, color }: any) {
  const colors: Record<string, string> = {
    yellow: "from-yellow-500/20 to-yellow-600/20 border-yellow-500/20",
    green: "from-green-500/20 to-green-600/20 border-green-500/20",
    purple: "from-purple-500/20 to-purple-600/20 border-purple-500/20",
    blue: "from-blue-500/20 to-blue-600/20 border-blue-500/20",
    orange: "from-orange-500/20 to-orange-600/20 border-orange-500/20",
    red: "from-red-500/20 to-red-600/20 border-red-500/20",
    cyan: "from-cyan-500/20 to-cyan-600/20 border-cyan-500/20",
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color] || colors.blue} border rounded-xl p-3 text-center`}>
      <div className="flex justify-center mb-1">{icon}</div>
      <p className="text-xl font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

function RoadmapItem({ level, status, tasks, progress }: any) {
  const statusConfig = {
    completed: { color: "text-green-500 border-green-500/30 bg-green-500/10", icon: <CheckCircle className="w-4 h-4" />, label: "✅ مكتمل" },
    "in-progress": { color: "text-yellow-500 border-yellow-500/30 bg-yellow-500/10", icon: <Clock className="w-4 h-4" />, label: "⏳ جاري" },
    locked: { color: "text-gray-500 border-gray-500/30 bg-gray-500/10", icon: <Lock className="w-4 h-4" />, label: "🔒 مغلق" },
  };

  const config = statusConfig[status];

  return (
    <div className={`p-3 border rounded-lg ${config.color}`}>
      <div className="flex items-center gap-2 mb-2">
        {config.icon}
        <span className="font-bold">{level}</span>
        <span className="text-xs opacity-60">{config.label}</span>
        {status === "in-progress" && (
          <span className="text-xs mr-auto">{progress}%</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {tasks.map((task: string, i: number) => (
          <span key={i} className="text-xs px-2 py-1 bg-background/50 rounded-full">{task}</span>
        ))}
      </div>
      {status === "in-progress" && (
        <div className="w-full bg-background/30 rounded-full h-1.5 mt-2">
          <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: `${progress}%` }}></div>
        </div>
      )}
    </div>
  );
}

function LabCard({ title, description, icon, level, color }: any) {
  const levelColors = {
    مبتدئ: "bg-green-500/20 text-green-400",
    متوسط: "bg-yellow-500/20 text-yellow-400",
    متقدم: "bg-red-500/20 text-red-400",
  };

  return (
    <div className={`p-4 bg-gradient-to-br ${color} rounded-lg hover:scale-[1.02] transition cursor-pointer border border-border`}>
      <div className="flex items-start gap-3">
        <span className="text-2xl">{icon}</span>
        <div>
          <h3 className="font-medium text-sm">{title}</h3>
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full mt-2 inline-block ${levelColors[level as keyof typeof levelColors]}`}>
            {level}
          </span>
        </div>
      </div>
    </div>
  );
}