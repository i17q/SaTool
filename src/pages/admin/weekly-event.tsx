import { useEffect, useState, useCallback } from "react";
import { api, errorMessage, API_BASE, getToken } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface Step { title: string; description: string; conditions: string }
interface Form {
  id: string; title: string; description: string; challenge: string;
  startsAt: string; endsAt: string; rewardPoints: number; badge: string;
  participationPoints: number; submissionPoints: number; published: boolean; steps: Step[];
}
interface Entry {
  id: number; userId: number; username: string; displayName: string; status: "pending" | "approved" | "rejected";
  score: number | null; bonus: number; code: string; fileName: string; hasFile?: boolean; submittedAt: string;
}

const downloadFile = async (en: { id: number; fileName: string }) => {
  const r = await fetch(`${API_BASE}/api/admin/events/entries/${en.id}/file`, { headers: { Authorization: `Bearer ${getToken() || ""}` } });
  if (!r.ok) return alert("تعذر تحميل الملف");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(await r.blob()); a.download = en.fileName || "file"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const template = (): Form => {
  const start = new Date(); start.setHours(12, 0, 0, 0);
  const end = new Date(start.getTime() + 3 * 86400_000); end.setHours(23, 59, 0, 0);
  return {
    id: `week-${Date.now()}`,
    title: "تحدّي الأسبوع: بناء قاعدة بيانات دائمة",
    description: "ابنِ قاعدة بيانات دائمة باستخدام SQLite أو JSON واربطها بواجهة أمامية بسيطة.",
    challenge: "اكتب نظاماً يحفظ البيانات بشكل دائم، مع إضافة وحذف وبحث، وشرح قصير لطريقة العمل.",
    startsAt: toLocalInput(start.toISOString()), endsAt: toLocalInput(end.toISOString()),
    rewardPoints: 500, badge: "باني قواعد البيانات", participationPoints: 150, submissionPoints: 100, published: true,
    steps: [
      { title: "الشروط", description: "اقرأ الشروط قبل البدء", conditions: "يجب أن يكون الكود أصلياً\nيجب أن يعمل بدون أخطاء\nأضف تعليقات توضيحية" },
      { title: "التسليم", description: "أرسل الحل أو ارفع الملف", conditions: "اكتب الكود في المحرر أو ارفق ملفاً\nتأكد من تجربة الحل قبل الإرسال" },
    ],
  };
};

const fromServer = (c: any): Form => ({
  id: String(c.id), title: c.title || "", description: c.description || "", challenge: c.challenge || "",
  startsAt: toLocalInput(c.startsAt), endsAt: toLocalInput(c.endsAt),
  rewardPoints: Number(c.rewardPoints) || 0, badge: c.badge || "",
  participationPoints: Number(c.participationPoints) || 0, submissionPoints: Number(c.submissionPoints) || 0,
  published: c.published !== false,
  steps: (Array.isArray(c.steps) ? c.steps : []).map((s: any) => ({ title: s.title || "", description: s.description || "", conditions: (s.conditions || []).join("\n") })),
});

export default function AdminWeeklyEvent() {
  const { user: viewer } = useAuth();
  const canEditEvent = viewer?.role === "admin" || viewer?.role === "moderator";
  const [form, setForm] = useState<Form | null>(null);
  const [exists, setExists] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [edits, setEdits] = useState<Record<number, { score: string; bonus: string }>>({});

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3500); };

  const load = useCallback(async () => {
    try {
      const { config } = await api<{ config: Record<string, any> }>("GET", "/api/config");
      if (config.weekly_event?.id) { setForm(fromServer(config.weekly_event)); setExists(true); }
      else { setForm(template()); setExists(false); }
      const r = await api<{ entries: Entry[] }>("GET", "/api/admin/events/entries");
      setEntries(r.entries);
    } catch (e) { flash(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (!form) return <p className="p-6 text-muted-foreground">جارٍ التحميل...</p>;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...form, [k]: v });
  const setStep = (i: number, patch: Partial<Step>) => set("steps", form.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const save = async (asNew: boolean) => {
    const s = new Date(form.startsAt).getTime(), e = new Date(form.endsAt).getTime();
    if (!form.title.trim()) return flash("اكتب عنوان الحدث");
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return flash("تاريخ النهاية يجب أن يكون بعد البداية");
    if (asNew && exists && !window.confirm("نشر حدث جديد يستبدل الحالي ويبدأ مشاركات جديدة. متابعة؟")) return;
    setBusy(true);
    try {
      const id = asNew ? `week-${Date.now()}` : form.id;
      await api("PUT", "/api/admin/config/weekly_event", {
        value: {
          id, title: form.title.trim(), description: form.description.trim(), challenge: form.challenge.trim(),
          startsAt: new Date(s).toISOString(), endsAt: new Date(e).toISOString(),
          rewardPoints: form.rewardPoints, badge: form.badge.trim(), participationPoints: form.participationPoints,
          submissionPoints: form.submissionPoints, published: form.published,
          steps: form.steps.filter((x) => x.title.trim()).map((x) => ({ title: x.title.trim(), description: x.description.trim(), conditions: x.conditions.split("\n").map((c) => c.trim()).filter(Boolean) })),
        },
      });
      flash(asNew ? "تم نشر الحدث الجديد وإرسال إشعار للجميع" : "تم حفظ التعديلات");
      await load();
    } catch (err) { flash(errorMessage(err)); }
    setBusy(false);
  };

  const review = async (en: Entry, status: "approved" | "rejected") => {
    const ed = edits[en.id] || { score: en.score?.toString() ?? "", bonus: String(en.bonus) };
    try {
      await api("POST", `/api/admin/events/entries/${en.id}/review`, { status, score: ed.score === "" ? null : Number(ed.score), bonus: Number(ed.bonus) || 0 });
      flash(status === "approved" ? "تم قبول المشاركة" : "تم رفض المشاركة");
      load();
    } catch (err) { flash(errorMessage(err)); }
  };

  const input = "w-full px-3 py-2 bg-background border border-border rounded-lg text-white text-sm outline-none focus:ring-2 focus:ring-primary";
  const label = "block text-xs text-muted-foreground mb-1";

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-8 text-white">
      <div>
        <h1 className="text-2xl font-bold">حدث الأسبوع</h1>
        <p className="text-sm text-muted-foreground">ما تنشره هنا يظهر في الصفحة الرئيسية وصفحة المسابقات لجميع الأعضاء، وتصلهم إشعارات عند نشر حدث جديد.</p>
      </div>
      {msg && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-card border border-primary/50 rounded-lg px-5 py-3 z-50 text-sm">{msg}</div>}

      <section className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">{exists ? "الحدث الحالي" : "إنشاء الحدث الأول"}</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} /> ظاهر للأعضاء</label>
        </div>
        <div><label className={label}>العنوان</label><input className={input} value={form.title} onChange={(e) => set("title", e.target.value)} /></div>
        <div><label className={label}>وصف مختصر</label><input className={input} value={form.description} onChange={(e) => set("description", e.target.value)} /></div>
        <div><label className={label}>نص التحدي</label><textarea rows={3} className={input} value={form.challenge} onChange={(e) => set("challenge", e.target.value)} /></div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className={label}>البداية</label><input type="datetime-local" className={input} value={form.startsAt} onChange={(e) => set("startsAt", e.target.value)} /></div>
          <div><label className={label}>النهاية</label><input type="datetime-local" className={input} value={form.endsAt} onChange={(e) => set("endsAt", e.target.value)} /></div>
        </div>
        <div className="grid sm:grid-cols-4 gap-4">
          <div><label className={label}>نقاط المشاركة</label><input type="number" min={0} max={5000} className={input} value={form.participationPoints} onChange={(e) => set("participationPoints", Number(e.target.value))} /></div>
          <div><label className={label}>نقاط التسليم</label><input type="number" min={0} max={5000} className={input} value={form.submissionPoints} onChange={(e) => set("submissionPoints", Number(e.target.value))} /></div>
          <div><label className={label}>جائزة الفائز (نقاط)</label><input type="number" min={0} className={input} value={form.rewardPoints} onChange={(e) => set("rewardPoints", Number(e.target.value))} /></div>
          <div><label className={label}>الشارة</label><input className={input} value={form.badge} onChange={(e) => set("badge", e.target.value)} /></div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">الخطوات والشروط</h3>
            {form.steps.length < 6 && <button className="text-xs text-primary" onClick={() => set("steps", [...form.steps, { title: "", description: "", conditions: "" }])}>+ خطوة</button>}
          </div>
          {form.steps.map((s, i) => (
            <div key={i} className="bg-black/20 rounded-xl p-3 space-y-2">
              <div className="flex gap-2">
                <input className={input} placeholder="عنوان الخطوة" value={s.title} onChange={(e) => setStep(i, { title: e.target.value })} />
                <button className="text-xs text-red-400 px-2" onClick={() => set("steps", form.steps.filter((_, j) => j !== i))}>حذف</button>
              </div>
              <input className={input} placeholder="وصف" value={s.description} onChange={(e) => setStep(i, { description: e.target.value })} />
              <textarea rows={3} className={input} placeholder="الشروط (شرط في كل سطر)" value={s.conditions} onChange={(e) => setStep(i, { conditions: e.target.value })} />
            </div>
          ))}
        </div>

        <div className="flex gap-3 flex-wrap">
          {exists && <button disabled={busy || !canEditEvent} onClick={() => save(false)} className="px-5 py-2 bg-primary rounded-lg font-bold disabled:opacity-50">حفظ التعديلات</button>}
          <button disabled={busy || !canEditEvent} onClick={() => save(true)} className="px-5 py-2 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-lg font-bold disabled:opacity-50">{exists ? "نشر كحدث جديد" : "نشر الحدث"}</button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">مشاركات الحدث ({entries.length})</h2>
        {entries.length === 0 && <p className="text-sm text-muted-foreground">لا توجد مشاركات بعد.</p>}
        {entries.map((en) => {
          const ed = edits[en.id] || { score: en.score?.toString() ?? "", bonus: String(en.bonus) };
          return (
            <div key={en.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <div className="font-bold">{en.displayName} <span className="text-xs text-muted-foreground">@{en.username}</span></div>
                  <div className="text-xs text-muted-foreground">{new Date(en.submittedAt).toLocaleString("ar")}{en.fileName ? ` — ملف: ${en.fileName}` : ""}</div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${en.status === "approved" ? "bg-emerald-500/20 text-emerald-300" : en.status === "rejected" ? "bg-red-500/20 text-red-300" : "bg-amber-500/20 text-amber-300"}`}>
                  {en.status === "approved" ? "مقبولة" : en.status === "rejected" ? "مرفوضة" : "قيد المراجعة"}
                </span>
              </div>
              {en.hasFile && <button onClick={() => downloadFile(en)} className="px-3 py-1.5 bg-sky-600/80 rounded-lg text-sm">تحميل الملف: {en.fileName}</button>}
              {en.code && <details><summary className="text-sm cursor-pointer text-primary">عرض الحل</summary><pre dir="ltr" className="mt-2 bg-black/30 rounded-lg p-3 text-xs overflow-x-auto max-h-72 whitespace-pre-wrap">{en.code}</pre></details>}
              <div className="flex items-end gap-3 flex-wrap">
                <div className="w-28"><label className={label}>التقييم (0-100)</label><input type="number" min={0} max={100} className={input} value={ed.score} onChange={(e) => setEdits({ ...edits, [en.id]: { ...ed, score: e.target.value } })} /></div>
                <div className="w-32"><label className={label}>مكافأة (نقاط)</label><input type="number" min={en.bonus} className={input} value={ed.bonus} onChange={(e) => setEdits({ ...edits, [en.id]: { ...ed, bonus: e.target.value } })} /></div>
                <button onClick={() => review(en, "approved")} className="px-4 py-2 bg-emerald-600 rounded-lg text-sm font-bold">قبول</button>
                <button onClick={() => review(en, "rejected")} className="px-4 py-2 bg-red-600/80 rounded-lg text-sm font-bold">رفض</button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
