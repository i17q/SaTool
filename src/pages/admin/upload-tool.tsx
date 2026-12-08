import { useCallback, useEffect, useState } from "react";
import { Coins, Edit, Eye, EyeOff, Plus, RefreshCw, Trash2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import AdminShell, { box, btn, btn2, danger, inp } from "@/components/admin/AdminShell";

interface SharedTool {
  id: number | string;
  name: string;
  description: string;
  language: string;
  code: string;
  isPublic: boolean;
  price: number;
  userId: number;
  username?: string;
  uses?: number;
  createdAt?: string;
  featured?: boolean;
  fileId?: number;
  fileName?: string;
}

const blank = { name: "", description: "", language: "python", code: "", isPublic: true, price: 0, featured: false };

export default function AdminUploadTool() {
  const { user } = useAuth();
  const [tools, setTools] = useState<SharedTool[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setMsg("");
    try {
      const r = await api<{ items: SharedTool[] }>("GET", "/api/shared/satool_user_tools");
      setTools(r.items || []);
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const persist = async (next: SharedTool[]) => {
    const currentIds = new Set(tools.map((t) => String(t.id)));
    const nextIds = new Set(next.map((t) => String(t.id)));
    const add = next.filter((t) => !currentIds.has(String(t.id)));
    const update = next.filter((t) => currentIds.has(String(t.id)));
    const remove = tools.filter((t) => !nextIds.has(String(t.id))).map((t) => t.id);
    const r = await api<{ items: SharedTool[] }>("POST", "/api/shared/satool_user_tools/ops", { add, update, remove });
    setTools(r.items || []);
  };

  const submit = async () => {
    if (!user || saving) return;
    if (form.name.trim().length < 2 || form.description.trim().length < 5 || form.code.trim().length < 3) {
      setMsg("أدخل اسماً ووصفاً وكوداً صالحاً للأداة.");
      return;
    }
    if (form.code.length > 16000) { setMsg("الكود يتجاوز الحد المسموح (16,000 حرف)."); return; }
    const price = Math.max(0, Math.min(100000, Math.floor(Number(form.price) || 0)));
    const item: SharedTool = {
      id: editing ?? Date.now(),
      ...form,
      name: form.name.trim().slice(0, 80),
      description: form.description.trim().slice(0, 500),
      code: form.code.slice(0, 16000),
      price,
      userId: editing ? (tools.find((t) => String(t.id) === editing)?.userId ?? user.id) : user.id,
      username: editing ? (tools.find((t) => String(t.id) === editing)?.username ?? user.username) : user.username,
      uses: editing ? (tools.find((t) => String(t.id) === editing)?.uses ?? 0) : 0,
      createdAt: editing ? (tools.find((t) => String(t.id) === editing)?.createdAt ?? new Date().toISOString()) : new Date().toISOString(),
    };
    setSaving(true);
    setMsg("");
    try {
      const next = editing ? tools.map((t) => String(t.id) === editing ? item : t) : [...tools, item];
      await persist(next);
      setShowForm(false);
      setEditing(null);
      setForm(blank);
      setMsg(editing ? "تم تحديث الأداة على الخادم." : "تم نشر الأداة في مخزن المجتمع المحمي.");
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const edit = (tool: SharedTool) => {
    setEditing(String(tool.id));
    setForm({ name: tool.name, description: tool.description || "", language: tool.language || "python", code: tool.code || "", isPublic: tool.isPublic !== false, price: tool.price || 0, featured: !!tool.featured });
    setShowForm(true);
  };

  const remove = async (tool: SharedTool) => {
    if (!confirm(`حذف الأداة «${tool.name}» نهائياً؟`) || saving) return;
    setSaving(true);
    setMsg("");
    try {
      await persist(tools.filter((t) => String(t.id) !== String(tool.id)));
      setMsg("تم حذف الأداة من الخادم.");
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (tool: SharedTool) => {
    if (saving) return;
    setSaving(true);
    setMsg("");
    try {
      await persist(tools.map((t) => String(t.id) === String(tool.id) ? { ...t, isPublic: t.isPublic === false } : t));
      setMsg("تم تحديث ظهور الأداة.");
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => { setShowForm(false); setEditing(null); setForm(blank); };

  return (
    <AdminShell
      title="إدارة أدوات المجتمع"
      subtitle="إدارة الأدوات المنشورة من مكان واحد. الحفظ يتم على الخادم، وأكواد الأدوات المدفوعة تبقى خلف تحقق الشراء."
      msg={msg}
      actions={<button onClick={() => void load()} disabled={loading} className="rounded-xl border border-white/15 px-3 py-2 text-sm text-white disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button>}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-bold">الأدوات المنشورة</h2><p className="text-sm text-muted-foreground">{tools.length} أداة في المخزن المشترك</p></div>
        <button className={btn} onClick={() => { cancel(); setShowForm(true); }}><Plus className="ml-1 inline h-4 w-4" /> أداة جديدة</button>
      </div>

      {showForm && <section className={`${box} space-y-4`}>
        <div className="flex items-center justify-between gap-3"><h3 className="font-bold">{editing ? "تعديل الأداة" : "نشر أداة إدارية"}</h3><button className={btn2} onClick={cancel}>إلغاء</button></div>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">اسم الأداة<input className={inp} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="space-y-1 text-sm">الوصف<input className={inp} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <label className="space-y-1 text-sm">لغة البرمجة<select className={inp} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>{["python", "javascript", "html", "css", "bash", "php", "json", "text"].map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
          <label className="space-y-1 text-sm">السعر بالنقاط<input className={inp} type="number" min={0} max={100000} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></label>
        </div>
        <label className="block space-y-1 text-sm">الكود<textarea className={`${inp} min-h-56 font-mono`} dir="ltr" maxLength={16000} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></label>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} /> ظاهرة في المجتمع</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> مميزة</label>
        </div>
        <button className={btn} disabled={saving} onClick={() => void submit()}>{saving ? "جارٍ الحفظ..." : editing ? "حفظ التعديلات" : "نشر الأداة"}</button>
      </section>}

      <section className="grid gap-3 md:grid-cols-2">
        {tools.map((tool) => <article key={String(tool.id)} className={box}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><h3 className="font-bold">{tool.name}</h3><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{tool.description || "بدون وصف"}</p></div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${tool.isPublic === false ? "bg-secondary text-muted-foreground" : "bg-emerald-500/10 text-emerald-400"}`}>{tool.isPublic === false ? "خاصة" : "عامة"}</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded-lg bg-secondary px-2 py-1">{tool.language || "غير محدد"}</span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2 py-1"><Coins className="h-3 w-3" />{tool.price || 0} نقطة</span>
            <span className="rounded-lg bg-secondary px-2 py-1">المالك: {tool.username || `#${tool.userId}`}</span>
            {tool.featured && <span className="rounded-lg bg-amber-500/10 px-2 py-1 text-amber-400">مميزة</span>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={btn2} onClick={() => edit(tool)}><Edit className="ml-1 inline h-3.5 w-3.5" /> تعديل</button>
            <button className={btn2} onClick={() => void toggleVisibility(tool)}><Eye className="ml-1 inline h-3.5 w-3.5" />{tool.isPublic === false ? "إظهار" : "إخفاء"}</button>
            <button className={danger} onClick={() => void remove(tool)}><Trash2 className="ml-1 inline h-3.5 w-3.5" /> حذف</button>
          </div>
        </article>)}
      </section>
      {!loading && tools.length === 0 && <div className={`${box} py-10 text-center text-sm text-muted-foreground`}>لا توجد أدوات في المخزن حالياً.</div>}
      {loading && <div className={`${box} py-10 text-center text-sm text-muted-foreground`}>جارٍ تحميل الأدوات...</div>}
    </AdminShell>
  );
}
