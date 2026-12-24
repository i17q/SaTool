import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";

export default function AdminCategories() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  useEffect(() => {
    if (!isLoading && (!user || !["admin", "supervisor"].includes(user.role))) setLocation("/");
  }, [user, isLoading, setLocation]);
  if (isLoading || !user || !["admin", "supervisor"].includes(user.role)) return null;

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/admin" className="text-sm text-muted-foreground hover:text-foreground">← العودة للوحة</Link>
        <h1 className="text-2xl font-bold">إدارة الأقسام</h1>
      </div>
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5">
        <h2 className="font-semibold">إدارة الأقسام المشتركة غير مفعّلة حالياً</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">النسخة السابقة كانت تحفظ الأقسام في localStorage على جهاز المسؤول فقط؛ لذلك لم تكن تغييراتها تظهر لبقية المستخدمين. أوقفنا واجهة التعديل حتى يتم ربطها بواجهة API وتخزين مشترك، لتجنب عرض إدارة غير حقيقية أو فقدان التغييرات عند تبديل الجهاز.</p>
      </div>
    </div>
  );
}
