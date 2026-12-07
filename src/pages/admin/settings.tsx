import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Link, useLocation } from "wouter";

export default function AdminSettingsPage() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) setLocation("/");
  }, [user, isLoading, setLocation]);
  if (isLoading || !user || user.role !== "admin") return null;

  const links = [
    { href: "/admin/maintenance", title: "إدارة الصيانة", detail: "إعدادات الصيانة الفعلية التي يطبقها الخادم" },
    { href: "/admin/economy", title: "الخطط والأسعار", detail: "إعدادات الخطط والنقاط ووسيلة التواصل" },
    { href: "/admin/roulette", title: "إعدادات الروليت", detail: "تفعيل الروليت والجوائز" },
  ];
  return (
    <div className="mx-auto max-w-4xl p-6">
      <h1 className="mb-2 text-2xl font-bold">إعدادات الموقع</h1>
      <p className="mb-6 text-sm text-muted-foreground">مركز الوصول إلى الإعدادات التي يدعمها الخادم حالياً.</p>
      <div className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
        <strong>تنبيه:</strong> أزلنا عناصر إعدادات قديمة كانت تُحفظ في متصفح المسؤول فقط، ولا تغيّر إعدادات الموقع الفعلية. لن تظهر كأنها إعدادات عامة أو مطبقة على جميع المستخدمين.
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {links.map((item) => <Link key={item.href} href={item.href} className="rounded-xl border border-border bg-card p-5 transition hover:border-primary">
          <h2 className="font-semibold">{item.title}</h2><p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>
        </Link>)}
      </div>
    </div>
  );
}
