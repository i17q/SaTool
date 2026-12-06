import { useState, useEffect, useRef } from "react";
import { CERT_QUESTION_BANKS } from "@/data/certification-exams";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import LearnCertificate, { type CertInfo } from "@/components/LearnCertificate";


const shuffle = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
interface Certification {
  id: string;
  name: string;
  category: string;
  level: "beginner" | "intermediate" | "advanced";
  description: string;
  examPrice: string;
  duration: string;
  videoUrl: string;
  questions: { id: number; text: string; type: "multiple"; options: string[]; correctAnswer: string; explanation: string }[];
  points: number;
  available: boolean;
}

export const certifications: Certification[] = [
  {
    id: "itf",
    name: "ITF+ (أساسيات تقنية المعلومات)",
    category: "التأسيس",
    level: "beginner",
    description: "مقدمة في عالم تكنولوجيا المعلومات والمفاهيم الأساسية",
    examPrice: "$126",
    duration: "60 ساعة",
    videoUrl: "",
    questions: CERT_QUESTION_BANKS["itf"],
    points: 100,
    available: true
  },
  {
    id: "aplus",
    name: "CompTIA A+",
    category: "التأسيس",
    level: "beginner",
    description: "صيانة أجهزة الكمبيوتر والبرمجيات",
    examPrice: "$246",
    duration: "120 ساعة",
    videoUrl: "",
    questions: CERT_QUESTION_BANKS["aplus"],
    points: 150,
    available: true
  },
  {
    id: "networkplus",
    name: "Network+",
    category: "التأسيس",
    level: "beginner",
    description: "أساسيات الشبكات وإدارتها",
    examPrice: "$358",
    duration: "150 ساعة",
    videoUrl: "",
    questions: CERT_QUESTION_BANKS["networkplus"],
    points: 200,
    available: true
  },
  {
    id: "securityplus",
    name: "Security+",
    category: "التأسيس",
    level: "intermediate",
    description: "أساسيات الأمن السيبراني وأمن الشبكات - دورة كاملة لاجتياز الشهادة",
    examPrice: "$392",
    duration: "180 ساعة",
    videoUrl: "https://www.youtube.com/embed/3Kq1MIfTWCE",
    questions: CERT_QUESTION_BANKS["securityplus"],
    points: 250,
    available: true
  },
  {
    id: "cysa",
    name: "CySA+",
    category: "العمليات والتحليل",
    level: "advanced",
    description: "تحليل الأمن السيبراني والاستجابة للحوادث",
    examPrice: "$392",
    duration: "200 ساعة",
    videoUrl: "",
    questions: CERT_QUESTION_BANKS["cysa"],
    points: 350,
    available: true
  },
  {
    id: "ejpt",
    name: "eJPT",
    category: "الهجوم والاختراق",
    level: "beginner",
    description: "مقدمة في اختبار الاختراق",
    examPrice: "$200",
    duration: "80 ساعة",
    videoUrl: "",
    questions: CERT_QUESTION_BANKS["ejpt"],
    points: 200,
    available: true
  },
  {
    id: "pentest",
    name: "PenTest+",
    category: "الهجوم والاختراق",
    level: "intermediate",
    description: "اختبار الاختراق المتقدم",
    examPrice: "$392",
    duration: "150 ساعة",
    videoUrl: "",
    questions: CERT_QUESTION_BANKS["pentest"],
    points: 350,
    available: true
  },
  {
    id: "oscp",
    name: "OSCP",
    category: "الهجوم والاختراق",
    level: "advanced",
    description: "أقوى شهادة في اختبار الاختراق",
    examPrice: "$1549",
    duration: "300 ساعة",
    videoUrl: "",
    questions: CERT_QUESTION_BANKS["oscp"],
    points: 500,
    available: true
  }
];

function CertDetails({ cert, onBack }: any) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [examCompleted, setExamCompleted] = useState(false);
  const [score, setScore] = useState(0);
  const [showReview, setShowReview] = useState(false);
  const [videoStarted, setVideoStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30 * 60);
  const [examStarted, setExamStarted] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [certificate, setCertificate] = useState<CertInfo | null>(null);
  const [certificateOpen, setCertificateOpen] = useState(false);
  const { user } = useAuth();
  const [qs, setQs] = useState<any[]>(cert.questions);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // المؤقت
  useEffect(() => {
    if (examStarted && !examCompleted && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && examStarted && !examCompleted) {
      calculateScore();
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [examStarted, examCompleted, timeLeft]);

  const calculateScore = async () => {
    if (!sessionId || examCompleted) return;
    try {
      const result = await api<any>("POST", "/api/practice-exams/" + cert.id + "/submit", { sessionId, answers });
      setScore(result.score);
      setQs((current) => current.map((q: any) => {
        const reviewed = result.detail.find((d: any) => d.id === q.id);
        return reviewed ? { ...q, text: reviewed.text, correctAnswer: reviewed.correctAnswer, explanation: reviewed.explanation } : q;
      }));
      setCertificate(result.certificate || null);
      setExamCompleted(true);
      if (timerRef.current) clearInterval(timerRef.current);
    } catch (e) { alert(errorMessage(e)); }
  };

  const startExam = async () => {
    if (!user) { alert("سجّل الدخول أولاً حتى تصدر الشهادة باسم حسابك."); return; }
    try {
      const exam = await api<any>("GET", "/api/practice-exams/" + cert.id);
      setQs(exam.questions);
      setSessionId(exam.sessionId);
      setCurrentQuestion(0);
      setAnswers({});
      setCertificate(null);
      setExamCompleted(false);
      setExamStarted(true);
      setTimeLeft(30 * 60);
    } catch (e) { alert(errorMessage(e)); }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const copyResult = async () => {
    const resultText = `نتيجتي في اختبار ${cert.name}:\nالدرجة: ${score}%\nالإجابات الصحيحة: ${Math.round((score / 100) * cert.questions.length)} من ${cert.questions.length}\nالتاريخ: ${new Date().toLocaleDateString()}`;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("clipboard_unavailable");
      await navigator.clipboard.writeText(resultText);
      alert("✅ تم نسخ النتيجة إلى الحافظة!");
    } catch {
      alert("تعذر النسخ؛ يمكنك تحديد النتيجة يدوياً.");
    }
  };

  const handleAnswerChange = (questionId: number, answer: string) => {
    if (!examStarted) return;
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const nextQuestion = () => {
    if (!examStarted) return;
    if (currentQuestion + 1 < qs.length) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      calculateScore();
    }
  };

  if (!cert.available) {
    return (
      <div className="max-w-4xl mx-auto">
        <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">← العودة</button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6 text-center">
          <div className="text-6xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold mb-4">{cert.name}</h1>
          <p className="text-muted-foreground mb-4">هذه الشهادة قيد الإعداد</p>
          <p className="text-primary">📅 سيتم إطلاقها قريباً</p>
        </div>
      </div>
    );
  }

  if (!videoStarted) {
    return (
      <div className="max-w-4xl mx-auto">
        <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">← العودة</button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold mb-4">{cert.name}</h1>
          <div className="mb-6">
            {cert.videoUrl ? (
              <div className="aspect-video">
                <iframe className="w-full h-full rounded-xl" src={cert.videoUrl} title={cert.name} allowFullScreen></iframe>
              </div>
            ) : (
              <div className="rounded-xl bg-secondary/40 p-5 text-center text-muted-foreground">
                لا يتوفر فيديو مرفق لهذا المسار حالياً. يمكنك مراجعة وصف الاختبار ثم البدء بالأسئلة التدريبية.
              </div>
            )}
          </div>
          <div className="bg-primary/20 rounded-lg p-4 text-center">
            <p className="text-primary">راجع محتوى المسار، ثم انتقل إلى الاختبار التدريبي عندما تكون مستعداً.</p>
            <button onClick={() => setVideoStarted(true)} className="mt-3 rounded-lg bg-primary px-5 py-2 font-bold">الانتقال إلى الاختبار التدريبي</button>
          </div>
        </div>
      </div>
    );
  }

  if (!examStarted && videoStarted) {
    return (
      <div className="max-w-4xl mx-auto">
        <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">← العودة</button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold mb-4">{cert.name}</h1>
          <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-6 mb-6">
            <p className="text-yellow-400 text-lg mb-2">⚠️ تعليمات الاختبار</p>
            <p className="text-muted-foreground">• مدة الاختبار: <strong>30 دقيقة</strong></p>
            <p className="text-muted-foreground">• عدد الأسئلة: <strong>{cert.questions.length} سؤالاً</strong></p>
            <p className="text-muted-foreground">• درجة النجاح: <strong>70%</strong></p>
          </div>
          <div className="text-center">
            <button onClick={startExam} className="px-8 py-3 bg-primary rounded-lg font-bold text-lg hover:bg-primary/90">
              🚀 بدأ الاختبار
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (examCompleted) {
    const passed = score >= 70;
    return (
      <div className="max-w-4xl mx-auto">
        <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">← العودة</button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6 text-center">
          <h1 className="text-2xl font-bold mb-4">{cert.name}</h1>
          <div className="text-6xl mb-4">{passed ? "🎉" : "📚"}</div>
          <p className="text-xl mb-2">نتيجتك: {score}%</p>
          <p className="text-sm text-muted-foreground mb-4">الإجابات الصحيحة: {Math.round((score / 100) * cert.questions.length)} من {cert.questions.length}</p>
          
          <button onClick={copyResult} className="mb-4 px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg text-sm hover:bg-blue-500/30">
            📋 نسخ النتيجة
          </button>
          
          <button onClick={() => setShowReview(v => !v)} className="mb-4 ml-2 px-4 py-2 bg-secondary rounded-lg text-sm">
            {showReview ? "إخفاء مراجعة الإجابات" : "مراجعة الإجابات والتفسيرات"}
          </button>
          {showReview && (
            <div className="mt-4 space-y-4 text-right">
              {qs.map((q: any, index: number) => (
                <div key={q.id} className="rounded-xl border border-border p-4">
                  <p className="font-bold mb-2">{index + 1}. {q.text}</p>
                  <p className={answers[q.id] === q.correctAnswer ? "text-green-400 text-sm" : "text-red-400 text-sm"}>
                    إجابتك: {answers[q.id] || "لم تتم الإجابة"}
                  </p>
                  <p className="text-green-400 text-sm">الإجابة الصحيحة: {q.correctAnswer}</p>
                  <p className="text-muted-foreground text-sm mt-2">{q.explanation}</p>
                </div>
              ))}
            </div>
          )}
          {passed ? (
            <>
              <p className="text-green-400 mb-4">اجتزت الاختبار التدريبي لمسار {cert.name}.</p>
              <p className="text-sm text-muted-foreground">هذه شهادة إكمال اختبار تدريبي فقط، وليست شهادة مهنية من CompTIA أو الجهة المالكة للمسار.</p>
              {certificate && <button onClick={() => setCertificateOpen(true)} className="mt-4 rounded-lg bg-primary px-5 py-2 font-bold">🏅 عرض شهادة إكمال الاختبار</button>}
            </>
          ) : (
            <p className="text-yellow-400 mb-4">⚠️ تحتاج 70% للنجاح. حاول مرة أخرى</p>
          )}
        </div>
        {certificateOpen && certificate && <LearnCertificate info={certificate} onClose={() => setCertificateOpen(false)} />}
      </div>
    );
  }

  const question = qs[currentQuestion];
  
  return (
    <div className="max-w-4xl mx-auto select-none">
      <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3 mb-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <span className="text-red-400 font-bold">⏱️ الوقت المتبقي:</span>
          <span className="text-red-400 font-mono text-xl font-bold">{formatTime(timeLeft)}</span>
        </div>
        <div className="text-sm text-muted-foreground">
          السؤال {currentQuestion + 1} من {qs.length}
        </div>
      </div>
      
      <div className="bg-card border border-primary/30 rounded-2xl p-6">
        <h1 className="text-2xl font-bold mb-2">{cert.name}</h1>
        <p className="text-muted-foreground mb-6">{cert.description}</p>
        
        <div className="bg-primary/10 rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <span className="text-sm text-muted-foreground">السؤال {currentQuestion + 1}</span>
            <div className="w-32 bg-secondary rounded-full h-2">
              <div className="bg-primary h-2 rounded-full" style={{ width: `${((currentQuestion + 1) / qs.length) * 100}%` }}></div>
            </div>
          </div>
          
          <p className="text-lg mb-4">{question.text}</p>
          
          <div className="space-y-2">
            {question.options.map((opt: any, idx: number) => (
              <label key={question.id + "-" + idx} className="flex items-center gap-3 p-3 bg-background rounded-lg cursor-pointer hover:bg-secondary/20">
                <input 
                  type="radio" 
                  name="answer" 
                  value={opt} 
                  checked={answers[question.id] === opt}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)} 
                  className="w-4 h-4" 
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
          
          <button onClick={nextQuestion} className="w-full mt-6 py-2 bg-primary rounded-lg font-bold hover:bg-primary/90">
            {currentQuestion + 1 === qs.length ? "📝 إنهاء الاختبار" : "➡️ التالي"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CertPathsPage() {
  const [selectedCert, setSelectedCert] = useState<Certification | null>(null);
  const [filter, setFilter] = useState("all");

  const categories = ["التأسيس", "العمليات والتحليل", "الهجوم والاختراق"];
  const filteredCerts = certifications.filter(c => filter === "all" ? true : c.category === filter).sort((a, b) => Number(b.available) - Number(a.available));
  const availableCerts = certifications.filter(c => c.available);

  if (selectedCert) {
    return (
      <CertDetails 
        cert={selectedCert}
        onBack={() => setSelectedCert(null)}
      />
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-3">🗺️ مسارات الشهادات</h1>
        <p className="text-muted-foreground">مسارات تدريبية واختبارات تجريبية للاستعداد للشهادات المهنية. لا تمنح هذه الصفحة شهادات الجهات الأصلية.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{certifications.length}</p>
          <p className="text-xs opacity-90">شهادة</p>
        </div>
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{availableCerts.length}</p>
          <p className="text-xs opacity-90">متاحة الآن</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        <button onClick={() => setFilter("all")} className={`px-4 py-2 rounded-full text-sm ${filter === "all" ? "bg-primary text-white" : "bg-secondary text-muted-foreground"}`}>الكل</button>
        {categories.map(cat => (
          <button key={cat} onClick={() => setFilter(cat)} className={`px-4 py-2 rounded-full text-sm ${filter === cat ? "bg-primary text-white" : "bg-secondary text-muted-foreground"}`}>{cat}</button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCerts.map(cert => {
          const isAvailable = cert.available;
          
          if (!isAvailable) {
            return (
              <div key={cert.id} className="bg-card border border-border rounded-xl p-5 opacity-60">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold">{cert.name}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{cert.description.substring(0, 80)}...</p>
                  </div>
                  <span className="text-xs bg-gray-500/20 text-gray-400 px-2 py-0.5 rounded">🔒 قريباً</span>
                </div>
                <div className="mt-3 text-xs text-muted-foreground">هذا المسار قيد الإعداد</div>
              </div>
            );
          }
          
          return (
            <div key={cert.id} onClick={() => setSelectedCert(cert)} className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 cursor-pointer transition">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-bold">{cert.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{cert.description.substring(0, 80)}...</p>
                </div>
              </div>
              <div className="mt-3 text-xs text-muted-foreground">اختبار تدريبي فقط</div>
              <p className="text-xs text-muted-foreground mt-2">📝 {cert.questions.length} سؤالاً | ⏱️ 30 دقيقة</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}