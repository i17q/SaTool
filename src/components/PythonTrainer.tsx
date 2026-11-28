import { safeEval } from "@/lib/safe-eval";
import { useState, useRef, useEffect } from "react";

// دوال بايثون المدمجة
const pythonBuiltins = {
  print: (...args: any[]) => args.map(a => String(a)).join(" "),
  len: (obj: any) => obj?.length || 0,
  str: (obj: any) => String(obj),
  int: (obj: any) => parseInt(obj) || 0,
  float: (obj: any) => parseFloat(obj) || 0.0,
  list: (...args: any[]) => [...args],
  dict: (obj: any) => ({ ...obj }),
  range: (start: number, end?: number, step?: number) => {
    const s = end !== undefined ? start : 0;
    const e = end !== undefined ? end : start;
    const st = step || 1;
    const result = [];
    for (let i = s; i < e; i += st) {
      result.push(i);
    }
    return result;
  },
  sum: (arr: number[]) => arr.reduce((a, b) => a + b, 0),
  min: (arr: number[]) => Math.min(...arr),
  max: (arr: number[]) => Math.max(...arr),
  abs: (x: number) => Math.abs(x),
  round: (x: number, d?: number) => d ? Math.round(x * 10 ** d) / 10 ** d : Math.round(x),
  type: (obj: any) => {
    if (obj === null) return "<class 'NoneType'>";
    if (Array.isArray(obj)) return "<class 'list'>";
    if (typeof obj === 'number') return "<class 'int'>";
    if (typeof obj === 'string') return "<class 'str'>";
    if (typeof obj === 'boolean') return "<class 'bool'>";
    return "<class 'object'>";
  }
};

const executePython = (code: string): { output: string; error: string | null } => {
  let output = "";
  let variables: Record<string, any> = {};
  
  // إضافة دوال مدمجة
  const print = (...args: any[]) => {
    output += args.map(a => String(a)).join(" ") + "\n";
  };
  
  try {
    // معالجة أسطر الكود
    const lines = code.split("\n");
    
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trim();
      if (line === "") continue;
      
      // معالجة print
      if (line.startsWith("print(")) {
        let content = line.substring(6, line.length - 1);
        // تقييم المحتوى (متغيرات أو نصوص)
        if (variables[content]) {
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
      
      // معالجة if
      if (line.startsWith("if ")) {
        let condition = line.substring(3, line.length - 1);
        let conditionTrue = false;
        
        if (condition.includes(">")) {
          let [left, right] = condition.split(">");
          let leftVal = variables[left.trim()] || parseInt(left.trim());
          let rightVal = variables[right.trim()] || parseInt(right.trim());
          conditionTrue = leftVal > rightVal;
        } else if (condition.includes("<")) {
          let [left, right] = condition.split("<");
          let leftVal = variables[left.trim()] || parseInt(left.trim());
          let rightVal = variables[right.trim()] || parseInt(right.trim());
          conditionTrue = leftVal < rightVal;
        } else if (condition.includes("==")) {
          let [left, right] = condition.split("==");
          conditionTrue = variables[left.trim()] === variables[right.trim()];
        }
        
        if (conditionTrue) {
          let j = i + 1;
          while (j < lines.length && lines[j].trim().startsWith("    ")) {
            const innerLine = lines[j].trim();
            if (innerLine.startsWith("print(")) {
              let content = innerLine.substring(6, innerLine.length - 1);
              print(variables[content] || content.replace(/["']/g, ''));
            }
            j++;
          }
          i = j - 1;
        }
        continue;
      }
      
      // معالجة for loop
      if (line.startsWith("for ")) {
        const match = line.match(/for (\w+) in (?:range\((\d+)(?:,\s*(\d+))?\)|\[(.*?)\])/);
        if (match) {
          const varName = match[1];
          let iterable: any[] = [];
          
          if (match[2]) { // range
            const end = parseInt(match[2]);
            for (let val = 0; val < end; val++) {
              iterable.push(val);
            }
          } else if (match[4]) { // list
            iterable = match[4].split(",").map(s => s.trim().replace(/["']/g, ''));
          }
          
          let j = i + 1;
          const loopLines: string[] = [];
          while (j < lines.length && lines[j].trim().startsWith("    ")) {
            loopLines.push(lines[j].trim());
            j++;
          }
          
          for (const val of iterable) {
            variables[varName] = val;
            for (const loopLine of loopLines) {
              if (loopLine.startsWith("print(")) {
                let content = loopLine.substring(6, loopLine.length - 1);
                let printVal = variables[content] !== undefined ? variables[content] : content.replace(/["']/g, '');
                print(printVal);
              }
            }
          }
          i = j - 1;
        }
        continue;
      }
      
      // معالجة المتغيرات
      if (line.includes("=")) {
        const [varName, varValue] = line.split("=");
        const name = varName.trim();
        let value: any = varValue.trim();
        
        if (value === "[]") {
          variables[name] = [];
        } else if (value === "{}") {
          variables[name] = {};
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
      
      // تقييم تعبير مباشر (مثل 5+3)
      if (!line.includes("=") && !line.startsWith("print")) {
        try {
          const result = safeEval(line);
          output += `${result}\n`;
        } catch (e) {
          // تجاهل
        }
      }
    }
    
    return { output: output || "None", error: null };
  } catch (err: any) {
    return { output: "", error: err.message };
  }
};

export default function PythonShell() {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<{ type: "input" | "output"; content: string }[]>([
    { type: "output", content: "Python 3.14.3 (Satool Interactive Shell)" },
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

  const executeCommand = (cmd: string) => {
    if (cmd.trim() === "") return;
    
    setHistory(prev => [...prev, { type: "input", content: cmd }]);
    
    if (cmd === "help") {
      setHistory(prev => [...prev, 
        { type: "output", content: "الأوامر المتاحة:" },
        { type: "output", content: "  print() - طباعة نص" },
        { type: "output", content: "  len() - طول القائمة أو النص" },
        { type: "output", content: "  range() - توليد أرقام" },
        { type: "output", content: "  for loop - حلقة تكرار" },
        { type: "output", content: "  if/else - شرط" },
        { type: "output", content: "  variables - متغيرات" },
        { type: "output", content: "  clear() - مسح الشاشة" },
        { type: "output", content: "  points - عرض نقاطك" }
      ]);
      addPoints(5);
    } 
    else if (cmd === "clear()") {
      setHistory([]);
      addPoints(2);
    }
    else if (cmd === "points") {
      setHistory(prev => [...prev, { type: "output", content: `🏆 نقاطك: ${points} نقطة` }]);
    }
    else if (cmd.startsWith("print(")) {
      const { output, error } = executePython(cmd);
      if (error) {
        setHistory(prev => [...prev, { type: "output", content: `❌ خطأ: ${error}` }]);
      } else {
        setHistory(prev => [...prev, { type: "output", content: output }]);
        addPoints(10);
      }
    }
    else if (cmd.includes("=") || cmd.includes("for") || cmd.includes("if")) {
      const { output, error } = executePython(cmd);
      if (error) {
        setHistory(prev => [...prev, { type: "output", content: `❌ خطأ: ${error}` }]);
      } else if (output && output !== "None") {
        setHistory(prev => [...prev, { type: "output", content: output }]);
        addPoints(10);
      } else {
        setHistory(prev => [...prev, { type: "output", content: "✅ تم التنفيذ" }]);
        addPoints(10);
      }
    }
    else {
      const { output, error } = executePython(cmd);
      if (error) {
        setHistory(prev => [...prev, { type: "output", content: `❌ خطأ: ${error}` }]);
      } else if (output && output !== "None") {
        setHistory(prev => [...prev, { type: "output", content: output }]);
        addPoints(5);
      } else {
        setHistory(prev => [...prev, { type: "output", content: `NameError: name '${cmd}' is not defined` }]);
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
            placeholder="اكتب كود بايثون هنا..."
            autoFocus
          />
        </div>
        
        <div ref={terminalEndRef} />
      </div>
      
      <div className="bg-gray-900 px-4 py-2 text-xs text-gray-500 border-t border-green-500/30">
        💡 اكتب: print("مرحباً") | for i in range(3): print(i) | help | points | clear()
      </div>
    </div>
  );
}