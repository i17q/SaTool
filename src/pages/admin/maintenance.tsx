import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, inp, btn, btn2, danger } from "@/components/admin/AdminShell";

interface Settings {
  enabled: boolean; mode: "full" | "partial"; sections: string[]; title: string; message: string;
  startAt: string | null; endAt: string | null; progressMode: "auto" | "manual"; progress: number;
  updates: { text: string; done: boolean }[]; links: Record<string, string>; updatedAt: string | null;
}
interface Status { active: boolean; upcoming: boolean; progress: number; endAt: string | null }
interface Res { settings: Settings; status: Status; sections: { id: string; label: string }[] }

// <input type="datetime-local"> works in the admin's own time zone
const toLocal = (iso: string | null) => { if (!iso) return ""; const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);
const LINKS: [string, string][] = [["discord", "Discord"], ["telegram", "Telegram"], ["youtube", "YouTube"], ["whatsapp", "WhatsApp"]];

export default function AdminMaintenance() {
  const [s, setS] = useState<Settings | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [sections, setSections] = useState<{ id: string; label: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  const apply = (r: Res) => { setS(r.settings); setStatus(r.status); if (r.sections) setSections(r.sections); setDirty(false); };
  const load = useCallback(async () => { try { apply(await api<Res>("GET", "/api/admin/maintenance")); } catch (e) { setMsg(errorMessage(e)); } }, []);
  useEffect(() => { load(); }, [load]);

  const set = (patch: Partial<Settings>) => { setS((v) => (v ? { ...v, ...patch } : v)); setDirty(true); };

  const save = async (patch?: Partial<Settings>, okMsg = "تم الحفظ، والتغيير ساري على الخادم الآن") => {
    if (!s) return;
    setBusy(true);
    try { apply(await api<Res>("PUT", "/api/admin/maintenance", { ...s, ...patch })); setMsg(okMsg); }
    catch (e) { setMsg(errorMessage(e)); }
    finally { setBusy(false); }
  };
  const extend = async (minutes: number) => {
    setBusy(true);
    try { apply(await api<Res>("POST", "/api/admin/maintenance/extend", { minutes })); setMsg("تم تمديد وقت الانتهاء"); }
    catch (e) { setMsg(errorMessage(e)); }
    finally { setBusy(false); }
  };
  const fromNow = (minutes: number) => set({ startAt: new Date().toISOString(), endAt: new Date(Date.now() + minutes * 60000).toISOString() });

  if (!s) return <AdminShell title="إدارة الصيانة" msg={msg}><div className={box}>جارٍ التحميل...</div></AdminShell>;

  const state = status?.active ? { t: "الصيانة فعّالة الآن", c: "bg-red-500/15 text-red-400" } : status?.upcoming ? { t: "مجدولة ولم تبدأ بعد", c: "bg-amber-500/15 text-amber-400" } : s.enabled ? { t: "انتهى وقتها، الموقع مفتوح", c: "bg-green-500/15 text-green-400" } : { t: "متوقفة، الموقع مفتوح", c: "bg-green-500/15 text-green-400" };

  return (
    <AdminShell title="إدارة الصيانة" subtitle="الخادم هو من يمنع المستخدمين، وحسابات الإدارة تدخل وتختبر بشكل طبيعي" msg={msg}
      actions={<a href="/" target="_blank" rel="noopener noreferrer" className={btn2 + " inline-flex items-center gap-1"}>فتح الموقع<ExternalLink className="h-3.5 w-3.5" /></a>}>
      <section className={`${box} flex flex-wrap items-center justify-between gap-3`}>
        <div className="space-y-1">
          <span className={`rounded-full px-3 py-1 text-sm font-bold ${state.c}`}>{state.t}</span>
          <p className="text-xs text-muted-foreground">التقدم الظاهر للمستخدمين: {status?.progress ?? 0}%{dirty && " • عندك تعديلات غير محفوظة"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} onClick={() => save({ enabled: !s.enabled }, s.enabled ? "أُوقفت الصيانة" : "فُعّلت الصيانة")} className={s.enabled ? btn2 : "rounded-lg bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50"}>
            {s.enabled ? "إيقاف الصيانة" : "تفعيل الصيانة"}
          </button>
        </div>
      </section>

      <section className={`${box} space-y-3`}>
        <h2 className="font-bold">ما الذي تشمله الصيانة؟</h2>
        <div className="flex gap-2">
          {([["full", "كل الموقع"], ["partial", "أقسام محددة"]] as const).map(([v, l]) => (
            <button key={v} onClick={() => set({ mode: v })} className={`rounded-lg px-4 py-2 text-sm ${s.mode === v ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary/40"}`}>{l}</button>
          ))}
        </div>
        {s.mode === "partial" && (
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {sections.map((x) => (
              <label key={x.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                <input type="checkbox" checked={s.sections.includes(x.id)} onChange={(e) => set({ sections: e.target.checked ? [...s.sections, x.id] : s.sections.filter((i) => i !== x.id) })} />
                {x.label}
              </label>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">الأقسام المتأثرة يُمنع الوصول لها من الخادم نفسه وليس من الواجهة فقط، والإدارة مستثناة دائماً.</p>
      </section>

      <section className={`${box} space-y-3`}>
        <h2 className="font-bold">الوقت</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">البداية (فارغ = فوراً)<input type="datetime-local" className={inp} value={toLocal(s.startAt)} onChange={(e) => set({ startAt: fromLocal(e.target.value) })} /></label>
          <label className="text-sm">الانتهاء المتوقع (فارغ = حتى أوقفها يدوياً)<input type="datetime-local" className={inp} value={toLocal(s.endAt)} onChange={(e) => set({ endAt: fromLocal(e.target.value) })} /></label>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">ابدأ الآن لمدة:</span>
          {[[30, "30 دقيقة"], [60, "ساعة"], [180, "3 ساعات"], [1440, "يوم"], [4320, "3 أيام"]].map(([m, l]) => <button key={m} onClick={() => fromNow(Number(m))} className={btn2}>{l}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">تمديد (يُحفظ فوراً):</span>
          {[[30, "+30 دقيقة"], [60, "+ساعة"], [360, "+6 ساعات"], [1440, "+يوم"]].map(([m, l]) => <button key={m} disabled={busy} onClick={() => extend(Number(m))} className={btn2}>{l}</button>)}
        </div>
        <p className="text-xs text-muted-foreground">عند وصول وقت الانتهاء يفتح الموقع تلقائياً بدون أي ضغطة. الوقت بتوقيت جهازك.</p>
      </section>

      <section className={`${box} space-y-3`}>
        <h2 className="font-bold">النص والتقدم</h2>
        <label className="block text-sm">العنوان (فارغ = «اسم القسم في الصيانة»)<input className={inp} maxLength={80} value={s.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <label className="block text-sm">الرسالة<textarea className={inp} rows={3} maxLength={500} value={s.message} onChange={(e) => set({ message: e.target.value })} /></label>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>نسبة الإنجاز:</span>
          {([["auto", "تلقائية حسب الوقت"], ["manual", "أحددها بنفسي"]] as const).map(([v, l]) => (
            <button key={v} onClick={() => set({ progressMode: v })} className={`rounded-lg px-3 py-1.5 ${s.progressMode === v ? "bg-primary text-primary-foreground" : "border border-border"}`}>{l}</button>
          ))}
        </div>
        {s.progressMode === "manual" && (
          <div className="flex items-center gap-3"><input type="range" min={0} max={100} value={s.progress} onChange={(e) => set({ progress: Number(e.target.value) })} className="flex-1" /><b className="w-12 text-center tabular-nums">{s.progress}%</b></div>
        )}
        {s.progressMode === "auto" && (!s.startAt || !s.endAt) && <p className="text-xs text-amber-400">التقدم التلقائي يحتاج وقت بداية ونهاية، وإلا اختر «أحددها بنفسي».</p>}
      </section>

      <section className={`${box} space-y-3`}>
        <div className="flex items-center justify-between"><h2 className="font-bold">التحديثات الجاري العمل عليها</h2>
          <button disabled={s.updates.length >= 12} onClick={() => set({ updates: [...s.updates, { text: "", done: false }] })} className={btn2 + " inline-flex items-center gap-1"}><Plus className="h-4 w-4" />إضافة</button></div>
        {s.updates.length === 0 && <p className="text-sm text-muted-foreground">لا توجد بنود. أضف ما تعمل عليه ليراه المستخدمون في صفحة الصيانة.</p>}
        {s.updates.map((u, i) => (
          <div key={i} className="flex items-center gap-2">
            <input className={inp} maxLength={120} placeholder="مثال: تطوير نظام الدردشات" value={u.text} onChange={(e) => set({ updates: s.updates.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} />
            <label className="flex shrink-0 items-center gap-1 text-xs"><input type="checkbox" checked={u.done} onChange={(e) => set({ updates: s.updates.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)) })} />تم</label>
            <button aria-label="حذف البند" className={danger} onClick={() => set({ updates: s.updates.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </section>

      <section className={`${box} space-y-3`}>
        <h2 className="font-bold">روابط التواصل (تظهر أسفل الصفحة)</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {LINKS.map(([k, l]) => (
            <label key={k} className="text-sm">{l}<input dir="ltr" className={inp} placeholder="https://..." value={s.links[k] || ""} onChange={(e) => set({ links: { ...s.links, [k]: e.target.value } })} /></label>
          ))}
        </div>
      </section>

      <div className="sticky bottom-3 flex justify-end">
        <button disabled={busy || !dirty} onClick={() => save()} className={btn + " shadow-lg"}>{busy ? "جارٍ الحفظ..." : "حفظ التغييرات"}</button>
      </div>
    </AdminShell>
  );
}
