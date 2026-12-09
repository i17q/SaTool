import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { MessageSquare, Plus, Clock, CheckCircle2, AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { api, errorMessage } from "@/lib/api";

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
  aiEscalated?: boolean;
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
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadTickets = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const r = await api<{ items: Ticket[] }>("GET", "/api/shared/satool_tickets");
      setTickets(Array.isArray(r.items) ? r.items : []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.role]);

  useEffect(() => { void loadTickets(); }, [loadTickets]);

  const createTicket = async () => {
    if (!user || !subject.trim() || !message.trim() || saving) return;
    setSaving(true);
    setError("");
    const newTicket: Ticket = {
      id: Date.now(),
      subject: subject.trim().slice(0, 120),
      message: message.trim().slice(0, 5000),
      status: "open",
      category,
      priority: urgent ? "urgent" : "normal",
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      createdAt: new Date().toISOString(),
    };
    try {
      const r = await api<{ items: Ticket[] }>("POST", "/api/shared/satool_tickets/ops", { add: [newTicket] });
      setTickets(Array.isArray(r.items) ? r.items : [...tickets, newTicket]);
      // The support assistant replies inside the ticket using only the third FreeModel key.
      const aiResult = await api<{ ticket?: Ticket }>("POST", `/api/support/tickets/${newTicket.id}/assistant`).catch(() => null);
      if (aiResult?.ticket) setTickets((current) => current.map((item) => item.id === newTicket.id ? aiResult.ticket! : item));
      setShowForm(false);
      setSubject("");
      setMessage("");
      setUrgent(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open": return <span className="flex items-center gap-1 text-sm rounded bg-blue-500/10 px-2 py-1 text-blue-500"><AlertCircle className="h-3 w-3" /> مفتوح</span>;
      case "in_progress": return <span className="flex items-center gap-1 text-sm rounded bg-amber-500/10 px-2 py-1 text-amber-500"><Clock className="h-3 w-3" /> قيد المعالجة</span>;
      case "closed": return <span className="flex items-center gap-1 text-sm rounded bg-primary/10 px-2 py-1 text-primary"><CheckCircle2 className="h-3 w-3" /> مغلق</span>;
      default: return null;
    }
  };

  const isAdmin = user?.role === "admin";
  const userTickets = useMemo(() => tickets
    .filter((t) => filter === "all" || t.status === filter)
    .filter((t) => !q.trim() || `${t.subject} ${t.message} ${t.username}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [tickets, filter, q]);

  if (!user) {
    return <div className="container mx-auto px-4 py-16 text-center">
      <h1 className="mb-4 text-2xl font-bold">الدعم الفني</h1>
      <p className="mb-6 text-muted-foreground">يجب تسجيل الدخول لعرض تذاكر الدعم</p>
      <Link href="/login" className="rounded-xl bg-primary px-6 py-3 text-primary-foreground">تسجيل الدخول</Link>
    </div>;
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="mb-2 text-3xl font-bold">الدعم الفني</h1>
          <p className="text-muted-foreground">{isAdmin ? "جميع تذاكر الدعم" : "تذاكر الدعم الخاصة بك"} · محفوظة على الخادم</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => void loadTickets()} disabled={loading} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button>
          <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90">
            <Plus className="h-4 w-4" /> {showForm ? "إلغاء" : "تذكرة جديدة"}
          </button>
        </div>
      </div>

      {error && <div role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>}

      {showForm && <div className="mb-8 rounded-xl border border-border bg-card p-6">
        <h2 className="mb-2 text-xl font-bold">إنشاء تذكرة جديدة</h2>
        <p className="mb-4 text-sm leading-6 text-muted-foreground">تذكرتك وردودها خاصة بينك وبين الإدارة فقط. يمكنك متابعة الردود وتحديث الحالة من صفحة التذكرة.</p>
        <div className="space-y-4">
          <div><label className="mb-1 block text-sm font-medium">الموضوع</label><input maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2" placeholder="مشكلة في..." /></div>
          <div className="flex flex-wrap gap-3">
            <div className="min-w-[10rem] flex-1"><label className="mb-1 block text-sm font-medium">نوع المشكلة</label><select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} /> عاجلة</label>
          </div>
          <div><label className="mb-1 block text-sm font-medium">الرسالة</label><textarea rows={4} maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2" placeholder="اشرح مشكلتك بالتفصيل..." /></div>
          <button onClick={() => void createTicket()} disabled={!subject.trim() || !message.trim() || saving} className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2 font-bold text-primary-foreground disabled:opacity-50">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} إرسال التذكرة
          </button>
        </div>
      </div>}

      <div className="mb-6 grid grid-cols-3 gap-3">
        {([["open", "مفتوحة", "text-blue-400"], ["in_progress", "قيد المعالجة", "text-amber-400"], ["closed", "مغلقة", "text-emerald-400"]] as const).map(([status, label, color]) =>
          <div key={status} className="rounded-2xl border border-border bg-card p-4 text-center"><div className={`text-2xl font-bold ${color}`}>{tickets.filter((t) => t.status === status).length}</div><div className="mt-1 text-xs text-muted-foreground">{label}</div></div>
        )}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {([["all", "الكل"], ["open", "مفتوحة"], ["in_progress", "قيد المعالجة"], ["closed", "مغلقة"]] as const).map(([id, label]) =>
          <button key={id} onClick={() => setFilter(id)} className={`rounded-lg border px-3 py-1.5 text-sm ${filter === id ? "border-primary bg-primary/10" : "border-border"}`}>{label}</button>
        )}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث في التذاكر" className="min-w-[10rem] flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-sm" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {loading ? <div className="p-8 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />جارٍ تحميل التذاكر...</div>
          : userTickets.length === 0 ? <div className="p-8 text-center text-muted-foreground"><MessageSquare className="mx-auto mb-4 h-12 w-12 opacity-20" /><p>لا توجد تذاكر دعم حالياً</p></div>
          : <div className="divide-y divide-border">{userTickets.map((ticket) =>
            <Link key={ticket.id} href={`/support/${ticket.id}`} className="block p-4 transition-colors hover:bg-secondary/50">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="mb-1 text-lg font-bold">{ticket.subject}{ticket.aiEscalated && <span className="mr-2 rounded bg-amber-500/10 px-2 py-0.5 text-xs text-amber-500">بانتظار الإدارة</span>}{ticket.priority === "urgent" && <span className="mr-2 rounded bg-red-500/10 px-2 py-0.5 text-xs text-red-400">عاجلة</span>}{ticket.category && <span className="mr-2 rounded bg-secondary/40 px-2 py-0.5 text-xs font-normal">{ticket.category}</span>}</h3>
                  <p className="line-clamp-1 text-sm text-muted-foreground">{ticket.message}</p>
                  <div className="mt-2 flex gap-3 text-xs text-muted-foreground"><span>بواسطة: {ticket.displayName || ticket.username}</span><span>تم الإنشاء: {new Date(ticket.createdAt).toLocaleDateString("ar-EG")}</span></div>
                </div>
                {getStatusBadge(ticket.status)}
              </div>
            </Link>
          )}</div>}
      </div>
    </div>
  );
}
