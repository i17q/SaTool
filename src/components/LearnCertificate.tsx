import { useRef } from "react";
import { qrMatrix } from "@/lib/qr";
import { LEVEL_NAME, type Level } from "@/lib/learn";

export interface CertInfo { no: string; name: string; title: string; level: Level; minutes: number; lessons: number; completed: number; completion: number; score?: number; correct?: number; total?: number; kind?: 'practice'; issuedAt: string }
export const verifyUrl = (no: string) => `${window.location.origin}/verify/${no}`;
const LEVEL_EN: Record<string, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", expert: "Expert" };
const FONT = "Tahoma, 'Segoe UI', Arial, sans-serif";

export function drawLearnCertificate(c: HTMLCanvasElement, i: CertInfo) {
  const W = 1800, H = 1200;
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#050b1f"); bg.addColorStop(0.5, "#0a1230"); bg.addColorStop(1, "#150d3a");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 150, 20, W / 2, 150, 700); glow.addColorStop(0, "rgba(90,110,255,.28)"); glow.addColorStop(1, "rgba(90,110,255,0)");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const edge = g.createLinearGradient(0, 0, W, H); edge.addColorStop(0, "#1fb5ff"); edge.addColorStop(0.5, "#6a5cff"); edge.addColorStop(1, "#b04cff");
  g.lineWidth = 5; g.strokeStyle = edge; rr(22, 22, W - 44, H - 44, 48); g.stroke();
  g.lineWidth = 1.5; g.strokeStyle = "rgba(120,140,255,.35)"; rr(40, 40, W - 80, H - 80, 38); g.stroke();
  const txt = (s: string, x: number, y: number, size: number, color: string, weight = "normal", align: CanvasTextAlign = "center", maxW?: number) => {
    g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.direction = /[؀-ۿ]/.test(s) ? "rtl" : "ltr";
    maxW ? g.fillText(s, x, y, maxW) : g.fillText(s, x, y);
  };
  const pill = (x: number, y: number, w: number, h: number, stroke: string, fill?: string) => { rr(x, y, w, h, h / 2); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = 2.5; g.strokeStyle = stroke; g.stroke(); };

  // brand (top left)
  const lg = g.createLinearGradient(90, 70, 170, 150); lg.addColorStop(0, "#1fb5ff"); lg.addColorStop(1, "#5a5cff");
  g.fillStyle = lg; rr(90, 70, 84, 84, 20); g.fill(); txt("S", 132, 133, 64, "#fff", "bold");
  txt("SaTool", 196, 116, 54, "#fff", "bold", "left"); txt("Learning Platform", 196, 150, 24, "#9fb0e0", "normal", "left");
  // kind (top right)
  txt(i.kind === "practice" ? "شهادة إكمال اختبار تدريبي" : "شهادة إتمام مسار تعليمي", W - 130, 108, 40, "#fff", "bold", "right"); txt(i.kind === "practice" ? "Practice Exam Completion Certificate" : "Certificate of Learning Path Completion", W - 130, 146, 24, "#9fb0e0", "normal", "right");
  g.fillStyle = "#6a5cff"; g.fillRect(W - 108, 84, 4, 66);
  // title
  txt("شهادة إتمام", W / 2, 262, 100, "#c9b8ff", "bold"); txt("Certificate of Completion", W / 2, 330, 42, "#fff");
  txt("تُمنح هذه الشهادة إلى", W / 2, 405, 36, "#d7ddf5"); txt("This certificate is proudly awarded to", W / 2, 440, 26, "#9fb0e0");
  // name
  pill(330, 465, W - 660, 120, "#27b6ff", "rgba(20,40,90,.45)");
  txt(i.name, W / 2, 546, i.name.length > 28 ? 56 : 72, "#fff", "bold", "center", W - 820);
  txt(i.kind === "practice" ? "لاجتياز الاختبار التدريبي بنجاح" : "لإكمال بنجاح متطلبات مسار التعلم", W / 2, 650, 34, "#d7ddf5"); txt(i.kind === "practice" ? "For successfully passing the practice exam" : "For successfully completing the learning path", W / 2, 686, 26, "#9fb0e0");
  // path
  const pg = g.createLinearGradient(380, 0, W - 380, 0); pg.addColorStop(0, "rgba(40,110,255,.35)"); pg.addColorStop(1, "rgba(160,70,255,.45)");
  pill(380, 712, W - 760, 104, "#7a5cff", pg as any);
  txt(i.title, W / 2, 785, i.title.length > 30 ? 52 : 64, "#fff", "bold", "center", W - 900);
  // stats
  const stats: [string, string, string][] = i.kind === "practice" ? [
    ["نتيجة الاختبار", `${i.score ?? 0}%`, "Exam Score"],
    ["الإجابات الصحيحة", `${i.correct ?? 0} / ${i.total ?? i.lessons}`, "Correct Answers"],
    ["عدد الأسئلة", String(i.total ?? i.lessons), "Total Questions"],
    ["حالة الاختبار", "ناجح", "Passed"],
  ] : [
    ["مستوى المتعلم", LEVEL_NAME[i.level] || "", `Level: ${LEVEL_EN[i.level] || ""}`],
    ["المدة التدريبية", `${Math.max(1, Math.round(i.minutes / 60))} ساعة`, "Training Duration"],
    ["الدروس المكتملة", `${i.completed} / ${i.lessons}`, "Completed Lessons"],
    ["نسبة الإكمال", `${i.completion}%`, "Completion Rate"],
  ];
  const sx = (W - 400) / 4;
  stats.forEach(([ar, v, en], n) => {
    const x = 330 + sx * n + sx / 2 + 60;
    if (n > 0) { g.fillStyle = "rgba(120,140,255,.25)"; g.fillRect(330 + sx * n + 60, 852, 2, 140); }
    txt(ar, x, 884, 30, "#d7ddf5"); txt(v, x, 940, 48, "#fff", "bold"); txt(en, x, 980, 26, "#9fb0e0");
  });
  // QR
  const qx = 90, qy = 1030, qs = 120;
  g.fillStyle = "#fff"; rr(qx - 10, qy - 10, qs + 20, qs + 20, 14); g.fill();
  const m = qrMatrix(verifyUrl(i.no)); const cell = qs / (m.length + 2);
  g.fillStyle = "#050b1f"; m.forEach((row, y) => row.forEach((on, x) => { if (on) g.fillRect(qx + (x + 1) * cell, qy + (y + 1) * cell, Math.ceil(cell), Math.ceil(cell)); }));
  txt("تحقق من الشهادة", qx + qs + 34, 1062, 30, "#fff", "bold", "left"); txt("Verify Certificate", qx + qs + 34, 1094, 26, "#9fb0e0", "normal", "left");
  pill(qx + qs + 28, 1108, 290, 40, "rgba(120,140,255,.4)", "rgba(20,30,80,.7)"); txt(i.no, qx + qs + 173, 1137, 26, "#e8ecff", "normal");
  // medal (right)
  const mg = g.createRadialGradient(W - 230, 330, 20, W - 230, 330, 120); mg.addColorStop(0, "#ffe27a"); mg.addColorStop(1, "#b9831b");
  g.fillStyle = "#6a3cff"; g.beginPath(); g.moveTo(W - 290, 420); g.lineTo(W - 330, 520); g.lineTo(W - 275, 500); g.lineTo(W - 245, 540); g.lineTo(W - 220, 420); g.fill();
  g.beginPath(); g.moveTo(W - 240, 420); g.lineTo(W - 200, 540); g.lineTo(W - 170, 500); g.lineTo(W - 120, 520); g.lineTo(W - 160, 420); g.fillStyle = "#8a4cff"; g.fill();
  g.fillStyle = mg; g.beginPath(); g.arc(W - 230, 330, 115, 0, Math.PI * 2); g.fill();
  g.lineWidth = 6; g.strokeStyle = "#7a5410"; g.beginPath(); g.arc(W - 230, 330, 95, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#14122a"; g.beginPath(); g.arc(W - 230, 330, 82, 0, Math.PI * 2); g.fill();
  txt("S", W - 230, 365, 110, "#f2c44a", "bold");
  // footer
  txt("SaTool", W / 2, 1075, 72, "#6fa8ff", "bold"); txt("Learning Platform", W / 2, 1106, 28, "#9fb0e0");
  const when = new Date(i.issuedAt);
  g.strokeStyle = "rgba(160,170,230,.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W - 700, 1074); g.lineTo(W - 460, 1074); g.stroke();
  txt("فريق SaTool", W - 580, 1104, 30, "#fff", "bold"); txt("SaTool Team", W - 580, 1134, 26, "#9fb0e0");
  txt("تاريخ الإصدار", W - 220, 1062, 30, "#d7ddf5"); txt(when.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }), W - 220, 1106, 32, "#fff", "bold");
  pill(W / 2 - 250, 1124, 460, 32, "rgba(80,170,255,.7)"); txt(window.location.origin.replace(/^https?:\/\//, ""), W / 2, 1148, 22, "#fff");
}

export default function LearnCertificate({ info, onClose }: { info: CertInfo; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const setRef = (el: HTMLCanvasElement | null) => { (ref as any).current = el; if (el) drawLearnCertificate(el, info); };
  const download = () => { const a = document.createElement("a"); a.href = ref.current!.toDataURL("image/png"); a.download = `SaTool-${info.no}.png`; a.click(); };
  const print = () => {
    const w = window.open(""); if (!w) return;
    const img = w.document.createElement("img"); img.src = ref.current!.toDataURL("image/png"); img.style.width = "100%";
    w.document.title = info.no; w.document.body.style.margin = "0"; w.document.body.appendChild(img); img.onload = () => w.print();
  };
  return (
    <div className="fixed inset-0 z-[200] bg-black/85 flex items-center justify-center p-4 overflow-auto force-dark" onClick={onClose}>
      <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <div dir="ltr" className="w-full overflow-x-auto rounded-xl"><canvas ref={setRef} className="block w-full min-w-[760px] rounded-xl shadow-2xl sm:min-w-0" /></div>
        <div className="flex flex-wrap gap-2 justify-center mt-4">
          <button onClick={download} className="px-5 py-2 bg-primary text-primary-foreground rounded-lg font-bold">تحميل PNG</button>
          <button onClick={print} className="px-5 py-2 bg-secondary rounded-lg">طباعة / PDF</button>
          <button onClick={() => navigator.clipboard?.writeText(verifyUrl(info.no))} className="px-5 py-2 bg-secondary rounded-lg">نسخ رابط التحقق</button>
          <button onClick={onClose} className="px-5 py-2 bg-white/10 text-white rounded-lg">إغلاق</button>
        </div>
      </div>
    </div>
  );
}
