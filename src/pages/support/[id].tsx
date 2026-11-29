import { useState, useEffect, useRef } from "react";
import { useRoute, Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { ChevronRight, Shield, User as UserIcon } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
const readList = (key: string): any[] => {
  try {
    const v = readJSON<any>(key, []);
    return Array.isArray(v) ? v : [];
  } catch { return []; }
};

interface Reply {
  id: number;
  ticketId: number;
  userId: number;
  username: string;
  displayName: string;
  content: string;
  isAdmin: boolean;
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
}

export default function TicketView() {
  const [, params] = useRoute("/support/:id");
  const ticketId = params?.id ? parseInt(params.id) : 0;
  const { user } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [content, setContent] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [accessDenied, setAccessDenied] = useState(false);

  // refresh when another user's changes arrive from the server
  const [syncTick, setSyncTick] = useState(0);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key && e.key.startsWith("satool_ticket")) setSyncTick((n) => n + 1); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!user) return;
    
    const tickets = readList("satool_tickets");
    const found = tickets.find((t: Ticket) => t.id === ticketId);
    
    // التحقق من صلاحية الوصول
    if (!found) {
      setAccessDenied(true);
      return;
    }
    
    // المستخدم العادي يرى فقط تذاكره، الأدمن يرى الكل
    if (user.role !== "admin" && found.userId !== user.id) {
      setAccessDenied(true);
      return;
    }
    
    setTicket(found);

    const allReplies = readList("satool_ticket_replies");
    const ticketReplies = allReplies.filter((r: Reply) => r.ticketId === ticketId);
    setReplies(ticketReplies);
    setAccessDenied(false);
  }, [ticketId, user, syncTick]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [replies]);

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">يجب تسجيل الدخول</p>
        <Link href="/login" className="text-primary">تسجيل الدخول</Link>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">⛔ غير مصرح</h1>
        <p className="text-muted-foreground mb-6">لا يمكنك الوصول إلى هذه التذكرة</p>
        <Link href="/support" className="text-primary hover:underline">العودة للدعم</Link>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">التذكرة غير موجودة</p>
        <Link href="/support" className="text-primary">العودة للدعم</Link>
      </div>
    );
  }

  const isAdmin = user.role === "admin";
  const canReply = ticket.status !== "closed";

  const sendReply = () => {
    if (!content.trim()) return;

    const newReply: Reply = {
      id: Date.now(),
      ticketId: ticket.id,
      userId: user.id,
      username: user.username,
      displayName: user.displayName,
      content: content.trim(),
      isAdmin: isAdmin,
      createdAt: new Date().toISOString(),
    };

    const allReplies = readList("satool_ticket_replies");
    const updated = [...allReplies, newReply];
    setReplies(prev => [...prev, newReply]);
    localStorage.setItem("satool_ticket_replies", JSON.stringify(updated));
    setContent("");

    if (isAdmin && ticket.status === "open") {
      const tickets = readList("satool_tickets");
      const updatedTickets = tickets.map((t: Ticket) =>
        t.id === ticket.id ? { ...t, status: "in_progress" } : t
      );
      localStorage.setItem("satool_tickets", JSON.stringify(updatedTickets));
      setTicket(prev => prev ? { ...prev, status: "in_progress" } : null);
    }
  };

  const closeTicket = () => {
    if (!isAdmin) return;
    const tickets = readList("satool_tickets");
    const updatedTickets = tickets.map((t: Ticket) =>
      t.id === ticket.id ? { ...t, status: "closed" } : t
    );
    localStorage.setItem("satool_tickets", JSON.stringify(updatedTickets));
    setTicket(prev => prev ? { ...prev, status: "closed" } : null);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl h-[calc(100vh-140px)] flex flex-col">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/support" className="p-2 hover:bg-secondary rounded-full transition-colors">
            <ChevronRight className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">تذكرة #{ticket.id}: {ticket.subject}</h1>
            <p className="text-muted-foreground text-sm">
              بواسطة: {ticket.displayName || ticket.username} | 
              الحالة: {ticket.status === "open" ? "مفتوح" : ticket.status === "in_progress" ? "قيد المعالجة" : "مغلق"}
            </p>
          </div>
        </div>
        {isAdmin && ticket.status !== "closed" && (
          <button
            onClick={closeTicket}
            className="px-4 py-2 bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg hover:bg-red-500/30 transition-colors"
          >
            إغلاق التذكرة
          </button>
        )}
      </div>

      <div className="flex-1 bg-card border border-border rounded-xl flex flex-col overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* الرسالة الأصلية */}
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2 mb-1 text-sm text-muted-foreground">
              <UserIcon className="w-3 h-3" />
              <span>{ticket.displayName || ticket.username}</span>
              <span className="text-xs opacity-50">
                {new Date(ticket.createdAt).toLocaleString('ar-EG')}
              </span>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-secondary text-secondary-foreground rounded-tr-none w-full">
              {ticket.message}
            </div>
          </div>

          <div className="border-t border-border my-4" />

          {/* الردود */}
          {replies.map((rep) => {
            const isMe = rep.userId === user.id;
            return (
              <div key={rep.id} className={`flex flex-col ${isMe ? "items-start" : "items-end"}`}>
                <div className="flex items-center gap-2 mb-1 text-sm text-muted-foreground">
                  {rep.isAdmin ? <Shield className="w-3 h-3 text-primary" /> : <UserIcon className="w-3 h-3" />}
                  <span className={rep.isAdmin ? "text-primary font-bold" : ""}>
                    {rep.isAdmin ? "فريق الدعم" : (rep.displayName || rep.username)}
                  </span>
                  <span className="text-xs opacity-50">
                    {new Date(rep.createdAt).toLocaleString('ar-EG')}
                  </span>
                </div>
                <div className={`px-4 py-3 rounded-2xl max-w-[85%] ${
                  isMe 
                    ? "bg-secondary text-secondary-foreground rounded-tr-none" 
                    : "bg-primary/20 text-white border border-primary/30 rounded-tl-none"
                }`}>
                  {rep.content}
                </div>
              </div>
            );
          })}
        </div>

        {canReply ? (
          <div className="p-4 bg-background border-t border-border">
            <div className="flex gap-2">
              <input
                type="text"
                className="flex-1 px-4 py-2 bg-card border border-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="اكتب ردك هنا..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendReply()}
              />
              <button
                onClick={sendReply}
                disabled={!content.trim()}
                className="px-4 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                إرسال الرد
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-background border-t border-border text-center text-muted-foreground">
            هذه التذكرة مغلقة ولا يمكن الرد عليها.
          </div>
        )}
      </div>
    </div>
  );
}