// Thin client for the SaTool API (api/ directory). Base URL comes from VITE_API_URL.
// Falls back to the production API when the build-time variable is missing, so a lost env var can't break login.
const DEFAULT_API = typeof window !== "undefined" && window.location.hostname === "satool.onrender.com" ? "https://satool-api.onrender.com" : "";
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) || DEFAULT_API).replace(/\/$/, "");
export const API_BASE = BASE;
const TOKEN_KEY = "satool_token";

export const getToken = (): string | null => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
};

export class ApiError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn; };

export async function api<T = any>(method: string, path: string, body?: unknown, opts: { keepalive?: boolean } = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      keepalive: opts.keepalive,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network_error");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith("/api/auth/login")) onUnauthorized?.();
    throw new ApiError(res.status, data?.error || "request_failed");
  }
  return data as T;
}

// Arabic messages for server error codes.
export const errorMessage = (e: unknown): string => {
  const code = e instanceof ApiError ? e.code : "";
  const map: Record<string, string> = {
    invalid_credentials: "اسم المستخدم أو كلمة المرور غير صحيحة",
    too_many_attempts: "محاولات كثيرة، حاول بعد 15 دقيقة",
    invalid_username: "اسم المستخدم يجب أن يكون 3-32 حرفاً (حروف وأرقام و _ . - فقط)",
    reserved_username: "اسم المستخدم محجوز",
    weak_password: "كلمة المرور يجب أن تكون 8 أحرف على الأقل",
    invalid_email: "البريد الإلكتروني غير صالح",
    already_exists: "اسم المستخدم أو البريد مستخدم بالفعل",
    rate_limited: "محاولات كثيرة، حاول لاحقاً",
    invalid_name: "الاسم مطلوب",
    invalid_token: "الرابط غير صالح أو منتهي، اطلب رابطاً جديداً",
    mail_unavailable: "خدمة البريد غير مفعلة حالياً، افتح تذكرة دعم",
    network_error: "تعذر الاتصال بالخادم. قد يكون يستيقظ الآن، انتظر دقيقة وحاول مرة أخرى",
  };
  return map[code] || "حدث خطأ، يرجى المحاولة مرة أخرى";
};
