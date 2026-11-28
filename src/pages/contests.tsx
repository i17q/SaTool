import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Link } from "wouter";
import { Trophy, Dice1 as Dice, Brain, RefreshCw, Gift, Coins, Award } from "lucide-react";

// أسئلة الاختبار التقني
const quizQuestions = [
  {
    id: 1,
    question: "ما هي لغة البرمجة المستخدمة لبناء واجهات المواقع؟",
    options: ["Python", "Java", "HTML/CSS", "C++"],
    correct: "HTML/CSS",
    points: 10
  },
  {
    id: 2,
    question: "ماذا يعني اختصار HTTP؟",
    options: ["HyperText Transfer Protocol", "High Transfer Text Protocol", "Hyper Transfer Text Protocol", "None"],
    correct: "HyperText Transfer Protocol",
    points: 10
  },
  {
    id: 3,
    question: "أي من هذه الأكواد يستخدم لطباعة شيء في Python؟",
    options: ["console.log()", "echo", "print()", "System.out.println()"],
    correct: "print()",
    points: 10
  },
  {
    id: 4,
    question: "ما هو نظام إدارة قواعد البيانات؟",
    options: ["DBMS", "SQL", "MySQL", "All of above"],
    correct: "DBMS",
    points: 10
  },
  {
    id: 5,
    question: "أي من هذه المواقع هو محرك بحث؟",
    options: ["Facebook", "Google", "YouTube", "Twitter"],
    correct: "Google",
    points: 10
  }
];

export default function Contests() {
  const { user, addPoints } = useAuth();
  const [activeGame, setActiveGame] = useState<"quiz" | "roulette" | "guess" | null>(null);
  
  // حالة الاختبار التقني
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [answered, setAnswered] = useState(false);
  
  // حالة روليت النقاط
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [rouletteResult, setRouletteResult] = useState<number | null>(null);
  const [rouletteUsed, setRouletteUsed] = useState(false);
  
  // حالة تخمين الرقم
  const [secretNumber, setSecretNumber] = useState<number | null>(null);
  const [guess, setGuess] = useState("");
  const [guessMessage, setGuessMessage] = useState("");
  const [guessAttempts, setGuessAttempts] = useState(0);
  const [guessGameActive, setGuessGameActive] = useState(false);
  const [guessUsed, setGuessUsed] = useState(false);

  // الحالات اليومية من الخادم
  useEffect(() => {
    if (!user) return;
    api<{ claims: Record<string, { claimedToday: boolean }> }>("GET", "/api/claims")
      .then(({ claims }) => {
        if (claims.quiz?.claimedToday) setQuizFinished(true);
        setRouletteUsed(!!claims.roulette?.claimedToday);
        setGuessUsed(!!claims.guess?.claimedToday);
      })
      .catch(() => {});
  }, [user?.id]);

  // ==================== الاختبار التقني ====================
  const startQuiz = () => {
    setQuizStarted(true);
    setCurrentQuestion(0);
    setQuizScore(0);
    setQuizFinished(false);
    setAnswered(false);
  };

  const checkAnswer = () => {
    if (!selectedAnswer) return;
    
    const isCorrect = selectedAnswer === quizQuestions[currentQuestion].correct;
    let newScore = quizScore;
    if (isCorrect) {
      newScore = quizScore + quizQuestions[currentQuestion].points;
      setQuizScore(newScore);
    }
    
    setAnswered(true);
    
    setTimeout(() => {
      if (currentQuestion + 1 < quizQuestions.length) {
        setCurrentQuestion(prev => prev + 1);
        setSelectedAnswer("");
        setAnswered(false);
      } else {
        // انتهى الاختبار
        api<{ reward: number }>("POST", "/api/claims/quiz", { score: newScore })
          .then((r) => alert(`🎉 انتهى الاختبار! ربحت ${r.reward} نقطة!`))
          .catch(() => alert("⚠️ استلمت مكافأة الاختبار اليوم بالفعل"));
        setQuizFinished(true);
        setQuizStarted(false);
      }
    }, 1000);
  };

  // ==================== روليت النقاط ====================
  const spinRoulette = () => {
    if (rouletteUsed) {
      alert("⚠️ استخدمت الروليت اليوم! ارجع غداً.");
      return;
    }
    
    setRouletteSpinning(true);
    setRouletteResult(null);

    api<{ prize: number }>("POST", "/api/games/roulette")
      .then(({ prize }) => {
        setTimeout(() => {
          setRouletteResult(prize);
          setRouletteSpinning(false);
          setRouletteUsed(true);
          alert(`🎡 حصلت على ${prize} نقطة!`);
        }, 2000);
      })
      .catch(() => {
        setRouletteSpinning(false);
        setRouletteUsed(true);
        alert("⚠️ استخدمت الروليت اليوم! ارجع غداً.");
      });
  };

  // ==================== تخمين الرقم ====================
  const startGuessGame = () => {
    if (guessUsed) {
      alert("⚠️ استخدمت لعبة التخمين اليوم! ارجع غداً.");
      return;
    }
    api("POST", "/api/games/guess/start")
      .then(() => {
        setGuessGameActive(true);
        setGuessMessage("");
        setGuess("");
        setGuessAttempts(0);
      })
      .catch(() => {
        setGuessUsed(true);
        alert("⚠️ استخدمت لعبة التخمين اليوم! ارجع غداً.");
      });
  };

  const submitGuess = () => {
    if (!guessGameActive) return;
    const guessNum = parseInt(guess);
    if (isNaN(guessNum) || guessNum < 1 || guessNum > 100) {
      setGuessMessage("⚠️ أدخل رقماً بين 1 و 100");
      return;
    }

    api<{ result: string; attempts: number; reward?: number }>("POST", "/api/games/guess", { number: guessNum })
      .then((r) => {
        setGuessAttempts(r.attempts);
        if (r.result === "won") {
          setGuessMessage(`🎉 صحيح! ربحت ${r.reward} نقطة بعد ${r.attempts} محاولات!`);
          setGuessUsed(true);
          setGuessGameActive(false);
        } else if (r.result === "lost") {
          setGuessMessage("😢 انتهت المحاولات (10). ابدأ لعبة جديدة.");
          setGuessGameActive(false);
        } else if (r.result === "higher") {
          setGuessMessage("📈 الرقم أكبر... حاول مرة ثانية");
        } else {
          setGuessMessage("📉 الرقم أصغر... حاول مرة ثانية");
        }
      })
      .catch(() => {
        setGuessMessage("⚠️ تعذر إكمال اللعبة. ابدأ من جديد.");
        setGuessGameActive(false);
      });
    setGuess("");
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white mb-4">🏆 المسابقات</h1>
        <p className="text-muted-foreground mb-6">يجب تسجيل الدخول للمشاركة</p>
        <Link href="/login" className="px-6 py-3 bg-primary text-white rounded-xl hover:bg-primary/90">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-black text-white mb-2">🏆 المسابقات</h1>
        <p className="text-muted-foreground">شارك في المسابقات واكسب نقاط إضافية!</p>
      </div>

      {activeGame === null ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* خيار الاختبار التقني */}
          <div 
            onClick={() => setActiveGame("quiz")}
            className="bg-card border border-border rounded-2xl p-6 text-center hover:border-primary/50 hover:bg-secondary/50 transition-all cursor-pointer"
          >
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Brain className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">اختبار تقني</h2>
            <p className="text-muted-foreground text-sm">جاوب على 5 أسئلة تقنية واكسب حتى 50 نقطة يومياً</p>
            {quizFinished && <span className="text-xs text-green-500 mt-2 inline-block">✅ أُنجز اليوم</span>}
          </div>

          {/* خيار الروليت */}
          <div 
            onClick={() => setActiveGame("roulette")}
            className="bg-card border border-border rounded-2xl p-6 text-center hover:border-primary/50 hover:bg-secondary/50 transition-all cursor-pointer"
          >
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Gift className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">روليت النقاط</h2>
            <p className="text-muted-foreground text-sm">دور العجلة واربح حتى 500 نقطة</p>
            {rouletteUsed && <span className="text-xs text-green-500 mt-2 inline-block">✅ أُنجز اليوم</span>}
          </div>

          {/* خيار تخمين الرقم */}
          <div 
            onClick={() => setActiveGame("guess")}
            className="bg-card border border-border rounded-2xl p-6 text-center hover:border-primary/50 hover:bg-secondary/50 transition-all cursor-pointer"
          >
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Dice className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">تخمين الرقم</h2>
            <p className="text-muted-foreground text-sm">خمّن الرقم بين 1 و 100 واربح حتى 100 نقطة</p>
            {guessUsed && <span className="text-xs text-green-500 mt-2 inline-block">✅ أُنجز اليوم</span>}
          </div>
        </div>
      ) : (
        <div>
          <button 
            onClick={() => setActiveGame(null)}
            className="mb-6 text-muted-foreground hover:text-white transition-colors"
          >
            ← العودة للقائمة الرئيسية
          </button>

          {/* الاختبار التقني */}
          {activeGame === "quiz" && (
            <div className="bg-card border border-border rounded-2xl p-6">
              {!quizStarted && !quizFinished ? (
                <div className="text-center">
                  <Brain className="w-16 h-16 text-primary mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-white mb-2">اختبار تقني</h2>
                  <p className="text-muted-foreground mb-4">اختبر معلوماتك التقنية واربح نقاط!</p>
                  <ul className="text-right text-sm text-muted-foreground mb-6 space-y-1">
                    <li>• 5 أسئلة تقنية</li>
                    <li>• كل سؤال صحيح = 10 نقاط</li>
                    <li>• مسابقة يومية (تتجدد كل يوم)</li>
                  </ul>
                  <button onClick={startQuiz} className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90">
                    ابدأ الاختبار
                  </button>
                </div>
              ) : quizStarted && !quizFinished ? (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-white">السؤال {currentQuestion + 1}/{quizQuestions.length}</h2>
                    <span className="text-primary font-bold">النقاط: {quizScore}</span>
                  </div>
                  <p className="text-lg text-white mb-6">{quizQuestions[currentQuestion].question}</p>
                  <div className="space-y-3 mb-6">
                    {quizQuestions[currentQuestion].options.map((opt) => (
                      <label key={opt} className="flex items-center gap-3 p-3 bg-background border border-border rounded-lg cursor-pointer hover:bg-secondary/50">
                        <input
                          type="radio"
                          name="answer"
                          value={opt}
                          checked={selectedAnswer === opt}
                          onChange={(e) => setSelectedAnswer(e.target.value)}
                          disabled={answered}
                          className="w-4 h-4"
                        />
                        <span className="text-white">{opt}</span>
                      </label>
                    ))}
                  </div>
                  <button
                    onClick={checkAnswer}
                    disabled={!selectedAnswer || answered}
                    className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 disabled:opacity-50"
                  >
                    {answered ? "جاري التحميل..." : "تأكيد الإجابة"}
                  </button>
                </div>
              ) : null}
            </div>
          )}

          {/* الروليت */}
          {activeGame === "roulette" && (
            <div className="bg-card border border-border rounded-2xl p-6 text-center">
              <Gift className="w-16 h-16 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">روليت النقاط</h2>
              <p className="text-muted-foreground mb-6">دور العجلة واربح نقاط!</p>
              
              {rouletteSpinning ? (
                <div className="py-12">
                  <RefreshCw className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
                  <p className="text-white">جاري الدوران...</p>
                </div>
              ) : rouletteResult !== null ? (
                <div className="py-8">
                  <div className="text-5xl font-black text-primary mb-4">{rouletteResult}</div>
                  <p className="text-white text-lg">نقطة</p>
                </div>
              ) : rouletteUsed ? (
                <div className="py-8">
                  <p className="text-muted-foreground">لقد استخدمت الروليت اليوم!</p>
                  <p className="text-sm text-muted-foreground mt-2">ارجع غداً</p>
                </div>
              ) : (
                <button onClick={spinRoulette} className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90">
                  🎡 دوّر الآن
                </button>
              )}
            </div>
          )}

          {/* تخمين الرقم */}
          {activeGame === "guess" && (
            <div className="bg-card border border-border rounded-2xl p-6 text-center">
              <Dice className="w-16 h-16 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">تخمين الرقم</h2>
              <p className="text-muted-foreground mb-6">خمّن الرقم بين 1 و 100 واربح نقاط!</p>
              
              {guessGameActive ? (
                <div>
                  <input
                    type="number"
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    placeholder="أدخل رقم بين 1 و 100"
                    className="w-full px-4 py-3 bg-background border border-border rounded-lg text-white text-center text-xl mb-4"
                  />
                  <button onClick={submitGuess} className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 mb-4">
                    خمّن
                  </button>
                  {guessMessage && (
                    <p className={`text-center ${guessMessage.includes("صحيح") ? "text-green-500" : "text-yellow-500"}`}>
                      {guessMessage}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground mt-4">عدد المحاولات: {guessAttempts}</p>
                </div>
              ) : guessUsed ? (
                <div className="py-8">
                  <p className="text-muted-foreground">لقد استخدمت لعبة التخمين اليوم!</p>
                  <p className="text-sm text-muted-foreground mt-2">ارجع غداً</p>
                </div>
              ) : (
                <button onClick={startGuessGame} className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90">
                  🎲 ابدأ التخمين
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* ترتيب المتصدرين */}
      <div className="mt-12 bg-card border border-border rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <Trophy className="w-6 h-6 text-amber-400" />
          <h2 className="text-xl font-bold text-white">ترتيب المتصدرين</h2>
        </div>
        <div className="text-center text-muted-foreground py-8">
          <p>سيظهر ترتيب المتصدرين قريباً...</p>
          <p className="text-sm mt-2">كلما زادت نقاطك، ارتفع ترتيبك!</p>
        </div>
      </div>
    </div>
  );
}