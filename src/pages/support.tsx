import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  LifeBuoy, 
  MessageCircle, 
  Mail, 
  Phone, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Info, 
  HelpCircle, 
  Settings, 
  User, 
  LogOut, 
  Sun, 
  Moon, 
  Laptop, 
  ChevronDown, 
  Search, 
  Construction, 
  Medal, 
  Flame, 
  Timer, 
  Play, 
  Pause, 
  RotateCcw, 
  Upload, 
  Download, 
  Share2, 
  Flag, 
  MapPin, 
  Compass, 
  Navigation, 
  Clock as ClockIcon, 
  Calendar as CalendarIcon, 
  Volume2, 
  VolumeX, 
  RefreshCw, 
  Plus, 
  Minus, 
  Wallet, 
  Coins, 
  Gift, 
  Package, 
  Box, 
  Layers, 
  Grid, 
  List, 
  ThumbsUp, 
  ThumbsDown, 
  TrendingUp, 
  ArrowUp, 
  ArrowDown, 
  BarChart3, 
  PieChart, 
  Activity, 
  Eye, 
  Globe, 
  Users, 
  Wrench, 
  Shield, 
  Star, 
  Crown, 
  Gem, 
  Sparkles, 
  Zap, 
  Rocket, 
  Target, 
  BookOpen, 
  Award, 
  Trophy, 
  Code, 
  Database, 
  Server, 
  Cloud, 
  Wifi, 
  Lock, 
  Key, 
  Fingerprint, 
  Smartphone, 
  Monitor, 
  Cpu, 
  HardDrive, 
  Network,
  X,
  ChevronRight,
  ChevronLeft,
  Send,
  ChevronUp,
  Ticket as TicketIcon,
} from "lucide-react";

// ✅ استيراد نظام الصيانة
import { getMaintenanceSettings } from '@/lib/maintenance';
import MaintenanceScreen from '@/components/MaintenanceScreen';

import { readJSON } from "@/lib/safe-storage";
// بيانات التذاكر
interface Ticket {
  id: string;
  title: string;
  description: string;
  category: "technical" | "billing" | "feature" | "account" | "general";
  status: "open" | "in-progress" | "resolved" | "closed";
  priority: "low" | "medium" | "high" | "critical";
  messages: {
    id: string;
    sender: "user" | "admin";
    message: string;
    timestamp: string;
  }[];
  createdAt: string;
  updatedAt: string;
  userId: number;
  username: string;
}

// الأسئلة الشائعة
const faqs = [
  {
    id: 1,
    question: "كيف يمكنني البدء في استخدام المنصة؟",
    answer: "يمكنك البدء بإنشاء حساب مجاني، ثم استكشاف الأدوات والدورات المتاحة. ننصح بالبدء بدورة أساسيات الأمن السيبراني.",
    category: "getting-started"
  },
  {
    id: 2,
    question: "كيف أحصل على نقاط إضافية؟",
    answer: "يمكنك الحصول على نقاط إضافية من خلال إكمال الدورات، حل التحديات، المشاركة في الألعاب، أو شراء باقات الشحن.",
    category: "points"
  },
  {
    id: 3,
    question: "ما هي خطط الاشتراك المتاحة؟",
    answer: "لدينا خطط متنوعة: مجانية، أساسية، احترافية، ومدى الحياة. كل خطة توفر ميزات ونقاط مختلفة.",
    category: "billing"
  },
  {
    id: 4,
    question: "كيف يمكنني التواصل مع الدعم الفني؟",
    answer: "يمكنك فتح تذكرة دعم من خلال هذه الصفحة، أو التواصل معنا عبر البريد الإلكتروني أو واتساب.",
    category: "support"
  },
  {
    id: 5,
    question: "هل الأدوات آمنة للاستخدام؟",
    answer: "نعم، جميع الأدوات يتم مراجعتها من قبل فريقنا للتأكد من أمانها وخلوها من أي برمجيات ضارة.",
    category: "security"
  },
  {
    id: 6,
    question: "كيف يمكنني رفع أداة جديدة للمجتمع؟",
    answer: "يمكنك رفع أدواتك من خلال صفحة أدوات المجتمع، حيث يتم مراجعتها من قبل فريقنا قبل النشر.",
    category: "community"
  },
];

export default function SupportPage() {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<"light" | "dark" | "system">(() => {
    return (localStorage.getItem('support_theme') as "light" | "dark" | "system") || "dark";
  });
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"faq" | "tickets" | "contact">("faq");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFaq, setSelectedFaq] = useState<any>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [newTicket, setNewTicket] = useState({
    title: "",
    description: "",
    category: "general" as Ticket["category"],
    priority: "medium" as Ticket["priority"]
  });
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // ✅ التحقق من الصيانة
  const maintenanceSettings = getMaintenanceSettings();
  const isUnderMaintenance = maintenanceSettings.isActive && 
    (maintenanceSettings.mode === 'full' || maintenanceSettings.sections.includes('support'));

  // تطبيق الثيم
  useEffect(() => {
    const applyTheme = () => {
      const root = document.documentElement;
      root.classList.remove('dark', 'light');
      
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.add(prefersDark ? 'dark' : 'light');
        root.style.colorScheme = prefersDark ? 'dark' : 'light';
        root.style.backgroundColor = prefersDark ? '#0a0a0a' : '#f5f5f5';
        root.style.color = prefersDark ? '#ffffff' : '#1a1a1a';
      } else if (theme === 'dark') {
        root.classList.add('dark');
        root.style.colorScheme = 'dark';
        root.style.backgroundColor = '#0a0a0a';
        root.style.color = '#ffffff';
      } else if (theme === 'light') {
        root.classList.add('light');
        root.style.colorScheme = 'light';
        root.style.backgroundColor = '#f5f5f5';
        root.style.color = '#1a1a1a';
      }
      localStorage.setItem('support_theme', theme);
    };
    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') applyTheme();
    };
    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  // تحميل التذاكر
  useEffect(() => {
    if (user) {
      const savedTickets = readJSON<any>(`support_tickets_${user.id}`, []);
      setTickets(savedTickets);
    }
  }, [user]);

  // تصفية الأسئلة الشائعة
  const filteredFaqs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // إنشاء تذكرة جديدة
  const createTicket = () => {
    if (!user) {
      alert(language === 'ar' ? '⚠️ يرجى تسجيل الدخول أولاً' : '⚠️ Please login first');
      return;
    }

    if (!newTicket.title.trim() || !newTicket.description.trim()) {
      alert(language === 'ar' ? '⚠️ يرجى ملء جميع الحقول' : '⚠️ Please fill all fields');
      return;
    }

    setLoading(true);

    const ticket: Ticket = {
      id: `TKT-${Date.now()}`,
      title: newTicket.title,
      description: newTicket.description,
      category: newTicket.category,
      status: "open",
      priority: newTicket.priority,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: "user",
          message: newTicket.description,
          timestamp: new Date().toISOString()
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      userId: user.id,
      username: user.displayName || user.username
    };

    const updatedTickets = [...tickets, ticket];
    setTickets(updatedTickets);
    localStorage.setItem(`support_tickets_${user.id}`, JSON.stringify(updatedTickets));

    setNewTicket({ title: "", description: "", category: "general", priority: "medium" });
    setShowNewTicket(false);
    setLoading(false);

    alert(language === 'ar' ? '✅ تم إنشاء التذكرة بنجاح!' : '✅ Ticket created successfully!');
  };

  // إرسال رد على تذكرة
  const sendReply = () => {
    if (!selectedTicket || !replyMessage.trim()) return;

    const updatedTickets: Ticket[] = tickets.map((t): Ticket => {
      if (t.id === selectedTicket.id) {
        return {
          ...t,
          messages: [
            ...t.messages,
            {
              id: `msg-${Date.now()}`,
              sender: "user",
              message: replyMessage,
              timestamp: new Date().toISOString()
            }
          ],
          updatedAt: new Date().toISOString()
        };
      }
      return t;
    });

    setTickets(updatedTickets);
    localStorage.setItem(`support_tickets_${user?.id}`, JSON.stringify(updatedTickets));
    setSelectedTicket(updatedTickets.find(t => t.id === selectedTicket.id) || null);
    setReplyMessage("");
  };

  // الحصول على لون الحالة
  const getStatusColor = (status: string) => {
    const colors = {
      "open": "text-blue-400 bg-blue-500/10 border-blue-500/20",
      "in-progress": "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
      "resolved": "text-green-400 bg-green-500/10 border-green-500/20",
      "closed": "text-gray-400 bg-gray-500/10 border-gray-500/20"
    };
    return colors[status as keyof typeof colors] || colors.open;
  };

  // الحصول على اسم الحالة
  const getStatusName = (status: string) => {
    const names = {
      "open": language === 'ar' ? 'مفتوحة' : 'Open',
      "in-progress": language === 'ar' ? 'قيد المعالجة' : 'In Progress',
      "resolved": language === 'ar' ? 'تم الحل' : 'Resolved',
      "closed": language === 'ar' ? 'مغلقة' : 'Closed'
    };
    return names[status as keyof typeof names] || status;
  };

  // الحصول على اسم الأولوية
  const getPriorityName = (priority: string) => {
    const names = {
      "low": language === 'ar' ? 'منخفضة' : 'Low',
      "medium": language === 'ar' ? 'متوسطة' : 'Medium',
      "high": language === 'ar' ? 'عالية' : 'High',
      "critical": language === 'ar' ? 'حرجة' : 'Critical'
    };
    return names[priority as keyof typeof names] || priority;
  };

  // ترجمات
  const tSupport = {
    title: language === 'ar' ? '🆘 الدعم الفني' : '🆘 Support',
    description: language === 'ar' ? 'نحن هنا لمساعدتك في أي وقت' : 'We are here to help you anytime',
    faq: language === 'ar' ? '📋 الأسئلة الشائعة' : '📋 FAQ',
    tickets: language === 'ar' ? '🎫 تذاكر الدعم' : '🎫 Support Tickets',
    contact: language === 'ar' ? '📞 تواصل معنا' : '📞 Contact Us',
    searchFaq: language === 'ar' ? '🔍 ابحث في الأسئلة الشائعة...' : '🔍 Search FAQ...',
    newTicket: language === 'ar' ? '➕ تذكرة جديدة' : '➕ New Ticket',
    ticketTitle: language === 'ar' ? 'عنوان التذكرة' : 'Ticket Title',
    ticketDescription: language === 'ar' ? 'وصف المشكلة' : 'Problem Description',
    category: language === 'ar' ? 'التصنيف' : 'Category',
    priority: language === 'ar' ? 'الأولوية' : 'Priority',
    technical: language === 'ar' ? 'تقني' : 'Technical',
    billing: language === 'ar' ? 'فوترة' : 'Billing',
    feature: language === 'ar' ? 'طلب ميزة' : 'Feature Request',
    account: language === 'ar' ? 'حساب' : 'Account',
    general: language === 'ar' ? 'عام' : 'General',
    low: language === 'ar' ? 'منخفضة' : 'Low',
    medium: language === 'ar' ? 'متوسطة' : 'Medium',
    high: language === 'ar' ? 'عالية' : 'High',
    critical: language === 'ar' ? 'حرجة' : 'Critical',
    create: language === 'ar' ? 'إنشاء' : 'Create',
    cancel: language === 'ar' ? 'إلغاء' : 'Cancel',
    reply: language === 'ar' ? 'رد' : 'Reply',
    send: language === 'ar' ? 'إرسال' : 'Send',
    close: language === 'ar' ? 'إغلاق' : 'Close',
    noTickets: language === 'ar' ? 'لا توجد تذاكر' : 'No tickets',
    noFaq: language === 'ar' ? 'لا توجد نتائج' : 'No results found',
    contactEmail: language === 'ar' ? 'البريد الإلكتروني' : 'Email',
    contactWhatsApp: language === 'ar' ? 'واتساب' : 'WhatsApp',
    contactHours: language === 'ar' ? 'ساعات العمل' : 'Working Hours',
    hours: language === 'ar' ? '٧ أيام الأسبوع - ٢٤ ساعة' : '7 days a week - 24 hours',
    themeLabel: language === 'ar' ? 'المظهر' : 'Theme',
    light: language === 'ar' ? 'فاتح' : 'Light',
    dark: language === 'ar' ? 'داكن' : 'Dark',
    system: language === 'ar' ? 'النظام' : 'System',
    loginRequired: language === 'ar' ? 'يرجى تسجيل الدخول لإنشاء تذكرة' : 'Please login to create a ticket',
    status: language === 'ar' ? 'الحالة' : 'Status',
    createdAt: language === 'ar' ? 'تاريخ الإنشاء' : 'Created At',
    updatedAt: language === 'ar' ? 'آخر تحديث' : 'Last Updated',
  };

  if (isUnderMaintenance) {
    return <MaintenanceScreen settings={maintenanceSettings} section="support" />;
  }

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-200px)]">
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-blue-900/20 to-amber-900/20 animate-gradient-xy"></div>
      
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

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <LifeBuoy className="w-8 h-8 text-primary" />
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-amber-400 bg-clip-text text-transparent">
                  {tSupport.title}
                </span>
              </h1>
            </div>
            <p className="text-muted-foreground mt-1">{tSupport.description}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <button
                onClick={() => setIsThemeOpen(!isThemeOpen)}
                className="px-3 py-2 bg-secondary/20 text-muted-foreground rounded-xl text-sm hover:bg-secondary/30 transition flex items-center gap-2"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : theme === 'light' ? <Sun className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                {theme === 'dark' ? tSupport.dark : theme === 'light' ? tSupport.light : tSupport.system}
                <ChevronDown className="w-3 h-3" />
              </button>
              {isThemeOpen && (
                <div className="absolute top-full right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl min-w-[150px] overflow-hidden z-50">
                  <button
                    onClick={() => { setTheme('light'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Sun className="w-4 h-4" /> {tSupport.light}
                  </button>
                  <button
                    onClick={() => { setTheme('dark'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Moon className="w-4 h-4" /> {tSupport.dark}
                  </button>
                  <button
                    onClick={() => { setTheme('system'); setIsThemeOpen(false); }}
                    className={`w-full px-4 py-2 text-right hover:bg-secondary/30 transition flex items-center gap-2 ${theme === 'system' ? 'bg-primary/20 text-primary' : 'text-foreground'}`}
                  >
                    <Laptop className="w-4 h-4" /> {tSupport.system}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* التبويبات */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-border">
          <button
            onClick={() => setActiveTab("faq")}
            className={`px-4 py-2 text-sm font-medium transition border-b-2 ${
              activeTab === "faq"
                ? 'text-primary border-primary'
                : 'text-muted-foreground border-transparent hover:text-foreground'
            }`}
          >
            {tSupport.faq}
          </button>
          <button
            onClick={() => setActiveTab("tickets")}
            className={`px-4 py-2 text-sm font-medium transition border-b-2 ${
              activeTab === "tickets"
                ? 'text-primary border-primary'
                : 'text-muted-foreground border-transparent hover:text-foreground'
            }`}
          >
            {tSupport.tickets} {tickets.length > 0 && `(${tickets.length})`}
          </button>
          <button
            onClick={() => setActiveTab("contact")}
            className={`px-4 py-2 text-sm font-medium transition border-b-2 ${
              activeTab === "contact"
                ? 'text-primary border-primary'
                : 'text-muted-foreground border-transparent hover:text-foreground'
            }`}
          >
            {tSupport.contact}
          </button>
        </div>

        {/* محتوى التبويبات */}
        {activeTab === "faq" && (
          <div>
            <div className="relative mb-6">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <input
                type="text"
                placeholder={tSupport.searchFaq}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2.5 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFaqs.length === 0 ? (
                <div className="col-span-full text-center py-16 text-muted-foreground">
                  <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p className="text-lg">{tSupport.noFaq}</p>
                </div>
              ) : (
                filteredFaqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-4 cursor-pointer transition-all hover:scale-[1.02] hover:border-primary/30"
                    onClick={() => setSelectedFaq(selectedFaq?.id === faq.id ? null : faq)}
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="font-medium text-foreground">{faq.question}</h3>
                      <span className="text-muted-foreground">
                        {selectedFaq?.id === faq.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </span>
                    </div>
                    {selectedFaq?.id === faq.id && (
                      <p className="mt-3 text-sm text-muted-foreground border-t border-border/50 pt-3">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "tickets" && (
          <div>
            {user ? (
              <>
                <button
                  onClick={() => setShowNewTicket(!showNewTicket)}
                  className="mb-6 px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  {tSupport.newTicket}
                </button>

                {showNewTicket && (
                  <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 mb-6">
                    <h3 className="text-lg font-bold mb-4">{tSupport.newTicket}</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm text-muted-foreground block mb-1">{tSupport.ticketTitle}</label>
                        <input
                          type="text"
                          value={newTicket.title}
                          onChange={(e) => setNewTicket({ ...newTicket, title: e.target.value })}
                          className="w-full px-4 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
                          placeholder={language === 'ar' ? 'أدخل عنوان التذكرة...' : 'Enter ticket title...'}
                        />
                      </div>
                      <div>
                        <label className="text-sm text-muted-foreground block mb-1">{tSupport.ticketDescription}</label>
                        <textarea
                          value={newTicket.description}
                          onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                          className="w-full px-4 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary resize-none"
                          rows={4}
                          placeholder={language === 'ar' ? 'صف المشكلة بالتفصيل...' : 'Describe the problem in detail...'}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm text-muted-foreground block mb-1">{tSupport.category}</label>
                          <select
                            value={newTicket.category}
                            onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value as any })}
                            className="w-full px-4 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="technical">{tSupport.technical}</option>
                            <option value="billing">{tSupport.billing}</option>
                            <option value="feature">{tSupport.feature}</option>
                            <option value="account">{tSupport.account}</option>
                            <option value="general">{tSupport.general}</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-sm text-muted-foreground block mb-1">{tSupport.priority}</label>
                          <select
                            value={newTicket.priority}
                            onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value as any })}
                            className="w-full px-4 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
                          >
                            <option value="low">{tSupport.low}</option>
                            <option value="medium">{tSupport.medium}</option>
                            <option value="high">{tSupport.high}</option>
                            <option value="critical">{tSupport.critical}</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={createTicket}
                          disabled={loading}
                          className="px-6 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition disabled:opacity-50"
                        >
                          {loading ? '...' : tSupport.create}
                        </button>
                        <button
                          onClick={() => setShowNewTicket(false)}
                          className="px-6 py-2 bg-secondary/20 text-muted-foreground rounded-xl hover:bg-secondary/30 transition"
                        >
                          {tSupport.cancel}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {tickets.length === 0 ? (
                    <div className="text-center py-16 text-muted-foreground">
                      <TicketIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p className="text-lg">{tSupport.noTickets}</p>
                    </div>
                  ) : (
                    tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-4 cursor-pointer transition-all hover:border-primary/30"
                        onClick={() => setSelectedTicket(selectedTicket?.id === ticket.id ? null : ticket)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-medium text-foreground">{ticket.title}</h3>
                              <span className={`text-xs px-2 py-0.5 rounded-full border ${getStatusColor(ticket.status)}`}>
                                {getStatusName(ticket.status)}
                              </span>
                              <span className="text-xs bg-secondary/20 text-muted-foreground px-2 py-0.5 rounded-full">
                                {getPriorityName(ticket.priority)}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {ticket.messages[ticket.messages.length - 1]?.message.substring(0, 100)}...
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span>📅 {new Date(ticket.createdAt).toLocaleDateString()}</span>
                              <span>💬 {ticket.messages.length}</span>
                            </div>
                          </div>
                          <span className="text-muted-foreground">
                            {selectedTicket?.id === ticket.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                          </span>
                        </div>

                        {selectedTicket?.id === ticket.id && (
                          <div className="mt-4 border-t border-border/50 pt-4">
                            <div className="space-y-3 max-h-60 overflow-y-auto">
                              {ticket.messages.map((msg) => (
                                <div
                                  key={msg.id}
                                  className={`p-3 rounded-xl ${
                                    msg.sender === "admin"
                                      ? 'bg-primary/10 border border-primary/20'
                                      : 'bg-secondary/10'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <span className="font-medium">
                                      {msg.sender === "admin" ? '🛡️ الدعم الفني' : user?.displayName || user?.username}
                                    </span>
                                    <span>{new Date(msg.timestamp).toLocaleString()}</span>
                                  </div>
                                  <p className="text-sm mt-1">{msg.message}</p>
                                </div>
                              ))}
                            </div>

                            {ticket.status !== "closed" && ticket.status !== "resolved" && (
                              <div className="flex gap-2 mt-4">
                                <input
                                  type="text"
                                  value={replyMessage}
                                  onChange={(e) => setReplyMessage(e.target.value)}
                                  placeholder={language === 'ar' ? 'اكتب ردك...' : 'Write your reply...'}
                                  className="flex-1 px-4 py-2 bg-background/50 border border-border rounded-xl text-foreground outline-none focus:ring-2 focus:ring-primary"
                                  onKeyDown={(e) => e.key === "Enter" && sendReply()}
                                />
                                <button
                                  onClick={sendReply}
                                  disabled={!replyMessage.trim()}
                                  className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition disabled:opacity-50 flex items-center gap-2"
                                >
                                  <Send className="w-4 h-4" />
                                  {tSupport.send}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-16 text-muted-foreground">
                <Lock className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="text-lg">{tSupport.loginRequired}</p>
                <Link href="/login" className="inline-block mt-4 px-6 py-2 bg-primary text-white rounded-xl hover:bg-primary/90 transition">
                  {language === 'ar' ? 'تسجيل الدخول' : 'Login'}
                </Link>
              </div>
            )}
          </div>
        )}

        {activeTab === "contact" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 text-center">
              <Mail className="w-12 h-12 text-primary mx-auto mb-4" />
              <h3 className="font-bold mb-2">{tSupport.contactEmail}</h3>
              <p className="text-muted-foreground">support@satool.com</p>
              <p className="text-xs text-muted-foreground mt-2">{tSupport.hours}</p>
            </div>

            <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 text-center">
              <MessageCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
              <h3 className="font-bold mb-2">{tSupport.contactWhatsApp}</h3>
              <a
                href="https://wa.me/584262704288"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                +58 426-2704288
              </a>
              <p className="text-xs text-muted-foreground mt-2">{tSupport.hours}</p>
            </div>

            <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-6 text-center">
              <Clock className="w-12 h-12 text-amber-400 mx-auto mb-4" />
              <h3 className="font-bold mb-2">{tSupport.contactHours}</h3>
              <p className="text-muted-foreground">{tSupport.hours}</p>
              <p className="text-xs text-muted-foreground mt-2">{language === 'ar' ? 'نحن هنا لمساعدتك' : 'We are here to help'}</p>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes gradient-xy {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient-xy {
          background-size: 400% 400%;
          animation: gradient-xy 15s ease infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.3; }
          50% { transform: translateY(-30px) scale(1.5); opacity: 0.8; }
        }
        .animate-float {
          animation: float linear infinite;
        }
      `}</style>
    </div>
  );
}