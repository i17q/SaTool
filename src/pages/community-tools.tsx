import PurchaseScanDialog from "@/components/tools/PurchaseScanDialog";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Coins, Lock, Plus, Search, Wrench } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { loadEconomy, type EconomyConfig } from "@/lib/economy";

interface Tool { id: number | string; name: string; description?: string; language?: string; price?: number; userId: number; username?: string; uses?: number; createdAt?: string; isPublic?: boolean; securityVerdict?: string; locked?: boolean; featured?: boolean; fileName?: string }
type Sort = "new" | "popular" | "cheap";

export default function CommunityToolsPage() {
  const { user, refreshUser } = useAuth() as any;
  const [, nav] = useLocation();
  const [tools, setTools] = useState<Tool[] | null>(null);
  const [owned, setOwned] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const [price, setPrice] = useState<"all" | "free" | "paid">("all");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [eco, setEco] = useState<EconomyConfig | null>(null);
  const [pub, setPub] = useState<{ allowed: boolean; nextAt: string | null } | null>(null);

  const load = () => {
    api<{ items: Tool[] }>("GET", "/api/shared/satool_user_tools").then((r) => setTools(r.items.filter((t) => t.isPublic !== false))).catch((e) => { setMsg(errorMessage(e)); setTools([]); });
    api<{ purchases: { tool_id: string }[] }>("GET", "/api/tools/purchases").then((r) => setOwned(new Set(r.purchases.map((p) => p.tool_id)))).catch(() => {});
    api<{ allowed: boolean; nextAt: string | null }>("GET", "/api/economy/publish-status").then(setPub).catch(() => {});
  };
  useEffect(() => { load(); loadEconomy().then(setEco).catch(() => {}); }, []);

  const list = useMemo(() => {
    let l = (tools ?? []).filter((t) => (t.name + " " + (t.description || "")).toLowerCase().includes(q.trim().toLowerCase()));
    if (price === "free") l = l.filter((t) => !t.price); else if (price === "paid") l = l.filter((t) => (t.price || 0) > 0);
    return [...l].sort((a, b) => (Number(!!b.featured) - Number(!!a.featured)) || (sort === "popular" ? (b.uses || 0) - (a.uses || 0) : sort === "cheap" ? (a.price || 0) - (b.price || 0) : String(b.createdAt || "").localeCompare(String(a.createdAt || ""))));
  }, [tools, q, sort, price]);

  const open = (t: Tool) => nav(`/tool/community_${t.id}`);
  // Buying or adding opens the scan dialog; the server charges only after a passed or warning scan.
  const [gate, setGate] = useState<Tool | null>(null);
  const afterGate = (t: Tool, r: { points?: number }) => {
    setGate(null); refreshUser?.(); load();
    setMsg(Number(t.price) > 0 ? `تم شراء "${t.name}". يمكنك فتحها الآن.` : `أُضيفت "${t.name}" إلى مكتبتك.`);
  };

  return (
    <div dir="rtl" className="mx-auto max-w-5xl space-y-5 p-4 md:p-6">
      {gate && <PurchaseScanDialog toolId={String(gate.id)} toolName={gate.name} price={Number(gate.price) || 0} onClose={() => setGate(null)} onDone={(r) => afterGate(gate, r)} />}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">أدوات المجتمع</h1>
          <p className="text-sm text-muted-foreground">أدوات نشرها أعضاء المنصة. المجانية تفتحها مباشرة، والمدفوعة تشتريها بالنقاط.</p>
        </div>
        <Link href="/publish" className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-primary px-4 text-sm text-primary-foreground"><Plus className="h-4 w-4" />انشر أداتك</Link>
      </header>

      <div className="rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">
        <p>النشر: المشتركون في خطة احترافي فما فوق ينشرون بلا حد. الخطة المجانية والأساسية تنشر أداة واحدة كل 3 أيام{pub && !pub.allowed && pub.nextAt ? `، ويمكنك النشر مجدداً ${new Date(pub.nextAt).toLocaleString("ar")}` : pub?.allowed ? "، ويمكنك النشر الآن" : ""}.</p>
        <p className="mt-1">عند بيع أداة: {eco?.authorPercent ?? 90}% لصاحبها و5% للإدارة و5% للخزينة. شحن النقاط نفسه غير خاضع لأي ضريبة.</p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <div className="relative col-span-2 min-w-0 sm:min-w-[12rem] sm:flex-1">
          <Search className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن أداة" className="w-full rounded-lg border border-border bg-background py-2 pr-9 pl-3 text-sm" />
        </div>
        <select value={price} onChange={(e) => setPrice(e.target.value as any)} className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm sm:w-auto"><option value="all">الكل</option><option value="free">مجانية</option><option value="paid">مدفوعة</option></select>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm sm:w-auto"><option value="new">الأحدث</option><option value="popular">الأكثر استخداماً</option><option value="cheap">الأقل سعراً</option></select>
      </div>

      {msg && <p className="rounded-lg bg-muted p-2 text-sm">{msg}</p>}
      {tools === null && <p className="py-10 text-center text-muted-foreground">جارٍ التحميل</p>}
      {tools && list.length === 0 && <p className="py-10 text-center text-muted-foreground">{tools.length ? "لا توجد أدوات مطابقة." : "لم تُنشر أي أداة بعد. كن أول من ينشر."}</p>}

      <div className="grid gap-3 md:grid-cols-2">
        {list.map((t) => {
          const mine = t.userId === user?.id;
          const paid = (t.price || 0) > 0;
          const can = mine || owned.has(String(t.id));
          return (
            <div key={String(t.id)} className="flex flex-col rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="flex items-center gap-2 font-semibold"><Wrench className="h-4 w-4 text-primary" />{t.name}{t.featured && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-400">مميزة</span>}{t.securityVerdict === "warning" && <span title="نُشرت الأداة مع تحذيرات من الفحص الأمني" className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-400">تحذير أمني</span>}</h3>
                <span className={`flex items-center gap-1 rounded px-2 py-0.5 text-xs ${paid ? "bg-amber-500/15 text-amber-400" : "bg-emerald-500/15 text-emerald-400"}`}>{paid ? <><Coins className="h-3 w-3" />{t.price} نقطة</> : "مجانية"}</span>
              </div>
              <p className="mt-1 line-clamp-3 flex-1 text-sm text-muted-foreground">{t.description || "بدون وصف"}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>{mine ? "أداتك" : `بواسطة ${t.username || "عضو"}`}{t.language ? ` · ${t.language}` : ""}</span>
                <span>{t.uses || 0} استخدام</span>
              </div>
              <div className="mt-3 flex gap-2">
                {can ? <button onClick={() => open(t)} className="rounded-lg bg-primary px-4 py-1.5 text-sm text-primary-foreground">افتح الأداة</button>
                  : <button onClick={() => setGate(t)} className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 text-sm text-black"><Lock className="h-3.5 w-3.5" />{paid ? `اشترِ بـ ${t.price} نقطة` : "أضِف بعد الفحص"}</button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
