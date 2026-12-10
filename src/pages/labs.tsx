import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, BookOpen, CheckCircle2, FlaskConical, Play, RotateCcw, ShieldCheck, Terminal, Wifi } from "lucide-react";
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
    <div className="min-h-[calc(100vh-7rem)] bg-background px-4 py-7" dir="rtl">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="relative overflow-hidden rounded-3xl border bg-card p-6 md:p-8">
          <div className="absolute -left-12 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <Link href="/roadmap" className="mb-3 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4"/>العودة إلى الرود ماب</Link>
              <div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-2xl"><FlaskConical className="h-6 w-6 text-primary"/></span><div><p className="text-xs font-bold text-primary">SATOOL LEARNING ENVIRONMENT</p><h1 className="text-2xl font-black md:text-3xl">المختبرات التعليمية</h1></div></div>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">مختبرات تعمل فعلياً: اكتب كود Python وشغّله داخل متصفحك، ثم تحقق من النتيجة وتعلّم من الخطأ.</p>
            </div>
            <div className="min-w-36 rounded-2xl border bg-background/80 p-4"><div className="text-xs text-muted-foreground">إنجاز المختبرات</div><div className="mt-1 text-3xl font-black" dir="ltr">{doneCount}<span className="text-base text-muted-foreground"> / {total}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-all" style={{width: (doneCount / total * 100) + "%"}}/></div></div>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="space-y-3">
            <div className="flex items-center gap-2 px-1 text-sm font-bold"><BookOpen className="h-4 w-4 text-primary"/>اختر المختبر</div>
            {LABS.map((item) => {
              const active = item.id === lab.id;
              const complete = item.tasks.every((t) => completed[item.id + ":" + t.id]);
              return <button key={item.id} type="button" onClick={() => selectLab(item.id)} className={`w-full rounded-2xl border p-4 text-right transition hover:-translate-y-0.5 hover:shadow-md ${active ? "border-primary/50 bg-primary/5 ring-1 ring-primary/15" : "bg-card hover:border-primary/30"}`}>
                <div className="flex items-center gap-3"><span className="text-2xl">{item.icon}</span><span className="min-w-0 flex-1"><span className="block font-bold">{item.title}</span><span className="mt-1 block text-xs text-muted-foreground">{item.level} · {item.duration}</span></span>{complete && <CheckCircle2 className="h-5 w-5 text-emerald-500"/>}</div>
                <p className="mt-3 text-xs leading-6 text-muted-foreground">{item.description}</p>
                <div className="mt-3 flex gap-1">{item.tasks.map((t) => <span key={t.id} className={`h-1.5 flex-1 rounded-full ${completed[item.id + ":" + t.id] ? "bg-emerald-500" : "bg-secondary"}`}/>)}</div>
              </button>;
            })}
            <div className="rounded-2xl border border-sky-500/20 bg-sky-500/5 p-4 text-xs leading-6 text-muted-foreground"><div className="mb-1 flex items-center gap-2 font-bold text-sky-400"><ShieldCheck className="h-4 w-4"/>بيئة تدريب آمنة</div>تشغيل الكود يتم في عامل منفصل داخل المتصفح. تمارين الشبكات هنا تعالج بيانات محلية فقط ولا تفحص أنظمة حقيقية.</div>
          </aside>

          <main className="min-w-0 space-y-4">
            <section className="rounded-2xl border bg-card p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-xs font-bold text-primary">المختبر الحالي</div><h2 className="mt-1 text-xl font-extrabold">{lab.title}</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">{lab.description}</p></div><div className="rounded-xl bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">{lab.duration} · {lab.level}</div></div>
              <div className="mt-5 flex flex-wrap gap-2">{lab.tasks.map((item, i) => <button key={item.id} type="button" onClick={() => setTaskIndex(i)} className={`rounded-xl border px-3 py-2 text-sm transition ${taskIndex === i ? "border-primary bg-primary/10 text-primary" : "bg-background hover:border-primary/40"}`}>{i + 1}. {item.title}{completed[lab.id + ":" + item.id] ? " ✓" : ""}</button>)}</div>
            </section>

            <section className="grid gap-4 xl:grid-cols-2 items-start">
              <div className="rounded-2xl border bg-card p-5 space-y-4">
                <div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><Terminal className="h-5 w-5"/></span><div><div className="text-xs text-muted-foreground">التحدي العملي</div><h3 className="font-extrabold">{task.title}</h3></div></div>
                <p className="text-sm leading-7">{task.brief}</p>
                <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-sm leading-7"><div className="mb-1 flex items-center gap-2 font-bold text-sky-400"><Wifi className="h-4 w-4"/>المفهوم</div>{task.concept}</div>
                <button type="button" onClick={() => setHintOpen((v) => !v)} className="text-sm font-semibold text-amber-400">{hintOpen ? "إخفاء التلميح" : "إظهار تلميح"}</button>
                {hintOpen && <p className="rounded-xl bg-amber-500/10 p-3 text-sm leading-7">{task.hint}</p>}
                {verdict === "pass" && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400">إجابة صحيحة! تم تسجيل إكمال هذا التمرين في هذه الجلسة.</div>}
                {verdict === "retry" && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">الكود اشتغل، لكن الناتج مختلف عن المطلوب. راجع النتيجة وحاول مرة أخرى.</div>}
                {verdict === "error" && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">حدث خطأ أثناء تشغيل الكود. اقرأ رسالة الخطأ في نافذة المخرجات ثم صحح السبب.</div>}
                <div className="rounded-xl bg-secondary/40 p-3"><div className="text-xs text-muted-foreground">الناتج المتوقع</div><pre dir="ltr" className="mt-2 overflow-x-auto whitespace-pre-wrap text-left font-mono text-xs">{task.expected}</pre></div>
              </div>
              <div className="min-w-0 space-y-2">
                <PythonRunner key={taskKey} code={code} onChange={setCode} onResult={onResult} resetTo={task.starter}/>
                <div className="flex items-center justify-between gap-2 rounded-xl border bg-card p-3 text-xs text-muted-foreground"><span>تشغيل حقيقي داخل المتصفح · لا يحتاج حساباً</span><button type="button" onClick={() => {setCode(task.starter);setVerdict(null);}} className="inline-flex items-center gap-1 text-foreground"><RotateCcw className="h-3.5 w-3.5"/>إعادة الكود</button></div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
