// Practical sections appended to the cybersecurity specialty lessons.
// Defensive, offline examples only. Each sample is checked by test/cyber-practice.test.js.
export const PRACTICE_CHECKS = [];
const P = (key, lessonId, title, body, code, expect) => {
  PRACTICE_CHECKS.push({ key, code, expect });
  return { lessonId, section: { title, body, code, note: '' } };
};

const items = [
  P('eh-scope', 'eh-scope', 'تطبيق عملي: التحقق من اكتمال التفويض',
    ['قبل أي عمل ميداني، تحقق أن وثيقة التفويض تحتوي كل الحقول الإلزامية. الوثيقة الناقصة لا تُعد تفويضاً، حتى لو وقعها أحد.'],
    `required = ["owner", "scope", "window", "emergency_contact"]
doc = {"owner": "CTO", "scope": "10.10.0.0/24", "window": "2027-01-10 to 2027-01-12"}
missing = [f for f in required if not doc.get(f)]
print("ناقص:", missing if missing else "لا شيء")`,
    'ناقص: [\'emergency_contact\']'),
  P('eh-risk', 'eh-risk', 'تطبيق عملي: حساب درجة المخاطر',
    ['المخاطرة تساوي الاحتمال في الأثر. استخدم مقياساً من 1 إلى 5 لكل منهما، ثم رتب الخطر من الأعلى. هذا الحساب يشرح القرار ولا يحسمه وحده.'],
    `risks = [
    {"name": "تعطل بوابة الدفع", "likelihood": 2, "impact": 5},
    {"name": "صفحة قديمة بلا مالك", "likelihood": 4, "impact": 2},
]
for r in sorted(risks, key=lambda r: -(r["likelihood"] * r["impact"])):
    print(r["name"], r["likelihood"] * r["impact"])`,
    'تعطل بوابة الدفع 10\nصفحة قديمة بلا مالك 8'),
  P('eh-validation', 'eh-validation', 'تطبيق عملي: التحقق من إصلاح ثغرة',
    ['بعد الإصلاح تعيد الفحص نفسه على الهدف نفسه، وتقارن النتيجة بالنتيجة الأولى. الإصلاح الذي لم يُقَس لا يُعتمد.'],
    `before = {"F-1": True, "F-2": True, "F-3": False}
after = {"F-1": False, "F-2": True, "F-3": False}
fixed = [k for k in before if before[k] and not after.get(k, True)]
print("مُصلح:", fixed)
print("ما زال مفتوحاً:", [k for k in before if before[k] and after.get(k, True)])`,
    "مُصلح: ['F-1']\nما زال مفتوحاً: ['F-2']"),
  P('ns-trust', 'ns-trust', 'تطبيق عملي: مراجعة تدفقات بين المناطق',
    ['كل تدفق بين منطقتين يجب أن يكون مدرجاً في السياسة. التدفق غير المدرج يُعلَّم للمراجعة، لأنه غالباً قاعدة نسيت أو اتصال غير متوقع.'],
    `policy = {("web", "db"): {5432}, ("internal", "web"): {443}}
flows = [("web", "db", 5432), ("web", "internal", 22), ("internal", "web", 443)]
for src, dst, port in flows:
    if port not in policy.get((src, dst), set()):
        print("غير مدرج:", src, "->", dst, port)`,
    'غير مدرج: web -> internal 22'),
  P('ns-segmentation', 'ns-segmentation', 'تطبيق عملي: كشف تداخل الشبكات',
    ['إذا تداخلت شبكتان فيمكن أن تتصل إحداهما بالأخرى بطرق غير مقصودة. تحقق من التداخل قبل تعيين العناوين.'],
    `import ipaddress
zones = {"office": ipaddress.ip_network("10.0.0.0/16"), "lab": ipaddress.ip_network("10.0.5.0/24"), "guest": ipaddress.ip_network("192.168.1.0/24")}
names = list(zones)
for i, a in enumerate(names):
    for b in names[i + 1:]:
        if zones[a].overlaps(zones[b]):
            print("تداخل:", a, b)`,
    'تداخل: office lab'),
  P('ns-monitor', 'ns-monitor', 'تطبيق عملي: أهم المنافذ المرفوضة',
    ['تجميع الاتصالات المرفوضة حسب المنفذ يكشف الخدمات التي يحاول الآخرون الوصول إليها، ويساعد في ضبط القواعد.'],
    `from collections import Counter
denied = [("10.0.0.5", 22), ("10.0.0.9", 22), ("10.0.0.7", 3389), ("10.0.0.5", 22)]
top = Counter(port for _, port in denied).most_common(2)
print(top)`,
    '[(22, 3), (3389, 1)]'),
  P('ws-input', 'ws-input', 'تطبيق عملي: التحقق من شكل الطلب',
    ['قبل معالجة أي طلب تحقق من وجود الحقول وأنواعها وحدودها. الطلب الذي لا يطابق المخطط يُرفض برسالة عامة لا تكشف تفاصيل الداخل.'],
    `schema = {"name": str, "age": int}
def valid(body):
    return all(isinstance(body.get(k), t) for k, t in schema.items()) and 0 < body["age"] < 130
print(valid({"name": "sara", "age": 30}))
print(valid({"name": "sara", "age": "30"}))`,
    'True\nFalse'),
  P('ws-identity', 'ws-identity', 'تطبيق عملي: فحص خصائص ملف الجلسة',
    ['ملف الجلسة يجب أن يكون محمياً من القراءة بالسكربت وأن يُرسل عبر HTTPS فقط. افحص هذه الخصائص في الإعداد قبل النشر.'],
    `cookie = {"HttpOnly": True, "Secure": True, "SameSite": None}
issues = [k for k in ("HttpOnly", "Secure") if not cookie.get(k)]
if cookie.get("SameSite") is None: issues.append("SameSite")
print(issues)`,
    "['SameSite']"),
  P('ws-data', 'ws-data', 'تطبيق عملي: إخفاء البيانات الحساسة في السجلات',
    ['السجل لا يجب أن يحمل البيانات الكاملة. أخفِ كل ما عدا آخر أربعة أرقام، فيبقى السجل مفيداً للتتبع دون تسريب.'],
    `def mask_card(number):
    digits = number.replace(" ", "")
    return "*" * (len(digits) - 4) + digits[-4:]
print(mask_card("4111 1111 1111 1234"))`,
    '************1234'),
  P('bt-alerts', 'bt-alerts', 'تطبيق عملي: دمج التنبيهات المكررة',
    ['التنبيه نفسه يتكرر كثيراً خلال دقائق. اجمعه في حدث واحد بمفتاح ثابت، فيقرأه المحلل مرة واحدة مع عداد للتكرار.'],
    `alerts = [("brute-force", "10.0.0.5", 0), ("brute-force", "10.0.0.5", 30), ("port-scan", "10.0.0.9", 40)]
grouped = {}
for kind, src, t in alerts:
    grouped.setdefault((kind, src), []).append(t)
for (kind, src), times in grouped.items():
    print(kind, src, len(times))`,
    'brute-force 10.0.0.5 2\nport-scan 10.0.0.9 1'),
  P('bt-timeline', 'bt-timeline', 'تطبيق عملي: متوسط زمن الكشف',
    ['زمن الكشف هو الفرق بين بدء الهجوم واكتشافه. متوسطه عبر الحوادث يقيس تحسن المراقبة بمرور الوقت.'],
    `incidents = [{"start": 0, "detected": 12}, {"start": 0, "detected": 48}, {"start": 0, "detected": 6}]
mean = sum(i["detected"] - i["start"] for i in incidents) / len(incidents)
print(round(mean, 1))`,
    '22.0'),
  P('bt-response', 'bt-response', 'تطبيق عملي: متابعة خطوات دليل الاستجابة',
    ['دليل الاستجابة قائمة خطوات مرتبة. تتبع أي خطوة لم تُنجز، والخطوة المتأخرة عن موعدها تُرفع للمسؤول.'],
    `runbook = [("عزل الجهاز", True), ("جمع السجلات", True), ("إبلاغ الإدارة", False)]
pending = [step for step, done in runbook if not done]
print("متبقٍ:", pending)`,
    "متبقٍ: ['إبلاغ الإدارة']"),
];

export const PRACTICE_BY_LESSON = Object.fromEntries(items.map((i) => [i.lessonId, i.section]));
PRACTICE_CHECKS.push(...[]);
