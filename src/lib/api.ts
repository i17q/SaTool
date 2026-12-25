// Thin client for the SaTool API (api/ directory). Base URL comes from VITE_API_URL.
// Falls back to the production API when the build-time variable is missing, so a lost env var can't break login.
const DEFAULT_API = typeof window !== "undefined" && window.location.hostname === "satool.onrender.com" ? "https://satool-api.onrender.com" : "";
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) || DEFAULT_API).replace(/\/$/, "");
export const API_BASE = BASE;
import { logActivity, type ActivityKind } from "./activity";
const TOKEN_KEY = "satool_token";

export const getToken = (): string | null => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
};

export class ApiError extends Error {
  constructor(public status: number, public code: string, public data?: any) { super(code); }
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
    if (res.status === 503 && data?.error === "maintenance" && typeof window !== "undefined") window.dispatchEvent(new Event("satool-maintenance"));
    if (res.status === 401 && token && !path.startsWith("/api/auth/login")) onUnauthorized?.();
    throw new ApiError(res.status, data?.error || "request_failed", data);
  }
  if (method === "POST") trackActivity(path);
  return data as T;
}

// Successful server actions that count as something the user did.
const TRACKED: Record<string, [ActivityKind, string]> = {
  "/api/claims/daily": ["daily", "استلمت المكافأة اليومية"],
  "/api/claims/quiz": ["quiz", "شاركت في الاختبار اليومي"],
  "/api/games/roulette": ["game", "لعبت الروليت"],
  "/api/games/guess/start": ["game", "بدأت لعبة تخمين الرقم"],
  "/api/recharge/redeem": ["points", "استخدمت كود شحن"],
  "/api/ai/ask": ["ai", "سألت المساعد الذكي"],
  "/api/points/transfer": ["points", "حوّلت نقاطاً إلى مستخدم"],
  "/api/gifts": ["gift", "أرسلت هدية"],
};
function trackActivity(path: string) {
  const hit = TRACKED[path];
  if (hit) logActivity(null, hit[0], hit[1]);
}

// "wait N seconds" suffix for errors that carry retryAfter
export const waitSuffix = (e: unknown): string => {
  const n = e instanceof ApiError ? Number((e.data as any)?.retryAfter) : 0;
  if (!n || n < 1) return "";
  if (n < 120) return ` (بعد ${n} ثانية)`;
  const m = Math.ceil(n / 60);
  return ` (بعد ${m} ${m <= 10 ? "دقائق" : "دقيقة"} تقريباً)`;
};

// Arabic messages for server error codes.
export const errorMessage = (e: unknown): string => {
  const code = e instanceof ApiError ? e.code : "";
  const map: Record<string, string> = {
    invalid_credentials: "اسم المستخدم أو كلمة المرور غير صحيحة",
    plan_required: "هذه الميزة غير متاحة في باقتك الحالية. رقِّ اشتراكك لفتحها.",
    limit_reached: "وصلت إلى الحد المسموح لهذه الميزة في باقتك. يتجدد الحد حسب فترته.",
    too_many_attempts: "محاولات كثيرة، حاول بعد 15 دقيقة",
    invalid_username: "اسم المستخدم يجب أن يكون 3-32 حرفاً (حروف وأرقام و _ . - فقط)",
    reserved_username: "اسم المستخدم محجوز",
    weak_password: "كلمة المرور يجب أن تكون 8 أحرف على الأقل",
    invalid_email: "البريد الإلكتروني غير صالح",
    already_exists: "اسم المستخدم أو البريد مستخدم بالفعل",
    rate_limited: "محاولات كثيرة، حاول لاحقاً",
    invalid_name: "الاسم مطلوب",
    email_required: "البريد الإلكتروني مطلوب",
    disposable_email: "لا نقبل البريد المؤقت، استخدم بريداً حقيقياً",
    email_not_verified: "أكّد بريدك الإلكتروني أولاً",
    email_verification_unavailable: "لا يمكن تغيير البريد حالياً لأن خدمة التحقق من البريد غير متاحة.",
    email_taken: "هذا البريد مستخدم في حساب آخر",
    invalid_token: "الرابط غير صالح أو منتهي، اطلب رابطاً جديداً",
    mail_unavailable: "خدمة البريد غير مفعلة حالياً، افتح تذكرة دعم",
    code_required: "أدخل رمز المصادقة الثنائية من تطبيق المصادقة",
    invalid_code: "الرمز غير صحيح أو منتهٍ",
    banned: "هذا الحساب محظور. تواصل مع الإدارة",
    attachment_too_large: "حجم المرفق أكبر من الحد المسموح",
    links_not_allowed: "إرسال الروابط غير مسموح في الدردشة",
    unsupported_attachment: "نوع الملف غير مدعوم في المساعد الذكي",
    ai_provider_unavailable: "المساعد الذكي غير متصل بمزوّد يدعم تحليل الملفات حالياً",
    image_provider_unavailable: "تحليل الصور يحتاج مزوّداً يدعم الصور، وهو غير متاح حالياً",

    attachment_type_blocked: "هذا النوع من الملفات غير مسموح",
    invalid_attachment: "المرفق غير صالح",
    maintenance: "الموقع تحت الصيانة حالياً",
    no_sections: "اختر قسماً واحداً على الأقل",
    end_before_start: "وقت النهاية يجب أن يكون بعد البداية",
    invalid_time: "الوقت غير صالح",
    invalid_link: "الروابط يجب أن تبدأ بـ https://",
    feature_disabled: "هذا القسم متوقف مؤقتاً من الإدارة",
    registration_full: "اكتمل عدد الأعضاء المسموح حالياً",
    already_reported: "أبلغت عن هذه الرسالة من قبل",
    muted: "أنت مكتوم مؤقتاً في الدردشة",
    banned_word: "رسالتك تحتوي كلمة ممنوعة وسُجّل عليك تحذير",
    registration_closed: "التسجيل مغلق حالياً",
    roulette_disabled: "العجلة متوقفة مؤقتاً",
    already_enabled: "المصادقة الثنائية مفعلة بالفعل",
    locked: "أكمل المهمة السابقة أولاً",
    spec_not_available: "هذا التخصص لم يُطلق بعد، محتواه قيد التجهيز",
    plan_full: "خطتك ممتلئة: الحد الأقصى تخصصان إضافيان، أزل أحدهما أولاً",
    invalid_tool_file: "الملف غير صالح: الأنواع المسموحة py وtxt وzip وrar و7z، ويجب أن يطابق محتوى الملف امتداده",
    file_too_large: "حجم الملف يتجاوز 25 ميغابايت",
    file_quota: "تجاوزت مساحة ملفاتك (100 ميغابايت). احذف أدوات قديمة أولاً",
    spec_maintenance: "هذا التخصص تحت الصيانة حالياً",
    invalid_session: "انتهت جلسة الاختبار أو غير صالحة. افتح الاختبار من جديد",
    session_used: "أُرسلت إجابات هذه الجلسة من قبل. افتح الاختبار من جديد",
    session_expired: "انتهت مدة الاختبار. افتحه من جديد",
    too_fast: "أرسلت الإجابات بسرعة كبيرة. اقرأ الدرس جيداً ثم أرسل",
    cooldown: "لم تنته فترة الانتظار بعد الاختبار السابق",
    daily_limit: "وصلت للحد اليومي لمحاولات هذا الاختبار. حاول غداً بعد مراجعة الدروس",
    core_required: "بايثون تخصص أساسي ولا يمكن إزالته",
    part_taken: "هذا الجزء حلّه عضو آخر، اختر جزءاً آخر",
    already_contributed: "ساهمت في هذه المهمة بالفعل، المهمة الجماعية تحتاج أعضاء مختلفين",
    already_joined: "انضممت إلى فريق بالفعل ولا يمكن تغييره",
    network_error: "تعذر الاتصال بالخادم. قد يكون يستيقظ الآن، انتظر دقيقة وحاول مرة أخرى",
  };
  return map[code] || "حدث خطأ، يرجى المحاولة مرة أخرى";
};
