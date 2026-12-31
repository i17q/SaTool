import { api } from "./api";

export const SUPPORT_WHATSAPP = "584262704288";

export interface EconomyConfig {
  plans: { id: string; days: number; points: number; usd: number }[];
  packs: { id: string; points: number; usd: number; discountPercent: number }[];
  authorPercent: number; whatsapp: string;
}
let cached: Promise<EconomyConfig> | null = null;
export const loadEconomy = () => (cached ??= api<EconomyConfig>("GET", "/api/economy/config").catch((e) => { cached = null; throw e; }));

// The server is the source of truth for the plan; this mirrors it into the keys the rest of the UI reads.
export async function syncPlan(userId: number) {
  try {
    const p = await api<{ plan: string; expiresAt: string | null }>("GET", "/api/plans/me");
    localStorage.setItem(`user_plan_${userId}`, p.plan);
    localStorage.setItem(`satool_user_plan_${userId}`, JSON.stringify({ planName: p.plan, isPro: p.plan === "pro" || p.plan === "elite", expiresAt: p.expiresAt }));
    window.dispatchEvent(new Event("satool-plan"));
    return p;
  } catch { return null; }
}

// USD payments are made by bank transfer (BankTransferPanel) and approved in /admin/payments. WhatsApp is for support only, never a payment method.
export const whatsappLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
