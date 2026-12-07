import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";
import { label, VERB } from "@/lib/audit-labels";

interface Item { id: number; who: string; method: string; path: string; detail: string; at: string }

export default function AdminAudit() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api<{ items: Item[] }>("GET", "/api/admin/audit?limit=300").then((r) => setItems(r.items)).catch((e) => setMsg(errorMessage(e))), []);
  useEffect(() => { load(); }, [load]);
  const shown = (items || []).filter((i) => !q.trim() || `${i.who} ${label(i.path)} ${i.detail}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <AdminShell title="سجل نشاط الإدارة" subtitle="كل تغيير ناجح من لوحة الإدارة يُسجَّل تلقائياً. كلمات المرور والرموز لا تُحفظ." msg={msg}>
      <div className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث بالاسم أو العملية" className="w-full max-w-xs rounded-lg border border-border bg-background px-3 py-2 text-sm" />
        <button onClick={load} className={btn2}>تحديث</button>
      </div>
      <div className={`${box} divide-y divide-border p-0`}>
        {items === null && <p className="p-6 text-center text-muted-foreground">جارٍ التحميل</p>}
        {items && shown.length === 0 && <p className="p-6 text-center text-muted-foreground">لا توجد عمليات مسجلة.</p>}
        {shown.map((i) => (
          <div key={i.id} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-4 py-3 text-sm">
            <span className="w-40 shrink-0 text-xs text-muted-foreground">{new Date(i.at).toLocaleString("ar")}</span>
            <b className="w-28 shrink-0 truncate">{i.who}</b>
            <span className="min-w-0 flex-1"><span className="text-muted-foreground">{VERB[i.method] || i.method}</span> {label(i.path)}
              <span className="block truncate text-xs text-muted-foreground" dir="ltr" title={i.detail}>{i.path} {i.detail !== "{}" && i.detail}</span></span>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
