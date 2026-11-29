import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Search, Terminal, Activity, Globe, Shield, Zap, Users, Eye, ChevronLeft, Lock, Coins, TrendingUp, ShoppingCart, Copy, Download, CheckCircle, Calendar, Clock, AlertTriangle, Trophy, Star, Flame, Target, Rocket, Gamepad2, MessageSquare, ChevronRight, Sparkles, Gift, Award, BarChart3, Upload, FileCode, Send, Crown, X, FileText, User, Calendar as CalendarIcon, ChevronDown, Check, Plus, Minus, Wrench } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
const getIcon = (name: string) => {
  const icons: Record<string, React.ElementType> = {
    Terminal, Activity, Globe, Shield, Zap, Search, Lock, TrendingUp, Users, ShoppingCart, Copy, Download, FileText, User, CalendarIcon, ChevronDown, Check, Plus, Minus, Wrench
  };
  const Icon = icons[name] || Globe;
  return <Icon className="w-5 h-5" />;
};

// جلب جميع الأدوات الأساسية
const safeParse = (key: string, fallback: any) => {
  try {
    const v = readJSON<any>(key, null);
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

const getAllTools = () => {
  const defaultTools = [
    { id: 1, name: "بحث IP", description: "اعرف معلومات أي عنوان IP", icon: "Globe", categoryName: "شبكات", isPremium: false, slug: "ip-lookup", pointsCost: 0, code: `import requests\n\ndef get_ip_info(ip):\n    try:\n        response = requests.get(f'http://ip-api.com/json/{ip}')\n        data = response.json()\n        return {\n            "IP": ip,\n            "الدولة": data.get('country'),\n            "المدينة": data.get('city'),\n            "مزود الخدمة": data.get('isp')\n        }\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    ip = input("أدخل IP: ")\n    print(get_ip_info(ip))` },
    { id: 2, name: "فحص DNS", description: "استعلم عن سجلات DNS", icon: "Activity", categoryName: "شبكات", isPremium: false, slug: "dns-lookup", pointsCost: 0, code: `import dns.resolver\n\ndef dns_lookup(domain, record_type='A'):\n    try:\n        answers = dns.resolver.resolve(domain, record_type)\n        return [str(rdata) for rdata in answers]\n    except:\n        return ["لم يتم العثور على سجلات"]\n\nif __name__ == "__main__":\n    domain = input("أدخل اسم النطاق: ")\n    record_type = input("نوع السجل (A, MX, TXT): ") or 'A'\n    print(dns_lookup(domain, record_type))` },
    { id: 3, name: "اختبار Ping", description: "اختبر سرعة الاستجابة", icon: "Zap", categoryName: "شبكات", isPremium: false, slug: "ping", pointsCost: 0, code: `import subprocess\nimport platform\n\ndef ping_host(host):\n    param = '-n' if platform.system().lower() == 'windows' else '-c'\n    command = ['ping', param, '4', host]\n    result = subprocess.run(command, capture_output=True, text=True)\n    return result.stdout\n\nif __name__ == "__main__":\n    host = input("أدخل العنوان: ")\n    print(ping_host(host))` },
    { id: 4, name: "HTTP Headers", description: "اعرض ترويسات HTTP", icon: "Globe", categoryName: "تطوير", isPremium: false, slug: "http-headers", pointsCost: 0, code: `import requests\n\ndef get_headers(url):\n    try:\n        response = requests.get(url, timeout=10)\n        return dict(response.headers)\n    except:\n        return {"error": "حدث خطأ"}\n\nif __name__ == "__main__":\n    url = input("أدخل الرابط: ")\n    print(get_headers(url))` },
    { id: 5, name: "مولد كلمة مرور", description: "أنشئ كلمات مرور قوية", icon: "Lock", categoryName: "أمان", isPremium: false, slug: "password-gen", pointsCost: 0, code: `import random\nimport string\n\ndef generate_password(length=16):\n    chars = string.ascii_letters + string.digits + "!@#$%^&*"\n    return ''.join(random.choice(chars) for _ in range(length))\n\nif __name__ == "__main__":\n    try:\n        length = int(input("أدخل طول كلمة المرور: ") or 16)\n        print(f"كلمة المرور: {generate_password(length)}")\n    except:\n        print(f"كلمة المرور: {generate_password()}")` },
    { id: 6, name: "محرر JSON", description: "تحقق من صحة JSON ونسّقه", icon: "Terminal", categoryName: "تطوير", isPremium: false, slug: "json-editor", pointsCost: 0, code: `import json\n\ndef format_json(json_string):\n    try:\n        parsed = json.loads(json_string)\n        return json.dumps(parsed, indent=2, ensure_ascii=False)\n    except json.JSONDecodeError as e:\n        return f"خطأ: {e}"\n\nif __name__ == "__main__":\n    print("أدخل JSON:")\n    lines = []\n    while True:\n        line = input()\n        if line:\n            lines.append(line)\n        else:\n            break\n    json_text = '\\n'.join(lines)\n    print(format_json(json_text))` },
  ];
  
  const adminTools = (() => {
    const uploaded = safeParse("satool_uploaded_tools", []);
    if (Array.isArray(uploaded)) {
      return uploaded.filter((t: any) => t.isActive === true).map((t: any) => ({
        id: t.id,
        name: t.name,
        description: t.description || "أداة مرفوعة",
        icon: "Terminal",
        categoryName: t.categoryName || "أدوات مرفوعة",
        isPremium: t.isPremium === true,
        slug: `admin_${t.id}`,
        pointsCost: t.pointsCost || 5,
        code: t.code || "# كود الأداة المرفوعة",
      }));
    }
    return [];
  })();
  
  return [...defaultTools, ...adminTools];
};

// دالة لزيادة عدد المشتريات
const incrementToolPurchases = (toolId: number) => {
  const current = localStorage.getItem(`tool_purchases_${toolId}`);
  const newCount = (current ? parseInt(current) : 0) + 1;
  localStorage.setItem(`tool_purchases_${toolId}`, newCount.toString());
  
  const tools = safeParse("satool_uploaded_tools", []);
  if (Array.isArray(tools)) {
    const index = tools.findIndex((t: any) => t.id === toolId);
    if (index !== -1) {
      tools[index].purchases = (tools[index].purchases || 0) + 1;
      localStorage.setItem("satool_uploaded_tools", JSON.stringify(tools));
    }
  }
};

// إحصائيات تلقائية
const getRealStats = () => {
  const usersRaw = safeParse("app_users", []);
  const users = Array.isArray(usersRaw) ? usersRaw : [];
  const totalMembers = users.length;
  const allTools = getAllTools();
  const totalTools = allTools.length;
  
  let totalVisitors = localStorage.getItem("satool_total_visitors");
  if (!totalVisitors) totalVisitors = "0";
  
  let activeUsers = localStorage.getItem("satool_active_users");
  if (!activeUsers) activeUsers = "0";
  
  return { totalVisitors: parseInt(totalVisitors), activeUsers: parseInt(activeUsers), totalMembers, totalTools };
};

// ====== حدث الأسبوع ======
interface WeeklyEvent {
  id: string;
  title: string;
  description: string;
  challenge: string;
  startDate: Date;
  endDate: Date;
  reward: {
    points: number;
    badge: string;
  };
  participants: number;
  submissions: {
    userId: number;
    username: string;
    displayName: string;
    code: string;
    file?: {
      name: string;
      size: number;
      type: string;
      data: string;
    };
    submittedAt: Date;
    status: "pending" | "approved" | "rejected";
    score?: number;
    participationPoints: number;
    submissionPoints: number;
    totalPoints: number;
  }[];
  status: "upcoming" | "active" | "ended";
  currentStep: number;
  steps: {
    title: string;
    description: string;
    conditions: string[];
  }[];
}

export default function Home() {
  const { user, removePoints, addPoints } = useAuth();
  const { language, t } = useLanguage();
  const [search, setSearch] = useState("");
  const [allTools, setAllTools] = useState<any[]>([]);
  const [latestTools, setLatestTools] = useState<any[]>([]);
  const [topTools, setTopTools] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalVisitors: 0, activeUsers: 0, totalMembers: 0, totalTools: 0 });
  const [selectedTool, setSelectedTool] = useState<any>(null);
  const [purchasedTools, setPurchasedTools] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  
  // ====== حدث الأسبوع ======
  const [weeklyEvent, setWeeklyEvent] = useState<WeeklyEvent | null>(null);
  const [timeRemaining, setTimeRemaining] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isEventNear, setIsEventNear] = useState(false);
  const [showSubmission, setShowSubmission] = useState(false);
  const [submissionCode, setSubmissionCode] = useState("");
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [hasParticipated, setHasParticipated] = useState(false);

  // تحميل حالة المشاركة
  useEffect(() => {
    if (user && weeklyEvent) {
      const submissions = safeParse('event_submissions', []);
      const userSubmission = (Array.isArray(submissions) ? submissions : []).find((s: any) => s.userId === user.id && s.eventId === weeklyEvent.id);
      if (userSubmission) {
        setHasParticipated(true);
      }
    }
  }, [user, weeklyEvent]);

  const loadTools = () => {
    const tools = getAllTools();
    setAllTools(tools);
    
    const sortedByDate = [...tools].sort((a, b) => b.id - a.id);
    setLatestTools(sortedByDate.slice(0, 5));
    
    const sortedByPurchases = [...tools].sort((a, b) => {
      const purchasesA = parseInt(localStorage.getItem(`tool_purchases_${a.id}`) || "0");
      const purchasesB = parseInt(localStorage.getItem(`tool_purchases_${b.id}`) || "0");
      return purchasesB - purchasesA;
    });
    setTopTools(sortedByPurchases.slice(0, 5));
  };

  const loadPurchasedTools = () => {
    if (!user) return;
    const parsed = safeParse(`satool_purchased_tools_${user.id}`, []);
    setPurchasedTools(Array.isArray(parsed) ? parsed : []);
  };

  // ====== إعداد حدث الأسبوع ======
  useEffect(() => {
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() + (5 - startDate.getDay()));
    startDate.setHours(12, 0, 0, 0);
    
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 2);
    endDate.setHours(23, 59, 59, 999);

    const steps = [
      {
        title: language === 'ar' ? "📋 الشروط والتعليمات" : "📋 Terms & Instructions",
        description: language === 'ar' 
          ? "اقرأ الشروط والتعليمات بعناية قبل البدء في التحدي" 
          : "Read the terms and instructions carefully before starting the challenge",
        conditions: [
          language === 'ar' ? "يجب أن يكون الكود أصلياً وغير منسوخ" : "Code must be original and not copied",
          language === 'ar' ? "يجب أن يعمل الكود بدون أخطاء" : "Code must work without errors",
          language === 'ar' ? "يجب توثيق الكود بشكل جيد" : "Code must be well documented",
          language === 'ar' ? "سيتم تقييم الكود بناءً على الجودة والسرعة والكفاءة" : "Code will be evaluated based on quality, speed, and efficiency",
          language === 'ar' ? "المشاركة تحصل على 150 نقطة، والتسليم النهائي يحصل على 100 نقطة إضافية" : "Participation earns 150 points, final submission earns 100 bonus points"
        ]
      },
      {
        title: language === 'ar' ? "📝 أساسيات المشاركة" : "📝 Participation Basics",
        description: language === 'ar' 
          ? "تعرف على أساسيات المشاركة في التحدي" 
          : "Learn the basics of participating in the challenge",
        conditions: [
          language === 'ar' ? "قم بإنشاء حساب على المنصة" : "Create an account on the platform",
          language === 'ar' ? "اقرأ وصف التحدي بعناية" : "Read the challenge description carefully",
          language === 'ar' ? "تأكد من فهم المتطلبات" : "Make sure you understand the requirements",
          language === 'ar' ? "جهز بيئة التطوير المناسبة" : "Prepare the appropriate development environment",
          language === 'ar' ? "اطلب المساعدة إذا واجهت صعوبة" : "Ask for help if you face difficulties"
        ]
      },
      {
        title: language === 'ar' ? "📤 تقديم المشاركة" : "📤 Submit Entry",
        description: language === 'ar' 
          ? "قدم الكود الخاص بك أو ارفع الملف" 
          : "Submit your code or upload the file",
        conditions: [
          language === 'ar' ? "اكتب الكود في المحرر أو ارفق ملف" : "Write code in the editor or upload a file",
          language === 'ar' ? "تأكد من أن الكود يعمل بشكل صحيح" : "Make sure the code works correctly",
          language === 'ar' ? "أضف تعليقات توضيحية للكود" : "Add comments to the code",
          language === 'ar' ? "سيتم تقييم الكود تلقائياً" : "Code will be evaluated automatically"
        ]
      }
    ];

    const event: WeeklyEvent = {
      id: "week-1",
      title: language === 'ar' ? "🚀 تحدّي الأسبوع: بناء قاعدة بيانات دائمة" : "🚀 Weekly Challenge: Build a Permanent Database",
      description: language === 'ar' 
        ? "ابني قاعدة بيانات دائمة للموقع باستخدام SQLite أو JSON، واربطها بواجهة أمامية بسيطة" 
        : "Build a permanent database for the site using SQLite or JSON, and link it to a simple frontend",
      challenge: language === 'ar' 
        ? "بناء قاعدة بيانات دائمة للموقع" 
        : "Build a permanent database for the site",
      startDate: startDate,
      endDate: endDate,
      reward: {
        points: 500,
        badge: "🗄️ باني قواعد البيانات"
      },
      participants: 47,
      submissions: [],
      status: "active",
      currentStep: 0,
      steps: steps
    };

    setWeeklyEvent(event);
    const stopTimer = calculateTimeRemaining(event.endDate);
    
    const parsed = safeParse('event_submissions', []);
    if (Array.isArray(parsed)) {
      const eventSubmissions = parsed.filter((s: any) => s.eventId === event.id);
      if (eventSubmissions.length > 0) {
        event.submissions = eventSubmissions;
        setWeeklyEvent(event);
      }
    }
    return stopTimer;
  }, [language]);

  // ====== حساب الوقت المتبقي ======
  const calculateTimeRemaining = (endDate: Date) => {
    const interval = setInterval(() => {
      const now = new Date();
      const diff = endDate.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeRemaining({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        setIsEventNear(false);
        clearInterval(interval);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeRemaining({ days, hours, minutes, seconds });
      
      if (days <= 3 && days >= 0) {
        setIsEventNear(true);
      } else {
        setIsEventNear(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  };

  // ====== تقديم المشاركة ======
  const handleSubmit = () => {
    if (!user) {
      alert(language === 'ar' ? 'يرجى تسجيل الدخول أولاً' : 'Please login first');
      return;
    }

    if (!submissionCode.trim() && !submissionFile) {
      alert(language === 'ar' ? 'يرجى إدخال الكود أو رفع ملف' : 'Please enter code or upload a file');
      return;
    }

    setSubmitting(true);

    const hasCode = submissionCode.trim().length > 0;
    const hasFile = submissionFile !== null;
    
    const participationPoints = 150;
    const submissionPoints = (hasCode || hasFile) ? 100 : 0;
    const totalPoints = participationPoints + submissionPoints;

    const newSubmission = {
      eventId: weeklyEvent?.id,
      userId: user.id,
      username: user.username,
      displayName: user.displayName || user.username,
      code: submissionCode,
      file: submissionFile ? {
        name: submissionFile.name,
        size: submissionFile.size,
        type: submissionFile.type,
        data: ""
      } : undefined,
      submittedAt: new Date(),
      status: "pending" as const,
      participationPoints: participationPoints,
      submissionPoints: submissionPoints,
      totalPoints: totalPoints
    };

    const prev = safeParse('event_submissions', []);
    const submissions = Array.isArray(prev) ? prev : [];
    submissions.push(newSubmission);
    localStorage.setItem('event_submissions', JSON.stringify(submissions));

    setSubmitting(false);
    setShowSubmission(false);
    setSubmissionCode("");
    setSubmissionFile(null);
    setHasParticipated(true);
    
    alert(language === 'ar' 
      ? `✅ تم تقديم مشاركتك بنجاح! حصلت على ${totalPoints} نقطة (150 للمشاركة + ${submissionPoints} للتسليم)` 
      : `✅ Submission successful! You earned ${totalPoints} points (150 for participation + ${submissionPoints} for submission)`
    );
  };

  // ====== التنقل بين الخطوات ======
  const nextStep = () => {
    if (weeklyEvent && currentStep < weeklyEvent.steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  useEffect(() => {
    let deviceId = localStorage.getItem("satool_device_id");
    if (!deviceId) {
      deviceId = Math.random().toString(36).substring(2) + Date.now().toString();
      localStorage.setItem("satool_device_id", deviceId);
      let visitors = parseInt(localStorage.getItem("satool_total_visitors") || "0");
      visitors++;
      localStorage.setItem("satool_total_visitors", visitors.toString());
    }
    
    const now = Date.now();
    let activeCount = 0;
    const usersRaw = safeParse("app_users", []);
    (Array.isArray(usersRaw) ? usersRaw : []).forEach((user: any) => {
      const lastSeen = localStorage.getItem(`satool_last_seen_${user.id}`);
      if (lastSeen && (now - parseInt(lastSeen)) < 300000) activeCount++;
    });
    const currentUser = user;
    if (currentUser) {
      localStorage.setItem(`satool_last_seen_${currentUser.id}`, now.toString());
      activeCount = Math.max(activeCount, 1);
    }
    localStorage.setItem("satool_active_users", activeCount.toString());
    
    loadTools();
    loadPurchasedTools();
    setStats(getRealStats());
    
    const interval = setInterval(() => {
      setStats(getRealStats());
    }, 5000);
    
    const onToolsUpdated = () => {
      loadTools();
      loadPurchasedTools();
      setStats(getRealStats());
    };
    window.addEventListener("toolsUpdated", onToolsUpdated);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("toolsUpdated", onToolsUpdated);
    };
  }, [user]);

  const purchaseTool = async (tool: any) => {
    if (!user) {
      alert("يجب تسجيل الدخول أولاً");
      return;
    }
    
    if (purchasing) return;
    if (purchasedTools.includes(tool.id)) {
      setSelectedTool(tool);
      return;
    }
    
    const userPoints = parseInt(localStorage.getItem(`user_points_${user.id}`) || user.points?.toString() || "0");
    if (tool.pointsCost > 0 && userPoints < tool.pointsCost) {
      alert(`⚠️ رصيدك غير كافٍ. تحتاج ${tool.pointsCost} نقطة`);
      return;
    }
    
    setPurchasing(true);
    
    if (tool.pointsCost > 0 && removePoints) {
      const charged = await removePoints(tool.pointsCost);
      if (!charged) {
        setPurchasing(false);
        alert("⚠️ تعذر خصم النقاط. تحقق من رصيدك وحاول مرة أخرى");
        return;
      }
    }
    
    const newPurchased = [...purchasedTools, tool.id];
    setPurchasedTools(newPurchased);
    localStorage.setItem(`satool_purchased_tools_${user.id}`, JSON.stringify(newPurchased));
    
    incrementToolPurchases(tool.id);
    window.dispatchEvent(new Event("toolsUpdated"));
    
    setPurchasing(false);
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

  const downloadCode = () => {
    if (selectedTool) {
      const blob = new Blob([selectedTool.code], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selectedTool.name.replace(/\s+/g, "_")}.py`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const filteredTools = allTools.filter(tool => 
    tool.name.toLowerCase().includes(search.toLowerCase()) ||
    tool.description.toLowerCase().includes(search.toLowerCase())
  );

  // ====== ترجمات ======
  const tHome = {
    heroTitle: language === 'ar' ? 'أدوات احترافية' : 'Professional Tools',
    heroDesc: language === 'ar' 
      ? 'مجموعة متكاملة من الأدوات التقنية للمطورين، مديري الأنظمة، ومحترفي الأمن السيبراني في مكان واحد.'
      : 'A comprehensive suite of technical tools for developers, system administrators, and cybersecurity professionals in one place.',
    searchPlaceholder: language === 'ar' ? 'ابحث عن أداة...' : 'Search for a tool...',
    visitors: language === 'ar' ? 'الزوار الفريدون' : 'Unique Visitors',
    activeNow: language === 'ar' ? 'النشطون الآن' : 'Active Now',
    members: language === 'ar' ? 'المشتركون' : 'Members',
    toolsAvailable: language === 'ar' ? 'الأدوات المتاحة' : 'Tools Available',
    latestTools: language === 'ar' ? '🆕 أحدث الأدوات' : '🆕 Latest Tools',
    latestToolsDesc: language === 'ar' ? 'آخر 5 أدوات تمت إضافتها' : 'Last 5 tools added',
    viewAll: language === 'ar' ? 'عرض الكل' : 'View All',
    bestSellers: language === 'ar' ? '🏆 أفضل المنتجات' : '🏆 Best Sellers',
    bestSellersDesc: language === 'ar' ? 'أكثر 5 أدوات مبيعاً (حسب عدد المشتريات الحقيقية) - يتم التحديث فوراً عند الشراء' : 'Top 5 best-selling tools (based on actual purchases) - updates instantly',
    userFavorites: language === 'ar' ? '⭐ أفضل 5 أدوات للمستخدمين' : '⭐ Top 5 User Favorites',
    userFavoritesDesc: language === 'ar' ? 'الأدوات الأكثر تفضيلاً وتقييماً من قبل المستخدمين' : 'Most preferred and highly rated tools by users',
    startFree: language === 'ar' ? 'ابدأ مجاناً اليوم' : 'Start Free Today',
    startFreeDesc: language === 'ar' ? 'سجّل حسابك، أكمل المهام اليومية، واكسب نقاط لاستخدام الأدوات المميزة' : 'Sign up, complete daily tasks, and earn points to use premium tools',
    startTasks: language === 'ar' ? '📋 ابدأ المهام' : '📋 Start Tasks',
    createAccount: language === 'ar' ? '✨ إنشاء حساب مجاني' : '✨ Create Free Account',
    browseTasks: language === 'ar' ? '📋 تصفح المهام' : '📋 Browse Tasks',
    freeToolsNote: language === 'ar' ? 'الأدوات العادية مجانية تماماً. الأدوات المميزة 🔒 تحتاج نقاط لكل استخدام.' : 'Regular tools are completely free. Premium tools 🔒 require points per use.',
    
    // حدث الأسبوع
    eventTitle: language === 'ar' ? '🎯 حدث الأسبوع' : '🎯 Weekly Event',
    eventJoin: language === 'ar' ? 'انضم للحدث' : 'Join Event',
    eventParticipate: language === 'ar' ? 'شارك الآن' : 'Participate Now',
    eventReward: language === 'ar' ? 'المكافأة' : 'Reward',
    eventPoints: language === 'ar' ? 'نقطة' : 'Points',
    eventBadge: language === 'ar' ? 'شارة' : 'Badge',
    eventParticipants: language === 'ar' ? 'مشارك' : 'Participants',
    eventTimeLeft: language === 'ar' ? 'الوقت المتبقي' : 'Time Left',
    eventDays: language === 'ar' ? 'يوم' : 'Days',
    eventHours: language === 'ar' ? 'ساعة' : 'Hours',
    eventMinutes: language === 'ar' ? 'دقيقة' : 'Minutes',
    eventSeconds: language === 'ar' ? 'ثانية' : 'Seconds',
    eventNear: language === 'ar' ? '⏰ الحدث يقترب! استعد للتحدي النهائي' : '⏰ Event is near! Get ready for the final challenge',
    eventProgress: language === 'ar' ? 'تقدمك' : 'Your Progress',
    eventComplete: language === 'ar' ? 'مكتمل' : 'Completed',
    eventRemaining: language === 'ar' ? 'متبقي' : 'Remaining',
    submitCode: language === 'ar' ? '📤 تقديم مشاركة' : '📤 Submit Entry',
    submissionTitle: language === 'ar' ? 'تقديم مشاركتك' : 'Submit Your Entry',
    submissionDesc: language === 'ar' ? 'أدخل الكود الخاص بك أو ارفع ملف' : 'Enter your code or upload a file',
    codePlaceholder: language === 'ar' ? '# اكتب الكود هنا...' : '# Write your code here...',
    uploadFile: language === 'ar' ? '📎 رفع ملف' : '📎 Upload File',
    submit: language === 'ar' ? 'إرسال المشاركة' : 'Submit Entry',
    cancel: language === 'ar' ? 'إلغاء' : 'Cancel',
    submissionSuccess: language === 'ar' ? '✅ تم تقديم مشاركتك بنجاح! حصلت على 250 نقطة' : '✅ Submission successful! You earned 250 points',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول أولاً' : 'Please login first',
    enterCodeOrFile: language === 'ar' ? 'يرجى إدخال الكود أو رفع ملف' : 'Please enter code or upload a file',
    pointsEarned: language === 'ar' ? 'نقطة مكتسبة' : 'Points Earned',
    pendingReview: language === 'ar' ? 'قيد المراجعة' : 'Pending Review',
    approved: language === 'ar' ? '✅ مقبول' : '✅ Approved',
    rejected: language === 'ar' ? '❌ مرفوض' : '❌ Rejected',
    winner: language === 'ar' ? '🏆 الفائز' : '🏆 Winner',
    submitForReview: language === 'ar' ? 'أرسل للمراجعة' : 'Submit for Review',
    codeQuality: language === 'ar' ? 'جودة الكود' : 'Code Quality',
    speed: language === 'ar' ? 'السرعة' : 'Speed',
    efficiency: language === 'ar' ? 'الكفاءة' : 'Efficiency',
    step: language === 'ar' ? 'خطوة' : 'Step',
    of: language === 'ar' ? 'من' : 'of',
    next: language === 'ar' ? 'التالي' : 'Next',
    back: language === 'ar' ? 'السابق' : 'Back',
    start: language === 'ar' ? 'ابدأ' : 'Start',
    conditions: language === 'ar' ? 'الشروط' : 'Conditions',
  };

  if (selectedTool) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <button onClick={() => setSelectedTool(null)} className="text-muted-foreground hover:text-white mb-6 inline-block">
          ← {language === 'ar' ? 'العودة للرئيسية' : 'Back to Home'}
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold text-white">{selectedTool.name}</h1>
          <p className="text-muted-foreground mt-2">{selectedTool.description}</p>
          <div className="flex gap-2 mt-3">
            <span className="text-xs bg-secondary px-2 py-0.5 rounded">{selectedTool.categoryName}</span>
            {selectedTool.pointsCost > 0 ? (
              <span className="text-xs bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded flex items-center gap-1"><Coins className="w-3 h-3" /> {selectedTool.pointsCost}</span>
            ) : (
              <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">🎁 {language === 'ar' ? 'مجاني' : 'Free'}</span>
            )}
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 my-4">
            <p className="text-sm text-green-400">✅ {language === 'ar' ? 'تم الشراء! يمكنك نسخ الكود أو تحميله.' : 'Purchased! You can copy or download the code.'}</p>
          </div>
          <div className="flex gap-3 mb-4">
            <button onClick={copyCode} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2">
              {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? (language === 'ar' ? 'تم النسخ' : 'Copied') : (language === 'ar' ? 'نسخ الكود' : 'Copy Code')}
            </button>
            <button onClick={downloadCode} className="px-4 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2">
              <Download className="w-4 h-4" /> {language === 'ar' ? 'تحميل الملف' : 'Download File'}
            </button>
          </div>
          <pre className="bg-black p-4 rounded-lg overflow-x-auto text-sm text-green-400 whitespace-pre-wrap max-h-96">
            {selectedTool.code}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/5 min-h-[420px] md:min-h-[460px]">
        <img
          src="/hero.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-y-0 left-0 h-full w-full md:w-[75%] object-cover object-left opacity-40 md:opacity-100 pointer-events-none select-none"
          style={{ WebkitMaskImage: "linear-gradient(to right, #000 55%, transparent 100%)", maskImage: "linear-gradient(to right, #000 55%, transparent 100%)" }}
        />
        <div className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-blue-600/20 blur-3xl pointer-events-none"></div>
        <div className="container mx-auto px-4 relative z-10 flex justify-center md:justify-end py-12">
          <div className="flex flex-col gap-4 text-center md:text-right items-center md:items-end w-full md:w-[46%]">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 text-violet-200 border border-violet-400/40 text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              {language === 'ar' ? 'منصة متكاملة للمتعلمين' : 'A complete platform for learners'}
            </div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tight text-white">Sa<span className="text-sky-400">Tool</span></h1>
            <h2 className="text-xl md:text-3xl font-bold text-white">{language === 'ar' ? 'منصة التعلم والأدوات التقنية الشاملة' : 'Learning and technical tools platform'}</h2>
            <p className="text-base md:text-lg text-muted-foreground leading-8 max-w-xl">
              {language === 'ar' ? 'تعلّم، طبّق، وطوّر مهاراتك في الأمن السيبراني، البرمجة، الشبكات، والتقنيات الحديثة داخل بيئة تفاعلية واحدة.' : 'Learn, practice and grow your skills in cybersecurity, programming, networking and modern tech in one interactive place.'}
            </p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-end">
              <Link href={user ? "/tools" : "/register"} className="sat-cta px-6 py-3 rounded-xl font-bold flex items-center gap-2">
                <Rocket className="w-5 h-5" />{user ? (language === 'ar' ? 'تصفح الأدوات' : 'Browse tools') : (language === 'ar' ? 'ابدأ رحلتك الآن' : 'Start now')}
              </Link>
              <Link href="/courses" className="px-6 py-3 rounded-xl font-bold border border-blue-400/40 text-white hover:bg-blue-500/10 transition flex items-center gap-2">
                {language === 'ar' ? 'استكشف المنصة' : 'Explore'}<ChevronLeft className="w-5 h-5" />
              </Link>
            </div>
            <div className="w-full max-w-xl relative mt-2">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <input type="text" className="sat-search w-full pl-4 pr-12 py-3 text-base rounded-full focus:outline-none text-white" placeholder={tHome.searchPlaceholder} value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
        </div>
      </section>

      {/* شريط المميزات */}
      <section className="container mx-auto px-4 -mt-10 relative z-10">
        <div className="bg-card/80 border border-border rounded-2xl px-4 py-3 grid grid-cols-2 md:grid-cols-5 gap-3 text-sm text-white">
          {[
            { icon: Wrench, text: language === 'ar' ? 'أدوات احترافية' : 'Pro tools', color: 'text-sky-300' },
            { icon: Target, text: language === 'ar' ? 'مختبرات عملية' : 'Hands-on labs', color: 'text-fuchsia-300' },
            { icon: Award, text: language === 'ar' ? 'شهادات معتمدة' : 'Certificates', color: 'text-amber-300' },
            { icon: Users, text: language === 'ar' ? 'مجتمع نشط' : 'Active community', color: 'text-sky-300' },
            { icon: Star, text: language === 'ar' ? 'مسارات تعلم منظمة' : 'Structured paths', color: 'text-violet-300' },
          ].map((f) => (
            <div key={f.text} className="flex items-center justify-center gap-2 py-1">
              <f.icon className={`w-5 h-5 ${f.color}`} />{f.text}
            </div>
          ))}
        </div>
      </section>

      {/* ✅ أرقام حقيقية */}
      <section className="container mx-auto px-4 -mt-8 relative z-10">
        <div className="rounded-2xl border border-blue-400/30 bg-card/80 p-5 grid grid-cols-2 md:grid-cols-4 gap-5">
          {[
            { icon: Wrench, value: stats.totalTools, label: language === 'ar' ? 'أداة متاحة' : 'Tools', color: 'text-sky-300' },
            { icon: Users, value: stats.totalMembers, label: language === 'ar' ? 'عضو مسجّل' : 'Members', color: 'text-sky-300' },
            { icon: Activity, value: stats.activeUsers, label: language === 'ar' ? 'نشط الآن' : 'Active now', color: 'text-emerald-300' },
            { icon: Eye, value: stats.totalVisitors, label: language === 'ar' ? 'زائر' : 'Visitors', color: 'text-violet-300' },
          ].map((x) => (
            <div key={x.label} className="flex items-center justify-center gap-3">
              <x.icon className={`w-9 h-9 ${x.color}`} />
              <div className="text-right">
                <div className="text-2xl font-black text-white">{x.value.toLocaleString('en-US')}</div>
                <div className="text-sm text-muted-foreground">{x.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ✅ ماذا تريد أن تفعل اليوم */}
      <section className="container mx-auto px-4">
        <h2 className="text-2xl font-bold text-white mb-5 flex items-center gap-2"><Star className="w-6 h-6 text-amber-400" />{language === 'ar' ? 'ماذا تريد أن تفعل اليوم؟' : 'What do you want to do today?'}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { href: "/courses", icon: Star, title: language === 'ar' ? 'الأكاديمية' : 'Academy', desc: language === 'ar' ? 'دورات ومحتوى تعليمي' : 'Courses & lessons', tone: "from-blue-600/25 to-blue-900/10 border-blue-400/30 text-blue-300" },
            { href: "/cert-paths", icon: Trophy, title: language === 'ar' ? 'مسارات الشهادات' : 'Certifications', desc: language === 'ar' ? 'استعد للشهادات العالمية' : 'Prepare for certs', tone: "from-violet-600/25 to-violet-900/10 border-violet-400/30 text-violet-300" },
            { href: "/tools", icon: Wrench, title: language === 'ar' ? 'الأدوات' : 'Tools', desc: language === 'ar' ? 'أدوات جاهزة للاستخدام' : 'Ready-to-use tools', tone: "from-emerald-600/25 to-emerald-900/10 border-emerald-400/30 text-emerald-300" },
            { href: "/community-tools", icon: Users, title: language === 'ar' ? 'المجتمع' : 'Community', desc: language === 'ar' ? 'تواصل وشارك المعرفة' : 'Share knowledge', tone: "from-amber-600/25 to-amber-900/10 border-amber-400/30 text-amber-300" },
            { href: "/challenges", icon: Activity, title: language === 'ar' ? 'التحديات' : 'Challenges', desc: language === 'ar' ? 'اختبر مهاراتك' : 'Test your skills', tone: "from-rose-600/25 to-rose-900/10 border-rose-400/30 text-rose-300" },
            { href: "/games", icon: Zap, title: language === 'ar' ? 'الألعاب' : 'Games', desc: language === 'ar' ? 'العب واكسب نقاطاً' : 'Play and earn', tone: "from-fuchsia-600/25 to-fuchsia-900/10 border-fuchsia-400/30 text-fuchsia-300" },
          ].map((c) => (
            <Link key={c.href} href={c.href} className={`group rounded-2xl border bg-gradient-to-br p-4 flex flex-col gap-3 hover:-translate-y-1 hover:shadow-[0_10px_30px_-12px_rgba(99,102,241,0.6)] transition ${c.tone}`}>
              <c.icon className="w-7 h-7" />
              <div>
                <div className="font-bold text-white">{c.title}</div>
                <div className="text-xs text-muted-foreground mt-1 leading-5">{c.desc}</div>
              </div>
              <ChevronLeft className="w-4 h-4 mt-auto opacity-60 group-hover:opacity-100" />
            </Link>
          ))}
        </div>
      </section>

      {/* بانر المسارات */}
      <section className="container mx-auto px-4">
        <div className="rounded-2xl border border-blue-400/30 bg-gradient-to-l from-blue-600/20 via-indigo-600/10 to-violet-600/20 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="text-center md:text-right">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              {language === 'ar' ? 'ابدأ مسارك في ' : 'Start your path in '}<span className="text-sky-400">{language === 'ar' ? 'الأمن السيبراني' : 'cybersecurity'}</span>{language === 'ar' ? ' الآن' : ' now'}
            </h2>
            <p className="text-muted-foreground mt-2">{language === 'ar' ? 'من الأساسيات حتى الاحتراف مع مسارات ومختبرات منظمة.' : 'From the basics to mastery with structured paths and labs.'}</p>
          </div>
          <Link href="/cert-paths" className="sat-cta px-6 py-3 rounded-xl font-bold flex items-center gap-2 whitespace-nowrap">
            <ChevronLeft className="w-5 h-5" />{language === 'ar' ? 'اكتشف المسارات' : 'Explore paths'}
          </Link>
        </div>
      </section>

      {/* ✅ شريط المنصات */}
      <section className="container mx-auto px-4">
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center justify-center gap-4 flex-wrap">
            {/* واتساب */}
            <a
              href="https://wa.me/584262704288"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 hover:border-green-500/40 rounded-full transition-all duration-300"
            >
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg"
                alt="WhatsApp"
                className="w-5 h-5"
              />
              <span className="text-sm text-green-400 group-hover:text-green-300 hidden sm:inline">واتساب</span>
            </a>

            {/* ديسكورد */}
            <a
              href="https://discord.gg/bRfjPtp8ST"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 hover:border-indigo-500/40 rounded-full transition-all duration-300"
            >
              <img 
                src="https://upload.wikimedia.org/wikipedia/fr/4/4f/Discord_Logo_sans_texte.svg"
                alt="Discord"
                className="w-5 h-5"
              />
              <span className="text-sm text-indigo-400 group-hover:text-indigo-300 hidden sm:inline">ديسكورد</span>
            </a>

            {/* تيك توك */}
            <a
              href="https://www.tiktok.com/@satool.1?_r=1&_t=ZS-988yuimAFVZ"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-4 py-2 bg-black/50 hover:bg-black/70 border border-white/10 hover:border-white/30 rounded-full transition-all duration-300"
            >
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/a/a9/TikTok_logo.svg"
                alt="TikTok"
                className="w-5 h-5"
              />
              <span className="text-sm text-white/70 group-hover:text-white hidden sm:inline">تيك توك</span>
            </a>

            {/* إكس (تويتر سابقاً) */}
            <a
              href="https://twitter.com/satool"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/30 rounded-full transition-all duration-300"
            >
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/5/53/X_logo_2023_original.svg"
                alt="X"
                className="w-5 h-5"
              />
              <span className="text-sm text-white/70 group-hover:text-white hidden sm:inline">إكس</span>
            </a>
          </div>
        </div>
      </section>

      {/* ====== القسم الرئيسي من تحدي الأسبوع إلى نهاية الصفحة ====== */}
      <div className="relative overflow-hidden">
        {/* ✅ خلفية متحركة */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-pink-900/20 animate-gradient-xy"></div>
        
        {/* جسيمات متحركة */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(30)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1.5 h-1.5 bg-primary/20 rounded-full animate-float"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDuration: `${3 + Math.random() * 5}s`,
                animationDelay: `${Math.random() * 5}s`,
                width: `${2 + Math.random() * 4}px`,
                height: `${2 + Math.random() * 4}px`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10">
          {/* ====== حدث الأسبوع ====== */}
          {weeklyEvent && (
            <section className="container mx-auto px-4">
              <div className={`rounded-2xl p-6 border transition-all duration-500 ${
                isEventNear 
                  ? 'bg-red-500/10 border-red-500/50 animate-pulse' 
                  : 'bg-gradient-to-r from-primary/10 to-purple-500/10 border-primary/20'
              } backdrop-blur-sm`}>
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className={`p-2 rounded-xl ${isEventNear ? 'bg-red-500/20 text-red-400' : 'bg-primary/20 text-primary'}`}>
                      {isEventNear ? <AlertTriangle className="w-6 h-6" /> : <Zap className="w-6 h-6" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-lg">{weeklyEvent.title}</h3>
                        {isEventNear && (
                          <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full animate-pulse">
                            ⚡ {language === 'ar' ? 'ينتهي قريباً!' : 'Ending Soon!'}
                          </span>
                        )}
                        {hasParticipated && (
                          <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                            ✅ {language === 'ar' ? 'شاركت' : 'Participated'}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{weeklyEvent.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    {isEventNear ? (
                      <div className="flex items-center gap-2 bg-red-500/20 rounded-xl px-4 py-2">
                        <Clock className="w-5 h-5 text-red-400 animate-pulse" />
                        <div className="flex items-center gap-1 text-sm font-mono text-red-400">
                          <span className="font-bold">{String(timeRemaining.days).padStart(2, '0')}</span>
                          <span className="text-red-500/50">:</span>
                          <span className="font-bold">{String(timeRemaining.hours).padStart(2, '0')}</span>
                          <span className="text-red-500/50">:</span>
                          <span className="font-bold">{String(timeRemaining.minutes).padStart(2, '0')}</span>
                          <span className="text-red-500/50">:</span>
                          <span className="font-bold">{String(timeRemaining.seconds).padStart(2, '0')}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 bg-secondary/20 rounded-xl px-4 py-2">
                        <Clock className="w-5 h-5 text-muted-foreground" />
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <span>{timeRemaining.days} {tHome.eventDays}</span>
                          <span className="mx-1">•</span>
                          <span>{timeRemaining.hours} {tHome.eventHours}</span>
                          <span className="mx-1">•</span>
                          <span>{timeRemaining.minutes} {tHome.eventMinutes}</span>
                        </div>
                      </div>
                    )}
                    
                    {!hasParticipated && (
                      <button 
                        onClick={() => setShowSubmission(true)}
                        className="px-4 py-2 bg-primary text-white rounded-xl text-sm hover:bg-primary/90 transition whitespace-nowrap flex items-center gap-2"
                      >
                        <Upload className="w-4 h-4" />
                        {isEventNear ? tHome.eventJoin : tHome.eventParticipate}
                      </button>
                    )}
                  </div>
                </div>

                {isEventNear && (
                  <div className="mt-3 flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-2">
                    <AlertTriangle className="w-4 h-4 text-red-400 animate-pulse" />
                    <span className="text-sm text-red-400 font-medium">
                      {tHome.eventNear}
                    </span>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                  <span className="flex items-center gap-1 text-amber-400">
                    <Trophy className="w-4 h-4" />
                    {tHome.eventReward}: {weeklyEvent.reward.points} {tHome.eventPoints} + {weeklyEvent.reward.badge}
                  </span>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Users className="w-4 h-4" />
                    {weeklyEvent.participants} {tHome.eventParticipants}
                  </span>
                  {user && !hasParticipated && (
                    <span className="flex items-center gap-1 text-green-400">
                      <CheckCircle className="w-4 h-4" />
                      {language === 'ar' ? 'يمكنك المشاركة' : 'You can participate'}
                    </span>
                  )}
                  {hasParticipated && (
                    <span className="flex items-center gap-1 text-green-400">
                      <CheckCircle className="w-4 h-4" />
                      {language === 'ar' ? 'تمت المشاركة ✅' : 'Participated ✅'}
                    </span>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ====== مودال تقديم المشاركة ====== */}
          {showSubmission && weeklyEvent && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
              <div className="bg-card border border-border rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Upload className="w-6 h-6 text-primary" />
                    {tHome.submissionTitle}
                  </h2>
                  <button
                    onClick={() => {
                      setShowSubmission(false);
                      setSubmissionCode("");
                      setSubmissionFile(null);
                      setCurrentStep(0);
                    }}
                    className="text-muted-foreground hover:text-white transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center gap-2 mb-6">
                  {weeklyEvent.steps.map((_, index) => (
                    <div key={index} className="flex items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        index === currentStep ? 'bg-primary text-white' :
                        index < currentStep ? 'bg-green-500/20 text-green-400' :
                        'bg-secondary/20 text-muted-foreground'
                      }`}>
                        {index < currentStep ? <Check className="w-4 h-4" /> : index + 1}
                      </div>
                      {index < weeklyEvent.steps.length - 1 && (
                        <div className={`w-12 h-0.5 ${
                          index < currentStep ? 'bg-green-500/30' : 'bg-secondary/20'
                        }`} />
                      )}
                    </div>
                  ))}
                </div>

                <div className="mb-6">
                  <h3 className="text-lg font-bold mb-2">
                    {tHome.step} {currentStep + 1} {tHome.of} {weeklyEvent.steps.length}: {weeklyEvent.steps[currentStep].title}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {weeklyEvent.steps[currentStep].description}
                  </p>
                  
                  {currentStep < 2 && (
                    <div className="bg-secondary/10 rounded-xl p-4">
                      <h4 className="font-bold text-sm mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                        {tHome.conditions}
                      </h4>
                      <ul className="space-y-2">
                        {weeklyEvent.steps[currentStep].conditions.map((condition, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <span className="text-primary mt-0.5">•</span>
                            {condition}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {currentStep === 2 && (
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm text-muted-foreground block mb-1">
                          {language === 'ar' ? 'الكود' : 'Code'}
                        </label>
                        <textarea
                          value={submissionCode}
                          onChange={(e) => setSubmissionCode(e.target.value)}
                          className="w-full px-4 py-3 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary resize-none font-mono text-sm"
                          rows={8}
                          placeholder={tHome.codePlaceholder}
                        />
                      </div>

                      <div>
                        <label className="text-sm text-muted-foreground block mb-1">
                          {tHome.uploadFile}
                        </label>
                        <input
                          type="file"
                          onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)}
                          className="w-full px-4 py-2 bg-background border border-border rounded-xl text-white outline-none focus:ring-2 focus:ring-primary"
                          accept=".py,.js,.java,.cpp,.c,.txt,.pdf,.zip,.sql,.json"
                        />
                        {submissionFile && (
                          <p className="text-xs text-green-400 mt-1">
                            📎 {submissionFile.name} ({(submissionFile.size / 1024).toFixed(1)} KB)
                          </p>
                        )}
                      </div>

                      <div className="bg-secondary/10 rounded-xl p-3">
                        <p className="text-xs text-muted-foreground">
                          💡 {language === 'ar' 
                            ? '150 نقطة للمشاركة + 100 نقطة عند تقديم الكود أو الملف = 250 نقطة إجمالاً!' 
                            : '150 points for participation + 100 points for submitting code or file = 250 points total!'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  {currentStep > 0 && (
                    <button
                      onClick={prevStep}
                      className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition flex items-center gap-2"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      {tHome.back}
                    </button>
                  )}
                  
                  {currentStep < weeklyEvent.steps.length - 1 ? (
                    <button
                      onClick={nextStep}
                      className="flex-1 py-2.5 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition flex items-center justify-center gap-2"
                    >
                      {tHome.next}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="flex-1 py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:from-green-600 hover:to-emerald-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {submitting ? (language === 'ar' ? 'جاري...' : 'Submitting...') : (
                        <>
                          <Send className="w-4 h-4" />
                          {tHome.submit}
                        </>
                      )}
                    </button>
                  )}
                  
                  <button
                    onClick={() => {
                      setShowSubmission(false);
                      setSubmissionCode("");
                      setSubmissionFile(null);
                      setCurrentStep(0);
                    }}
                    className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                  >
                    {tHome.cancel}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stats Section */}
          <section className="container mx-auto px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-5"><div className="w-10 h-10 rounded-xl bg-blue-400/10 text-blue-400"><Eye className="w-5 h-5" /></div><div className="text-2xl font-black text-blue-400">{stats.totalVisitors.toLocaleString("ar-EG")}</div><p className="text-sm text-muted-foreground">{tHome.visitors}</p></div>
              <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-5"><div className="w-10 h-10 rounded-xl bg-green-400/10 text-green-400"><Activity className="w-5 h-5" /></div><div className="text-2xl font-black text-green-400 flex items-center gap-1">{stats.activeUsers}<span className="inline-flex h-2 w-2"><span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-green-400"></span></span></div><p className="text-sm text-muted-foreground">{tHome.activeNow}</p></div>
              <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-5"><div className="w-10 h-10 rounded-xl bg-primary/10 text-primary"><Users className="w-5 h-5" /></div><div className="text-2xl font-black text-primary">{stats.totalMembers}</div><p className="text-sm text-muted-foreground">{tHome.members}</p></div>
              <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-5"><div className="w-10 h-10 rounded-xl bg-amber-400/10 text-amber-400"><Zap className="w-5 h-5" /></div><div className="text-2xl font-black text-amber-400">{stats.totalTools}</div><p className="text-sm text-muted-foreground">{tHome.toolsAvailable}</p></div>
            </div>
          </section>

      
          {/* أحدث 5 أدوات */}
          <section className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                  <span className="text-4xl">🆕</span> 
                  <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                    {tHome.latestTools}
                  </span>
                </h2>
                <p className="text-muted-foreground">{tHome.latestToolsDesc}</p>
              </div>
              <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-medium bg-primary/10 px-4 py-2 rounded-full border border-primary/20 hover:bg-primary/20 transition-all">
                {tHome.viewAll} <ChevronLeft className="w-4 h-4" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
              {latestTools.map((tool, index) => {
                const isPurchased = purchasedTools.includes(tool.id);
                const colors = [
                  'from-blue-500/20 to-blue-600/10 border-blue-500/30 hover:border-blue-400',
                  'from-purple-500/20 to-purple-600/10 border-purple-500/30 hover:border-purple-400',
                  'from-pink-500/20 to-pink-600/10 border-pink-500/30 hover:border-pink-400',
                  'from-green-500/20 to-green-600/10 border-green-500/30 hover:border-green-400',
                  'from-orange-500/20 to-orange-600/10 border-orange-500/30 hover:border-orange-400',
                ];
                const colorIndex = index % colors.length;
                const colorClass = colors[colorIndex];
                
                return (
                  <div 
                    key={tool.id} 
                    className={`group bg-gradient-to-br ${colorClass} rounded-2xl p-5 border transition-all duration-300 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2 backdrop-blur-sm relative overflow-hidden`}
                  >
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-white/5 to-transparent"></div>
                    <div className="absolute top-3 right-3 text-2xl font-black text-white/10 group-hover:text-white/20 transition-colors">
                      #{index + 1}
                    </div>
                    
                    <div className="relative z-10">
                      <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-primary/10">
                        {getIcon(tool.icon)}
                      </div>
                      
                      <h3 className="text-lg font-bold text-foreground mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                        {tool.name}
                      </h3>
                      
                      <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                        {tool.description}
                      </p>
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs bg-white/10 backdrop-blur-sm text-foreground/70 px-2.5 py-1 rounded-full border border-white/10">
                          {tool.categoryName}
                        </span>
                        {tool.pointsCost > 0 ? (
                          <span className="text-xs bg-amber-500/30 text-amber-300 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-500/30 backdrop-blur-sm">
                            <Lock className="w-3 h-3" /> {tool.pointsCost}
                          </span>
                        ) : (
                          <span className="text-xs bg-green-500/30 text-green-300 px-2.5 py-1 rounded-full border border-green-500/30 backdrop-blur-sm">
                            {language === 'ar' ? 'مجاني' : 'Free'}
                          </span>
                        )}
                      </div>
                      
                      <button 
                        onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} 
                        className="w-full py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-foreground rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 border border-white/10 hover:border-white/20 group-hover:shadow-lg"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {isPurchased ? (language === 'ar' ? 'عرض الكود' : 'View Code') : (tool.pointsCost > 0 ? `${language === 'ar' ? 'شراء' : 'Buy'} (${tool.pointsCost})` : (language === 'ar' ? 'احصل مجاناً' : 'Get free'))}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* أفضل 5 أدوات مبيعاً */}
          <section className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                  <span className="text-4xl">🏆</span>
                  <span className="bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 bg-clip-text text-transparent">
                    {tHome.bestSellers}
                  </span>
                </h2>
                <p className="text-muted-foreground">{tHome.bestSellersDesc}</p>
              </div>
              <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-medium bg-primary/10 px-4 py-2 rounded-full border border-primary/20 hover:bg-primary/20 transition-all">
                {tHome.viewAll} <ChevronLeft className="w-4 h-4" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
              {topTools.map((tool, index) => {
                const isPurchased = purchasedTools.includes(tool.id);
                const purchases = parseInt(localStorage.getItem(`tool_purchases_${tool.id}`) || "0");
                
                const rankColors = [
                  'from-yellow-400/30 to-yellow-500/20 border-yellow-400/50 shadow-yellow-500/20',
                  'from-gray-300/30 to-gray-400/20 border-gray-300/40 shadow-gray-400/20',
                  'from-amber-600/30 to-amber-700/20 border-amber-600/40 shadow-amber-700/20',
                  'from-blue-500/20 to-blue-600/10 border-blue-500/30 shadow-blue-500/20',
                  'from-purple-500/20 to-purple-600/10 border-purple-500/30 shadow-purple-500/20',
                ];
                const rankColors2 = [
                  'from-yellow-500/20 to-yellow-600/10 border-yellow-500/30 hover:border-yellow-400',
                  'from-gray-400/20 to-gray-500/10 border-gray-400/30 hover:border-gray-300',
                  'from-amber-700/20 to-amber-800/10 border-amber-700/30 hover:border-amber-600',
                  'from-blue-600/20 to-blue-700/10 border-blue-600/30 hover:border-blue-500',
                  'from-purple-600/20 to-purple-700/10 border-purple-600/30 hover:border-purple-500',
                ];
                const colorIndex = index % rankColors.length;
                const rankColor2 = rankColors2[colorIndex];
                
                const rankIcons = ['👑', '🥈', '🥉', '4️⃣', '5️⃣'];
                
                return (
                  <div 
                    key={tool.id} 
                    className={`group bg-gradient-to-br ${rankColor2} rounded-2xl p-5 border transition-all duration-300 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2 backdrop-blur-sm relative overflow-hidden`}
                  >
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-white/5 to-transparent"></div>
                    
                    <div className={`absolute -top-1 -right-1 w-12 h-12 rounded-full flex items-center justify-center text-2xl font-black shadow-lg ${
                      index === 0 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-white' :
                      index === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-500 text-white' :
                      index === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-800 text-white' :
                      'bg-white/10 text-white/50 backdrop-blur-sm border border-white/10'
                    }`}>
                      {rankIcons[index] || '#' + (index + 1)}
                    </div>
                    
                    <div className="relative z-10">
                      <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-primary/10">
                        {getIcon(tool.icon)}
                      </div>
                      
                      <h3 className="text-lg font-bold text-foreground mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                        {tool.name}
                      </h3>
                      
                      <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                        {tool.description}
                      </p>
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs bg-white/10 backdrop-blur-sm text-foreground/70 px-2.5 py-1 rounded-full border border-white/10">
                          {tool.categoryName}
                        </span>
                        {tool.pointsCost > 0 ? (
                          <span className="text-xs bg-amber-500/30 text-amber-300 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-500/30 backdrop-blur-sm">
                            <Lock className="w-3 h-3" /> {tool.pointsCost}
                          </span>
                        ) : (
                          <span className="text-xs bg-green-500/30 text-green-300 px-2.5 py-1 rounded-full border border-green-500/30 backdrop-blur-sm">
                            {language === 'ar' ? 'مجاني' : 'Free'}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-center gap-1 mb-3 text-xs text-muted-foreground bg-white/5 rounded-full py-1 px-3 border border-white/5">
                        <ShoppingCart className="w-3 h-3" />
                        <span>{purchases} {language === 'ar' ? 'مبيعات' : 'sales'}</span>
                        {purchases > 10 && (
                          <span className="text-yellow-400">🔥</span>
                        )}
                      </div>
                      
                      <button 
                        onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} 
                        className={`w-full py-2.5 backdrop-blur-sm text-foreground rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 border group-hover:shadow-lg ${
                          index === 0 
                            ? 'bg-gradient-to-r from-yellow-500/30 to-yellow-600/30 hover:from-yellow-500/50 hover:to-yellow-600/50 border-yellow-500/40 hover:border-yellow-400/60' 
                            : 'bg-white/10 hover:bg-white/20 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {isPurchased ? (language === 'ar' ? 'عرض الكود' : 'View Code') : (tool.pointsCost > 0 ? `${language === 'ar' ? 'شراء' : 'Buy'} (${tool.pointsCost})` : (language === 'ar' ? 'احصل مجاناً' : 'Get free'))}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* أفضل 5 أدوات للمستخدمين */}
          <section className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
                  <span className="text-4xl animate-pulse">⭐</span>
                  <span className="bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
                    {tHome.userFavorites}
                  </span>
                </h2>
                <p className="text-muted-foreground">{tHome.userFavoritesDesc}</p>
              </div>
              <Link href="/tools" className="text-primary hover:text-primary/80 flex items-center gap-1 text-sm font-medium bg-primary/10 px-4 py-2 rounded-full border border-primary/20 hover:bg-primary/20 transition-all">
                {tHome.viewAll} <ChevronLeft className="w-4 h-4" />
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
              {topTools.slice(0, 5).map((tool, index) => {
                const isPurchased = purchasedTools.includes(tool.id);
                const purchases = parseInt(localStorage.getItem(`tool_purchases_${tool.id}`) || "0");
                const rating = Math.min(5, Math.floor(purchases / 10) + 3);
                
                const colors = [
                  'from-pink-500/30 to-rose-600/20 border-pink-500/40 shadow-pink-500/20',
                  'from-purple-500/30 to-violet-600/20 border-purple-500/40 shadow-purple-500/20',
                  'from-blue-500/30 to-cyan-600/20 border-blue-500/40 shadow-blue-500/20',
                  'from-emerald-500/30 to-teal-600/20 border-emerald-500/40 shadow-emerald-500/20',
                  'from-orange-500/30 to-amber-600/20 border-orange-500/40 shadow-orange-500/20',
                ];
                const colorIndex = index % colors.length;
                const colorClass = colors[colorIndex];
                
                const icons = ['👑', '🌟', '💎', '🔥', '✨'];
                
                return (
                  <div 
                    key={tool.id} 
                    className={`group bg-gradient-to-br ${colorClass} rounded-2xl p-5 border transition-all duration-500 hover:shadow-2xl hover:shadow-primary/30 hover:-translate-y-2 backdrop-blur-sm relative overflow-hidden`}
                  >
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br from-white/10 to-transparent"></div>
                    
                    <div className="absolute -top-1 -right-1 text-3xl animate-bounce">
                      {icons[index]}
                    </div>
                    
                    <div className="relative z-10">
                      <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-primary/10">
                        {getIcon(tool.icon)}
                      </div>
                      
                      <h3 className="text-lg font-bold text-foreground mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                        {tool.name}
                      </h3>
                      
                      <p className="text-muted-foreground text-sm line-clamp-2 mb-3">
                        {tool.description}
                      </p>
                      
                      <div className="flex items-center gap-0.5 mb-3">
                        {[...Array(5)].map((_, i) => (
                          <svg key={i} className={`w-4 h-4 ${i < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-500"}`} fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                        <span className="text-xs text-muted-foreground ml-1">({purchases})</span>
                      </div>
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs bg-white/10 backdrop-blur-sm text-foreground/70 px-2.5 py-1 rounded-full border border-white/10">
                          {tool.categoryName}
                        </span>
                        {tool.pointsCost > 0 ? (
                          <span className="text-xs bg-amber-500/30 text-amber-300 px-2.5 py-1 rounded-full flex items-center gap-1 border border-amber-500/30 backdrop-blur-sm">
                            <Lock className="w-3 h-3" /> {tool.pointsCost}
                          </span>
                        ) : (
                          <span className="text-xs bg-green-500/30 text-green-300 px-2.5 py-1 rounded-full border border-green-500/30 backdrop-blur-sm">
                            {language === 'ar' ? 'مجاني' : 'Free'}
                          </span>
                        )}
                      </div>
                      
                      <button 
                        onClick={() => isPurchased ? setSelectedTool(tool) : purchaseTool(tool)} 
                        disabled={purchasing}
                        className="w-full py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-foreground rounded-xl text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 border border-white/10 hover:border-white/20 group-hover:shadow-lg"
                      >
                        <ShoppingCart className="w-4 h-4" />
                        {isPurchased ? (language === 'ar' ? 'عرض الكود' : 'View Code') : (tool.pointsCost > 0 ? `${language === 'ar' ? 'شراء' : 'Buy'} (${tool.pointsCost})` : (language === 'ar' ? 'احصل مجاناً' : 'Get free'))}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* CTA Section */}
          <section className="container mx-auto px-4">
            <div className="bg-card/80 backdrop-blur-sm border border-primary/20 rounded-2xl p-10 text-center">
              <h2 className="text-3xl font-black text-white mb-3">{tHome.startFree}</h2>
              <p className="text-muted-foreground mb-6">{tHome.startFreeDesc}</p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Link href={user ? "/tasks" : "/register"} className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition">
                  {user ? tHome.startTasks : tHome.createAccount}
                </Link>
                <Link href="/tasks" className="px-6 py-3 bg-secondary text-white rounded-xl font-bold border border-border hover:bg-secondary/80 transition">
                  {tHome.browseTasks}
                </Link>
              </div>
            </div>
          </section>

          <section className="container mx-auto px-4">
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex items-center gap-3 backdrop-blur-sm">
              <Coins className="w-5 h-5 text-amber-400 shrink-0" />
              <p className="text-sm text-amber-300">{tHome.freeToolsNote}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}