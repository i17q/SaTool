import { Link } from "wouter";
import { ArrowLeft, FileText, ShieldCheck, Info, Scale } from "lucide-react";

const PAGES: Record<string, { title: string; body: string[] }> = {
  about: {
    title: "عن الموقع",
    body: [
      "SaTool منصة عربية للأدوات التقنية والتدريب: أدوات شبكات وأمان وتطوير، دورات ومسارات شهادات، وتحديات وألعاب تجمع منها نقاطاً.",
      "تستخدم النقاط لفتح أدوات وخطط داخل الموقع. النقاط لا تُحوَّل إلى مال ولا تُسترد.",
      "للتواصل والدعم: افتح تذكرة من صفحة الدعم.",
    ],
  },
  privacy: {
    title: "سياسة الخصوصية",
    body: [
      "نحفظ اسم المستخدم واسم العرض والبريد الإلكتروني (إن أدخلته) ورصيد نقاطك وبيانات استخدامك للموقع مثل التقدم في الدورات والتذاكر ورسائل الدردشة.",
      "نخزّن كلمات المرور باستخدام تجزئة آمنة، ولا نحفظها كنص صريح. ولا نطلب كلمة مرورك بأي طريقة أخرى.",
      "رسائل الدردشة العامة يراها كل المستخدمين. تذاكر الدعم يراها صاحبها وفريق الإدارة فقط.",
      "أسئلة المساعد الذكي تُرسل إلى خدمة Google Gemini لتوليد الرد، فلا تكتب فيها معلومات سرية.",
      "لا نبيع بياناتك. لطلب حذف حسابك افتح تذكرة دعم.",
    ],
  },
  terms: {
    title: "شروط الاستخدام",
    body: [
      "باستخدامك الموقع فأنت توافق على استخدام الأدوات لأغراض تعليمية ومشروعة فقط، وعلى أنك المسؤول عن أي استخدام لها.",
      "يُمنع فحص أو اختراق أنظمة لا تملكها أو لا تملك إذناً صريحاً باختبارها.",
      "يُمنع إنشاء حسابات متعددة لجمع النقاط أو استغلال ثغرات في النظام. نحتفظ بحق إيقاف الحسابات المخالفة وتصفير نقاطها.",
      "النقاط والخطط داخل الموقع فقط، وقد تتغير أسعارها أو مزاياها.",
    ],
  },
};

const PAGE_ICONS = {
  about: Info,
  privacy: ShieldCheck,
  terms: Scale,
};

export default function LegalPage({ kind }: { kind: "about" | "privacy" | "terms" }) {
  const page = PAGES[kind];
  const PageIcon = PAGE_ICONS[kind];

  return (
    <main className="container mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <header className="relative border-b border-border bg-gradient-to-br from-cyan-500/10 via-card to-card px-5 py-8 sm:px-9 sm:py-10">
          <div aria-hidden="true" className="pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="relative">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1.5 text-xs font-bold text-cyan-700 dark:text-cyan-300">
              <FileText className="h-3.5 w-3.5" />
              <span>SaTool · {kind === "about" ? "من نحن" : kind === "privacy" ? "الخصوصية" : "الاستخدام المسؤول"}</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
                <PageIcon className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">{page.title}</h1>
                <p className="mt-1 text-sm text-muted-foreground">المعلومات الرسمية الخاصة بمنصة SaTool</p>
              </div>
            </div>
          </div>
        </header>

        <div className="space-y-3 p-4 sm:p-8">
          {page.body.map((paragraph, index) => (
            <section key={index} className="flex gap-3 rounded-2xl border border-border/80 bg-background/70 p-4 transition-colors hover:border-cyan-500/30 sm:gap-4 sm:p-5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-cyan-500/10 text-xs font-black tabular-nums text-cyan-700 dark:text-cyan-300">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className="min-w-0 flex-1 text-sm leading-8 text-muted-foreground sm:text-base">{paragraph}</p>
            </section>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-5">
          <p className="text-xs leading-6 text-muted-foreground">SaTool · 🇦🇪 صنع في الإمارات</p>
          <Link href="/" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2">
            <ArrowLeft className="h-4 w-4" />
            العودة للرئيسية
          </Link>
        </div>
      </div>
    </main>
  );
}
