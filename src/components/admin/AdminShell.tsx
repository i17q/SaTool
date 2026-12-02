import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";

export const box = "rounded-2xl border border-border bg-card p-4";
export const inp = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary";
export const btn = "rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50";
export const btn2 = "rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary/40 disabled:opacity-50";
export const danger = "rounded-lg border border-red-500/50 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10";

// Common frame for admin pages: role guard, title, back link and a status line.
export default function AdminShell({ title, subtitle, msg, actions, children }: { title: string; subtitle?: string; msg?: string; actions?: ReactNode; children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  useEffect(() => { if (!isLoading && (!user || user.role !== "admin")) setLocation("/"); }, [user, isLoading, setLocation]);
  if (isLoading || !user || user.role !== "admin") return null;
  return (
    <div dir="rtl" className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-bold">{title}</h1>{subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}</div>
        <div className="flex items-center gap-2">{actions}<Link href="/admin" className={btn2}>لوحة التحكم</Link></div>
      </header>
      {msg && <div role="status" className="rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm">{msg}</div>}
      {children}
    </div>
  );
}
