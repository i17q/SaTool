import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import { API_BASE, getToken } from "@/lib/api";

export interface Attachment { id: number; name: string; mime: string; size: number }
export interface ChatMessage {
  id: number;
  channelId: string;
  userId: number;
  userName: string;
  userRole: string;
  content: string;
  timestamp: string;
  replyTo?: number;
  reactions: Record<string, number[]>;
  edited: boolean;
  pinned?: boolean;
  kind?: "text" | "image" | "file";
  attachment?: Attachment;
}

export { Avatar } from "@/components/Avatar";

export const roleBadge = (role: string) =>
  role === "admin" ? { text: "الإدارة", cls: "bg-red-500/15 text-red-400" }
  : role === "moderator" ? { text: "مشرف", cls: "bg-amber-500/15 text-amber-400" }
  : role === "trainer" ? { text: "مدرب", cls: "bg-sky-500/15 text-sky-400" }
  : null;

// Attachments need the sign-in token, so they are fetched and shown from a local blob.
async function fetchBlob(id: number): Promise<Blob> {
  const t = getToken();
  const r = await fetch(`${API_BASE}/api/chat/attachment/${id}`, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
  if (!r.ok) throw new Error("failed");
  return r.blob();
}

export function AttachmentView({ a }: { a: Attachment }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const isImg = a.mime.startsWith("image/");
  useEffect(() => {
    if (!isImg) return;
    let revoked: string | null = null, dead = false;
    fetchBlob(a.id).then((b) => { if (dead) return; revoked = URL.createObjectURL(b); setUrl(revoked); }).catch(() => setFailed(true));
    return () => { dead = true; if (revoked) URL.revokeObjectURL(revoked); };
  }, [a.id, isImg]);

  if (isImg) {
    if (failed) return <div className="text-xs text-muted-foreground">تعذر تحميل الصورة</div>;
    return url
      ? <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={a.name} className="max-h-64 max-w-full rounded-lg border border-border object-contain" /></a>
      : <div className="h-24 w-40 animate-pulse rounded-lg bg-secondary/40" />;
  }
  const save = async () => {
    try {
      const b = await fetchBlob(a.id);
      const u = URL.createObjectURL(b);
      const l = document.createElement("a"); l.href = u; l.download = a.name; document.body.appendChild(l); l.click(); l.remove();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
    } catch { /* shown by the button staying idle */ }
  };
  return (
    <button onClick={save} className="flex max-w-full items-center gap-3 rounded-lg border border-border bg-background/50 px-3 py-2 text-start hover:bg-secondary/40">
      <FileText className="h-5 w-5 shrink-0 text-primary" />
      <span className="min-w-0">
        <span className="block truncate text-sm" dir="auto">{a.name}</span>
        <span className="block text-[11px] text-muted-foreground">{(a.size / 1024).toFixed(a.size < 10240 ? 1 : 0)} ك.ب</span>
      </span>
      <Download className="h-4 w-4 shrink-0 text-muted-foreground" />
    </button>
  );
}

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;

// Text with links and ``` code blocks; nothing is injected as HTML.
export function RichText({ text }: { text: string }) {
  const parts = text.split(/```/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <pre key={i} dir="ltr" className="my-1 overflow-x-auto rounded-lg bg-black/40 p-2 text-left text-xs"><code>{part.replace(/^\n/, "").replace(/\n$/, "")}</code></pre>
        ) : (
          <span key={i} className="whitespace-pre-wrap break-words">
            {part.split(URL_RE).map((seg, j) =>
              j % 2 === 1 ? <a key={j} href={seg} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline underline-offset-2 break-all">{seg}</a> : seg
            )}
          </span>
        )
      )}
    </>
  );
}

export const timeOf = (iso: string) => { const d = new Date(iso); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
export const dayKey = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
export function dayLabel(iso: string) {
  const d = new Date(iso), now = new Date();
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (dayKey(iso) === dayKey(now.toISOString())) return "اليوم";
  if (dayKey(iso) === dayKey(y.toISOString())) return "أمس";
  return d.toLocaleDateString("ar", { year: "numeric", month: "long", day: "numeric" });
}

export const fileToBase64 = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1] || "");
  r.onerror = () => rej(new Error("read_failed"));
  r.readAsDataURL(f);
});
