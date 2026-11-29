import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { Trash2 } from "lucide-react";

import { readJSON } from "@/lib/safe-storage";
interface Message {
  id: number;
  userId: number;
  username: string;
  displayName: string;
  content: string;
  createdAt: string;
}

export default function AdminChat() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  useEffect(() => {
    try {
      const p = readJSON<any>("satool_chat_messages", []);
      if (Array.isArray(p)) setMessages(p);
    } catch { /* ignore */ }
  }, []);

  const deleteMessage = (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذه الرسالة؟")) return;
    const updated = messages.filter(msg => msg.id !== id);
    setMessages(updated);
    localStorage.setItem("satool_chat_messages", JSON.stringify(updated));
  };

  if (isLoading || !user || user.role !== "admin") return null;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/admin" className="text-muted-foreground hover:text-white transition-colors">
          ← العودة
        </Link>
        <h1 className="text-3xl font-bold text-white">إدارة الشات</h1>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="w-full text-right">
          <thead className="bg-secondary/50">
            <tr>
              <th className="p-4">المستخدم</th>
              <th className="p-4">الرسالة</th>
              <th className="p-4">التاريخ</th>
              <th className="p-4 text-left">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {messages.map(msg => (
              <tr key={msg.id} className="hover:bg-secondary/20">
                <td className="p-4 font-medium text-primary">{msg.displayName || msg.username}</td>
                <td className="p-4 max-w-md truncate">{msg.content}</td>
                <td className="p-4 text-muted-foreground text-sm">
                  {new Date(msg.createdAt).toLocaleString('ar-EG')}
                </td>
                <td className="p-4 text-left">
                  <button onClick={() => deleteMessage(msg.id)} className="p-1 text-red-400 hover:text-red-300">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {messages.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">لا توجد رسائل</div>
        )}
      </div>
    </div>
  );
}