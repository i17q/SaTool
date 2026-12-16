import { useRef } from "react";

export const SITE_NAME = "SaTool";
export const OWNER_NAME = "فريق SaTool";

export function certNumber(certId: string, userId: string | number, iso: string) {
  return `SAT-${certId.toUpperCase().slice(0, 8)}-${String(userId).slice(-4).padStart(4, "0")}-${iso.slice(0, 10).replace(/-/g, "")}`;
}

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });

function drawCanvas(c: HTMLCanvasElement, p: { name: string; cert: string; date: string; no: string; score?: number }) {
  const W = 1600, H = 1130;
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#0f2a4a"; g.lineWidth = 14; g.strokeRect(40, 40, W - 80, H - 80);
  g.strokeStyle = "#b8893a"; g.lineWidth = 3; g.strokeRect(70, 70, W - 140, H - 140);
  g.textAlign = "center"; g.direction = "rtl";
  g.fillStyle = "#0f2a4a"; g.font = "bold 56px Georgia, serif"; g.fillText(SITE_NAME, W / 2, 190);
  g.fillStyle = "#b8893a"; g.font = "30px Tahoma, Arial, sans-serif"; g.fillText("شهادة إتمام اختبار", W / 2, 250);
  g.fillStyle = "#555"; g.font = "28px Tahoma, Arial, sans-serif"; g.fillText("تشهد منصة " + SITE_NAME + " بأن", W / 2, 380);
  g.fillStyle = "#0f2a4a"; g.font = "bold 84px Tahoma, Arial, sans-serif"; g.fillText(p.name, W / 2, 500, W - 300);
  g.strokeStyle = "#b8893a"; g.lineWidth = 2; g.beginPath(); g.moveTo(400, 535); g.lineTo(W - 400, 535); g.stroke();
  g.fillStyle = "#555"; g.font = "28px Tahoma, Arial, sans-serif"; g.fillText("قد اجتاز بنجاح اختبار", W / 2, 620);
  g.fillStyle = "#0f2a4a"; g.font = "bold 58px Tahoma, Arial, sans-serif"; g.fillText(p.cert, W / 2, 705, W - 300);
  if (p.score != null) { g.fillStyle = "#555"; g.font = "26px Tahoma, Arial, sans-serif"; g.fillText(`بنتيجة ${p.score}%`, W / 2, 765); }
  g.direction = "ltr";
  g.fillStyle = "#333"; g.font = "26px Tahoma, Arial, sans-serif"; g.textAlign = "left"; g.fillText(fmt(p.date), 160, 930);
  g.fillStyle = "#777"; g.font = "20px Tahoma, Arial, sans-serif"; g.fillText("Date", 160, 965);
  g.textAlign = "right";
  g.fillStyle = "#0f2a4a"; g.font = "bold 40px Tahoma, Arial, sans-serif"; g.fillText(OWNER_NAME, W - 160, 925);
  g.strokeStyle = "#333"; g.lineWidth = 2; g.beginPath(); g.moveTo(W - 480, 945); g.lineTo(W - 160, 945); g.stroke();
  g.fillStyle = "#777"; g.font = "20px Tahoma, Arial, sans-serif"; g.fillText("SaTool Team", W - 160, 975);
  g.textAlign = "center"; g.fillStyle = "#999"; g.font = "20px monospace"; g.fillText(`Certificate No. ${p.no}`, W / 2, 1040);
}

export default function CertificateCard(props: { name: string; cert: string; date: string; no: string; score?: number; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const setRef = (el: HTMLCanvasElement | null) => { (ref as any).current = el; if (el) drawCanvas(el, props); };
  const download = () => {
    const a = document.createElement("a");
    a.href = ref.current!.toDataURL("image/png");
    a.download = `${SITE_NAME}-certificate-${props.no}.png`;
    a.click();
  };
  const print = () => {
    const w = window.open("");
    if (!w) return;
    w.document.write(`<title>${String(props.no).replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`)}</title><style>@page{size:landscape;margin:0}body{margin:0}img{width:100%}</style><img src="${ref.current!.toDataURL("image/png")}" onload="print()">`);
    w.document.close();
  };
  return (
    <div className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4 overflow-auto force-dark" onClick={props.onClose}>
      <div className="w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <canvas ref={setRef} className="w-full rounded-lg shadow-2xl bg-white" />
        <div className="flex flex-wrap gap-2 justify-center mt-4">
          <button onClick={download} className="px-5 py-2 bg-primary text-white rounded-lg font-bold">تحميل PNG</button>
          <button onClick={print} className="px-5 py-2 bg-secondary text-white rounded-lg">طباعة / PDF</button>
          <button onClick={props.onClose} className="px-5 py-2 bg-white/10 text-white rounded-lg">إغلاق</button>
        </div>
      </div>
    </div>
  );
}
