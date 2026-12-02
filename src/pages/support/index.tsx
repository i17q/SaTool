import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { MessageSquare, Plus, Clock, CheckCircle2, AlertCircle } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
const readList = (key: string): any[] => {
  try {
    const v = readJSON<any>(key, []);
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};

interface Ticket {
  id: number;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "closed";
  userId: number;
  username: string;
  displayName: string;
  createdAt: string;
  category?: string;
  priority?: "normal" | "urgent";
}

const CATEGORIES = ["حسابي", "النقاط والدفع", "الخطط والاشتراك", "الشهادات والتعلم", "مشكلة تقنية", "اقتراح", "أخرى"];

export default function Support() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [urgent, setUrgent] = useState(false);
  const [filter, setFilter] = useState<"all" | Ticket["status"]>("all");
  const [q, setQ] = useState("");

  // refresh when another user's changes arrive from the server
  const [syncTick, setSyncTick] = useState(0);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key && e.key.startsWith("satool_ticket")) setSyncTick((n) => n + 1); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    {
      const allTickets = readList("satool_tickets");
      if (user) {
        if (user.role === "admin") {
          // الأدمن يشوف جميع التذاكر
          setTickets(allTickets);
        } else {
          // المستخدم العادي يشوف فقط تذاكره
          setTickets(allTickets.filter((t: Ticket) => t.userId === user.id));
        }
      }
    }
  }, [user, syncTick]);

  const createTicket = () => {
    if (!user) return;
    if (!subject.trim() || !message.trim()) return;

    const newTicket: Ticket = {
      id: Date.now(),
      subject: subject.trim(),
      message: message.trim(),
      status: "open",
      category,
      priority: urgent ? "urgent" : "normal",
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      createdAt: new Date().toISOString(),
    };

    const allTickets = readList("satool_tickets");
    const updated = [...allTickets, newTicket];
    setTickets(user.role === "admin" ? updated : updated.filter((t: Ticket) => t.userId === user.id));
    localStorage.setItem("satool_tickets", JSON.stringify(updated));
    setShowForm(false);
    setSubject("");
    setMessage("");
    setUrgent(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return <span className="flex items-center gap-1 text-sm bg-blue-500/10 text-blue-500 px-2 py-1 rounded"><AlertCircle className="w-3 h-3"/> مفتوح</span>;
      case "in_progress":
        return <span className="flex items-center gap-1 text-sm bg-amber-500/10 text-amber-500 px-2 py-1 rounded"><Clock className="w-3 h-3"/> قيد المعالجة</span>;
      case "closed":
        return <span className="flex items-center gap-1 text-sm bg-primary/10 text-primary px-2 py-1 rounded"><CheckCircle2 className="w-3 h-3"/> مغلق</span>;
      default:
        return null;
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">الدعم الفني</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول لعرض تذاكر الدعم</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  const isAdmin = user.role === "admin";
  const userTickets = tickets
    .filter((t) => filter === "all" || t.status === filter)
    .filter((t) => !q.trim() || `${t.subject} ${t.message} ${t.username}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">الدعم الفني</h1>
          <p className="text-muted-foreground">
            {isAdmin ? "جميع تذاكر الدعم" : "تذاكر الدعم الخاصة بك"}
          </p>
        </div>
        
        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-primary text-white rounded-lg flex items-center gap-2 hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" /> تذكرة جديدة
          </button>
        ) : (
          <button
            onClick={() => setShowForm(false)}
            className="px-4 py-2 bg-secondary text-white rounded-lg hover:bg-secondary/80 transition-colors"
          >
            إلغاء
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-xl p-6 mb-8">
          <h2 className="text-xl font-bold text-white mb-2">إنشاء تذكرة جديدة</h2>
          <p className="text-sm text-muted-foreground mb-4">تذكرتك وردودها خاصة بينك وبين الإدارة فقط، ولا يراها أي مستخدم آخر. قبل الإرسال جرّب <Link href="/ai-bot" className="text-primary underline">المساعد الذكي</Link> فقد يجيبك فوراً عن أسئلة الموقع.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">الموضوع</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="مشكلة في..."
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="flex-1 min-w-[10rem]">
                <label className="block text-sm font-medium mb-1">نوع المشكلة</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 bg-background border border-border rounded-lg">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />عاجلة</label>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">الرسالة</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="اشرح مشكلتك بالتفصيل..."
              />
            </div>
            <button
              onClick={createTicket}
              disabled={!subject.trim() || !message.trim()}
              className="px-6 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              إرسال التذكرة
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3 mb-6">
        {([
          ["open", "مفتوحة", "text-blue-400"],
          ["in_progress", "قيد المعالجة", "text-amber-400"],
          ["closed", "مغلقة", "text-emerald-400"],
        ] as const).map(([status, label, color]) => (
          <div key={status} className="bg-card border border-border rounded-2xl p-4 text-center">
            <div className={`text-2xl font-bold ${color}`}>
              {tickets.filter((t: Ticket) => t.status === status).length}
            </div>
            <div className="text-xs text-muted-foreground mt-1">{label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {([["all", "الكل"], ["open", "مفتوحة"], ["in_progress", "قيد المعالجة"], ["closed", "مغلقة"]] as const).map(([id, l]) => (
          <button key={id} onClick={() => setFilter(id)} className={`px-3 py-1.5 rounded-lg border text-sm ${filter === id ? "border-primary bg-primary/10" : "border-border"}`}>{l}</button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث في التذاكر" className="flex-1 min-w-[10rem] px-3 py-1.5 bg-background border border-border rounded-lg text-sm" />
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {userTickets.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>لا توجد تذاكر دعم حالياً</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {userTickets.map(ticket => (
              <Link key={ticket.id} href={`/support/${ticket.id}`} className="block p-4 hover:bg-secondary/50 transition-colors">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="font-bold text-lg mb-1">{ticket.subject}{ticket.priority === "urgent" && <span className="mr-2 text-xs bg-red-500/10 text-red-400 px-2 py-0.5 rounded">عاجلة</span>}{ticket.category && <span className="mr-2 text-xs bg-secondary/40 px-2 py-0.5 rounded font-normal">{ticket.category}</span>}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-1">{ticket.message}</p>
                    <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                      <span>بواسطة: {ticket.displayName || ticket.username}</span>
                      <span>تم الإنشاء: {new Date(ticket.createdAt).toLocaleDateString('ar-EG')}</span>
                    </div>
                  </div>
                  <div>
                    {getStatusBadge(ticket.status)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}