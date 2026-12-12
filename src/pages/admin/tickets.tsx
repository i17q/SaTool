import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";
import { ExternalLink, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box } from "@/components/admin/AdminShell";
import { useAuth } from "@/lib/auth";

interface Ticket {
  id: number;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "closed";
  userId: number;
  username: string;
  displayName: string;
  createdAt: string;
  aiEscalated?: boolean;
}

export default function AdminTickets() {
  const { user: viewer } = useAuth();
  const canDeleteTicket = viewer?.role === "admin" || viewer?.role === "moderator";
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setMsg("");
    try {
      const r = await api<{ items: Ticket[] }>("GET", "/api/shared/satool_tickets");
      setTickets(r.items || []);
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const updateStatus = async (ticket: Ticket, status: Ticket["status"]) => {
    if (savingId !== null || ticket.status === status) return;
    setSavingId(ticket.id);
    setMsg("");
    try {
      const r = await api<{ items: Ticket[] }>("POST", "/api/shared/satool_tickets/ops", {
        update: [{ ...ticket, status, aiEscalated: false, aiHandledByAdmin: true }],
      });
      setTickets(r.items || []);
      setMsg("تم تحديث حالة التذكرة على الخادم وإشعار صاحبها.");
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setSavingId(null);
    }
  };

  const deleteTicket = async (ticket: Ticket) => {
    if (!window.confirm(`تأكيد حذف التذكرة #${ticket.id} نهائياً؟ سيتم حذف جميع ردودها أيضاً.`)) return;
    setDeletingId(ticket.id);
    setMsg("");
    try {
      await api("DELETE", `/api/admin/tickets/${ticket.id}`);
      setTickets((current) => current.filter((item) => item.id !== ticket.id));
      setMsg(`تم حذف التذكرة #${ticket.id} وجميع ردودها.`);
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setDeletingId(null);
    }
  };

  const statusText = (ticket: Ticket) => ticket.aiEscalated ? "بانتظار تدخل الإدارة" : ticket.status === "open" ? "مفتوح" : ticket.status === "in_progress" ? "قيد المعالجة" : ticket.status === "closed" ? "مغلق" : ticket.status;
  const statusClass = (status: string) => status === "open" ? "bg-blue-500/10 text-blue-400" : status === "in_progress" ? "bg-amber-500/10 text-amber-400" : "bg-primary/10 text-primary";

  return (
    <AdminShell title="إدارة تذاكر الدعم" subtitle="تذاكر مشتركة محفوظة في قاعدة بيانات الخادم. تغييرات الحالة تصل لصاحب التذكرة وتُرسل له إشعاراً." msg={msg} actions={<button onClick={() => void load()} disabled={loading} className="rounded-xl border border-white/15 px-3 py-2 text-sm text-white disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button>}>
      <div className={`${box} overflow-x-auto p-0`}>
        <table className="w-full min-w-[760px] text-right text-sm">
          <thead className="bg-secondary/50"><tr>
            <th className="p-4">رقم</th><th className="p-4">الموضوع</th><th className="p-4">المستخدم</th><th className="p-4">التاريخ</th><th className="p-4">الحالة</th><th className="p-4">تغيير الحالة</th><th className="p-4">عرض</th><th className="p-4">حذف</th>
          </tr></thead>
          <tbody className="divide-y divide-border">
            {tickets.map((ticket) => <tr key={ticket.id} className="hover:bg-secondary/20">
              <td className="p-4 font-medium">{ticket.aiEscalated ? <span className="text-amber-500">● </span> : null}#{ticket.id}</td>
              <td className="max-w-[260px] p-4"><div className="font-semibold">{ticket.subject}{ticket.aiEscalated && <span className="mr-2 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-500">تصعيد من المساعد</span>}</div><div className="mt-1 line-clamp-2 text-xs text-muted-foreground">{ticket.message}</div></td>
              <td className="p-4 text-muted-foreground">{ticket.displayName || ticket.username}</td>
              <td className="p-4 text-xs text-muted-foreground">{new Date(ticket.createdAt).toLocaleDateString("ar-EG")}</td>
              <td className="p-4"><span className={`rounded-full px-2.5 py-1 text-xs ${statusClass(ticket.status)}`}>{statusText(ticket)}</span></td>
              <td className="p-4"><select aria-label={`حالة التذكرة ${ticket.id}`} disabled={savingId === ticket.id} value={ticket.status} onChange={(e) => void updateStatus(ticket, e.target.value as Ticket["status"])} className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs">
                <option value="open">مفتوح</option><option value="in_progress">قيد المعالجة</option><option value="closed">مغلق</option>
              </select>{savingId === ticket.id && <Loader2 className="mr-2 inline h-3 w-3 animate-spin" />}</td>
              <td className="p-4"><Link aria-label={`فتح التذكرة ${ticket.id}`} href={`/support/${ticket.id}`} className="inline-flex rounded-lg p-2 text-primary hover:bg-primary/10"><ExternalLink className="h-4 w-4" /></Link></td>\n              <td className="p-4"><button type="button" aria-label={`حذف التذكرة ${ticket.id}`} title="حذف التذكرة نهائياً" disabled={deletingId === ticket.id || !canDeleteTicket} onClick={() => void deleteTicket(ticket)} className="inline-flex rounded-lg p-2 text-red-400 hover:bg-red-500/10 disabled:opacity-50">{deletingId === ticket.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}</button></td>
            </tr>)}
          </tbody>
        </table>
        {!loading && tickets.length === 0 && <div className="p-8 text-center text-muted-foreground">لا توجد تذاكر دعم حالياً</div>}
        {loading && <div className="p-8 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />جارٍ تحميل التذاكر...</div>}
      </div>
    </AdminShell>
  );
}
