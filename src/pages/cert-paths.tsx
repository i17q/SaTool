import { logActivity } from "@/lib/activity";
import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

import { parseOr } from "@/lib/safe-storage";
import CertificateCard, { certNumber } from "@/components/CertificateCard";

const shuffle = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const readDates = (uid: any): Record<string, string> => parseOr<any>(localStorage.getItem(`cert_dates_${uid}`) || "{}", {});
interface Certification {
  id: string;
  name: string;
  category: string;
  level: "beginner" | "intermediate" | "advanced";
  description: string;
  examPrice: string;
  duration: string;
  videoUrl: string;
  questions: { id: number; text: string; type: "multiple"; options: string[]; correctAnswer: string }[];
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
    questions: [],
    points: 100,
    available: false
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
    questions: [],
    points: 150,
    available: false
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
    questions: [],
    points: 200,
    available: false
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
    questions: [
      { id: 1, text: "ما هو الأمن السيبراني (Cybersecurity)؟", type: "multiple", options: ["حماية الأنظمة والشبكات والبيانات من الهجمات", "تطوير البرامج", "إدارة الشبكات", "تحليل البيانات"], correctAnswer: "حماية الأنظمة والشبكات والبيانات من الهجمات" },
      { id: 2, text: "من هو المخترق الذي يختبر الأنظمة بإذن مالكها لتحسين أمنها؟", type: "multiple", options: ["القبعة البيضاء", "القبعة السوداء", "المبتدئ الذي يستخدم أدوات جاهزة (Script Kiddie)", "مطوّر الفيروسات"], correctAnswer: "القبعة البيضاء" },
      { id: 3, text: "ما هو هجوم التصيد (Phishing)؟", type: "multiple", options: ["هجوم على الشبكة", "محاولة الحصول على معلومات حساسة عبر رسائل مزيفة", "اختراق الخوادم", "تشفير الملفات"], correctAnswer: "محاولة الحصول على معلومات حساسة عبر رسائل مزيفة" },
      { id: 4, text: "ما هي مبادئ CIA Triad؟", type: "multiple", options: ["السرية، التكامل، التوفر", "السرعة، الدقة، الأمان", "التشفير، المصادقة، التفويض", "المراقبة، التحليل، الاستجابة"], correctAnswer: "السرية، التكامل، التوفر" },
      { id: 5, text: "ما هو التشفير (Encryption)؟", type: "multiple", options: ["تحويل البيانات إلى شكل غير قابل للقراءة", "ضغط البيانات", "نسخ البيانات", "حذف البيانات"], correctAnswer: "تحويل البيانات إلى شكل غير قابل للقراءة" },
      { id: 6, text: "ما الفرق بين التشفير المتماثل وغير المتماثل؟", type: "multiple", options: ["متماثل يستخدم مفتاح واحد، غير متماثل يستخدم مفتاحين", "متماثل أسرع، غير متماثل أبطأ", "متماثل للبيانات، غير متماثل للشبكات", "لا فرق"], correctAnswer: "متماثل يستخدم مفتاح واحد، غير متماثل يستخدم مفتاحين" },
      { id: 7, text: "ما هو جدار الحماية (Firewall)؟", type: "multiple", options: ["نظام لمنع الوصول غير المصرح به", "برنامج مضاد فيروسات", "نظام تشغيل", "متصفح ويب"], correctAnswer: "نظام لمنع الوصول غير المصرح به" },
      { id: 8, text: "ما هو الـ VPN؟", type: "multiple", options: ["شبكة خاصة افتراضية لتشفير الاتصال", "برنامج تصفح", "نظام تشغيل", "جدار حماية"], correctAnswer: "شبكة خاصة افتراضية لتشفير الاتصال" },
      { id: 9, text: "ما هو هجوم DDoS؟", type: "multiple", options: ["هجوم حرمان الخدمة الموزع", "هجوم اختراق", "هجوم تصيد", "هجوم برمجي"], correctAnswer: "هجوم حرمان الخدمة الموزع" },
      { id: 10, text: "ما هي شهادة SSL؟", type: "multiple", options: ["شهادة لتشفير الاتصال بين المتصفح والخادم", "شهادة خبرة", "شهادة تدريب", "شهادة منتج"], correctAnswer: "شهادة لتشفير الاتصال بين المتصفح والخادم" },
      { id: 11, text: "ما هو الـ IDS؟", type: "multiple", options: ["نظام كشف الاختراق", "جدار حماية", "برنامج تشفير", "نظام تشغيل"], correctAnswer: "نظام كشف الاختراق" },
      { id: 12, text: "ما الفرق بين الـ IDS والـ IPS؟", type: "multiple", options: ["IDS يكشف، IPS يمنع", "IPS يكشف، IDS يمنع", "كلاهما يكشف فقط", "كلاهما يمنع فقط"], correctAnswer: "IDS يكشف، IPS يمنع" },
      { id: 13, text: "ما هو هجوم MITM (رجل في المنتصف)؟", type: "multiple", options: ["اعتراض الاتصال بين طرفين", "هجوم على الخادم", "هجوم على المتصفح", "هجوم على قاعدة البيانات"], correctAnswer: "اعتراض الاتصال بين طرفين" },
      { id: 14, text: "ما هي الهندسة الاجتماعية (Social Engineering)؟", type: "multiple", options: ["التلاعب بالبشر للحصول على معلومات", "اختراق الشبكات", "برمجة المواقع", "تحليل البيانات"], correctAnswer: "التلاعب بالبشر للحصول على معلومات" },
      { id: 15, text: "ما هو الـ Malware؟", type: "multiple", options: ["برنامج ضار", "نظام حماية", "شهادة أمان", "بروتوكول شبكة"], correctAnswer: "برنامج ضار" },
      { id: 16, text: "ما هو الـ Ransomware؟", type: "multiple", options: ["برنامج فدية يقفل البيانات", "فيروس عادي", "برنامج تجسس", "حصان طروادة"], correctAnswer: "برنامج فدية يقفل البيانات" },
      { id: 17, text: "ما أفضل ممارسة لحماية الحسابات؟", type: "multiple", options: ["كلمة مرور طويلة وفريدة لكل حساب مع مصادقة ثنائية", "كلمة مرور قصيرة يسهل تذكرها", "كتابة الكلمات على ورقة بجانب الجهاز", "استخدام نفس الكلمة في كل المواقع"], correctAnswer: "كلمة مرور طويلة وفريدة لكل حساب مع مصادقة ثنائية" },
      { id: 18, text: "في دورة الاستجابة للحوادث، ما الخطوة التي تأتي بعد الاكتشاف والتحليل مباشرة؟", type: "multiple", options: ["الاحتواء", "الاستعداد", "الدروس المستفادة", "تحديث السياسات"], correctAnswer: "الاحتواء" },
      { id: 19, text: "ما هو الـ Keylogger؟", type: "multiple", options: ["برنامج يسجل ضغطات المفاتيح", "برنامج تشفير", "جدار حماية", "مضاد فيروسات"], correctAnswer: "برنامج يسجل ضغطات المفاتيح" },
      { id: 20, text: "ما هو الـ Zero-Day Attack؟", type: "multiple", options: ["هجوم يستغل ثغرة غير معروفة", "هجوم قديم", "هجوم بطيء", "هجوم على الصفر"], correctAnswer: "هجوم يستغل ثغرة غير معروفة" }
    ],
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
    questions: [],
    points: 350,
    available: false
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
    questions: [],
    points: 200,
    available: false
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
    questions: [],
    points: 350,
    available: false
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
    questions: [],
    points: 500,
    available: false
  }
];

function CertDetails({ cert, onBack, user, addPoints, completedCerts, setCompletedCerts, totalPoints, setTotalPoints }: any) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [examCompleted, setExamCompleted] = useState(false);
  const [score, setScore] = useState(0);
  const [videoStarted, setVideoStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(90 * 60);
  const [examStarted, setExamStarted] = useState(false);
  const [canLeave, setCanLeave] = useState(false);
  const [qs, setQs] = useState<any[]>(cert.questions);
  const [strikes, setStrikes] = useState(0);
  const [showCert, setShowCert] = useState(false);
  const [certDate, setCertDate] = useState<string>(() => readDates(user?.id)[cert.id] || "");
  const isCompleted = completedCerts.includes(cert.id);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ✅ منع النسخ فقط أثناء الاختبار (وليس في كل الموقع)
  useEffect(() => {
    const disableCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      alert("❌ غير مسموح بنسخ الأسئلة أثناء الاختبار!");
    };
    const disableContextMenu = (e: MouseEvent) => e.preventDefault();
    const disableSelect = (e: Event) => e.preventDefault();

    if (examStarted && !examCompleted) {
      document.addEventListener('copy', disableCopy);
      document.addEventListener('contextmenu', disableContextMenu);
      document.addEventListener('selectstart', disableSelect);
    }

    return () => {
      document.removeEventListener('copy', disableCopy);
      document.removeEventListener('contextmenu', disableContextMenu);
      document.removeEventListener('selectstart', disableSelect);
    };
  }, [examStarted, examCompleted]);

  // منع مغادرة الصفحة أثناء الاختبار
  useEffect(() => {
    if (examStarted && !examCompleted && !canLeave) {
      const handleBeforeUnload = (e: BeforeUnloadEvent) => {
        e.preventDefault();
        e.returnValue = "⚠️ أنت في منتصف الاختبار! إذا غادرت الآن، سيتم احتساب الإجابات الحالية. هل أنت متأكد؟";
        return "⚠️ أنت في منتصف الاختبار! إذا غادرت الآن، سيتم احتساب الإجابات الحالية. هل أنت متأكد؟";
      };
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }
  }, [examStarted, examCompleted, canLeave]);

  // مغادرة التبويب: بعد 3 مرات يُنهى الاختبار تلقائياً
  useEffect(() => {
    if (!examStarted || examCompleted) return;
    const onHide = () => { if (document.hidden) setStrikes(n => n + 1); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [examStarted, examCompleted]);
  useEffect(() => { if (strikes >= 3 && examStarted && !examCompleted) calculateScore(); }, [strikes]);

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

  // مؤقت مشاهدة الفيديو
  useEffect(() => {
    if (!videoStarted && !isCompleted) {
      videoTimerRef.current = setTimeout(() => {
        setVideoStarted(true);
      }, 30000);
    }
    return () => {
      if (videoTimerRef.current) clearTimeout(videoTimerRef.current);
    };
  }, [videoStarted, isCompleted]);

  const calculateScore = () => {
    let correctCount = 0;
    qs.forEach((q: any) => {
      const userAnswer = answers[q.id];
      if (userAnswer === q.correctAnswer) {
        correctCount++;
      }
    });
    const finalScore = Math.round((correctCount / qs.length) * 100);
    setScore(finalScore);
    setExamCompleted(true);
    setCanLeave(true);
    
    if (timerRef.current) clearInterval(timerRef.current);
    
    if (finalScore >= 70 && !isCompleted && videoStarted) {
      const newCompleted = [...completedCerts, cert.id];
      setCompletedCerts(newCompleted);
      localStorage.setItem(`completed_certs_${user?.id}`, JSON.stringify(newCompleted));
      const newPoints = totalPoints + cert.points;
      setTotalPoints(newPoints);
      localStorage.setItem(`cert_points_${user?.id}`, newPoints.toString());
      const nowIso = new Date().toISOString();
      localStorage.setItem(`cert_dates_${user?.id}`, JSON.stringify({ ...readDates(user?.id), [cert.id]: nowIso }));
      setCertDate(nowIso);
      logActivity(user?.id, "cert", `اجتزت اختبار شهادة "${cert.title || cert.name || cert.id}"`);
      api("POST", "/api/rewards/once", { ref: `cert:${cert.id}`, amount: Math.min(cert.points, 500) }).catch(() => {});
    }
  };

  const startExam = () => {
    setQs(shuffle(cert.questions).map((q: any) => ({ ...q, options: shuffle(q.options) })));
    setCurrentQuestion(0);
    setAnswers({});
    setStrikes(0);
    setExamStarted(true);
    setTimeLeft(90 * 60);
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const copyResult = () => {
    const resultText = `نتيجتي في اختبار ${cert.name}:\nالدرجة: ${score}%\nالإجابات الصحيحة: ${Math.round((score / 100) * cert.questions.length)} من ${cert.questions.length}\nالتاريخ: ${new Date().toLocaleDateString()}`;
    navigator.clipboard.writeText(resultText);
    alert("✅ تم نسخ النتيجة إلى الحافظة!");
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

  if (!videoStarted && !isCompleted) {
    return (
      <div className="max-w-4xl mx-auto">
        <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">← العودة</button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold mb-4">{cert.name}</h1>
          <div className="aspect-video mb-6">
            <iframe className="w-full h-full rounded-xl" src={cert.videoUrl} title={cert.name} allowFullScreen></iframe>
          </div>
          <div className="bg-primary/20 rounded-lg p-4 text-center">
            <p className="text-primary">⏳ يرجى مشاهدة الفيديو التعليمي أولاً (30 ثانية)</p>
            <p className="text-xs text-muted-foreground mt-2">بعد مشاهدة الفيديو، سيظهر زر بدء الاختبار</p>
          </div>
        </div>
      </div>
    );
  }

  if (isCompleted && !examStarted && !examCompleted) {
    const d = certDate || new Date().toISOString();
    return (
      <div className="max-w-4xl mx-auto">
        <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">← العودة</button>
        <div className="bg-card border border-green-500/40 rounded-2xl p-6 text-center">
          <h1 className="text-2xl font-bold mb-3">{cert.name}</h1>
          <p className="text-green-400 mb-4">✅ اجتزت هذا الاختبار</p>
          <button onClick={() => setShowCert(true)} className="px-6 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg font-bold">🎓 عرض الشهادة وتحميلها</button>
        </div>
        {showCert && <CertificateCard name={user?.displayName || user?.username || ""} cert={cert.name} date={d} no={certNumber(cert.id, user?.id ?? 0, d)} onClose={() => setShowCert(false)} />}
      </div>
    );
  }

  if (!examStarted && !isCompleted && videoStarted) {
    return (
      <div className="max-w-4xl mx-auto">
        <button onClick={onBack} className="text-muted-foreground hover:text-white mb-6 inline-block">← العودة</button>
        <div className="bg-card border border-primary/30 rounded-2xl p-6">
          <h1 className="text-2xl font-bold mb-4">{cert.name}</h1>
          <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-6 mb-6">
            <p className="text-yellow-400 text-lg mb-2">⚠️ تعليمات الاختبار</p>
            <p className="text-muted-foreground">• مدة الاختبار: <strong>90 دقيقة</strong></p>
            <p className="text-muted-foreground">• عدد الأسئلة: <strong>{cert.questions.length} سؤالاً</strong></p>
            <p className="text-muted-foreground">• درجة النجاح: <strong>70%</strong></p>
            <p className="text-muted-foreground">• لا يمكنك مغادرة الصفحة أثناء الاختبار</p>
            <p className="text-muted-foreground">• غير مسموح بنسخ الأسئلة</p>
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
          
          {passed ? (
            <>
              <p className="text-green-400 mb-4">✅ تهانينا! اجتزت اختبار {cert.name}</p>
              <p className="text-primary mb-4">🎁 +{cert.points} نقطة</p>
              <button onClick={() => setShowCert(true)} className="px-6 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-lg font-bold">
                🎓 عرض الشهادة وتحميلها
              </button>
            </>
          ) : (
            <p className="text-yellow-400 mb-4">⚠️ تحتاج 70% للنجاح. حاول مرة أخرى</p>
          )}
          {showCert && <CertificateCard name={user?.displayName || user?.username || ""} cert={cert.name} date={certDate || new Date().toISOString()} no={certNumber(cert.id, user?.id ?? 0, certDate || new Date().toISOString())} score={score} onClose={() => setShowCert(false)} />}
        </div>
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
  const { user, addPoints } = useAuth();
  const [selectedCert, setSelectedCert] = useState<Certification | null>(null);
  const [completedCerts, setCompletedCerts] = useState<string[]>([]);
  const [totalPoints, setTotalPoints] = useState(0);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (user) {
      const saved = localStorage.getItem(`completed_certs_${user.id}`);
      if (saved) setCompletedCerts(parseOr<any>(saved, []));
      const savedPoints = localStorage.getItem(`cert_points_${user.id}`);
      if (savedPoints) setTotalPoints(parseInt(savedPoints));
    }
  }, [user]);

  const categories = ["التأسيس", "العمليات والتحليل", "الهجوم والاختراق"];
  const filteredCerts = certifications.filter(c => filter === "all" ? true : c.category === filter).sort((a, b) => Number(b.available) - Number(a.available));
  const availableCerts = certifications.filter(c => c.available);
  const completedCount = completedCerts.length;

  if (selectedCert) {
    return (
      <CertDetails 
        cert={selectedCert}
        onBack={() => setSelectedCert(null)}
        user={user}
        addPoints={addPoints}
        completedCerts={completedCerts}
        setCompletedCerts={setCompletedCerts}
        totalPoints={totalPoints}
        setTotalPoints={setTotalPoints}
      />
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-3">🗺️ مسارات الشهادات</h1>
        <p className="text-muted-foreground">اختر شهادة، شاهد الفيديو، أجب على 20 سؤالاً، واحصل على نقاط</p>
        {user && (
          <div className="mt-4 inline-flex items-center gap-2 bg-primary/20 border border-primary/30 rounded-full px-6 py-2">
            <span className="text-2xl font-bold text-primary">{totalPoints}</span>
            <span className="text-muted-foreground">نقطة</span>
            <span className="text-sm mx-2">|</span>
            <span className="text-sm">{completedCount}/{availableCerts.length} شهادة مكتملة</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{certifications.length}</p>
          <p className="text-xs opacity-90">شهادة</p>
        </div>
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{availableCerts.length}</p>
          <p className="text-xs opacity-90">متاحة الآن</p>
        </div>
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{totalPoints}</p>
          <p className="text-xs opacity-90">نقاطك</p>
        </div>
        <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold">{Math.round((completedCount / availableCerts.length) * 100)}%</p>
          <p className="text-xs opacity-90">إنجاز</p>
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
          const isCompleted = completedCerts.includes(cert.id);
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
                <div className="flex justify-between items-center mt-3">
                  <span className="text-xs text-primary">{cert.examPrice}</span>
                  <span className="text-xs text-amber-400">🎁 {cert.points} نقطة</span>
                </div>
              </div>
            );
          }
          
          return (
            <div key={cert.id} onClick={() => setSelectedCert(cert)} className={`bg-card border rounded-xl p-5 hover:border-primary/50 cursor-pointer transition ${isCompleted ? "border-green-500/50" : "border-border"}`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-bold">{cert.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{cert.description.substring(0, 80)}...</p>
                </div>
                {isCompleted && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded">✅ مكتمل</span>}
              </div>
              <div className="flex justify-between items-center mt-3">
                <span className="text-xs text-primary">{cert.examPrice}</span>
                <span className="text-xs text-amber-400">🎁 {cert.points} نقطة</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">📝 {cert.questions.length} سؤالاً | ⏱️ 90 دقيقة</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}