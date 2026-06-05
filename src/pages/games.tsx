import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";

// مكون الروليت (3 محاولات فقط يومياً)
function RouletteGame() {
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [points, setPoints] = useState(0);
  const [spinCount, setSpinCount] = useState(0);
  const [spinsLeft, setSpinsLeft] = useState(3);
  const { user, addPoints } = useAuth();

  useEffect(() => {
    const savedDate = localStorage.getItem("roulette_date");
    const today = new Date().toDateString();
    
    if (savedDate !== today) {
      localStorage.setItem("roulette_spins", "0");
      localStorage.setItem("roulette_date", today);
      setSpinCount(0);
      setSpinsLeft(3);
    } else {
      const savedSpins = localStorage.getItem("roulette_spins");
      const spins = savedSpins ? parseInt(savedSpins) : 0;
      setSpinCount(spins);
      setSpinsLeft(3 - spins);
    }
    
    const savedPoints = localStorage.getItem("roulette_points");
    if (savedPoints) setPoints(parseInt(savedPoints));
  }, []);

  const spin = () => {
    if (spinning) return;
    if (spinCount >= 3) {
      alert("❌ لقد استنفدت محاولاتك الـ 3 لهذا اليوم! عاود غداً");
      return;
    }
    
    setSpinning(true);
    setResult(null);
    
    const random = Math.floor(Math.random() * 37);
    
    setTimeout(() => {
      setResult(random);
      setSpinning(false);
      
      let earned = 0;
      if (random === 0) {
        earned = 100;
      } else if (random % 2 === 0) {
        earned = 10;
      } else {
        earned = 5;
      }
      
      const newPoints = points + earned;
      setPoints(newPoints);
      localStorage.setItem("roulette_points", newPoints.toString());
      
      if (user && addPoints) {
        addPoints(earned);
      }
      
      const newSpinCount = spinCount + 1;
      setSpinCount(newSpinCount);
      setSpinsLeft(3 - newSpinCount);
      
      localStorage.setItem("roulette_spins", newSpinCount.toString());
      
      setTimeout(() => {
        setResult(null);
      }, 3000);
    }, 2000);
  };

  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <h2 className="text-2xl font-bold mb-4 text-center">🎰 الروليت</h2>
      
      <div className="text-center mb-4">
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm ${
          spinsLeft > 0 ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
        }`}>
          🎲 محاولات اليوم: {spinsLeft} / 3
        </div>
      </div>
      
      <div className="text-center mb-6">
        <div className="text-6xl font-bold mb-4">
          {spinning ? "🌀" : result !== null ? result : "🎲"}
        </div>
        <button
          onClick={spin}
          disabled={spinning || spinCount >= 3}
          className="px-6 py-3 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {spinning ? "جاري الدوران..." : spinCount >= 3 ? "انتهت المحاولات" : "🔄 دوران"}
        </button>
        <p className="text-sm text-muted-foreground mt-3">
          🎯 0 = 100 نقطة | 🟢 زوجي = 10 نقاط | 🔴 فردي = 5 نقاط
        </p>
        {points > 0 && (
          <p className="text-sm text-green-500 mt-2">✨ إجمالي أرباحك من الروليت: {points} نقطة</p>
        )}
      </div>
    </div>
  );
}

// مكون المسابقات مع تحديات حقيقية (نقاط تصل إلى 100)
function ContestsGame() {
  const [selectedContest, setSelectedContest] = useState<any>(null);
  const [joinedContests, setJoinedContests] = useState<number[]>([]);
  const [completedChallenges, setCompletedChallenges] = useState<number[]>([]);
  const [challengeAnswer, setChallengeAnswer] = useState("");
  const [challengeMessage, setChallengeMessage] = useState("");
  const { user, addPoints } = useAuth();

  const contests = [
    { 
      id: 1, 
      name: "🏆 مسابقة البرمجة السريعة", 
      prize: 100, 
      participants: 12, 
      deadline: "2026-06-10", 
      difficulty: "متوسط",
      challenge: {
        title: "💻 تحدي البرمجة",
        description: "أكمل الكود التالي لجمع الأرقام من 1 إلى 10:",
        code: `total = 0
for i in range(1, 11):
    _____
print(total)`,
        correct: "total += i",
        hint: "استخدم نفس المتغير total مع i"
      }
    },
    { 
      id: 2, 
      name: "🥇 تحدى اختراق الشبكات", 
      prize: 100, 
      participants: 8, 
      deadline: "2026-06-15", 
      difficulty: "صعب",
      challenge: {
        title: "🌐 تحدي الشبكات",
        description: "ما هو الأمر في Nmap الذي يقوم بفحص المنافذ المفتوحة؟",
        type: "options",
        options: ["nmap -sV", "nmap -p 1-1000", "nmap -O", "nmap -A"],
        correct: "nmap -p 1-1000"
      }
    },
    { 
      id: 3, 
      name: "🎯 مسابقة كتابة الأكواد", 
      prize: 100, 
      participants: 24, 
      deadline: "2026-06-08", 
      difficulty: "سهل",
      challenge: {
        title: "🎨 تحدي HTML",
        description: "أي من هذه الأكواد ينشئ زر باللون الأزرق؟",
        type: "options",
        options: [
          "<button style='color:blue'>نص</button>",
          "<button style='background:red'>نص</button>",
          "<button style='background:blue'>نص</button>",
          "<div style='background:blue'>نص</div>"
        ],
        correct: "<button style='background:blue'>نص</button>"
      }
    },
    { 
      id: 4, 
      name: "🔐 تحدى الأمن السيبراني", 
      prize: 100, 
      participants: 15, 
      deadline: "2026-06-20", 
      difficulty: "متوسط",
      challenge: {
        title: "🔒 تحدي التشفير",
        description: "قم بفك تشفير النص التالي (Base64): c2F0b29s",
        type: "text",
        correct: "satool",
        hint: "استخدم أداة فك Base64"
      }
    },
    { 
      id: 5, 
      name: "⚡ تحدى سطر الأوامر", 
      prize: 100, 
      participants: 18, 
      deadline: "2026-06-25", 
      difficulty: "متوسط",
      challenge: {
        title: "💻 تحدي Linux",
        description: "ما هو الأمر الذي يعرض محتويات المجلد الحالي؟",
        type: "options",
        options: ["pwd", "cd", "ls", "cat"],
        correct: "ls"
      }
    },
    { 
      id: 6, 
      name: "🗄️ تحدى قواعد البيانات", 
      prize: 100, 
      participants: 10, 
      deadline: "2026-06-30", 
      difficulty: "صعب",
      challenge: {
        title: "📊 تحدي SQL",
        description: "أي أمر يستخدم لجلب جميع البيانات من جدول 'users'؟",
        type: "options",
        options: [
          "SELECT * FROM users",
          "GET ALL FROM users",
          "SELECT users FROM *",
          "FIND * IN users"
        ],
        correct: "SELECT * FROM users"
      }
    }
  ];

  useEffect(() => {
    const saved = localStorage.getItem("joined_contests");
    if (saved) {
      setJoinedContests(JSON.parse(saved));
    }
    const savedCompleted = localStorage.getItem("completed_challenges");
    if (savedCompleted) {
      setCompletedChallenges(JSON.parse(savedCompleted));
    }
  }, []);

  const joinContest = (contest: any) => {
    if (!user) {
      alert("يجب تسجيل الدخول أولاً");
      return;
    }
    
    if (joinedContests.includes(contest.id)) {
      alert("⚠️ لقد انضممت لهذه المسابقة بالفعل!");
      return;
    }
    
    const newJoined = [...joinedContests, contest.id];
    setJoinedContests(newJoined);
    localStorage.setItem("joined_contests", JSON.stringify(newJoined));
    
    alert(`✅ تم الانضمام إلى ${contest.name}`);
    if (addPoints) addPoints(50);
  };

  const submitChallenge = () => {
    if (!selectedContest) return;
    
    let isCorrect = false;
    let userAnswer = challengeAnswer.trim();
    
    if (selectedContest.challenge.type === "text") {
      isCorrect = userAnswer.toLowerCase() === selectedContest.challenge.correct.toLowerCase();
    } else if (selectedContest.challenge.type === "options") {
      isCorrect = userAnswer === selectedContest.challenge.correct;
    } else {
      // code completion challenge
      isCorrect = userAnswer === selectedContest.challenge.correct;
    }
    
    if (isCorrect) {
      if (!completedChallenges.includes(selectedContest.id)) {
        const newCompleted = [...completedChallenges, selectedContest.id];
        setCompletedChallenges(newCompleted);
        localStorage.setItem("completed_challenges", JSON.stringify(newCompleted));
        
        const prizePoints = selectedContest.prize;
        if (addPoints) addPoints(prizePoints);
        
        setChallengeMessage(`✅ إجابة صحيحة! ربحت ${prizePoints} نقطة!`);
      } else {
        setChallengeMessage("⚠️ لقد أكملت هذا التحدي بالفعل!");
      }
    } else {
      const hint = selectedContest.challenge.hint ? `\n💡 تلميح: ${selectedContest.challenge.hint}` : "";
      setChallengeMessage(`❌ إجابة خاطئة! حاول مرة أخرى.${hint}`);
    }
    
    setTimeout(() => {
      setChallengeMessage("");
    }, 4000);
  };

  if (selectedContest) {
    const isCompleted = completedChallenges.includes(selectedContest.id);
    
    return (
      <div>
        <button onClick={() => { setSelectedContest(null); setChallengeAnswer(""); setChallengeMessage(""); }} className="text-primary mb-4">
          ← العودة للمسابقات
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h2 className="text-2xl font-bold mb-2">{selectedContest.name}</h2>
          <p className="text-muted-foreground mb-4">🎁 {selectedContest.prize} نقطة عند الإكمال</p>
          
          <div className="bg-secondary/20 rounded-xl p-4 mb-6">
            <h3 className="text-xl font-bold mb-3">{selectedContest.challenge.title}</h3>
            <p className="text-muted-foreground mb-4">{selectedContest.challenge.description}</p>
            
            {selectedContest.challenge.code && (
              <pre className="bg-black p-3 rounded-lg text-green-400 text-sm mb-4 overflow-x-auto">
                {selectedContest.challenge.code}
              </pre>
            )}
            
            {selectedContest.challenge.type === "options" && (
              <div className="space-y-2">
                {selectedContest.challenge.options.map((opt: string, idx: number) => (
                  <label key={idx} className="flex items-center gap-3 p-2 bg-background rounded-lg cursor-pointer hover:bg-secondary/20">
                    <input
                      type="radio"
                      name="challenge"
                      value={opt}
                      onChange={(e) => setChallengeAnswer(e.target.value)}
                      disabled={isCompleted}
                      className="w-4 h-4"
                    />
                    <span className="font-mono text-sm">{opt}</span>
                  </label>
                ))}
              </div>
            )}
            
            {selectedContest.challenge.type === "text" && (
              <input
                type="text"
                value={challengeAnswer}
                onChange={(e) => setChallengeAnswer(e.target.value)}
                placeholder="اكتب إجابتك هنا..."
                disabled={isCompleted}
                className="w-full p-3 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
              />
            )}
            
            {selectedContest.challenge.type === undefined && (
              <input
                type="text"
                value={challengeAnswer}
                onChange={(e) => setChallengeAnswer(e.target.value)}
                placeholder="اكمل الكود..."
                disabled={isCompleted}
                className="w-full p-3 bg-background border border-border rounded-lg text-white font-mono outline-none focus:ring-2 focus:ring-primary"
              />
            )}
            
            {!isCompleted ? (
              <button
                onClick={submitChallenge}
                className="w-full mt-4 px-4 py-2 bg-primary text-white rounded-lg font-bold hover:bg-primary/90 transition"
              >
                🚀 تقديم الإجابة
              </button>
            ) : (
              <div className="mt-4 p-3 bg-green-500/20 border border-green-500/50 rounded-lg text-center">
                <p className="text-green-400">✅ تم إكمال هذا التحدي بنجاح!</p>
                <p className="text-sm text-green-400">✨ حصلت على {selectedContest.prize} نقطة</p>
              </div>
            )}
            
            {challengeMessage && (
              <div className={`mt-4 p-3 rounded-lg text-center ${
                challengeMessage.includes("صحيحة") ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
              }`}>
                {challengeMessage}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <h2 className="text-2xl font-bold mb-4 text-center">🏆 المسابقات</h2>
      <p className="text-center text-sm text-muted-foreground mb-4">✨ كل مسابقة تمنحك 100 نقطة عند الإكمال!</p>
      <div className="space-y-3">
        {contests.map(contest => {
          const isJoined = joinedContests.includes(contest.id);
          const isCompleted = completedChallenges.includes(contest.id);
          
          return (
            <div key={contest.id} className="flex justify-between items-center p-3 bg-secondary/20 rounded-lg">
              <div>
                <h3 className="font-bold">{contest.name}</h3>
                <p className="text-xs text-muted-foreground">🎁 {contest.prize} نقطة | 👥 {contest.participants} مشارك | 📅 {contest.deadline}</p>
                <span className={`text-xs px-2 py-0.5 rounded mt-1 inline-block ${
                  contest.difficulty === "سهل" ? "bg-green-500/20 text-green-400" :
                  contest.difficulty === "متوسط" ? "bg-yellow-500/20 text-yellow-400" :
                  "bg-red-500/20 text-red-400"
                }`}>
                  {contest.difficulty}
                </span>
              </div>
              <div className="flex gap-2">
                {isCompleted && (
                  <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">✅ مكتمل</span>
                )}
                {!isJoined ? (
                  <button onClick={() => joinContest(contest)} className="px-4 py-1 bg-primary/20 text-primary rounded-lg text-sm hover:bg-primary/30">
                    انضم
                  </button>
                ) : (
                  <button onClick={() => setSelectedContest(contest)} className="px-4 py-1 bg-primary/20 text-primary rounded-lg text-sm hover:bg-primary/30">
                    {isCompleted ? "عرض التحدي" : "ابدأ التحدي"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground text-center mt-4">
        ✨ الانضمام لأي مسابقة يمنحك 50 نقطة | إكمال التحدي يمنحك 100 نقطة إضافية!
      </p>
    </div>
  );
}

export default function GamesPage() {
  const [activeGame, setActiveGame] = useState<"roulette" | "contests">("roulette");

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-3">🎲 ألعاب وتحديات</h1>
        <p className="text-muted-foreground">اربح نقاط إضافية من خلال الألعاب والمسابقات</p>
      </div>

      <div className="flex gap-4 mb-8 border-b border-border justify-center">
        <button 
          onClick={() => setActiveGame("roulette")} 
          className={`pb-3 px-6 font-medium transition-colors ${activeGame === "roulette" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-white"}`}
        >
          🎰 روليت
        </button>
        <button 
          onClick={() => setActiveGame("contests")} 
          className={`pb-3 px-6 font-medium transition-colors ${activeGame === "contests" ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-white"}`}
        >
          🏆 مسابقات
        </button>
      </div>

      {activeGame === "roulette" && <RouletteGame />}
      {activeGame === "contests" && <ContestsGame />}
    </div>
  );
}