import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AdminShell, { box, inp, btn2, danger } from "@/components/admin/AdminShell";

interface Msg { id: number; channelId: string; userId: number; userName: string; userRole: string; content: string; timestamp: string }
const NAMES: Record<string, string> = { challenges: "التحديات العامة", general: "عامة", support: "الدعم", lessons: "الدروس", security: "الأمن", programming: "البرمجة", projects: "المشاريع", games: "ألعاب", ideas: "أفكار", "team-blue": "الفريق الأزرق", "team-red": "الفريق الأحمر" };

interface Report { id: number; reporter: string; reportedName: string; snippet: string; reason: string; channel: string; at: string }

function Reports({ onMsg }: { onMsg: (m: string) => void }) {
  const [items, setItems] = useState<Report[] | null>(null);
  const load = useCallback(() => api<{ items: Report[] }>("GET", "/api/admin/chat/reports").then((r) => setItems(r.items)).catch((e) => onMsg(errorMessage(e))), [onMsg]);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);
  const act = async (id: number, action: "delete" | "mute" | "dismiss") => {
    try { await api("POST", `/api/admin/chat/reports/${id}`, { action }); onMsg(action === "dismiss" ? "تم تجاهل البلاغ" : action === "delete" ? "حُذفت الرسالة" : "حُذفت الرسالة وكُتم صاحبها"); load(); }
    catch (e) { onMsg(errorMessage(e)); }
  };
  return (
    <section className={`${box} space-y-3`}>
      <h2 className="font-bold">بلاغات الأعضاء {items && items.length > 0 && <span className="rounded-full bg-red-500/20 px-2 text-sm text-red-400">{items.length}</span>}</h2>
      {items === null ? <p className="text-sm text-muted-foreground">جارٍ التحميل</p> : items.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد بلاغات مفتوحة.</p> : (
        <ul className="divide-y divide-border">
          {items.map((r) => (
            <li key={r.id} className="space-y-2 py-3">
              <div className="text-sm"><b>{r.reportedName}</b> <span className="text-muted-foreground">({r.channel}) بلّغ عنه {r.reporter} • {new Date(r.at).toLocaleString("ar")}</span></div>
              <p className="rounded-lg bg-secondary/30 px-3 py-2 text-sm" dir="auto">{r.snippet}</p>
              {r.reason && <p className="text-xs text-muted-foreground">السبب: {r.reason}</p>}
              <div className="flex flex-wrap gap-2">
                <button onClick={() => act(r.id, "delete")} className={danger}>حذف الرسالة</button>
                <button onClick={() => act(r.id, "mute")} className={danger}>حذف وكتم صاحبها</button>
                <button onClick={() => act(r.id, "dismiss")} className={btn2}>لا مخالفة</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AdminChatPage() {
  const { user } = useAuth();
  // moderators cannot mute other staff; the server refuses it too
  const canMute = (role: string) => role !== "admin" && (user?.role === "admin" || (role !== "moderator"));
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
      <Reports onMsg={setMsg} />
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
              {canMute(m.userRole) && <button onClick={() => mute(m)} className={btn2}>كتم</button>}
              <button onClick={() => del(m)} className={danger}>حذف</button>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
