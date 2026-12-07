import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { ExternalLink } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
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

export default function AdminTickets() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  // Tickets are currently browser-local; do not imply cross-device/server synchronization.
  useEffect(() => {
    const p = readJSON<any>("satool_tickets", []);
    if (Array.isArray(p)) setTickets(p);
  }, []);

  const updateStatus = (id: number, status: "open" | "in_progress" | "closed") => {
    const updated = tickets.map(ticket =>
      ticket.id === id ? { ...ticket, status } : ticket
    );
    setTickets(updated);
    localStorage.setItem("satool_tickets", JSON.stringify(updated));
  };

  if (isLoading || !user || user.role !== "admin") return null;

  const getStatusClass = (status: string) => {
    switch (status) {
      case "open": return "bg-blue-500/10 text-blue-500";
      case "in_progress": return "bg-amber-500/10 text-amber-500";
      case "closed": return "bg-primary/10 text-primary";
      default: return "";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "open": return "مفتوح";
      case "in_progress": return "قيد المعالجة";
      case "closed": return "مغلق";
      default: return status;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/admin" className="text-muted-foreground hover:text-white transition-colors">
          ← العودة
        </Link>
        <h1 className="text-3xl font-bold text-white">إدارة التذاكر</h1>
      </div>

      <div className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
        <strong>تنبيه مهم:</strong> نظام التذاكر الحالي يحفظ البيانات في المتصفح (localStorage)، وليس في قاعدة بيانات السيرفر. لذلك هذه القائمة محلية لهذا الجهاز والمتصفح فقط، وتغيير الحالة هنا لا يصل إلى بقية المستخدمين أو الأجهزة. لا تعتمد عليها كسجل دعم رسمي إلى أن يتم ربط التذاكر بواجهة API وقاعدة بيانات مشتركة.
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-secondary/50">
            <tr>
              <th className="p-4">رقم</th>
              <th className="p-4">الموضوع</th>
              <th className="p-4">المستخدم</th>
              <th className="p-4">التاريخ</th>
              <th className="p-4">الحالة</th>
              <th className="p-4 text-left">تغيير الحالة</th>
              <th className="p-4 text-left">عرض</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tickets.map(ticket => (
              <tr key={ticket.id} className="hover:bg-secondary/20">
                <td className="p-4 font-medium">#{ticket.id}</td>
                <td className="p-4">{ticket.subject}</td>
                <td className="p-4 text-muted-foreground">{ticket.displayName || ticket.username}</td>
                <td className="p-4 text-muted-foreground text-sm">
                  {new Date(ticket.createdAt).toLocaleDateString('ar-EG')}
                </td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded ${getStatusClass(ticket.status)}`}>
                    {getStatusText(ticket.status)}
                  </span>
                </td>
                <td className="p-4 text-left">
                  <select
                    value={ticket.status}
                    onChange={(e) => updateStatus(ticket.id, e.target.value as any)}
                    className="px-2 py-1 text-sm rounded bg-background border border-border text-white"
                  >
                    <option value="open">مفتوح</option>
                    <option value="in_progress">قيد المعالجة</option>
                    <option value="closed">مغلق</option>
                  </select>
                </td>
                <td className="p-4 text-left">
                  <Link href={`/support/${ticket.id}`}>
                    <button className="p-1 text-primary hover:text-primary/80">
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {tickets.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">لا توجد تذاكر</div>
        )}
      </div>
    </div>
  );
}