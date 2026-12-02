import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { Copy, Download, FilePlus2, FileText, Save, Search, Trash2, Upload, Wand2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { getMaintenanceSettings } from "@/lib/maintenance";
import MaintenanceScreen from "@/components/MaintenanceScreen";

type FType = "text" | "json" | "html" | "css" | "javascript" | "python" | "markdown";
interface FileRow { id: number; name: string; type: FType; size: number; updatedAt: string }

const EXT: Record<FType, string> = { text: "txt", json: "json", html: "html", css: "css", javascript: "js", python: "py", markdown: "md" };
const MIME: Record<FType, string> = { text: "text/plain", json: "application/json", html: "text/html", css: "text/css", javascript: "text/javascript", python: "text/x-python", markdown: "text/markdown" };
const LABEL: Record<FType, string> = { text: "نص", json: "JSON", html: "HTML", css: "CSS", javascript: "JavaScript", python: "Python", markdown: "Markdown" };
const TEMPLATES: { name: string; type: FType; file: string; content: string }[] = [
  { name: "صفحة HTML", type: "html", file: "index", content: '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n  <meta charset="utf-8">\n  <title>صفحتي</title>\n</head>\n<body>\n  <h1>مرحباً</h1>\n</body>\n</html>\n' },
  { name: "سكربت بايثون", type: "python", file: "script", content: 'import sys\n\ndef main():\n    print("hello", sys.argv[1:])\n\nif __name__ == "__main__":\n    main()\n' },
  { name: "ملف JSON", type: "json", file: "data", content: '{\n  "name": "",\n  "items": []\n}\n' },
  { name: "README", type: "markdown", file: "README", content: "# اسم المشروع\n\nوصف قصير.\n\n## التشغيل\n\n```\nnpm install\nnpm start\n```\n" },
  { name: "ورقة أنماط", type: "css", file: "style", content: ":root { --main: #4f8cff; }\nbody { font-family: system-ui, sans-serif; margin: 0; }\n" },
];
const typeFromName = (n: string): FType => ({ txt: "text", json: "json", html: "html", htm: "html", css: "css", js: "javascript", mjs: "javascript", py: "python", md: "markdown" } as Record<string, FType>)[n.split(".").pop()?.toLowerCase() || ""] || "text";

export default function FileCreatorPage() {
  const { user } = useAuth() as any;
  const search = useSearch();
  const maintenance = getMaintenanceSettings();
  const [files, setFiles] = useState<FileRow[]>([]);
  const [limit, setLimit] = useState(15);
  const [maxBytes, setMaxBytes] = useState(200000);
  const [id, setId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<FType>("text");
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState({ name: "", type: "text" as FType, content: "" });
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const dirty = name !== saved.name || type !== saved.type || content !== saved.content;
  const bytes = useMemo(() => new Blob([content]).size, [content]);
  const lines = content ? content.split("\n").length : 0;

  const list = useCallback(() => api<{ files: FileRow[]; limit: number; maxBytes: number }>("GET", "/api/files").then((r) => { setFiles(r.files); setLimit(r.limit); setMaxBytes(r.maxBytes); }).catch((e) => setMsg(errorMessage(e))), []);
  const open = useCallback(async (fid: number) => {
    try { const { file } = await api<{ file: any }>("GET", `/api/files/${fid}`); setId(file.id); setName(file.name); setType(file.type); setContent(file.content); setSaved({ name: file.name, type: file.type, content: file.content }); setMsg(""); }
    catch (e) { setMsg(errorMessage(e)); }
  }, []);
  useEffect(() => { if (user) list(); }, [user, list]);
  useEffect(() => { const o = Number(new URLSearchParams(search).get("open")); if (user && o) open(o); }, [search, user, open]);

  const guard = () => !dirty || confirm("لديك تغييرات غير محفوظة. متابعة بدونها؟");
  const blank = (t?: (typeof TEMPLATES)[number]) => { if (!guard()) return; setId(null); setName(t ? t.file : ""); setType(t ? t.type : "text"); setContent(t ? t.content : ""); setSaved({ name: "", type: "text", content: "" }); setMsg(""); };

  const save = async () => {
    const fname = name.trim() || "ملف بدون اسم";
    setBusy(true); setMsg("");
    try {
      if (id) await api("PUT", `/api/files/${id}`, { name: fname, type, content });
      else { const { file } = await api<{ file: any }>("POST", "/api/files", { name: fname, type, content }); setId(file.id); }
      setName(fname); setSaved({ name: fname, type, content }); setMsg("تم الحفظ في حسابك"); list();
    } catch (e: any) { setMsg(e?.code === "file_limit" ? `وصلت لحد ${limit} ملفاً في خطتك. احذف ملفاً أو ارفع خطتك.` : e?.code === "invalid_file" ? `الملف كبير (الحد ${Math.round(maxBytes / 1000)} كيلوبايت) أو بلا اسم.` : errorMessage(e)); }
    setBusy(false);
  };
  const remove = async (fid: number) => { if (!confirm("حذف هذا الملف نهائياً؟")) return; await api("DELETE", `/api/files/${fid}`).catch(() => {}); if (fid === id) { setId(null); setName(""); setContent(""); setSaved({ name: "", type: "text", content: "" }); } list(); };
  const download = () => { const a = document.createElement("a"); const fname = name.trim() || "file"; a.href = URL.createObjectURL(new Blob([content], { type: `${MIME[type]};charset=utf-8` })); a.download = fname.includes(".") ? fname : `${fname}.${EXT[type]}`; a.click(); URL.revokeObjectURL(a.href); };
  const upload = (f?: File | null) => { if (!f || !guard()) return; if (f.size > maxBytes) { setMsg("الملف أكبر من الحد المسموح."); return; } f.text().then((t) => { setId(null); setName(f.name); setType(typeFromName(f.name)); setContent(t); setSaved({ name: "", type: "text", content: "" }); }); };
  const pretty = () => { try { setContent(JSON.stringify(JSON.parse(content), null, 2) + "\n"); setMsg(""); } catch { setMsg("JSON غير صالح، تحقق من الفواصل والأقواس."); } };

  if (maintenance.isActive && (maintenance.mode === "full" || maintenance.sections.includes("file-creator"))) return <MaintenanceScreen settings={maintenance} section="file-creator" />;
  if (!user) return <div className="p-10 text-center text-muted-foreground">سجّل الدخول لإنشاء ملفاتك وحفظها في حسابك.</div>;
  const shown = files.filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div dir="rtl" className="mx-auto grid max-w-6xl gap-4 p-3 md:grid-cols-[17rem_1fr] md:p-6">
      <aside className="space-y-3">
        <div className="flex items-center justify-between"><h1 className="text-lg font-bold">منشئ الملفات</h1><span className="text-xs text-muted-foreground">{files.length} / {limit}</span></div>
        <div className="flex gap-2">
          <button onClick={() => blank()} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><FilePlus2 className="h-4 w-4" />ملف جديد</button>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm"><Upload className="h-4 w-4" />رفع<input type="file" hidden accept=".txt,.json,.html,.htm,.css,.js,.mjs,.py,.md" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label>
        </div>
        <div className="flex flex-wrap gap-1.5">{TEMPLATES.map((t) => <button key={t.name} onClick={() => blank(t)} className="rounded-full border border-border px-2.5 py-1 text-xs hover:bg-muted">{t.name}</button>)}</div>
        <div className="relative"><Search className="pointer-events-none absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في ملفاتك" className="w-full rounded-lg border border-border bg-background py-2 pr-8 pl-2 text-sm" /></div>
        <div className="max-h-[50vh] space-y-1 overflow-y-auto">
          {shown.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{files.length ? "لا نتائج." : "لا ملفات محفوظة بعد."}</p>}
          {shown.map((f) => (
            <div key={f.id} className={`flex items-center gap-1 rounded-lg px-2 py-2 text-sm ${f.id === id ? "bg-primary/15" : "hover:bg-muted"}`}>
              <button onClick={() => guard() && open(f.id)} className="flex min-w-0 flex-1 items-center gap-2 text-right"><FileText className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="truncate">{f.name}</span></button>
              <span className="text-[10px] text-muted-foreground">{LABEL[f.type]}</span>
              <button aria-label="حذف" onClick={() => remove(f.id)} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">ملفاتك خاصة بك، تُحفظ في حسابك وتظهر في ملفك الشخصي. الحد حسب خطتك.</p>
      </aside>

      <section className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="اسم الملف" className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          <select value={type} onChange={(e) => setType(e.target.value as FType)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm">{(Object.keys(LABEL) as FType[]).map((t) => <option key={t} value={t}>{LABEL[t]}</option>)}</select>
        </div>
        <textarea dir="ltr" value={content} onChange={(e) => setContent(e.target.value)} spellCheck={false} placeholder="اكتب محتوى الملف هنا، أو اختر قالباً من القائمة" className="h-[52vh] w-full resize-y rounded-lg border border-border bg-background p-3 font-mono text-sm outline-none focus:ring-2 focus:ring-primary" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`text-xs ${bytes > maxBytes ? "text-destructive" : "text-muted-foreground"}`}>{lines} سطر · {bytes} بايت من {maxBytes}{dirty ? " · غير محفوظ" : ""}</span>
          <div className="flex flex-wrap gap-2">
            {type === "json" && <button onClick={pretty} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm"><Wand2 className="h-4 w-4" />تنسيق JSON</button>}
            <button onClick={() => { navigator.clipboard?.writeText(content); setMsg("تم النسخ"); }} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm"><Copy className="h-4 w-4" />نسخ</button>
            <button onClick={download} disabled={!content} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50"><Download className="h-4 w-4" />تنزيل</button>
            <button onClick={save} disabled={busy || bytes > maxBytes || !dirty} className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"><Save className="h-4 w-4" />{id ? "حفظ التغييرات" : "حفظ في حسابي"}</button>
          </div>
        </div>
        {msg && <p className="rounded-lg bg-muted p-2 text-sm">{msg}</p>}
      </section>
    </div>
  );
}
