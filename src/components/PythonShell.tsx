import { useState, useRef, useEffect } from "react";

// تنفيذ كود بايثون بطريقة بسيطة
const executePython = (code: string): string => {
  let output = "";
  let variables: Record<string, any> = {};
  
  const print = (...args: any[]) => {
    output += args.map(a => String(a)).join(" ") + "\n";
  };
  
  try {
    const lines = code.split("\n");
    
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trim();
      if (line === "") continue;
      
      if (line.startsWith("print(")) {
        let content = line.substring(6, line.length - 1);
        if (variables[content] !== undefined) {
          print(variables[content]);
        } else if (content.match(/^["'].*["']$/)) {
          print(content.replace(/["']/g, ''));
        } else if (!isNaN(Number(content))) {
          print(Number(content));
        } else {
          print(content);
        }
        continue;
      }
      
      if (line.includes("=")) {
        const [varName, varValue] = line.split("=");
        const name = varName.trim();
        let value: any = varValue.trim();
        
        if (value === "[]") {
          variables[name] = [];
        } else if (!isNaN(Number(value))) {
          variables[name] = Number(value);
        } else if (value.startsWith('"') || value.startsWith("'")) {
          variables[name] = value.replace(/['"]/g, '');
        } else if (value === "True") {
          variables[name] = true;
        } else if (value === "False") {
          variables[name] = false;
        } else if (variables[value] !== undefined) {
          variables[name] = variables[value];
        } else {
          variables[name] = value;
        }
        continue;
      }
      
      if (line === "whoami") {
        print("user");
        continue;
      }
      
      if (line === "pwd") {
        print("/home/user");
        continue;
      }
      
      if (line === "ls") {
        print("Desktop  Documents  Downloads  nmap_scan.txt");
        continue;
      }
    }
    
    return output || "✅ تم التنفيذ بنجاح";
  } catch (err: any) {
    return `❌ خطأ: ${err.message}`;
  }
};

export default function PythonShell() {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<{ type: "input" | "output"; content: string }[]>([
    { type: "output", content: "Python 3.14.3 Interactive Shell (SaTool)" },
    { type: "output", content: 'اكتب "help" للمساعدة أو "points" لعرض نقاطك' },
    { type: "output", content: "" }
  ]);
  const [points, setPoints] = useState(0);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedPoints = localStorage.getItem("python_shell_points");
    if (savedPoints) setPoints(parseInt(savedPoints));
    if (inputRef.current) inputRef.current.focus();
  }, []);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  const addPoints = (amount: number) => {
    const newPoints = points + amount;
    setPoints(newPoints);
    localStorage.setItem("python_shell_points", newPoints.toString());
    
    const totalPoints = parseInt(localStorage.getItem("user_points") || "0");
    localStorage.setItem("user_points", (totalPoints + amount).toString());
  };

  const executeCommand = (cmd: string) => {
    if (cmd.trim() === "") return;
    
    setHistory(prev => [...prev, { type: "input", content: cmd }]);
    
    if (cmd === "help") {
      setHistory(prev => [...prev, 
        { type: "output", content: "الأوامر المتاحة:" },
        { type: "output", content: "  print('نص') - طباعة نص" },
        { type: "output", content: "  x = 10 - تعريف متغير" },
        { type: "output", content: "  x + 5 - عملية حسابية" },
        { type: "output", content: "  whoami - اسم المستخدم" },
        { type: "output", content: "  pwd - المسار الحالي" },
        { type: "output", content: "  ls - قائمة الملفات" },
        { type: "output", content: "  points - عرض نقاطك" },
        { type: "output", content: "  clear - مسح الشاشة" }
      ]);
      addPoints(5);
    } 
    else if (cmd === "clear") {
      setHistory([]);
      addPoints(2);
    }
    else if (cmd === "points") {
      setHistory(prev => [...prev, { type: "output", content: `🏆 نقاطك: ${points} نقطة` }]);
    }
    else if (cmd === "whoami" || cmd === "pwd" || cmd === "ls") {
      const result = executePython(cmd);
      setHistory(prev => [...prev, { type: "output", content: result }]);
      addPoints(5);
    }
    else {
      const result = executePython(cmd);
      if (result.includes("✅")) {
        setHistory(prev => [...prev, { type: "output", content: result }]);
        addPoints(10);
      } else {
        setHistory(prev => [...prev, { type: "output", content: result }]);
      }
    }
    
    setHistory(prev => [...prev, { type: "output", content: "" }]);
    setInput("");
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
        <span className="text-xs text-gray-400 ml-2">Python 3.14.3 Shell</span>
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
            placeholder='اكتب كود بايثون... مثال: print("Hello")'
            autoFocus
          />
        </div>
        
        <div ref={terminalEndRef} />
      </div>
      
      <div className="bg-gray-900 px-4 py-2 text-xs text-gray-500 border-t border-green-500/30">
        💡 اكتب: print("Hello") | x = 10 | x + 5 | help | points | clear
      </div>
    </div>
  );
}