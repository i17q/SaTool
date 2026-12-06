import { useState, useRef, useEffect } from "react";
import { replLines, resetRepl, runRepl } from "@/lib/py-engine";

export default function PythonShell() {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<{ type: "input" | "output"; content: string }[]>([
    { type: "output", content: "Python حقيقي (Pyodide) يعمل في متصفحك" },
    { type: "output", content: 'Type "help", "copyright", "credits" or "license" for more information.' },
    { type: "output", content: "" }
  ]);
  const [waitingForInput, setWaitingForInput] = useState(true);
  const [points, setPoints] = useState(0);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedPoints = localStorage.getItem("python_points");
    if (savedPoints) setPoints(parseInt(savedPoints));
    if (inputRef.current) inputRef.current.focus();
  }, []);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  const addPoints = (amount: number) => {
    const newPoints = points + amount;
    setPoints(newPoints);
    localStorage.setItem("python_points", newPoints.toString());
    
    const totalPoints = parseInt(localStorage.getItem("user_points") || "0");
    localStorage.setItem("user_points", (totalPoints + amount).toString());
  };

  const [busy, setBusy] = useState(false);
  const lastOk = useRef("");
  const say = (...lines: string[]) => setHistory((prev) => [...prev, ...lines.map((content) => ({ type: "output" as const, content }))]);

  const executeCommand = async (cmd: string) => {
    if (cmd.trim() === "" || busy) return;
    setInput("");
    setHistory((prev) => [...prev, { type: "input", content: cmd }]);
    if (cmd === "help") {
      say("هذا مترجم بايثون حقيقي يعمل في متصفحك. المتغيرات تبقى بين الأوامر.",
        "  print('نص')            طباعة", "  x = 10                 تعريف متغير", "  x + 5                  يعرض النتيجة مباشرة",
        "  for i in range(3): print(i)   حلقة في سطر واحد", "  def f(a): return a * 2        دالة في سطر واحد",
        "  reset   جلسة جديدة بلا متغيرات", "  clear   مسح الشاشة", "  points  عرض نقاطك",
        "ملاحظة: أول تشغيل يحمّل بايثون ويستغرق بضع ثوانٍ، و input() غير مدعومة هنا.");
    } else if (cmd === "clear" || cmd === "clear()") {
      setHistory([]);
      return;
    } else if (cmd === "reset") {
      resetRepl(); lastOk.current = ""; say("تم بدء جلسة جديدة: حُذفت كل المتغيرات.");
    } else if (cmd === "points") {
      say(`🏆 نقاطك: ${points} نقطة`);
    } else {
      setBusy(true);
      const r = await runRepl(cmd);
      setBusy(false);
      const lines = replLines(r);
      if (lines.length) say(...lines.map((l) => l.text));
      // training points are local to this browser and only for code that really ran; repeating the same command earns nothing
      if (r.ok && lastOk.current !== cmd) { addPoints(r.out.trim() ? 10 : 5); lastOk.current = cmd; }
    }
    setHistory((prev) => [...prev, { type: "output", content: "" }]);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      executeCommand(input);
    }
  };

  return (
    <div className="bg-black rounded-xl overflow-hidden border border-green-500/30 shadow-lg">
      <div className="bg-gray-900 px-4 py-2 border-b border-green-500/30 flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-red-500"></div>
        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
        <div className="w-3 h-3 rounded-full bg-green-500"></div>
        <span className="text-xs text-gray-400 ml-2">Python Shell (بايثون حقيقي)</span>
        <span className="text-xs text-green-400 ml-auto">🏆 {points} نقطة</span>
      </div>
      
      <div className="p-4 font-mono text-sm h-96 overflow-y-auto">
        {history.map((item, idx) => (
          <div key={idx} className={item.type === "input" ? "text-green-400" : "text-gray-300 whitespace-pre-wrap"}>
            {item.type === "input" ? (
              <div className="flex items-start gap-2">
                <span className="text-yellow-400 shrink-0">&gt;&gt;&gt;</span>
                <span className="text-white break-all">{item.content}</span>
              </div>
            ) : (
              <div className="pl-5 break-words whitespace-pre-wrap">{item.content}</div>
            )}
          </div>
        ))}
        
        <div className="flex items-start gap-2 mt-1">
          <span className="text-yellow-400 shrink-0">&gt;&gt;&gt;</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            className="flex-1 bg-transparent outline-none text-white font-mono"
            placeholder="اكتب كود بايثون هنا..."
            autoFocus
          />
        </div>
        
        {busy && <div className="text-yellow-400 mt-1">⏳ جارٍ التنفيذ... أول مرة يتم تحميل بايثون وقد يستغرق بضع ثوانٍ.</div>}
        <div ref={terminalEndRef} />
      </div>
      
      <div className="bg-gray-900 px-4 py-2 text-xs text-gray-500 border-t border-green-500/30">
        💡 اكتب: print("مرحباً") | for i in range(3): print(i) | help | points | clear()
      </div>
    </div>
  );
}