import { useEffect, useState } from "react";
import AdminShell, { box, inp, btn } from "@/components/admin/AdminShell";
import { api, errorMessage } from "@/lib/api";

// Admin editor for built-in tools: name, description, USD price (0 = free) and section.
// Changes are stored on the server (tool_overrides) and shown on /tools after reload.
type Section = "admin" | "ai";
interface Row { key: string; name: string; description: string; priceCents: number; section: Section }
interface Draft { name: string; description: string; usd: string; section: Section }

export default function AdminToolsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    try {
      const r = await api<{ tools: Row[] }>("GET", "/api/admin/tool-overrides");
      setRows(r.tools);
      setDrafts(Object.fromEntries(r.tools.map((t) => [t.key, { name: t.name, description: t.description, usd: (t.priceCents / 100).toFixed(2), section: t.section }])));
    } catch (e) { setMsg(errorMessage(e)); }
  };
  useEffect(() => { load(); }, []);

  const setDraft = (key: string, patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  const save = async (key: string) => {
    const d = drafts[key];
    const cents = Math.round(Number(d.usd) * 100);
    if (!Number.isFinite(cents) || cents < 0 || cents > 100000) return setMsg("السعر يجب أن يكون بين 0 و 1000 دولار.");
    setBusy(key); setMsg("");
    try {
      await api("PUT", `/api/admin/tool-overrides/${encodeURIComponent(key)}`, { name: d.name, description: d.description, priceCents: cents, section: d.section });
      setMsg("تم الحفظ.");
      await load();
    } catch (e) { setMsg(errorMessage(e)); } finally { setBusy(null); }
  };

  return (
    <AdminShell title="أدوات المنصة" subtitle="الاسم والوصف والسعر بالدولار والقسم لكل أداة" msg={msg}>
      <div className="space-y-4">
        {rows.map((t) => {
          const d = drafts[t.key];
          if (!d) return null;
          return (
            <div key={t.key} className={box}>
              <p className="font-mono text-xs text-muted-foreground" dir="ltr">{t.key}</p>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <label className="block text-sm"><span className="mb-1 block">الاسم</span>
                  <input className={inp} value={d.name} maxLength={120} onChange={(e) => setDraft(t.key, { name: e.target.value })} /></label>
                <label className="block text-sm"><span className="mb-1 block">السعر بالدولار (0 = مجانية)</span>
                  <input type="number" min={0} max={1000} step="0.01" dir="ltr" className={inp} value={d.usd} onChange={(e) => setDraft(t.key, { usd: e.target.value })} /></label>
                <label className="block text-sm md:col-span-2"><span className="mb-1 block">الوصف</span>
                  <textarea className={inp} rows={2} maxLength={500} value={d.description} onChange={(e) => setDraft(t.key, { description: e.target.value })} /></label>
                <label className="block text-sm"><span className="mb-1 block">القسم</span>
                  <select className={inp} value={d.section} onChange={(e) => setDraft(t.key, { section: e.target.value as Section })}>
                    <option value="admin">أدوات الأدمن</option>
                    <option value="ai">أدوات بالذكاء الاصطناعي</option>
                  </select></label>
              </div>
              <div className="mt-3 flex justify-end">
                <button className={btn} disabled={busy === t.key} onClick={() => save(t.key)}>{busy === t.key ? "جارٍ الحفظ" : "حفظ"}</button>
              </div>
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
