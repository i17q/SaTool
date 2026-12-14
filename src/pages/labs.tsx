import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, CheckCircle2, Circle, FlaskConical, Lightbulb, RotateCcw, ShieldCheck, Terminal, Wifi } from "lucide-react";
import PythonRunner from "@/components/PythonRunner";

type LabTask = { id: string; title: string; brief: string; concept: string; starter: string; expected: string; hint: string };
type Lab = { id: string; title: string; description: string; level: string; duration: string; icon: string; accent: string; tasks: LabTask[] };

const LABS: Lab[] = [
  {
    id: "python-core", title: "أساسيات بايثون", description: "تدرّب على المخرجات والمتغيرات والعمليات من خلال تشغيل بايثون فعلياً.", level: "مبتدئ", duration: "20 دقيقة", icon: "🐍", accent: "emerald",
    tasks: [
      { id: "print", title: "أول مخرجاتك", brief: "اكتب تعليمة تطبع النص SaTool Lab ready في نافذة النتائج.", concept: "print() تعرض قيمة أو نصاً في المخرجات. النصوص تكتب بين علامتي اقتباس.", starter: "# اطبع الرسالة المطلوبة\n", expected: "SaTool Lab ready", hint: "استخدم print() وضع النص بين علامتي اقتباس." },
      { id: "variables", title: "المتغيرات والعمليات", brief: "أنشئ متغيرين بقيمتي 5 و3، ثم اطبع مجموعهما.", concept: "المتغير اسم يشير إلى قيمة. يمكن استخدام + لجمع الأعداد.", starter: "first = 5\nsecond = 3\n# اطبع مجموع المتغيرين\n", expected: "8", hint: "اطبع first + second." }
    ]
  },
  {
    id: "network-data", title: "تحليل بيانات الشبكات", description: "حلّل عناوين IP كنصوص وبيانات محلية دون الاتصال بأي شبكة.", level: "متوسط", duration: "25 دقيقة", icon: "🌐", accent: "sky",
    tasks: [
      { id: "octets", title: "تقسيم عنوان IPv4", brief: "قسّم العنوان إلى أجزاء باستخدام split، ثم اطبع عدد الأجزاء.", concept: "عنوان IPv4 يتكون من أربعة مقاطع رقمية تفصل بينها نقاط. هنا نتعامل مع نص تدريبي فقط.", starter: 'ip = "192.168.10.25"\noctets = ip.split(".")\nprint(len(octets))\n', expected: "4", hint: "الدالة split('.') تقسم النص عند كل نقطة." },
      { id: "private", title: "تمييز نطاق خاص", brief: "اكتب شرطاً يحدد أن 192.168.1.10 يقع ضمن نطاق IPv4 خاص، واطبع Private.", concept: "من نطاقات IPv4 الخاصة الشائعة 10/8 و172.16/12 و192.168/16. التمرين يفحص قيمة محلية ولا يرسل أي طلب شبكة.", starter: 'ip = "192.168.1.10"\nparts = [int(x) for x in ip.split(".")]\nis_private = parts[0] == 10 or (parts[0] == 172 and 16 <= parts[1] <= 31) or (parts[0] == 192 and parts[1] == 168)\nprint("Private" if is_private else "Other")\n', expected: "Private", hint: "تحقق من أول مقطعين عندما يبدأ العنوان بـ 192." }
    ]
  },
  {
    id: "secure-code", title: "مبادئ البرمجة الآمنة", description: "افهم كيف تفصل بيانات المستخدم عن بنية الاستعلام، دون الاتصال بقاعدة بيانات.", level: "متوسط", duration: "20 دقيقة", icon: "🛡️", accent: "violet",
    tasks: [
      { id: "params", title: "فصل الاستعلام عن البيانات", brief: "احتفظ بعلامة %s كعنصر نائب، وضع البريد في tuple منفصلة، ثم اطبع البريد.", concept: "الاستعلام المجهز يفصل بنية SQL عن القيم. هذا مثال نصي تعليمي فقط ولا ينفذ استعلاماً حقيقياً.", starter: 'query = "SELECT * FROM users WHERE email = %s"\nparams = ("student@example.test",)\n# اطبع قيمة البريد من params\n', expected: "student@example.test", hint: "استخدم params[0] داخل print()." },
      { id: "validate", title: "التحقق من المدخلات", brief: "تحقق أن الاسم غير فارغ بعد إزالة المسافات، واطبع Valid.", concept: "التحقق من المدخلات يبدأ بتحديد النوع والطول والصيغة قبل استخدام القيمة في النظام.", starter: 'username = " learner_01  "\nvalid = bool(username.strip()) and len(username.strip()) >= 3\nprint("Valid" if valid else "Invalid")\n', expected: "Valid", hint: "strip() تزيل المسافات من البداية والنهاية، وbool تحوّل النتيجة إلى قيمة منطقية." }
    ]
  },
  {
    id: "hashing", title: "التجزئة الرقمية", description: "أنشئ بصمة SHA-256 لقيمة نصية وتعرّف على الاستخدامات الصحيحة للتجزئة.", level: "متوسط", duration: "15 دقيقة", icon: "🔐", accent: "amber",
    tasks: [
      { id: "sha256", title: "إنشاء بصمة SHA-256", brief: "استخدم hashlib لإنشاء بصمة SHA-256 للنص SaTool واطبع الناتج السداسي.", concept: "التجزئة تنتج بصمة ثابتة الطول للبيانات. ليست تشفيراً قابلاً لفكّه، ولا ينبغي استخدام SHA-256 وحده لتخزين كلمات المرور.", starter: 'import hashlib\ntext = "SaTool"\ndigest = hashlib.sha256(text.encode()).hexdigest()\nprint(digest)\n', expected: "652639598353ece32c95804a1ca87f88bba33ccb594787cc3dbdde90748c72ac", hint: "الكود المبدئي يحتوي على الخطوات؛ شغّله أولاً ثم افهم encode() وhexdigest()." }
    ]
  }
];

const normalize = (s: string) => s.replace(/\r/g, "").trim().split("\n").map((line) => line.trimEnd()).join("\n");

export default function LabsPage() {
  const [labId, setLabId] = useState(LABS[0].id);
  const [taskIndex, setTaskIndex] = useState(0);
  const [code, setCode] = useState(LABS[0].tasks[0].starter);
  const [verdict, setVerdict] = useState<"pass" | "retry" | "error" | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const lab = LABS.find((item) => item.id === labId) || LABS[0];
  const task = lab.tasks[taskIndex];
  const taskKey = lab.id + ":" + task.id;
  const total = LABS.reduce((sum, item) => sum + item.tasks.length, 0);
  const doneCount = Object.values(completed).filter(Boolean).length;

  useEffect(() => {
    setCode(task.starter);
    setVerdict(null);
    setHintOpen(false);
  }, [labId, taskIndex]);

  const selectLab = (id: string) => { setLabId(id); setTaskIndex(0); };
  const onResult = (result: { ok: boolean; out: string; error?: string }) => {
    if (!result.ok) { setVerdict("error"); return; }
    const ok = normalize(result.out) === normalize(task.expected);
    setVerdict(ok ? "pass" : "retry");
    if (ok) setCompleted((old) => ({ ...old, [taskKey]: true }));
  };

  return (
    <div className="min-h-[calc(100vh-7rem)] bg-background px-4 py-6 md:py-8" dir="rtl">
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/roadmap" className="mb-3 inline-flex min-h-[44px] items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4"/>العودة إلى خريطة التعلم</Link>
            <h1 className="flex items-center gap-3 text-2xl font-black md:text-3xl"><FlaskConical className="h-7 w-7 text-primary"/>المختبرات التعليمية</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">اكتب كود بايثون وشغّله في متصفحك، ثم قارن ناتجك بالناتج المطلوب. التمارين لا تتصل بأي شبكة حقيقية.</p>
          </div>
          <div className="min-w-44 rounded-2xl border bg-card p-4">
            <div className="text-xs text-muted-foreground">تمارين مكتملة</div>
            <div className="mt-1 text-3xl font-black" dir="ltr">{doneCount}<span className="text-base font-semibold text-muted-foreground"> / {total}</span></div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-all" style={{width: (doneCount / total * 100) + "%"}}/></div>
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="اختيار المختبر">
          {LABS.map((item) => {
            const active = item.id === lab.id;
            const complete = item.tasks.every((t) => completed[item.id + ":" + t.id]);
            return (
              <button key={item.id} type="button" onClick={() => selectLab(item.id)} aria-pressed={active}
                className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition ${active ? "border-primary bg-primary/10 font-bold text-primary" : "bg-card hover:border-primary/40"}`}>
                <span>{item.icon}</span><span>{item.title}</span>{complete && <CheckCircle2 className="h-4 w-4 text-emerald-500"/>}
              </button>);
          })}
        </nav>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <section className="space-y-4 rounded-2xl border bg-card p-5 md:p-6">
            <div>
              <div className="text-xs text-muted-foreground">{lab.level} · {lab.duration}</div>
              <h2 className="mt-1 text-xl font-extrabold">{lab.title}</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{lab.description}</p>
            </div>

            <ol className="space-y-2" aria-label="تمارين المختبر">
              {lab.tasks.map((item, i) => {
                const done = Boolean(completed[lab.id + ":" + item.id]);
                const current = taskIndex === i;
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => setTaskIndex(i)} aria-current={current ? "step" : undefined}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-right transition ${current ? "border-primary/50 bg-primary/5" : "hover:border-primary/30"}`}>
                      {done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500"/> : <Circle className="h-5 w-5 shrink-0 text-muted-foreground"/>}
                      <span className="min-w-0 flex-1 text-sm font-semibold">{i + 1}. {item.title}</span>
                    </button>
                  </li>);
              })}
            </ol>

            <div className="space-y-3 border-t pt-4">
              <div>
                <div className="text-xs font-bold text-primary">التمرين الحالي</div>
                <h3 className="mt-1 font-extrabold">{task.title}</h3>
                <p className="mt-2 text-sm leading-7">{task.brief}</p>
              </div>
              <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-sm leading-7">
                <div className="mb-1 flex items-center gap-2 font-bold text-sky-400"><Wifi className="h-4 w-4"/>المفهوم</div>{task.concept}
              </div>
              <button type="button" onClick={() => setHintOpen((v) => !v)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400"><Lightbulb className="h-4 w-4"/>{hintOpen ? "إخفاء التلميح" : "إظهار تلميح"}</button>
              {hintOpen && <p className="rounded-xl bg-amber-500/10 p-3 text-sm leading-7">{task.hint}</p>}
            </div>
          </section>

          <section className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold"><Terminal className="h-4 w-4 text-primary"/>محرر الكود</div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-secondary/60 px-2.5 py-1 text-xs text-muted-foreground" dir="ltr">Expected: {task.expected}</span>
                <button type="button" onClick={() => {setCode(task.starter);setVerdict(null);}} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs text-foreground hover:bg-secondary/50"><RotateCcw className="h-3.5 w-3.5"/>إعادة الكود</button>
              </div>
            </div>

            <PythonRunner key={taskKey} code={code} onChange={setCode} onResult={onResult} resetTo={task.starter}/>

            {verdict === "pass" && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400">إجابة صحيحة. تم تسجيل إكمال هذا التمرين في هذه الجلسة.</div>}
            {verdict === "retry" && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">الكود اشتغل، لكن الناتج مختلف عن المطلوب. قارن الناتج بالمتوقع وحاول مرة أخرى.</div>}
            {verdict === "error" && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">حدث خطأ أثناء تشغيل الكود. اقرأ رسالة الخطأ في نافذة المخرجات ثم صحح السبب.</div>}
            <div className="flex items-start gap-2 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-xs leading-6 text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-400"/>تشغيل الكود يتم في عامل منفصل داخل متصفحك، ولا يصل إلى حسابك أو إلى الخادم.</div>
          </section>
        </div>
      </div>
    </div>
  );
}
