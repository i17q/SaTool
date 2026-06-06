import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

interface Challenge {
  id: number;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  points: number;
  question: string;
  hint: string;
  answer: string;
  category: string;
  solved: boolean;
}

const challengesList: Challenge[] = [
  {
    id: 1,
    title: "🔍 ماسح المنافذ",
    description: "استخدم Nmap لفحص منفذ SSH على الخادم",
    difficulty: "easy",
    points: 50,
    question: "ما هو الأمر المستخدم لفحص منفذ 22 باستخدام Nmap؟",
    hint: "استخدم -p لتحديد المنفذ",
    answer: "nmap -p 22 target.com",
    category: "شبكات",
    solved: false
  },
  {
    id: 2,
    title: "💉 حقن SQL",
    description: "تجاوز صفحة تسجيل الدخول باستخدام SQL Injection",
    difficulty: "easy",
    points: 75,
    question: "اكتب كود SQL Injection بسيط لتجاوز تسجيل الدخول (admin/أي كلمة مرور)",
    hint: "استخدم ' OR '1'='1",
    answer: "' OR '1'='1",
    category: "اختراق الويب",
    solved: false
  },
  {
    id: 3,
    title: "🔐 فك تشفير Base64",
    description: "فك تشفير النص التالي: c2F0b29sX2hhY2tlcg==",
    difficulty: "easy",
    points: 50,
    question: "ما هو النص الأصلي بعد فك التشفير؟",
    hint: "استخدم أداة فك Base64 عبر الإنترنت أو Python",
    answer: "satool_hacker",
    category: "تشفير",
    solved: false
  },
  {
    id: 4,
    title: "🌐 هجوم رجل في المنتصف (MITM)",
    description: "ما هو بروتوكول التوجيه الذي يتم تسميمه في هجمات MITM؟",
    difficulty: "medium",
    points: 100,
    question: "أي بروتوكول يتم استغلاله في هجوم ARP Spoofing؟",
    hint: "يتعلق بعناوين MAC و IP",
    answer: "ARP",
    category: "شبكات",
    solved: false
  },
  {
    id: 5,
    title: "🔑 هجوم القاموس",
    description: "ما هي الأداة المستخدمة لتنفيذ هجمات القاموس على كلمات المرور؟",
    difficulty: "medium",
    points: 100,
    question: "أداة شائعة جداً في كالي لينكس لاختراق كلمات المرور",
    hint: "تبدأ بحرف H",
    answer: "Hydra",
    category: "اختراق",
    solved: false
  },
  {
    id: 6,
    title: "🕸️ XSS (اختراق المتصفح)",
    description: "اكتب كود JavaScript بسيط لسرقة الكوكيز باستخدام XSS",
    difficulty: "hard",
    points: 150,
    question: "أي كود JavaScript يعرض alert يحتوي على document.cookie؟",
    hint: "استخدم alert(document.cookie)",
    answer: "alert(document.cookie)",
    category: "اختراق الويب",
    solved: false
  },
  {
    id: 7,
    title: "🔎 جمع المعلومات (OSINT)",
    description: "ما هي أداة جمع المعلومات الشهيرة في كالي لينكس؟",
    difficulty: "easy",
    points: 50,
    question: "أداة تستخدم لجمع المعلومات عن الأهداف باستخدام المصادر المفتوحة",
    hint: "تبدأ بحرف M، تشبه اسم شخصية فيلم",
    answer: "Maltego",
    category: "OSINT",
    solved: false
  },
  {
    id: 8,
    title: "📡 تحليل الحزم",
    description: "ما هي أداة تحليل حزم الشبكة الأكثر شهرة؟",
    difficulty: "easy",
    points: 50,
    question: "اسم الأداة التي تلتقط وتحلل حزم الشبكة",
    hint: "تبدأ بـ W وتنتهي بـ shark",
    answer: "Wireshark",
    category: "شبكات",
    solved: false
  },
  {
    id: 9,
    title: "🎭 اختراق الواي فاي",
    description: "ما هي الأداة المستخدمة لاختراق شبكات WPA/WPA2؟",
    difficulty: "medium",
    points: 100,
    question: "أداة مشهورة جداً في كالي لاختراق الواي فاي",
    hint: "تبدأ بـ Aircrack",
    answer: "Aircrack-ng",
    category: "لاسلكي",
    solved: false
  },
  {
    id: 10,
    title: "⚡ استغلال الثغرات",
    description: "ما هي الأداة الإطارية الأقوى لاستغلال الثغرات؟",
    difficulty: "medium",
    points: 100,
    question: "منصة شهيرة لتطوير وتنفيذ الإكسبلويتات",
    hint: "تبدأ بـ M وتستخدم كثيراً في اختبار الاختراق",
    answer: "Metasploit",
    category: "اختراق",
    solved: false
  }
];

export default function ChallengesPage() {
  const { user, addPoints } = useAuth();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");
  const [totalPoints, setTotalPoints] = useState(0);

  useEffect(() => {
    loadChallenges();
    loadTotalPoints();
  }, [user]);

  const loadChallenges = () => {
    const saved = localStorage.getItem(`challenges_${user?.id}`);
    if (saved) {
      setChallenges(JSON.parse(saved));
    } else {
      setChallenges(challengesList);
    }
  };

  const loadTotalPoints = () => {
    if (!user) return;
    const saved = localStorage.getItem(`challenges_points_${user.id}`);
    if (saved) {
      setTotalPoints(parseInt(saved));
    }
  };

  const saveChallenges = (updated: Challenge[]) => {
    localStorage.setItem(`challenges_${user?.id}`, JSON.stringify(updated));
    setChallenges(updated);
  };

  const addPointsToUser = (points: number) => {
    if (!user) return;
    const newTotal = totalPoints + points;
    setTotalPoints(newTotal);
    localStorage.setItem(`challenges_points_${user.id}`, newTotal.toString());
    if (addPoints) addPoints(points);
  };

  const checkAnswer = () => {
    if (!selectedChallenge) return;
    if (selectedChallenge.solved) {
      setMessage("⚠️ لقد قمت بحل هذا التحدي بالفعل!");
      setTimeout(() => setMessage(""), 2000);
      return;
    }

    const isCorrect = userAnswer.trim().toLowerCase() === selectedChallenge.answer.toLowerCase();
    
    if (isCorrect) {
      const updated = challenges.map(c =>
        c.id === selectedChallenge.id ? { ...c, solved: true } : c
      );
      saveChallenges(updated);
      addPointsToUser(selectedChallenge.points);
      setSelectedChallenge({ ...selectedChallenge, solved: true });
      setMessage(`✅ إجابة صحيحة! +${selectedChallenge.points} نقطة`);
      setTimeout(() => setMessage(""), 3000);
      setUserAnswer("");
    } else {
      setMessage("❌ إجابة خاطئة! حاول مرة أخرى");
      setTimeout(() => setMessage(""), 2000);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy": return "bg-green-500/20 text-green-400";
      case "medium": return "bg-yellow-500/20 text-yellow-400";
      case "hard": return "bg-red-500/20 text-red-400";
      default: return "bg-gray-500/20 text-gray-400";
    }
  };

  const filteredChallenges = challenges.filter(c => {
    if (filter === "solved") return c.solved;
    if (filter === "unsolved") return !c.solved;
    return true;
  });

  const solvedCount = challenges.filter(c => c.solved).length;
  const totalCount = challenges.length;
  const totalAvailablePoints = challenges.reduce((sum, c) => sum + c.points, 0);

  if (selectedChallenge) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <button onClick={() => setSelectedChallenge(null)} className="text-muted-foreground hover:text-white mb-6 inline-block">
          ← العودة للتحديات
        </button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <div className="flex justify-between items-start mb-4">
            <h1 className="text-2xl font-bold text-white">{selectedChallenge.title}</h1>
            <span className={`px-3 py-1 rounded-full text-sm ${getDifficultyColor(selectedChallenge.difficulty)}`}>
              {selectedChallenge.difficulty === "easy" ? "🟢 سهل" : selectedChallenge.difficulty === "medium" ? "🟡 متوسط" : "🔴 صعب"}
            </span>
          </div>
          
          <p className="text-muted-foreground mb-4">{selectedChallenge.description}</p>
          <p className="text-primary mb-4">🎁 المكافأة: {selectedChallenge.points} نقطة</p>
          
          <div className="bg-secondary/20 rounded-xl p-4 mb-6">
            <h3 className="font-bold mb-2">❓ السؤال</h3>
            <p className="text-muted-foreground">{selectedChallenge.question}</p>
          </div>
          
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-6">
            <h3 className="font-bold text-yellow-400 mb-2">💡 تلميح</h3>
            <p className="text-yellow-400/80">{selectedChallenge.hint}</p>
          </div>
          
          {!selectedChallenge.solved ? (
            <div className="space-y-4">
              <input
                type="text"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="اكتب إجابتك هنا..."
                className="w-full p-3 bg-background border border-border rounded-lg text-white outline-none focus:ring-2 focus:ring-primary"
              />
              <button onClick={checkAnswer} className="w-full py-2 bg-primary rounded-lg font-bold hover:bg-primary/90">
                🚀 تحقق من الإجابة
              </button>
            </div>
          ) : (
            <div className="bg-green-500/20 border border-green-500/50 rounded-lg p-4 text-center">
              <p className="text-green-400">✅ تم حل هذا التحدي! حصلت على {selectedChallenge.points} نقطة</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold mb-3">🎯 تحديات اختراق مصغرة</h1>
        <p className="text-muted-foreground">اختبر مهاراتك في الأمن السيبراني وحل التحديات</p>
        {user && (
          <div className="mt-4 inline-flex items-center gap-2 bg-primary/20 border border-primary/30 rounded-full px-6 py-2">
            <span className="text-2xl font-bold text-primary">{totalPoints}</span>
            <span className="text-muted-foreground">نقطة</span>
            <span className="text-sm mx-2">|</span>
            <span className="text-sm">{solvedCount}/{totalCount} تحدٍ مكتمل</span>
          </div>
        )}
      </div>

      {/* الإحصائيات */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{solvedCount}</p>
          <p className="text-xs opacity-90">تحديات مكتملة</p>
        </div>
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{totalCount - solvedCount}</p>
          <p className="text-xs opacity-90">تحديات متبقية</p>
        </div>
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{totalPoints}</p>
          <p className="text-xs opacity-90">نقاط مكتسبة</p>
        </div>
        <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{totalAvailablePoints}</p>
          <p className="text-xs opacity-90">إجمالي النقاط المتاحة</p>
        </div>
      </div>

      {/* أزرار التصفية */}
      <div className="flex gap-4 mb-6 border-b border-border justify-center">
        <button onClick={() => setFilter("all")} className={`pb-2 px-4 font-medium transition-colors ${filter === "all" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>الكل</button>
        <button onClick={() => setFilter("unsolved")} className={`pb-2 px-4 font-medium transition-colors ${filter === "unsolved" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>غير مكتملة</button>
        <button onClick={() => setFilter("solved")} className={`pb-2 px-4 font-medium transition-colors ${filter === "solved" ? "text-primary border-b-2 border-primary" : "text-muted-foreground"}`}>مكتملة ✅</button>
      </div>

      {/* قائمة التحديات */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredChallenges.map(challenge => (
          <div key={challenge.id} onClick={() => setSelectedChallenge(challenge)} className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 hover:scale-[1.02] transition-all cursor-pointer relative">
            {challenge.solved && <div className="absolute top-2 right-2 bg-green-500/20 text-green-400 text-xs px-2 py-0.5 rounded-full">✅ مكتمل</div>}
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-lg font-bold text-white">{challenge.title}</h3>
              <span className={`text-xs px-2 py-0.5 rounded ${getDifficultyColor(challenge.difficulty)}`}>
                {challenge.difficulty === "easy" ? "🟢" : challenge.difficulty === "medium" ? "🟡" : "🔴"}
              </span>
            </div>
            <p className="text-muted-foreground text-sm mb-3">{challenge.description.substring(0, 80)}...</p>
            <div className="flex justify-between items-center">
              <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded">🏷️ {challenge.category}</span>
              <span className="text-xs text-amber-400">🎁 {challenge.points} نقطة</span>
            </div>
          </div>
        ))}
      </div>

      {message && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-900 border border-primary/50 rounded-lg px-6 py-3 shadow-xl z-50 animate-bounce">
          <p className="text-primary">{message}</p>
        </div>
      )}
    </div>
  );
}