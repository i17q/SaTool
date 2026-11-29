import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth";

import { parseOr } from "@/lib/safe-storage";
// قائمة الدروس (الأحرف والرموز والنصوص)
const lessons = {
  letters: [
    { name: "الأحرف F J", chars: "fjfjfjfjfj", target: 10 },
    { name: "الأحرف K D", chars: "kdkdkdkdkd", target: 10 },
    { name: "الأحرف S L", chars: "slslslslsl", target: 10 },
    { name: "الحرف A", chars: "aaaaaaaaaa", target: 10 },
    { name: "الأحرف G H", chars: "ghghghghgh", target: 10 },
    { name: "الأحرف R U", chars: "rururururu", target: 10 },
    { name: "الأحرف E I", chars: "eieieieiei", target: 10 },
    { name: "الأحرف W O", chars: "wowowowowo", target: 10 },
    { name: "الأحرف Q P", chars: "qpqpqpqpqp", target: 10 },
    { name: "الأحرف T Y", chars: "tytytytyty", target: 10 },
    { name: "الأحرف M N", chars: "mnmnmnmnmn", target: 10 },
    { name: "الأحرف V B", chars: "vbvbvbvbvb", target: 10 },
    { name: "الأحرف X C", chars: "xcxcxcxcxc", target: 10 },
    { name: "الحرف Z", chars: "zzzzzzzzzz", target: 10 },
    { name: "الرموز , .", chars: ",.,.,.,.,.", target: 10 },
    { name: "الرموز ; :", chars: ";;;;;;;;;;", target: 10 },
    { name: "الرموز ' \"", chars: "''''''''''", target: 10 },
    { name: "الرموز ? /", chars: "??????????", target: 10 },
    { name: "الرموز < >", chars: "<<<<<<<<<<", target: 10 },
    { name: "الرموز [ ]", chars: "[[[[[[[[[[", target: 10 },
    { name: "الرموز { }", chars: "{{{{{{{{{{", target: 10 }
  ],
  texts: [
    "In a world driven by technology, there lived a young student named Emily. She dreamed of becoming a successful writer, but there was one obstacle holding her back; her slow typing speed.",
    "Realizing the significance of this skill, Emily decided to embark on a journey to improve her typing abilities. She practiced diligently, dedicating hours to mastering the keyboard. As her fingers danced across the keys with increasing speed, a new world of possibilities unfolded before her.",
    "With her enhanced typing skills, Emily became more productive in her writing endeavors. She could effortlessly transfer her thoughts onto the screen, capturing ideas as they flowed through her mind. The efficiency gained from typing quickly allowed her to complete projects faster, giving her more time for revisions and creativity.",
    "Emily's newfound skill became her secret weapon. It opened doors to opportunities she had never imagined. She secured writing gigs, collaborated on projects, and connected with a global audience. Typing fast had become her passport to success, enabling her to chase her dreams and make a lasting impact with her words."
  ]
};

export default function TypingTrainer() {
  const { user, addPoints } = useAuth();
  const [activeTab, setActiveTab] = useState<"letters" | "texts">("letters");
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [timer, setTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [completed, setCompleted] = useState(false);
  const [bestWpm, setBestWpm] = useState(0);
  const [totalPracticeTime, setTotalPracticeTime] = useState(0);
  const [totalTextsCompleted, setTotalTextsCompleted] = useState(0);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [lessonProgress, setLessonProgress] = useState<Record<string, number>>({});
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentLesson = lessons.letters[currentLessonIndex];
  const currentText = lessons.texts[0];
  const currentTarget = currentLesson?.target || 0;
  const currentProgress = lessonProgress[currentLesson?.name] || 0;

  // تحميل البيانات
  useEffect(() => {
    const savedBestWpm = localStorage.getItem("typing_best_wpm");
    const savedTotalTime = localStorage.getItem("typing_total_time");
    const savedTotalTexts = localStorage.getItem("typing_total_texts");
    const savedPoints = localStorage.getItem("typing_points");
    const savedProgress = localStorage.getItem("typing_lesson_progress");
    
    if (savedBestWpm) setBestWpm(parseInt(savedBestWpm));
    if (savedTotalTime) setTotalPracticeTime(parseInt(savedTotalTime));
    if (savedTotalTexts) setTotalTextsCompleted(parseInt(savedTotalTexts));
    if (savedPoints) setEarnedPoints(parseInt(savedPoints));
    if (savedProgress) setLessonProgress(parseOr<any>(savedProgress, {}));
    
    if (inputRef.current) inputRef.current.focus();
  }, []);

  // منع النسخ
  useEffect(() => {
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      alert("❌ غير مسموح بنسخ النص! اكتب بنفسك لتحسن مستواك.");
    };
    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      alert("❌ غير مسموح بلصق النص! اكتب بنفسك.");
    };
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    
    document.addEventListener("copy", handleCopy);
    document.addEventListener("paste", handlePaste);
    document.addEventListener("contextmenu", handleContextMenu);
    
    return () => {
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("contextmenu", handleContextMenu);
    };
  }, []);

  // المؤقت
  useEffect(() => {
    if (isTimerRunning && !completed) {
      timerRef.current = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning, completed]);

  const addPointsToUser = (amount: number, reason: string) => {
    const newPoints = earnedPoints + amount;
    setEarnedPoints(newPoints);
    localStorage.setItem("typing_points", newPoints.toString());
    if (user && addPoints) addPoints(amount);
  };

  const updateLessonProgress = (lessonName: string, newProgress: number) => {
    const newProgressData = { ...lessonProgress, [lessonName]: newProgress };
    setLessonProgress(newProgressData);
    localStorage.setItem("typing_lesson_progress", JSON.stringify(newProgressData));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInputValue(value);
    
    if (!startTime && value.length > 0) {
      setStartTime(Date.now());
      setIsTimerRunning(true);
    }
    
    if (activeTab === "letters" && currentLesson) {
      const expected = currentLesson.chars;
      let correct = 0;
      for (let i = 0; i < value.length; i++) {
        if (value[i] === expected[i]) correct++;
      }
      const acc = value.length > 0 ? (correct / value.length) * 100 : 100;
      setAccuracy(Math.round(acc));
      
      if (value === expected) {
        const endTime = Date.now();
        const timeInMinutes = (endTime - (startTime || endTime)) / 1000 / 60;
        const calculatedWpm = Math.round((currentTarget / 5) / timeInMinutes);
        setWpm(calculatedWpm);
        
        const newProgress = currentProgress + 1;
        updateLessonProgress(currentLesson.name, newProgress);
        addPointsToUser(25, `إكمال درس: ${currentLesson.name}`);
        
        if (calculatedWpm > bestWpm) {
          setBestWpm(calculatedWpm);
          localStorage.setItem("typing_best_wpm", calculatedWpm.toString());
          addPointsToUser(50, "تحسين الرقم القياسي!");
        }
        
        setCompleted(true);
        setIsTimerRunning(false);
        
        if (newProgress >= currentTarget) {
          if (currentLessonIndex + 1 < lessons.letters.length) {
            setTimeout(() => {
              setCurrentLessonIndex(prev => prev + 1);
              setInputValue("");
              setCompleted(false);
              setStartTime(null);
              setTimer(0);
              setWpm(0);
              setAccuracy(100);
              setIsTimerRunning(false);
            }, 2000);
          } else {
            setTimeout(() => {
              alert("🎉 تهانينا! أكملت جميع دروس الأحرف والرموز!");
            }, 2000);
          }
        } else {
          setTimeout(() => {
            setInputValue("");
            setCompleted(false);
            setStartTime(null);
            setTimer(0);
            setWpm(0);
            setAccuracy(100);
            setIsTimerRunning(false);
          }, 2000);
        }
      } else {
        setAccuracy(Math.round((value.length / expected.length) * 100));
      }
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getCurrentText = () => {
    if (activeTab === "letters" && currentLesson) {
      return currentLesson.chars;
    }
    return currentText;
  };

  const getLessonProgressText = (lesson: typeof lessons.letters[0]) => {
    const progress = lessonProgress[lesson.name] || 0;
    return `${progress} / ${lesson.target}`;
  };

  return (
    <div className="space-y-6">
      {/* إحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl p-3 text-center text-white">
          <p className="text-xl font-bold">{bestWpm}</p>
          <p className="text-xs opacity-90">أفضل سرعة</p>
        </div>
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl p-3 text-center text-white">
          <p className="text-xl font-bold">{formatTime(totalPracticeTime)}</p>
          <p className="text-xs opacity-90">إجمالي التدريب</p>
        </div>
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl p-3 text-center text-white">
          <p className="text-xl font-bold">{totalTextsCompleted}</p>
          <p className="text-xs opacity-90">نصوص مكتملة</p>
        </div>
        <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-xl p-3 text-center text-white">
          <p className="text-xl font-bold">{earnedPoints}</p>
          <p className="text-xs opacity-90">نقاط مكتسبة</p>
        </div>
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-3 text-center text-white">
          <p className="text-xl font-bold">{isTimerRunning ? formatTime(timer) : "00:00"}</p>
          <p className="text-xs opacity-90">الوقت</p>
        </div>
      </div>

      {/* تبويب الدروس / النصوص */}
      <div className="flex gap-4 border-b border-border">
        <button onClick={() => { setActiveTab("letters"); setCompleted(false); setInputValue(""); setStartTime(null); setTimer(0); setIsTimerRunning(false); }} className={`pb-2 px-4 font-medium transition-colors ${activeTab === "letters" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>
          ⌨️ دروس الأحرف والرموز
        </button>
        <button onClick={() => { setActiveTab("texts"); setCompleted(false); setInputValue(""); setStartTime(null); setTimer(0); setIsTimerRunning(false); }} className={`pb-2 px-4 font-medium transition-colors ${activeTab === "texts" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>
          📝 نصوص كاملة
        </button>
      </div>

      {activeTab === "letters" ? (
        // قائمة الدروس
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-80 overflow-y-auto p-2 border border-border rounded-xl">
          {lessons.letters.map((lesson, idx) => {
            const progress = lessonProgress[lesson.name] || 0;
            const isCompleted = progress >= lesson.target;
            const isActive = idx === currentLessonIndex;
            return (
              <div key={idx} onClick={() => { if (!completed) setCurrentLessonIndex(idx); }} className={`p-3 rounded-lg cursor-pointer transition-all ${isActive ? "bg-primary/20 border border-primary" : "bg-secondary/20"} ${isCompleted ? "opacity-70" : ""}`}>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{lesson.name}</span>
                  {isCompleted && <span className="text-xs text-green-400">✅</span>}
                </div>
                <div className="text-xs text-muted-foreground mt-1">{getLessonProgressText(lesson)}</div>
                {!isCompleted && progress > 0 && (
                  <div className="mt-1 w-full bg-secondary rounded-full h-1">
                    <div className="bg-primary h-1 rounded-full" style={{ width: `${(progress / lesson.target) * 100}%` }}></div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* النص المطلوب كتابته */}
      <div className="bg-gradient-to-r from-primary/10 to-secondary/20 rounded-xl p-5 text-center select-none" onCopy={(e) => e.preventDefault()}>
        <p className="text-xl leading-relaxed font-mono select-none" style={{ userSelect: "none" }}>
          {activeTab === "letters" && currentLesson ? currentLesson.chars : currentText}
        </p>
        {activeTab === "letters" && currentLesson && (
          <p className="text-xs text-muted-foreground mt-2">📝 الدرس {currentLessonIndex + 1} / {lessons.letters.length}</p>
        )}
      </div>

      {/* مربع الكتابة */}
      <textarea
        ref={inputRef}
        value={inputValue}
        onChange={handleInputChange}
        placeholder="اكتب هنا دون النظر إلى لوحة المفاتيح... (غير مسموح بالنسخ واللصق)"
        className="w-full h-40 p-4 bg-black border border-primary/30 rounded-xl text-green-400 font-mono text-lg outline-none focus:ring-2 focus:ring-primary resize-none"
        disabled={completed}
        spellCheck={false}
        onCopy={(e) => e.preventDefault()}
        onPaste={(e) => e.preventDefault()}
      />

      {/* إحصائيات حية */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-primary">{wpm > 0 ? wpm : "-"}</p>
          <p className="text-xs text-muted-foreground">كلمة/دقيقة</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className={`text-xl font-bold ${accuracy >= 90 ? "text-green-400" : accuracy >= 70 ? "text-yellow-400" : "text-red-400"}`}>{accuracy}%</p>
          <p className="text-xs text-muted-foreground">الدقة</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-blue-400">{inputValue.length} / {getCurrentText().length}</p>
          <p className="text-xs text-muted-foreground">المتبقي</p>
        </div>
      </div>

      {/* نتيجة الإكمال */}
      {completed && (
        <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/50 rounded-xl p-5 text-center animate-pulse">
          <p className="text-green-400 font-bold text-lg">🎉 ممتاز! أكملت {activeTab === "letters" ? "الدرس" : "النص"} بنجاح!</p>
          {wpm > 0 && (
            <div className="grid grid-cols-2 gap-4 mt-3 max-w-xs mx-auto">
              <div>
                <p className="text-xl font-bold text-white">{wpm}</p>
                <p className="text-xs text-muted-foreground">السرعة</p>
              </div>
              <div>
                <p className="text-xl font-bold text-white">{accuracy}%</p>
                <p className="text-xs text-muted-foreground">الدقة</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* نصائح */}
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
        <p className="text-blue-400 text-sm">💡 نصائح مهمة:</p>
        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mt-2">
          <div>🎯 • لا تنظر إلى لوحة المفاتيح</div>
          <div>🚫 • غير مسموح بالنسخ واللصق</div>
          <div>👆 • استخدم جميع أصابعك</div>
          <div>⏱️ • المؤقت يبدأ تلقائياً</div>
          <div>📅 • تدرب يومياً 15 دقيقة</div>
          <div>🏆 • أكمل جميع الدروس لتحصل على شهادة</div>
        </div>
      </div>
    </div>
  );
}