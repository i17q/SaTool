import { API_BASE, getToken } from "./api";

export interface UploadProgress { loaded: number; total: number; percent: number; speed: number; remaining: number }
export interface UploadJob { promise: Promise<{ id: number; name: string; size: number }>; cancel: () => void }

// XMLHttpRequest is used because fetch cannot report upload progress.
export function uploadToolFile(file: File, onProgress: (p: UploadProgress) => void): UploadJob {
  const xhr = new XMLHttpRequest();
  const start = Date.now();
  let lastT = start, lastB = 0, speed = 0;
  const promise = new Promise<{ id: number; name: string; size: number }>((resolve, reject) => {
    xhr.open("POST", `${API_BASE}/api/tools/files?name=${encodeURIComponent(file.name)}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    const t = getToken(); if (t) xhr.setRequestHeader("Authorization", `Bearer ${t}`);
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      const now = Date.now();
      if (now - lastT >= 250) { const inst = ((e.loaded - lastB) / (now - lastT)) * 1000; speed = speed ? speed * 0.6 + inst * 0.4 : inst; lastT = now; lastB = e.loaded; }
      onProgress({ loaded: e.loaded, total: e.total, percent: Math.min(99, Math.floor((e.loaded / e.total) * 100)), speed, remaining: speed > 0 ? Math.ceil((e.total - e.loaded) / speed) : 0 });
    };
    xhr.onload = () => {
      let body: any = {}; try { body = JSON.parse(xhr.responseText); } catch { /* not json */ }
      if (xhr.status >= 200 && xhr.status < 300) { onProgress({ loaded: file.size, total: file.size, percent: 100, speed, remaining: 0 }); resolve(body); }
      else reject(Object.assign(new Error(body.error || "upload_failed"), { code: body.error || "upload_failed" }));
    };
    xhr.onerror = () => reject(Object.assign(new Error("network"), { code: "network" }));
    xhr.onabort = () => reject(Object.assign(new Error("cancelled"), { code: "cancelled" }));
    xhr.send(file);
  });
  return { promise, cancel: () => xhr.abort() };
}

export const fmtBytes = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const fmtTime = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return [h, m, x].map((v) => String(v).padStart(2, "0")).join(":"); };

export async function downloadToolFile(id: number, name: string) {
  const t = getToken();
  const r = await fetch(`${API_BASE}/api/tools/files/${id}`, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "failed");
  const u = URL.createObjectURL(await r.blob());
  const a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}
