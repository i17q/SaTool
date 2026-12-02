import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, inp, btn2, danger } from "@/components/admin/AdminShell";

interface Msg { id: number; channelId: string; userId: number; userName: string; userRole: string; content: string; timestamp: string }
const NAMES: Record<string, string> = { challenges: "التحديات العامة", general: "عامة", support: "الدعم", lessons: "الدروس", security: "الأمن", programming: "البرمجة", projects: "المشاريع", games: "ألعاب", ideas: "أفكار", "team-blue": "الفريق الأزرق", "team-red": "الفريق الأحمر" };

export default function AdminChatPage() {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [channels, setChannels] = useState<string[]>([]);
  const [channel, setChannel] = useState("");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api<{ messages: Msg[]; channels: string[] }>("GET", `/api/admin/chat/messages${channel ? `?channel=${channel}` : ""}`).then((r) => { setMsgs(r.messages); setChannels(r.channels); }).catch((e) => setMsg(errorMessage(e))), [channel]);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  const del = async (m: Msg) => { if (!confirm("حذف هذه الرسالة؟")) return; try { await api("DELETE", `/api/chat/messages/${m.id}`); load(); } catch (e) { setMsg(errorMessage(e)); } };
  const mute = async (m: Msg) => {
    const minutes = Number(prompt(`كتم ${m.userName} لكم دقيقة؟`, "30"));
    if (!minutes) return;
    try { await api("POST", "/api/admin/chat/mute", { userId: m.userId, minutes, reason: "مخالفة قواعد الدردشة" }); setMsg(`تم كتم ${m.userName} لمدة ${minutes} دقيقة`); } catch (e) { setMsg(errorMessage(e)); }
  };
  const shown = (msgs ?? []).filter((m) => !q.trim() || `${m.content} ${m.userName}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <AdminShell title="إدارة الدردشة" subtitle="آخر 200 رسالة من قاعدة البيانات. الحذف والكتم يسريان فوراً على الجميع." msg={msg}>
      <div className="flex flex-wrap gap-2">
        <select value={channel} onChange={(e) => setChannel(e.target.value)} className={`${inp} max-w-[12rem]`}><option value="">كل القنوات</option>{channels.map((c) => <option key={c} value={c}>{NAMES[c] || c}</option>)}</select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث في الرسائل أو الأسماء" className={`${inp} max-w-xs`} />
        <button onClick={load} className={btn2}>تحديث</button>
      </div>
      <div className={`${box} divide-y divide-border p-0`}>
        {msgs === null && <p className="p-6 text-center text-muted-foreground">جارٍ التحميل</p>}
        {msgs && shown.length === 0 && <p className="p-6 text-center text-muted-foreground">لا توجد رسائل مطابقة.</p>}
        {shown.map((m) => (
          <div key={m.id} className="flex items-start justify-between gap-3 p-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><b className="text-foreground">{m.userName}</b><span>{NAMES[m.channelId] || m.channelId}</span><span>{new Date(m.timestamp).toLocaleString("ar")}</span></div>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.content}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              {m.userRole !== "admin" && <button onClick={() => mute(m)} className={btn2}>كتم</button>}
              <button onClick={() => del(m)} className={danger}>حذف</button>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
