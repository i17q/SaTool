import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import AdminShell, { box, inp, btn, btn2, danger } from "@/components/admin/AdminShell";

interface Mod { filter: { words: string[]; warnLimit: number; muteMinutes: number }; mutes: { userId: number; name: string; until: string; reason: string }[]; warnings: { userId: number; name: string; count: number }[] }

export default function AdminBotSettings() {
  const [m, setM] = useState<Mod | null>(null);
  const [word, setWord] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api<Mod>("GET", "/api/admin/chat/moderation").then(setM).catch((e) => setMsg(errorMessage(e))), []);
  useEffect(() => { load(); }, [load]);
  const saveFilter = async (f: Mod["filter"]) => { try { await api("PUT", "/api/admin/chat/filter", f); setMsg("تم الحفظ"); load(); } catch (e) { setMsg(errorMessage(e)); } };
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); setMsg(ok); load(); } catch (e) { setMsg(errorMessage(e)); } };
  if (!m) return <AdminShell title="فلتر الدردشة" msg={msg}><p className="text-muted-foreground">جارٍ التحميل</p></AdminShell>;
  const f = m.filter;

  return (
    <AdminShell title="فلتر الدردشة والكتم" subtitle="الفلتر يعمل على السيرفر: الرسالة التي تحتوي كلمة ممنوعة تُرفض ويُسجَّل تحذير، وعند بلوغ الحد يُكتم العضو تلقائياً. الإدارة والمشرفون مستثنون." msg={msg}>
      <section className={`${box} space-y-3`}>
        <h2 className="font-bold">الكلمات الممنوعة ({f.words.length})</h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const w = word.trim(); if (!w || f.words.includes(w)) return; setWord(""); saveFilter({ ...f, words: [...f.words, w] }); }}>
          <input value={word} onChange={(e) => setWord(e.target.value)} maxLength={40} placeholder="كلمة أو عبارة" className={inp} /><button className={btn}>إضافة</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {f.words.length === 0 && <span className="text-sm text-muted-foreground">لا توجد كلمات. الفلتر معطّل عملياً.</span>}
          {f.words.map((w) => <span key={w} className="flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-sm text-red-300">{w}<button aria-label={`حذف ${w}`} onClick={() => saveFilter({ ...f, words: f.words.filter((x) => x !== w) })}>×</button></span>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">عدد التحذيرات قبل الكتم<input type="number" min={1} max={20} defaultValue={f.warnLimit} onBlur={(e) => { const v = Number(e.target.value); if (v !== f.warnLimit) saveFilter({ ...f, warnLimit: v }); }} className={inp} /></label>
          <label className="text-sm">مدة الكتم التلقائي (دقائق)<input type="number" min={1} max={10080} defaultValue={f.muteMinutes} onBlur={(e) => { const v = Number(e.target.value); if (v !== f.muteMinutes) saveFilter({ ...f, muteMinutes: v }); }} className={inp} /></label>
        </div>
      </section>

      <section className={`${box} space-y-2`}>
        <h2 className="font-bold">المكتومون حالياً ({m.mutes.length})</h2>
        {m.mutes.length === 0 && <p className="text-sm text-muted-foreground">لا أحد مكتوم.</p>}
        {m.mutes.map((x) => (
          <div key={x.userId} className="flex items-center justify-between rounded-lg bg-secondary/20 p-3 text-sm">
            <span><b>{x.name}</b> · حتى {new Date(x.until).toLocaleString("ar")}{x.reason && <span className="text-muted-foreground"> · {x.reason}</span>}</span>
            <button className={btn2} onClick={() => act(() => api("DELETE", `/api/admin/chat/mute/${x.userId}`), "تم رفع الكتم")}>رفع الكتم</button>
          </div>
        ))}
      </section>

      <section className={`${box} space-y-2`}>
        <div className="flex items-center justify-between"><h2 className="font-bold">التحذيرات ({m.warnings.length})</h2>{m.warnings.length > 0 && <button className={danger} onClick={() => confirm("تصفير كل التحذيرات؟") && act(() => api("POST", "/api/admin/chat/warnings/reset", {}), "تم تصفير التحذيرات")}>تصفير الكل</button>}</div>
        {m.warnings.length === 0 && <p className="text-sm text-muted-foreground">لا توجد تحذيرات.</p>}
        {m.warnings.map((x) => <div key={x.userId} className="flex justify-between rounded-lg bg-secondary/20 p-3 text-sm"><b>{x.name}</b><span>{x.count} من {f.warnLimit}</span></div>)}
      </section>
    </AdminShell>
  );
}
