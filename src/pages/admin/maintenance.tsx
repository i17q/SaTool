import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2, ExternalLink, RefreshCw, Eye, Clock3, ShieldCheck, CalendarClock, Save, RotateCcw, AlertTriangle, CheckCircle2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, inp, btn, btn2, danger } from "@/components/admin/AdminShell";

interface Settings {
  enabled: boolean; mode: "full" | "partial"; sections: string[]; title: string; message: string;
  startAt: string | null; endAt: string | null; progressMode: "auto" | "manual"; progress: number;
  updates: { text: string; done: boolean }[]; links: Record<string, string>; updatedAt: string | null;
}
interface Status { active: boolean; upcoming: boolean; progress: number; endAt: string | null }
interface Res { settings: Settings; status: Status; sections: { id: string; label: string }[] }

const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes());
};
const fromLocal = (v: string) => v ? new Date(v).toISOString() : null;
const LINKS: [string, string][] = [["discord", "Discord"], ["telegram", "Telegram"], ["youtube", "YouTube"], ["whatsapp", "WhatsApp"]];
const durationPresets: [number, string][] = [[30, "30 دقيقة"], [60, "ساعة"], [180, "3 ساعات"], [1440, "يوم"], [4320, "3 أيام"]];
const extendPresets: [number, string][] = [[30, "+30 دقيقة"], [60, "+ساعة"], [360, "+6 ساعات"], [1440, "+يوم"]];

export default function AdminMaintenance() {
  const [s, setS] = useState<Settings | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [sections, setSections] = useState<{ id: string; label: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(true);

  const apply = (r: Res) => {
    setS(r.settings); setStatus(r.status);
    if (r.sections) setSections(r.sections);
    setDirty(false);
  };
  const load = useCallback(async () => {
    setBusy(true);
    try { apply(await api<Res>("GET", "/api/admin/maintenance")); setMsg(""); }
    catch (e) { setMsg(errorMessage(e)); }
    finally { setBusy(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const set = (patch: Partial<Settings>) => { setS((v) => v ? { ...v, ...patch } : v); setDirty(true); };
  const validation = useMemo(() => {
    if (!s) return "";
    if (s.mode === "partial" && s.sections.length === 0) return "اختر قسماً واحداً على الأقل أو اختر صيانة كل الموقع.";
    if (s.startAt && s.endAt && new Date(s.endAt).getTime() <= new Date(s.startAt).getTime()) return "وقت الانتهاء يجب أن يكون بعد وقت البداية.";
    if (s.progressMode === "auto" && (!s.startAt || !s.endAt)) return "التقدم التلقائي يحتاج وقت بداية ووقت انتهاء.";
    return "";
  }, [s]);

  const save = async (patch?: Partial<Settings>, okMsg = "تم حفظ إعدادات الصيانة") => {
    if (!s) return;
    const next = { ...s, ...patch };
    if (next.mode === "partial" && next.enabled && next.sections.length === 0) { setMsg("اختر قسماً قبل تفعيل الصيانة الجزئية."); return; }
    if (next.startAt && next.endAt && new Date(next.endAt) <= new Date(next.startAt)) { setMsg("وقت الانتهاء يجب أن يكون بعد وقت البداية."); return; }
    setBusy(true);
    try { apply(await api<Res>("PUT", "/api/admin/maintenance", next)); setMsg(okMsg); }
    catch (e) { setMsg(errorMessage(e)); }
    finally { setBusy(false); }
  };
  const extend = async (minutes: number) => {
    setBusy(true);
    try { apply(await api<Res>("POST", "/api/admin/maintenance/extend", { minutes })); setMsg("تم تمديد وقت الانتهاء وحفظه."); }
    catch (e) { setMsg(errorMessage(e)); }
    finally { setBusy(false); }
  };
  const fromNow = (minutes: number) => set({ startAt: new Date().toISOString(), endAt: new Date(Date.now() + minutes * 60000).toISOString() });
  const discard = () => { load(); };
  const selectedLabels = sections.filter((x) => s?.sections.includes(x.id)).map((x) => x.label);
  const effectiveTitle = s?.title.trim() || (s?.mode === "full" ? "الموقع في الصيانة" : (selectedLabels[0] || "القسم") + " في الصيانة");
  const effectiveProgress = status?.active && s?.progressMode === "auto" ? status.progress : s?.progress ?? 0;
  const state = status?.active
    ? { text: "الصيانة فعّالة الآن", style: "bg-red-500/10 text-red-500 border-red-500/20", dot: "bg-red-500" }
    : status?.upcoming
      ? { text: "الصيانة مجدولة", style: "bg-amber-500/10 text-amber-500 border-amber-500/20", dot: "bg-amber-500" }
      : s?.enabled
        ? { text: "انتهى الموعد — الموقع مفتوح", style: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20", dot: "bg-emerald-500" }
        : { text: "الصيانة متوقفة", style: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20", dot: "bg-emerald-500" };

  if (!s) return <AdminShell title="مركز الصيانة" msg={msg}><div className={box + " flex items-center justify-between gap-3"}><span>جارٍ تحميل إعدادات الصيانة...</span><button className={btn2} onClick={load}><RefreshCw className="h-4 w-4" /> إعادة المحاولة</button></div></AdminShell>;

  return (
    <AdminShell title="مركز الصيانة" subtitle="تحكم في نطاق الصيانة وموعدها والرسالة التي تظهر للزوار." msg={msg}
      actions={<a href="/" target="_blank" rel="noopener noreferrer" className={btn2 + " inline-flex items-center gap-2"}>فتح الموقع <ExternalLink className="h-4 w-4" /></a>}>
      <div className="grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <section className={box + " space-y-4"}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="h-4 w-4" /> الحالة الحالية</div>
              <span className={"inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-bold " + state.style}><span className={"h-2 w-2 rounded-full " + state.dot} />{state.text}</span>
            </div>
            <button disabled={busy} onClick={() => save({ enabled: !s.enabled }, s.enabled ? "تم إيقاف الصيانة." : "تم تفعيل الصيانة.")} className={s.enabled ? btn2 : "rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"}>
              {s.enabled ? "إيقاف الصيانة" : "تفعيل الصيانة"}
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-secondary/20 p-3"><p className="text-xs text-muted-foreground">النطاق</p><p className="mt-1 font-semibold">{s.mode === "full" ? "كل الموقع" : selectedLabels.length + " أقسام"}</p></div>
            <div className="rounded-xl border border-border bg-secondary/20 p-3"><p className="text-xs text-muted-foreground">التقدم المعروض</p><p className="mt-1 font-semibold tabular-nums">{effectiveProgress}%</p></div>
            <div className="rounded-xl border border-border bg-secondary/20 p-3"><p className="text-xs text-muted-foreground">آخر تعديل</p><p className="mt-1 font-semibold">{s.updatedAt ? new Date(s.updatedAt).toLocaleString("ar-AE") : "لا يوجد"}</p></div>
          </div>
          <p className="text-xs leading-6 text-muted-foreground">المنع يتم من الخادم وليس من الواجهة فقط. حسابات الإدارة تتجاوز حاجز الصيانة لتتمكن من المتابعة والاختبار.</p>
          {dirty && <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-600"><AlertTriangle className="h-4 w-4 shrink-0" /> لديك تغييرات غير محفوظة؛ لن تظهر للزوار حتى تحفظها.</div>}
        </section>

        <section className={box + " space-y-3"}>
          <div className="flex items-center justify-between gap-2"><h2 className="font-bold">معاينة الزائر</h2><button className={btn2 + " inline-flex items-center gap-2"} onClick={() => setPreview(!preview)}><Eye className="h-4 w-4" />{preview ? "إخفاء" : "عرض"}</button></div>
          {preview && <div dir="rtl" className="rounded-xl border border-red-500/20 bg-[#100b0d] p-4 text-white">
            <div className="mb-3 flex items-center justify-between gap-2"><span className="text-sm font-bold">SaTool</span><span className="rounded-full bg-red-500/10 px-2.5 py-1 text-xs text-red-300">وضع الصيانة</span></div>
            <h3 className="text-lg font-extrabold">{effectiveTitle}</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-white/70">{s.message || "لا توجد رسالة مخصصة."}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-white/70"><span>التقدم</span><b className="text-white">{effectiveProgress}%</b></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-red-500" style={{ width: effectiveProgress + "%" }} /></div>
            {s.updates.filter((u) => u.text.trim()).length > 0 && <div className="mt-4 space-y-2"><p className="text-sm font-bold">ما الذي نعمل عليه؟</p>{s.updates.filter((u) => u.text.trim()).slice(0, 4).map((u, i) => <div key={i} className="flex items-center gap-2 text-xs text-white/75"><span className={u.done ? "text-emerald-400" : "text-amber-300"}>{u.done ? "✓" : "◷"}</span>{u.text}</div>)}</div>}
            <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-white/45">{s.mode === "full" ? "الصيانة تشمل الموقع بالكامل" : "الأقسام: " + (selectedLabels.join("، ") || "لم يتم اختيار أقسام")}</p>
          </div>}
          <p className="text-xs text-muted-foreground">هذه معاينة تقريبية للمحتوى قبل الحفظ؛ الصفحة العامة تعرض الوقت المتبقي وروابط التواصل أيضاً.</p>
        </section>
      </div>

      <section className={box + " space-y-4"}>
        <div><h2 className="font-bold">نطاق الصيانة</h2><p className="mt-1 text-xs text-muted-foreground">حدد هل تريد إيقاف المنصة بالكامل أو أقسام بعينها فقط.</p></div>
        <div className="grid gap-2 sm:grid-cols-2">
          <button onClick={() => set({ mode: "full" })} className={"rounded-xl border p-4 text-right " + (s.mode === "full" ? "border-primary bg-primary/5" : "border-border hover:bg-secondary/30")}><b className="block">كل الموقع</b><span className="mt-1 block text-xs text-muted-foreground">إيقاف جميع الأقسام التي يديرها نظام الصيانة.</span></button>
          <button onClick={() => set({ mode: "partial" })} className={"rounded-xl border p-4 text-right " + (s.mode === "partial" ? "border-primary bg-primary/5" : "border-border hover:bg-secondary/30")}><b className="block">أقسام محددة</b><span className="mt-1 block text-xs text-muted-foreground">إبقاء بقية المنصة متاحة أثناء العمل.</span></button>
        </div>
        {s.mode === "partial" && <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((x) => <label key={x.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-sm hover:bg-secondary/20"><input type="checkbox" checked={s.sections.includes(x.id)} onChange={(e) => set({ sections: e.target.checked ? [...s.sections, x.id] : s.sections.filter((id) => id !== x.id) })} /><span>{x.label}</span></label>)}
        </div>}
        {s.mode === "partial" && s.sections.length === 0 && <p className="text-xs text-amber-600">لم تختر أي قسم بعد.</p>}
      </section>

      <section className={box + " space-y-4"}>
        <div className="flex items-center gap-2"><CalendarClock className="h-5 w-5 text-primary" /><div><h2 className="font-bold">جدولة الصيانة</h2><p className="text-xs text-muted-foreground">يمكنك البدء فوراً أو جدولة البداية والانتهاء.</p></div></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">وقت البداية<input type="datetime-local" className={inp} value={toLocal(s.startAt)} onChange={(e) => set({ startAt: fromLocal(e.target.value) })} /><span className="mt-1 block text-xs text-muted-foreground">اتركه فارغاً لتبدأ الصيانة فور تفعيلها.</span></label>
          <label className="text-sm">وقت الانتهاء المتوقع<input type="datetime-local" className={inp} value={toLocal(s.endAt)} onChange={(e) => set({ endAt: fromLocal(e.target.value) })} /><span className="mt-1 block text-xs text-muted-foreground">اتركه فارغاً إذا كانت الصيانة مفتوحة حتى الإيقاف اليدوي.</span></label>
        </div>
        <div className="space-y-2"><p className="text-xs font-semibold text-muted-foreground">تحديد مدة جاهزة — يبدأ من الآن</p><div className="flex flex-wrap gap-2">{durationPresets.map(([m, label]) => <button key={m} onClick={() => fromNow(m)} className={btn2}>{label}</button>)}</div></div>
        <div className="space-y-2 border-t border-border pt-3"><p className="text-xs font-semibold text-muted-foreground">تمديد الموعد الحالي — يحفظ مباشرة</p><div className="flex flex-wrap gap-2">{extendPresets.map(([m, label]) => <button key={m} disabled={busy} onClick={() => extend(m)} className={btn2}>{label}</button>)}</div></div>
        {validation && <p className="flex items-center gap-2 text-xs text-amber-600"><AlertTriangle className="h-4 w-4" />{validation}</p>}
        <p className="text-xs text-muted-foreground">تعتمد أوقات الجدولة على المنطقة الزمنية لجهازك، ويعيد الخادم فتح الأقسام تلقائياً عند انتهاء الموعد.</p>
      </section>

      <section className={box + " space-y-4"}>
        <div><h2 className="font-bold">الرسالة والتقدم</h2><p className="mt-1 text-xs text-muted-foreground">هذه المعلومات تظهر في صفحة الصيانة العامة.</p></div>
        <label className="block text-sm">عنوان الصفحة<input className={inp} maxLength={80} placeholder="فارغ = اسم القسم في الصيانة" value={s.title} onChange={(e) => set({ title: e.target.value })} /></label>
        <label className="block text-sm">رسالة توضيحية<textarea className={inp} rows={3} maxLength={500} placeholder="اكتب ما الذي يحدث وماذا يتوقع المستخدم..." value={s.message} onChange={(e) => set({ message: e.target.value })} /></label>
        <div className="flex flex-wrap items-center gap-2"><span className="ml-2 text-sm font-semibold">طريقة حساب الإنجاز:</span>{([[ "auto", "تلقائي حسب الوقت" ], [ "manual", "أحدده بنفسي" ]] as const).map(([v, label]) => <button key={v} onClick={() => set({ progressMode: v })} className={"rounded-lg px-3 py-2 text-sm " + (s.progressMode === v ? "bg-primary text-primary-foreground" : "border border-border")}>{label}</button>)}</div>
        {s.progressMode === "manual" ? <div className="flex items-center gap-3"><input aria-label="نسبة الإنجاز" type="range" min={0} max={100} value={s.progress} onChange={(e) => set({ progress: Number(e.target.value) })} className="flex-1" /><b className="w-14 text-center tabular-nums">{s.progress}%</b></div> : <p className="rounded-lg bg-secondary/30 p-3 text-xs text-muted-foreground">يتم حساب النسبة تلقائياً بين وقت البداية ووقت الانتهاء. يلزم تحديد الموعدين لاستخدام هذه الطريقة.</p>}
      </section>

      <section className={box + " space-y-3"}>
        <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">التحديثات الجاري العمل عليها</h2><p className="mt-1 text-xs text-muted-foreground">أضف المهام التي تريد إظهارها للزوار، ويمكنك تحديد ما اكتمل منها.</p></div><button disabled={s.updates.length >= 12} onClick={() => set({ updates: [...s.updates, { text: "", done: false }] })} className={btn2 + " inline-flex items-center gap-1"}><Plus className="h-4 w-4" />إضافة بند</button></div>
        {s.updates.length === 0 && <p className="rounded-lg bg-secondary/20 p-3 text-sm text-muted-foreground">لا توجد تحديثات مضافة حالياً.</p>}
        {s.updates.map((u, i) => <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-2"><input className={inp + " min-w-[160px] flex-1"} maxLength={120} placeholder="مثال: تحسين سرعة المنصة" value={u.text} onChange={(e) => set({ updates: s.updates.map((x, j) => j === i ? { ...x, text: e.target.value } : x) })} /><label className="flex shrink-0 items-center gap-2 px-2 text-xs"><input type="checkbox" checked={u.done} onChange={(e) => set({ updates: s.updates.map((x, j) => j === i ? { ...x, done: e.target.checked } : x) })} />مكتمل</label><button aria-label="حذف البند" className={danger} onClick={() => set({ updates: s.updates.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></button></div>)}
      </section>

      <section className={box + " space-y-3"}>
        <div><h2 className="font-bold">روابط التواصل</h2><p className="mt-1 text-xs text-muted-foreground">روابط اختيارية تظهر أسفل صفحة الصيانة، ويجب أن تبدأ بـ HTTPS.</p></div>
        <div className="grid gap-3 sm:grid-cols-2">{LINKS.map(([key, label]) => <label key={key} className="text-sm">{label}<input dir="ltr" className={inp} placeholder="https://..." value={s.links[key] || ""} onChange={(e) => set({ links: { ...s.links, [key]: e.target.value } })} /></label>)}</div>
      </section>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/95 p-3 shadow-lg backdrop-blur">
        <div className="text-xs text-muted-foreground">{dirty ? "هناك تغييرات تنتظر الحفظ." : "كل التغييرات محفوظة."}</div>
        <div className="flex gap-2"><button disabled={busy || !dirty} onClick={discard} className={btn2 + " inline-flex items-center gap-2"}><RotateCcw className="h-4 w-4" />تراجع</button><button disabled={busy || !dirty || Boolean(validation)} onClick={() => save()} className={btn + " inline-flex items-center gap-2 shadow-lg"}>{busy ? "جارٍ الحفظ..." : <><Save className="h-4 w-4" />حفظ التغييرات</>}</button></div>
      </div>
    </AdminShell>
  );
}
