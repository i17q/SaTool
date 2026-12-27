import { useState } from "react";
import { ArrowRight, BookOpen, CalendarDays, ChevronLeft, Lightbulb, ShieldCheck } from "lucide-react";

type Article = {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  content: string[];
  icon: typeof BookOpen;
  readTime: string;
};

const ARTICLES: Article[] = [
  {
    id: "welcome",
    category: "دليل المنصة",
    title: "ابدأ رحلتك مع SaTool",
    excerpt: "كيف تستفيد من المسارات والدروس والأدوات والتحديات بطريقة منظمة.",
    content: [
      "ابدأ بتحديد المجال الذي تريد تعلمه، ثم اختر مساراً مناسباً لمستواك. لا تنتقل بين موضوعات كثيرة في الوقت نفسه؛ إكمال أساس واضح أفضل من جمع بدايات كثيرة.",
      "اقرأ الشرح، ثم نفّذ التطبيق العملي بنفسك. استخدم المختبرات والبيئات المصرح بها فقط، وسجّل الملاحظات والأسئلة التي تظهر لك أثناء التطبيق.",
      "ارجع إلى تقدمك بانتظام، وراجع المفاهيم التي لم تتضح قبل الانتقال إلى الدرس التالي.",
    ],
    icon: BookOpen,
    readTime: "دقيقتان",
  },
  {
    id: "cyber-basics",
    category: "الأمن السيبراني",
    title: "كيف تبدأ تعلم الأمن السيبراني؟",
    excerpt: "أساسيات تساعدك على بناء فهم متين قبل استخدام الأدوات المتقدمة.",
    content: [
      "ابدأ بأساسيات الحاسوب وأنظمة التشغيل والشبكات. افهم عناوين IP وDNS وHTTP ومبادئ الاتصال قبل محاولة تفسير نتائج أدوات الفحص.",
      "تعلم مبادئ البرمجة وسطر الأوامر، ثم تدرب على قراءة السجلات وفهم التنبيهات. الأداة لا تعطي حكماً نهائياً وحدها؛ يجب فهم السياق والتحقق من النتائج.",
      "التزم بالتدريب داخل مختبرات تعليمية أو أنظمة تملكها أو لديك تصريح واضح لاختبارها. لا تختبر مواقع أو أجهزة الآخرين دون إذن.",
    ],
    icon: ShieldCheck,
    readTime: "3 دقائق",
  },
  {
    id: "practice",
    category: "التعلم العملي",
    title: "من الشرح إلى التطبيق",
    excerpt: "طريقة بسيطة لتحويل الدرس إلى معرفة يمكنك استخدامها.",
    content: [
      "قبل التطبيق، اكتب الفكرة الأساسية بكلماتك وحدد ما الذي تتوقع حدوثه. هذا يساعدك على ملاحظة الفرق بين التوقع والنتيجة.",
      "نفّذ خطوة واحدة في كل مرة، واحتفظ بملاحظات قصيرة عن المدخلات والنتائج والأخطاء. لا تتجاوز رسالة خطأ قبل فهم سببها.",
      "في النهاية، اشرح ما تعلمته لشخص آخر أو اكتب ملخصاً صغيراً يتضمن المفهوم، والتجربة، وما الذي ستراجعه لاحقاً.",
    ],
    icon: Lightbulb,
    readTime: "دقيقتان",
  },
];

export default function BlogPage() {
  const [selected, setSelected] = useState<Article | null>(null);

  if (selected) {
    const Icon = selected.icon;
    return (
      <main dir="rtl" className="container mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <button type="button" onClick={() => setSelected(null)} className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-cyan-500/10 hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:hover:text-cyan-300">
          <ArrowRight className="h-4 w-4" />
          العودة إلى المقالات
        </button>
        <article className="overflow-hidden rounded-3xl border border-border bg-card">
          <header className="border-b border-border bg-gradient-to-br from-cyan-500/10 via-card to-card p-6 sm:p-9">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-300">
              <Icon className="h-3.5 w-3.5" />
              {selected.category}
            </div>
            <h1 className="text-2xl font-black leading-tight sm:text-3xl">{selected.title}</h1>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">{selected.excerpt}</p>
            <p className="mt-4 text-xs text-muted-foreground">وقت القراءة: {selected.readTime}</p>
          </header>
          <div className="space-y-5 p-6 sm:p-9">
            {selected.content.map((paragraph, index) => (
              <p key={index} className="text-sm leading-8 text-muted-foreground sm:text-base">{paragraph}</p>
            ))}
          </div>
        </article>
      </main>
    );
  }

  return (
    <main dir="rtl" className="container mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 sm:py-12">
      <header className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-card to-card p-6 sm:p-9">
        <div aria-hidden="true" className="pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative">
          <div className="mb-4 inline-flex items-center gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
            <BookOpen className="h-4 w-4" />
            SaTool · المعرفة والتعلّم
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">مدونة SaTool</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            إرشادات ومقالات تساعدك على تنظيم رحلة التعلم وفهم أساسيات البرمجة والأمن السيبراني.
          </p>
        </div>
      </header>

      <section aria-label="المقالات" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ARTICLES.map((article) => {
          const Icon = article.icon;
          return (
            <button key={article.id} type="button" onClick={() => setSelected(article)} className="group flex h-full min-h-64 flex-col rounded-3xl border border-border bg-card p-5 text-right transition-all hover:-translate-y-0.5 hover:border-cyan-500/40 hover:shadow-lg hover:shadow-cyan-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <span className="rounded-full bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-300">{article.category}</span>
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-cyan-500/20 bg-cyan-500/5 text-cyan-700 dark:text-cyan-300">
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <h2 className="text-lg font-black leading-7">{article.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-7 text-muted-foreground">{article.excerpt}</p>
              <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> {article.readTime}</span>
                <span className="inline-flex items-center gap-1 font-bold text-cyan-700 transition-transform group-hover:-translate-x-1 dark:text-cyan-300">اقرأ المقال <ChevronLeft className="h-4 w-4" /></span>
              </div>
            </button>
          );
        })}
      </section>
      <p className="text-center text-xs leading-6 text-muted-foreground">المقالات الحالية إرشادية وثابتة ضمن الموقع؛ لا يوجد حالياً نظام نشر مقالات من لوحة الإدارة.</p>
    </main>
  );
}
