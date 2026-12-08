import { Link } from "wouter";
import {
  Activity, BarChart3, BookOpen, Coins, Database, FileText, Gauge, Hammer,
  KeyRound, Layers3, LifeBuoy, ShieldCheck, Ticket, Users, Wrench, Zap,
} from "lucide-react";
import AdminShell, { box } from "@/components/admin/AdminShell";

const groups = [
  {
    title: "تشغيل المنصة",
    description: "التحكم في حالة الموقع والميزات التي تظهر للأعضاء.",
    items: [
      { href: "/admin/maintenance", title: "إدارة الصيانة", detail: "تفعيل وضع الصيانة والتحكم في الرسائل والاستثناءات.", Icon: Wrench },
      { href: "/admin/weekly-event", title: "الفعالية الأسبوعية", detail: "إدارة الفعالية ومتابعة المشاركات.", Icon: Zap },
      { href: "/admin/upload-tool", title: "أدوات المجتمع", detail: "نشر الأدوات وإدارتها من مخزن الخادم المحمي.", Icon: Hammer },
      { href: "/admin/bot", title: "المساعد الذكي", detail: "إعدادات مساعد SaTool وسلوكه.", Icon: Activity },
    ],
  },
  {
    title: "الأعضاء والاقتصاد",
    description: "إدارة الحسابات والخطط والنقاط دون تعديل بيانات المتصفح.",
    items: [
      { href: "/admin/users", title: "المستخدمون", detail: "الحسابات والأدوار والحظر وإدارة العضوية.", Icon: Users },
      { href: "/admin/plans", title: "الخطط والأسعار", detail: "إدارة الخطط ومدد الاشتراك والأسعار.", Icon: Gauge },
      { href: "/admin/points", title: "النقاط", detail: "مراجعة أرصدة النقاط وسجل العمليات.", Icon: Coins },
      { href: "/admin/recharge-codes", title: "رموز الشحن", detail: "إنشاء رموز شحن النقاط وإدارتها.", Icon: Ticket },
    ],
  },
  {
    title: "الأمان والرقابة",
    description: "أدوات التحقق والمراجعة ومتابعة نشاط الإدارة.",
    items: [
      { href: "/admin/2fa", title: "المصادقة الثنائية", detail: "إعداد طبقة تحقق إضافية لحساب الإدارة.", Icon: KeyRound },
      { href: "/admin/audit", title: "سجل التدقيق", detail: "مراجعة الإجراءات الإدارية المسجلة.", Icon: ShieldCheck },
      { href: "/admin/reports", title: "البلاغات", detail: "مراجعة البلاغات والإجراءات المتعلقة بها.", Icon: LifeBuoy },
      { href: "/admin/submissions", title: "المشاركات", detail: "مراجعة العناصر والطلبات المرسلة من الأعضاء.", Icon: FileText },
    ],
  },
  {
    title: "البيانات والأداء",
    description: "متابعة مؤشرات المنصة ومحتوى التعلم والبيانات.",
    items: [
      { href: "/admin/stats", title: "الإحصائيات", detail: "مؤشرات الاستخدام والنشاط العام.", Icon: BarChart3 },
      { href: "/admin/learning", title: "أداء التعلّم", detail: "متابعة تقدم الدروس والاختبارات بشكل مجمّع.", Icon: BookOpen },
      { href: "/admin/database", title: "قاعدة البيانات", detail: "عرض الجداول المتاحة والتصدير المسموح.", Icon: Database },
      { href: "/admin/specializations", title: "المسارات التعليمية", detail: "إدارة التخصصات والمسارات المنشورة.", Icon: Layers3 },
    ],
  },
];

export default function AdminSettingsPage() {
  return (
    <AdminShell
      title="مركز إعدادات SaTool"
      subtitle="الوصول المباشر إلى إعدادات التشغيل والأعضاء والأمان والبيانات. كل بطاقة تفتح صفحة الإدارة الفعلية المرتبطة بالخادم."
    >
      <section className="rounded-2xl border border-cyan-400/20 bg-cyan-500/[.06] p-4 text-sm leading-7 text-muted-foreground">
        <div className="flex items-center gap-2 font-bold text-foreground">
          <ShieldCheck className="h-4 w-4 text-cyan-400" />
          إعدادات فعلية وليست محلية
        </div>
        تُدار الخيارات من صفحاتها المخصصة وتتصل بواجهات الخادم عند توفرها. لا تعرض هذه الصفحة مفاتيح سرية أو بيانات اعتماد.
      </section>

      {groups.map((group) => (
        <section key={group.title} className="space-y-3">
          <div>
            <h2 className="text-lg font-black">{group.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {group.items.map(({ href, title, detail, Icon }) => (
              <Link
                key={href}
                href={href}
                className={`${box} group flex min-h-32 items-start gap-3 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40 hover:shadow-lg`}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-500 transition group-hover:bg-cyan-400/15">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold text-foreground">{title}</span>
                  <span className="mt-1 block text-xs leading-6 text-muted-foreground">{detail}</span>
                  <span className="mt-3 inline-flex text-xs font-semibold text-primary">فتح الإعدادات ←</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </AdminShell>
  );
}
