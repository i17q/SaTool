import { useState, useEffect, useRef, useCallback } from "react";
import { useRoute, Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { Bot, ChevronRight, Shield, User as UserIcon, Loader2, Send, LockKeyhole, Sparkles } from "lucide-react";
import { api, errorMessage } from "@/lib/api";

interface Reply {
  id: number;
  ticketId: number;
  userId: number;
  username: string;
  displayName: string;
  content: string;
  isAdmin: boolean;
  isAi?: boolean;
  createdAt: string;
}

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
  aiHandledByAdmin?: boolean;
}

export default function TicketView() {
  const [, params] = useRoute("/support/:id");
  const ticketId = params?.id ? Number(params.id) : 0;
  const { user } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const aiAttemptedRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (!user || !Number.isSafeInteger(ticketId) || ticketId <= 0) {
      setLoading(false);
      setAccessDenied(true);
      return;
    }
    setLoading(true);
    setError("");
    setTicket(null);
    setReplies([]);
    setAccessDenied(false);
    try {
      const [ticketData, replyData] = await Promise.all([
        api<{ items: Ticket[] }>("GET", "/api/shared/satool_tickets"),
        api<{ items: Reply[] }>("GET", "/api/shared/satool_ticket_replies"),
      ]);
      const found = (ticketData.items || []).find((t) => Number(t.id) === ticketId);
      if (!found) {
        setTicket(null);
        setReplies([]);
        setAccessDenied(true);
      } else {
        setTicket(found);
        setReplies((replyData.items || []).filter((r) => Number(r.ticketId) === ticketId));
        setAccessDenied(false);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.role, ticketId]);

  useEffect(() => { void load(); }, [load]);

  // Retry the support assistant when a ticket is opened if the latest message has no staff/AI response.
  useEffect(() => {
    if (!ticket || loading || !user || (user.role === "admin" && Number(ticket.userId) !== Number(user.id)) || ticket.status === "closed" || ticket.aiEscalated || ticket.aiHandledByAdmin || aiBusy) return;
    const latest = replies[replies.length - 1];
    if (latest?.isAdmin || latest?.isAi) return;
    const lastUser = [...replies].reverse().find((reply) => !reply.isAdmin && !reply.isAi);
    const attemptKey = `${ticket.id}:${lastUser?.id ?? ticket.createdAt}`;
    if (aiAttemptedRef.current === attemptKey) return;
    aiAttemptedRef.current = attemptKey;
    setAiBusy(true);
    setError("");
    api<{ reply?: Reply; escalated: boolean; ticket?: Ticket }>("POST", `/api/support/tickets/${ticket.id}/assistant`)
      .then((ai) => {
        if (ai.reply) setReplies((current) => current.some((reply) => String(reply.id) === String(ai.reply!.id)) ? current : [...current, ai.reply!]);
        if (ai.ticket) setTicket(ai.ticket);
      })
      .catch((aiError) => {
        aiAttemptedRef.current = null;
        setError(errorMessage(aiError));
      })
      .finally(() => setAiBusy(false));
  }, [ticket, replies, loading, user?.id, user?.role, aiBusy]);

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [replies]);

  if (!user) {
    return <div className="container mx-auto px-4 py-16 text-center"><p className="mb-3 text-muted-foreground">يجب تسجيل الدخول</p><Link href="/login" className="text-primary">تسجيل الدخول</Link></div>;
  }

  if (loading) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />جارٍ تحميل التذكرة من الخادم...</div>;
  }

  if (error && !ticket) {
    return <div className="container mx-auto px-4 py-16 text-center">
      <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>
      <button onClick={() => void load()} className="mr-2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">إعادة المحاولة</button>
      <Link href="/support" className="text-primary hover:underline">العودة للدعم</Link>
    </div>;
  }

  if (accessDenied || !ticket) {
    return <div className="container mx-auto px-4 py-16 text-center">
      <LockKeyhole className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
      <h1 className="mb-3 text-2xl font-bold">التذكرة غير متاحة</h1>
      <p className="mb-6 text-muted-foreground">قد لا تكون موجودة أو لا تملك صلاحية الوصول إليها.</p>
      <Link href="/support" className="text-primary hover:underline">العودة للدعم</Link>
    </div>;
  }

  const isAdmin = user.role === "admin";
  const canReply = ticket.status !== "closed";

  const sendReply = async () => {
    if (!content.trim() || saving || !canReply) return;
    setSaving(true);
    setError("");
    const newReply: Reply = {
      id: Date.now(),
      ticketId: ticket.id,
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      content: content.trim().slice(0, 5000),
      isAdmin,
      createdAt: new Date().toISOString(),
    };
    try {
      const update = isAdmin && (ticket.status === "open" || ticket.aiEscalated) ? [{ ...ticket, status: "in_progress" as const, aiEscalated: false, aiHandledByAdmin: true }] : [];
      const result = await api<{ items: Reply[] }>("POST", "/api/shared/satool_ticket_replies/ops", { add: [newReply] });
      setReplies((result.items || [...replies, newReply]).filter((r) => Number(r.ticketId) === ticket.id));
      if (update.length) {
        const changed = await api<{ items: Ticket[] }>("POST", "/api/shared/satool_tickets/ops", { update });
        setTicket(changed.items?.find((t) => Number(t.id) === ticket.id) || { ...ticket, status: "in_progress", aiEscalated: false, aiHandledByAdmin: true });
      }
      setContent("");
      if (!isAdmin && !ticket.aiEscalated) {
        setAiBusy(true);
        try {
          const ai = await api<{ reply?: Reply; escalated: boolean; ticket?: Ticket }>("POST", `/api/support/tickets/${ticket.id}/assistant`);
          if (ai.reply) setReplies((current) => [...current, ai.reply!]);
          if (ai.ticket) setTicket(ai.ticket);
        } catch (aiError) {
          setError(errorMessage(aiError));
        } finally {
          setAiBusy(false);
        }
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const closeTicket = async () => {
    if (!isAdmin || saving || ticket.status === "closed") return;
    setSaving(true);
    setError("");
    try {
      const r = await api<{ items: Ticket[] }>("POST", "/api/shared/satool_tickets/ops", { update: [{ ...ticket, status: "closed" }] });
      setTicket(r.items?.find((t) => Number(t.id) === ticket.id) || { ...ticket, status: "closed" });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const statusText = ticket.status === "open" ? "مفتوح" : ticket.status === "in_progress" ? "قيد المعالجة" : "مغلق";

  return (
    <div className="container mx-auto flex h-[calc(100vh-140px)] max-w-4xl flex-col px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/support" aria-label="العودة للدعم" className="rounded-full p-2 transition-colors hover:bg-secondary"><ChevronRight className="h-5 w-5" /></Link>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold sm:text-2xl">تذكرة #{ticket.id}: {ticket.subject}</h1>
            <p className="text-sm text-muted-foreground">بواسطة: {ticket.displayName || ticket.username} · الحالة: {ticket.aiEscalated ? "بانتظار الإدارة" : statusText}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ticket.aiEscalated && <span className="rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-500">بانتظار الإدارة</span>}
          {isAdmin && ticket.status !== "closed" && <button onClick={() => void closeTicket()} disabled={saving} className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400 disabled:opacity-50">إغلاق التذكرة</button>}
        </div>
      </div>

      {error && <div role="alert" className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>}

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card">
        <div ref={scrollRef} className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
          <div className="flex flex-col items-start">
            <div className="mb-1 flex items-center gap-2 text-sm text-muted-foreground"><UserIcon className="h-3 w-3" /><span>{ticket.displayName || ticket.username}</span><span className="text-xs opacity-50">{new Date(ticket.createdAt).toLocaleString("ar-EG")}</span></div>
            <div className="w-full rounded-2xl rounded-tr-none bg-secondary px-4 py-3 text-secondary-foreground">{ticket.message}</div>
          </div>
          <div className="my-4 border-t border-border" />
          {replies.map((reply) => {
            const mine = reply.userId === user.id;
            return <div key={reply.id} className={`flex flex-col ${mine ? "items-start" : "items-end"}`}>
              <div className="mb-1 flex items-center gap-2 text-sm text-muted-foreground">
                {reply.isAi ? <Bot className="h-3 w-3 text-emerald-500" /> : reply.isAdmin ? <Shield className="h-3 w-3 text-primary" /> : <UserIcon className="h-3 w-3" />}
                <span className={reply.isAi ? "font-bold text-emerald-500" : reply.isAdmin ? "font-bold text-primary" : ""}>{reply.isAi ? "مساعد SaTool" : reply.isAdmin ? "فريق الدعم" : (reply.displayName || reply.username)}</span>
                <span className="text-xs opacity-50">{new Date(reply.createdAt).toLocaleString("ar-EG")}</span>
              </div>
              <div className={`max-w-[90%] rounded-2xl px-4 py-3 ${reply.isAi ? "rounded-tl-none border border-emerald-500/25 bg-emerald-500/5" : mine ? "rounded-tr-none bg-secondary text-secondary-foreground" : "rounded-tl-none border border-primary/30 bg-primary/10"}`}>{reply.content}</div>
            </div>;
          })}
        </div>

        {aiBusy && <div className="flex items-center gap-2 border-t border-border bg-emerald-500/5 px-4 py-3 text-sm text-emerald-500"><Sparkles className="h-4 w-4 animate-pulse" />مساعد SaTool يراجع رسالتك ويجهّز الرد...</div>}
        {ticket.aiEscalated && !isAdmin && <div className="border-t border-border bg-amber-500/5 px-4 py-3 text-center text-xs text-amber-500">تم تحويل التذكرة إلى الإدارة. يمكنك إضافة تفاصيل أخرى وسيطلع عليها فريق الدعم.</div>}
        {canReply ? <div className="border-t border-border bg-background p-4">
          <div className="flex gap-2">
            <input type="text" maxLength={5000} className="min-w-0 flex-1 rounded-lg border border-border bg-card px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary" placeholder="اكتب ردك هنا..." value={content} onChange={(e) => setContent(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && void sendReply()} />
            <button onClick={() => void sendReply()} disabled={!content.trim() || saving} aria-label="إرسال الرد" className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4" />{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "إرسال"}</button>
          </div>
        </div> : <div className="border-t border-border bg-background p-4 text-center text-sm text-muted-foreground">هذه التذكرة مغلقة ولا يمكن الرد عليها.</div>}
      </div>
    </div>
  );
}
