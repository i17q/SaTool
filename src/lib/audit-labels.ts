// what a change is called for a person reading the log
const LABELS: [RegExp, string][] = [
  [/^\/api\/admin\/users\/\d+\/plan/, "منح خطة لمستخدم"], [/^\/api\/admin\/users\/\d+\/points/, "تعديل نقاط مستخدم"],
  [/^\/api\/admin\/users\/\d+$/, "تعديل أو حذف مستخدم"], [/^\/api\/admin\/maintenance\/extend/, "تمديد الصيانة"], [/^\/api\/admin\/maintenance/, "تعديل إعدادات الصيانة"],
  [/^\/api\/admin\/chat\/reports/, "معالجة بلاغ دردشة"], [/^\/api\/admin\/chat\/mute/, "كتم أو رفع كتم"], [/^\/api\/admin\/chat\/filter/, "تعديل فلتر الكلمات"],
  [/^\/api\/admin\/chat\/warnings/, "تصفير التحذيرات"], [/^\/api\/admin\/roulette/, "تعديل الروليت"], [/^\/api\/admin\/economy/, "تعديل أسعار الخطط"],
  [/^\/api\/admin\/config\//, "تعديل إعدادات الموقع"], [/^\/api\/admin\/codes/, "أكواد الشحن"], [/^\/api\/admin\/treasury/, "الخزينة"],
  [/^\/api\/admin\/learn/, "إدارة التعلم والشهادات"], [/^\/api\/admin\/events/, "مراجعة مشاركات الفعالية"],
];
export const label = (p: string) => LABELS.find(([re]) => re.test(p))?.[1] || p;
export const VERB: Record<string, string> = { POST: "إضافة/تنفيذ", PUT: "تعديل", PATCH: "تعديل", DELETE: "حذف" };

