import { useEffect, useState } from "react";
import { API_BASE, getToken } from "@/lib/api";

const COLORS = ["bg-sky-500/25 text-sky-300", "bg-violet-500/25 text-violet-300", "bg-emerald-500/25 text-emerald-300", "bg-amber-500/25 text-amber-300", "bg-rose-500/25 text-rose-300", "bg-cyan-500/25 text-cyan-300", "bg-fuchsia-500/25 text-fuchsia-300"];

// Which people have a picture is learned from the server's answers and remembered for this visit,
// so a person without one costs a single request instead of one per message.
const missing = new Set<number>();
const bust = new Map<number, number>();
const listeners = new Set<() => void>();

// call after the signed-in person uploads or removes their picture
export function avatarChanged(id: number, v: number) {
  missing.delete(id);
  bust.set(id, v || Date.now());
  if (!v) missing.add(id);
  listeners.forEach((l) => l());
}

export function Avatar({ id, name, size = 36, online, className = "" }: { id: number; name: string; size?: number; online?: boolean; className?: string }) {
  const [, tick] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const token = getToken();
  useEffect(() => { const l = () => tick((n) => n + 1); listeners.add(l); return () => { listeners.delete(l); }; }, []);
  const v = bust.get(id);
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    // A newly signed-in viewer may now be allowed to see a members/private avatar.
    if (token) missing.delete(id);
    if (missing.has(id)) { setSrc(null); return; }
    const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
    fetch(`${API_BASE}/api/avatar/${id}${v ? `?v=${v}` : ""}`, { headers })
      .then((r) => { if (!r.ok) throw new Error("avatar_unavailable"); return r.blob(); })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (!active) return;
        missing.add(id);
        setSrc(null);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, v, token]);
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ring-white/10 ${COLORS[Math.abs(id) % COLORS.length]} ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      aria-hidden
    >
      {(name || "?").trim().slice(0, 1).toUpperCase()}
      {src && <img src={src} alt="" loading="lazy" className="absolute inset-0 h-full w-full rounded-full object-cover" />}
      {online !== undefined && (
        <span className={`absolute -bottom-0.5 -end-0.5 rounded-full border-2 border-card ${online ? "bg-green-500" : "bg-muted-foreground/50"}`} style={{ width: Math.max(9, size * 0.3), height: Math.max(9, size * 0.3) }} />
      )}
    </span>
  );
}

// square crop, 256px, WebP (or JPEG where WebP is unavailable): well under the server's 200 KB limit
export async function shrinkImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 256, 256);
  const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode_failed"))), "image/webp", 0.85));
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}
