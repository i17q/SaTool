// Shared labels for the Security Lab pages. Keys match api/security/scanners.js.
export const VERDICT: Record<string, [string, string]> = {
  passed: ["ناجح", "bg-emerald-500/15 text-emerald-400"],
  warning: ["تحذير", "bg-amber-500/15 text-amber-400"],
  review_required: ["مراجعة مطلوبة", "bg-orange-500/15 text-orange-400"],
  blocked: ["محظور", "bg-rose-500/15 text-rose-400"],
};
export const ENGINE_LABEL: Record<string, string> = {
  file: "فحص الملفات",
  code: "فحص الأكواد",
  vulnerability: "فحص الثغرات",
  dependency: "فحص المكتبات",
  configuration: "فحص الإعدادات",
};
export const ENGINE_STATUS: Record<string, [string, string]> = {
  passed: ["ناجح", "text-emerald-400"],
  warning: ["تحذير", "text-amber-400"],
  failed: ["فشل", "text-rose-400"],
  error: ["خطأ في المحرك", "text-rose-400"],
  not_applicable: ["غير منطبق", "text-muted-foreground"],
};
export const SEVERITY: Record<string, [string, string]> = {
  critical: ["حرجة", "bg-rose-600/20 text-rose-300"],
  high: ["عالية", "bg-orange-500/20 text-orange-300"],
  medium: ["متوسطة", "bg-amber-500/20 text-amber-300"],
  low: ["منخفضة", "bg-sky-500/20 text-sky-300"],
  informational: ["معلومة", "bg-slate-500/20 text-slate-300"],
};
export const STAGES = ["الاستلام", "فحص الملفات", "فحص الأكواد", "فحص الثغرات", "فحص المكتبات والإعدادات", "تحليل الذكاء الاصطناعي"];
