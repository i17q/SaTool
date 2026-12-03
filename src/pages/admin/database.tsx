import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, btn2 } from "@/components/admin/AdminShell";

const LABEL: Record<string, string> = { users: "المستخدمون", user_kv: "بيانات المستخدمين", shared_items: "العناصر المشتركة والإعدادات", points_log: "سجل النقاط", chat_messages: "رسائل الدردشة", notifications: "الإشعارات", tool_purchases: "مشتريات الأدوات", user_plans: "الاشتراكات", learn_progress: "تقدم التعلم", learn_exams: "الاختبارات والشهادات", user_files: "ملفات المستخدمين", team_members: "أعضاء الفرق", event_entries: "مشاركات الفعاليات", visitors: "الزوار" };

export default function AdminDatabasePage() {
  const [tables, setTables] = useState<{ name: string; rows: number; exportable: boolean }[] | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { api<{ tables: any[] }>("GET", "/api/admin/database").then((r) => setTables(r.tables)).catch((e) => setMsg(errorMessage(e))); }, []);
  const backup = async () => {
    try {
      const r = await api<any>("GET", "/api/admin/database/backup");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: "application/json" })); a.download = `satool-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { setMsg(errorMessage(e)); }
  };
  const download = async (t: string) => {
    try {
      const r = await api<any>("GET", `/api/admin/database/export/${t}`);
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" })); a.download = `satool-${t}-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { setMsg(errorMessage(e)); }
  };
  const total = tables?.reduce((s, t) => s + t.rows, 0) ?? 0;
  return (
    <AdminShell title="قاعدة البيانات" subtitle="أرقام حقيقية من قاعدة بيانات السيرفر. التصدير لا يتضمن كلمات المرور ولا مفاتيح المصادقة." msg={msg} actions={<button onClick={backup} className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">نسخة احتياطية كاملة</button>}>
      <div className={`${box} text-sm text-muted-foreground`}>النسخ الاحتياطي الكامل لقاعدة Supabase يتم من لوحة Supabase نفسها (Database، ثم Backups). التصدير هنا للمراجعة والتحليل.</div>
      <div className={`${box} p-0`}>
        {tables === null ? <p className="p-6 text-center text-muted-foreground">جارٍ التحميل</p> : (
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="p-3 text-start">الجدول</th><th className="p-3 text-start">عدد السجلات</th><th className="p-3" /></tr></thead>
            <tbody>{tables.map((t) => (
              <tr key={t.name} className="border-b border-border last:border-0"><td className="p-3">{LABEL[t.name] || t.name} <code className="text-xs text-muted-foreground">{t.name}</code></td><td className="p-3">{t.rows.toLocaleString("ar")}</td><td className="p-3 text-end">{t.exportable && <button className={btn2} onClick={() => download(t.name)}>تصدير JSON</button>}</td></tr>
            ))}</tbody>
            <tfoot><tr><td className="p-3 font-bold">الإجمالي</td><td className="p-3 font-bold">{total.toLocaleString("ar")}</td><td /></tr></tfoot>
          </table>
        )}
      </div>
    </AdminShell>
  );
}
