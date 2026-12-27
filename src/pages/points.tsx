import { useAuth } from "@/lib/auth";
import PointsSystem from "@/components/PointsSystem";
import { Coins, Sparkles } from "lucide-react";

export default function PointsPage() {
  const { user } = useAuth();

  return (
    <main dir="rtl" className="container mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-card to-card p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
            <Coins className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SaTool · نظام المكافآت</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">النقاط والإنجازات</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
              تابع رصيد نقاطك وحركات الإضافة والخصم المسجلة في حسابك. الرصيد المعتمد مصدره الخادم.
            </p>
          </div>
        </div>
      </header>
      {!user ? (
        <section className="rounded-2xl border border-border bg-card p-6 text-center">
          <p className="font-semibold">سجّل الدخول لعرض رصيدك وسجل النقاط.</p>
        </section>
      ) : (
        <PointsSystem />
      )}
    </main>
  );
}
