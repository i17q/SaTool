import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

interface Item { id: number; who: string; method: string; path: string; detail: string; at: string }

// what a change is called for a person reading the log
const LABELS: [RegExp, string][] = [
  [/^\/api\/admin\/users\/\d+\/plan/, "منح خطة لمستخدم"], [/^\/api\/admin\/users\/\d+\/points/, "تعديل نقاط مستخدم"],
  [/^\/api\/admin\/users\/\d+$/, "تعديل أو حذف مستخدم"], [/^\/api\/admin\/maintenance\/extend/, "تمديد الصيانة"], [/^\/api\/admin\/maintenance/, "تعديل إعدادات الصيانة"],
  [/^\/api\/admin\/chat\/reports/, "معالجة بلاغ دردشة"], [/^\/api\/admin\/chat\/mute/, "كتم أو رفع كتم"], [/^\/api\/admin\/chat\/filter/, "تعديل فلتر الكلمات"],
  [/^\/api\/admin\/chat\/warnings/, "تصفير التحذيرات"], [/^\/api\/admin\/roulette/, "تعديل الروليت"], [/^\/api\/admin\/economy/, "تعديل أسعار الخطط"],
  [/^\/api\/admin\/config\//, "تعديل إعدادات الموقع"], [/^\/api\/admin\/codes/, "أكواد الشحن"], [/^\/api\/admin\/treasury/, "الخزينة"],
  [/^\/api\/admin\/learn/, "إدارة التعلم والشهادات"], [/^\/api\/admin\/events/, "مراجعة مشاركات الفعالية"],
];
const label = (p: string) => LABELS.find(([re]) => re.test(p))?.[1] || p;
const VERB: Record<string, string> = { POST: "إضافة/تنفيذ", PUT: "تعديل", PATCH: "تعديل", DELETE: "حذف" };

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
