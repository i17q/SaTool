import { safeEval } from "@/lib/safe-eval";
import { Link } from "wouter";
import { useState } from "react";
import { ArrowLeft, Play, Clock, Users, Star, Terminal, Shield, Globe, Lock, Wrench, Target, X, Code, BookOpen, CheckCircle, Sparkles } from "lucide-react";

export default function LabsPage() {
  const [selectedLab, setSelectedLab] = useState<any>(null);
  const [labStarted, setLabStarted] = useState(false);
  const [codeOutput, setCodeOutput] = useState("");
  const [userCode, setUserCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [isSandbox, setIsSandbox] = useState(false);

  const labs = [
    {
      id: 1,
      title: "مختبر بايثون الأساسي",
      description: "تعلم أساسيات بايثون من خلال تمارين تفاعلية",
      icon: "🐍",
      level: "مبتدئ",
      duration: "30 دقيقة",
      students: 156,
      rating: 4.8,
      color: "from-green-500/20 to-emerald-600/20",
      exercises: [
        {
          id: 1,
          title: "تمرين 1: طباعة رسالة",
          description: "اكتب كود يطبع 'مرحباً بالعالم!'",
          code: `print("مرحباً بالعالم!")`,
          solution: `print("مرحباً بالعالم!")`
        },
        {
          id: 2,
          title: "تمرين 2: جمع رقمين",
          description: "اكتب كود يجمع رقمين 5 و 3",
          code: `x = 5\ny = 3\nprint(x + y)`,
          solution: `x = 5\ny = 3\nprint(x + y)`
        }
      ]
    },
    {
      id: 2,
      title: "محاكي الشبكات",
      description: "افهم كيفية عمل الشبكات والأمان فيها",
      icon: "🌐",
      level: "متوسط",
      duration: "45 دقيقة",
      students: 89,
      rating: 4.6,
      color: "from-blue-500/20 to-cyan-600/20",
      exercises: [
        {
          id: 1,
          title: "تمرين 1: تحليل IP",
          description: "اكتب كود يحلل عنوان IP",
          code: `ip = "192.168.1.1"\nparts = ip.split(".")\nprint(parts)`,
          solution: `ip = "192.168.1.1"\nparts = ip.split(".")\nprint(parts)`
        }
      ]
    },
    {
      id: 3,
      title: "تحليل الثغرات",
      description: "اكتشف الثغرات الأمنية في تطبيقات وهمية",
      icon: "🔍",
      level: "متقدم",
      duration: "60 دقيقة",
      students: 45,
      rating: 4.9,
      color: "from-red-500/20 to-rose-600/20",
      exercises: [
        {
          id: 1,
          title: "تمرين 1: تحليل SQL Injection",
          description: "اكشف ثغرة SQL Injection",
          code: `query = "SELECT * FROM users WHERE id = " + user_input\nprint(query)`,
          solution: `query = "SELECT * FROM users WHERE id = " + user_input\nprint(query)`
        }
      ]
    },
    {
      id: 4,
      title: "تشفير وفك تشفير",
      description: "جرب خوارزميات التشفير المختلفة عملياً",
      icon: "🔐",
      level: "مبتدئ",
      duration: "25 دقيقة",
      students: 201,
      rating: 4.5,
      color: "from-purple-500/20 to-violet-600/20",
      exercises: [
        {
          id: 1,
          title: "تمرين 1: تشفير بسيط",
          description: "اكتب كود لتشفير نص باستخدام Caesar",
          code: `text = "HELLO"\nshift = 3\nresult = ""\nfor char in text:\n    result += chr(ord(char) + shift)\nprint(result)`,
          solution: `text = "HELLO"\nshift = 3\nresult = ""\nfor char in text:\n    result += chr(ord(char) + shift)\nprint(result)`
        }
      ]
    }
  ];

  const getLevelColor = (level: string) => {
    const colors = {
      مبتدئ: "bg-green-500/20 text-green-400",
      متوسط: "bg-yellow-500/20 text-yellow-400",
      متقدم: "bg-red-500/20 text-red-400"
    };
    return colors[level as keyof typeof colors] || colors.مبتدئ;
  };

  const startLab = (lab: any) => {
    setSelectedLab(lab);
    setLabStarted(false);
    setIsSandbox(false);
    setUserCode(lab.exercises[0]?.code || "");
    setCodeOutput("");
  };

  const openSandbox = () => {
    setIsSandbox(true);
    setLabStarted(true);
    setUserCode(`# 🧪 ساندبوكس بايثون\n# اكتب أي كود هنا للتجربة\n\nprint("مرحباً! هذا هو الساندبوكس 🚀")\n\n# مثال: جمع رقمين\nx = 10\ny = 20\nprint(f"مجموع {x} + {y} = {x + y}")`);
    setCodeOutput("");
  };

  const closeLab = () => {
    setSelectedLab(null);
    setLabStarted(false);
    setIsSandbox(false);
    setCodeOutput("");
  };

  const runCode = () => {
    setLoading(true);
    setCodeOutput("");

    try {
      const output = simulatePythonExecution(userCode);
      setTimeout(() => {
        setCodeOutput(output);
        setLoading(false);
      }, 500);
    } catch (error: any) {
      setTimeout(() => {
        setCodeOutput(`❌ خطأ: ${error.message}`);
        setLoading(false);
      }, 500);
    }
  };

  const simulatePythonExecution = (code: string) => {
    try {
      let output = "";
      const lines = code.split("\n");
      
      for (let line of lines) {
        line = line.trim();
        
        if (line.startsWith("print(")) {
          const match = line.match(/print\(["'](.*?)["']\)/);
          if (match) {
            output += match[1] + "\n";
            continue;
          }
          const match2 = line.match(/print\((.*?)\)/);
          if (match2) {
            try {
              const result = safeEval(match2[1]);
              output += String(result) + "\n";
              continue;
            } catch {
              output += "نتيجة\n";
            }
          }
        } else if (line.includes("=") && !line.startsWith("#")) {
          // محاكاة تنفيذ المتغيرات
          try {
            safeEval(line.split("=").pop() || "");
          } catch {}
        } else if (line.startsWith("#")) {
          continue;
        } else if (line === "") {
          continue;
        } else if (!line.startsWith("for") && !line.startsWith("if") && !line.startsWith("def")) {
          try {
            const result = safeEval(line);
            if (result !== undefined) {
              output += String(result) + "\n";
            }
          } catch {}
        }
      }
      
      if (output === "") {
        return "✅ تم تنفيذ الكود بنجاح!";
      }
      return output;
    } catch (error) {
      return `❌ خطأ في الكود: ${error}`;
    }
  };

  const startExercise = () => {
    setLabStarted(true);
    setIsSandbox(false);
  };

  const clearCode = () => {
    setUserCode("");
    setCodeOutput("");
  };

  const resetCode = (code: string) => {
    setUserCode(code);
    setCodeOutput("");
  };

  if (selectedLab) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <button onClick={closeLab} className="text-muted-foreground hover:text-white mb-6 inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> العودة للمختبرات
        </button>

        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{selectedLab.icon}</span>
              <div>
                <h1 className="text-2xl font-bold">{selectedLab.title}</h1>
                <p className="text-muted-foreground text-sm">{selectedLab.description}</p>
              </div>
            </div>
            <span className={`text-xs px-3 py-1 rounded-full ${getLevelColor(selectedLab.level)}`}>
              {selectedLab.level}
            </span>
          </div>

          {!labStarted ? (
            <div className="space-y-4">
              {/* زر الساندبوكس */}
              <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-xl p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-purple-400" />
                      🧪 ساندبوكس للتجريب
                    </h3>
                    <p className="text-sm text-muted-foreground">جرب أي كود بايثون في بيئة آمنة</p>
                  </div>
                  <button
                    onClick={openSandbox}
                    className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg text-sm font-bold hover:from-purple-600 hover:to-pink-600 transition"
                  >
                    🚀 فتح الساندبوكس
                  </button>
                </div>
              </div>

              <h2 className="text-lg font-bold mt-4">📚 تمارين المختبر</h2>
              {selectedLab.exercises.map((ex: any) => (
                <div key={ex.id} className="bg-secondary/20 rounded-xl p-4 border border-border hover:border-primary/50 transition">
                  <h3 className="font-bold">{ex.title}</h3>
                  <p className="text-sm text-muted-foreground">{ex.description}</p>
                  <button
                    onClick={startExercise}
                    className="mt-3 px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition"
                  >
                    بدء التمرين
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  {isSandbox ? (
                    <>
                      <Sparkles className="w-5 h-5 text-purple-400" />
                      🧪 ساندبوكس بايثون
                    </>
                  ) : (
                    <>
                      <Code className="w-5 h-5 text-primary" />
                      محرر الكود
                    </>
                  )}
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      if (isSandbox) {
                        setLabStarted(false);
                      } else {
                        setLabStarted(false);
                      }
                    }}
                    className="text-sm text-muted-foreground hover:text-white transition"
                  >
                    العودة للتمارين
                  </button>
                </div>
              </div>

              <div className="bg-black rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">🐍 Python</span>
                    {isSandbox && (
                      <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">🧪 Sandbox</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={clearCode}
                      className="text-xs text-muted-foreground hover:text-white transition px-2 py-1 bg-secondary/20 rounded"
                    >
                      مسح
                    </button>
                    <button
                      onClick={() => {
                        if (isSandbox) {
                          resetCode(`# 🧪 ساندبوكس بايثون\n# اكتب أي كود هنا للتجربة\n\nprint("مرحباً! هذا هو الساندبوكس 🚀")\n\n# مثال: جمع رقمين\nx = 10\ny = 20\nprint(f"مجموع {x} + {y} = {x + y}")`);
                        } else if (selectedLab.exercises[0]) {
                          resetCode(selectedLab.exercises[0].code);
                        }
                      }}
                      className="text-xs text-muted-foreground hover:text-white transition px-2 py-1 bg-secondary/20 rounded"
                    >
                      إعادة تعيين
                    </button>
                  </div>
                </div>
                <textarea
                  value={userCode}
                  onChange={(e) => setUserCode(e.target.value)}
                  className="w-full bg-black text-green-400 font-mono text-sm p-2 outline-none resize-none min-h-[250px]"
                  spellCheck={false}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={runCode}
                  disabled={loading}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  {loading ? "جاري التشغيل..." : "▶ تشغيل الكود"}
                </button>
                {!isSandbox && selectedLab.exercises[0] && (
                  <button
                    onClick={() => {
                      setUserCode(selectedLab.exercises[0].solution);
                    }}
                    className="px-4 py-2 bg-secondary/20 text-muted-foreground rounded-lg hover:bg-secondary/30 transition"
                  >
                    عرض الحل
                  </button>
                )}
                {isSandbox && (
                  <button
                    onClick={() => {
                      setUserCode(`# 🧪 تجربة بايثون\n\n# 1. طباعة رسالة\nprint("Hello, World!")\n\n# 2. جمع رقمين\na = 5\nb = 3\nprint(a + b)\n\n# 3. قائمة\nfruits = ["تفاح", "موز", "برتقال"]\nfor fruit in fruits:\n    print(fruit)`);
                    }}
                    className="px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 transition"
                  >
                    أمثلة جاهزة
                  </button>
                )}
              </div>

              {codeOutput && (
                <div className="bg-black/50 border border-border rounded-xl p-4">
                  <p className="text-sm text-muted-foreground mb-1">📤 المخرجات:</p>
                  <pre className="text-green-400 font-mono text-sm whitespace-pre-wrap">{codeOutput}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      {/* رأس الصفحة */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/dashboard" className="text-muted-foreground hover:text-white transition">
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Terminal className="w-8 h-8 text-primary" />
            المختبرات التعليمية
          </h1>
          <p className="text-muted-foreground">تعلم عملي من خلال تجارب تفاعلية</p>
        </div>
      </div>

      {/* الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-primary">{labs.length}</p>
          <p className="text-xs text-muted-foreground">مختبر متاح</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-green-500">2</p>
          <p className="text-xs text-muted-foreground">مبتدئ</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-yellow-500">1</p>
          <p className="text-xs text-muted-foreground">متوسط</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-red-500">1</p>
          <p className="text-xs text-muted-foreground">متقدم</p>
        </div>
      </div>

      {/* ساندبوكس سريع */}
      <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-xl p-6 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-purple-400" />
              🧪 ساندبوكس بايثون
            </h2>
            <p className="text-muted-foreground text-sm">بيئة آمنة لتجربة كود بايثون بدون قيود</p>
          </div>
          <button
            onClick={() => {
              const sandboxLab = {
                id: 999,
                title: "ساندبوكس",
                description: "بيئة تجريبية",
                icon: "🧪",
                level: "جميع المستويات",
                exercises: [{ code: "", solution: "" }]
              };
              startLab(sandboxLab);
              openSandbox();
            }}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-bold hover:from-purple-600 hover:to-pink-600 transition flex items-center gap-2"
          >
            <Play className="w-5 h-5" />
            تجربة الآن
          </button>
        </div>
      </div>

      {/* قائمة المختبرات */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {labs.map((lab) => (
          <div 
            key={lab.id} 
            className={`bg-gradient-to-br ${lab.color} border border-border rounded-xl p-5 hover:scale-[1.02] transition-all cursor-pointer group`}
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-3xl">{lab.icon}</span>
              <span className={`text-xs px-2 py-1 rounded-full ${getLevelColor(lab.level)}`}>
                {lab.level}
              </span>
            </div>
            
            <h3 className="text-lg font-bold text-white mb-1">{lab.title}</h3>
            <p className="text-sm text-muted-foreground">{lab.description}</p>

            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {lab.duration}</span>
              <span className="flex items-center gap-1"><Star className="w-3 h-3 text-yellow-400" /> {lab.rating}</span>
              <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {lab.students}</span>
            </div>

            <button
              onClick={() => startLab(lab)}
              className="w-full mt-3 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary/90 transition flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              ابدأ المختبر
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}