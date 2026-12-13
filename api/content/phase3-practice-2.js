// Second batch of practical sections for cybersecurity lessons (forensics, incident response, cryptography,
// cyber basics and deepened security lessons). Defensive, offline, verified by test/cyber-practice.test.js.
import { PRACTICE_BY_LESSON } from './phase3-practice.js';

export const PRACTICE2_CHECKS = [];
const P = (key, lessonId, title, body, code, expect) => {
  PRACTICE2_CHECKS.push({ key, code, expect });
  return { lessonId, section: { title, body, code, note: '' } };
};

const items = [
  P('df-evidence', 'df-evidence', 'تطبيق عملي: فحص سلسلة الحيازة',
    ['كل انتقال للدليل بين شخصين يحتاج مستلماً ووقتاً. أي انتقال بلا مستلم يُعد فجوة في السلسلة.'],
    `custody = [
    {"from": "الشرطة الرقمية", "to": "المحلل أ", "time": "09:00"},
    {"from": "المحلل أ", "to": "", "time": "11:30"},
]
gaps = [i for i, c in enumerate(custody) if not c["to"]]
print("فجوات:", gaps)`,
    'فجوات: [1]'),
  P('df-timeline', 'df-timeline', 'تطبيق عملي: توحيد التوقيت إلى UTC',
    ['تأتي السجلات من أنظمة بمناطق زمنية مختلفة. حوّل كل التوقيتات إلى UTC قبل الترتيب، وإلا يتقلب التسلسل.'],
    `from datetime import datetime, timedelta, timezone
dubai = timezone(timedelta(hours=4))
e1 = datetime(2026, 12, 1, 14, 0, tzinfo=dubai)
e2 = datetime(2026, 12, 1, 9, 30, tzinfo=timezone.utc)
for e in sorted([e1, e2]):
    print(e.astimezone(timezone.utc).strftime("%H:%M"))`,
    '09:30\n10:00'),
  P('df-report', 'df-report', 'تطبيق عملي: قائمة فحص التقرير الجنائي',
    ['قبل إرسال التقرير تحقق من وجود الأقسام الإلزامية. التقرير الناقص يضعف النتائج حتى لو كانت الأدلة قوية.'],
    `required = ["الملخص", "سلسلة الحيازة", "البصمات", "الاستنتاجات"]
report = {"الملخص": "نص", "البصمات": "نص"}
print("ناقص:", [s for s in required if s not in report])`,
    "ناقص: ['سلسلة الحيازة', 'الاستنتاجات']"),
  P('forensics-validation', 'forensics-validation', 'تطبيق عملي: مقارنة أداتين مستقلتين',
    ['التحقق من النتيجة يكون بأداة ثانية مستقلة. الاختلاف بين الأداتين يعني أن أحدهما يحتاج مراجعة قبل الاعتماد.'],
    `tool_a = {"file_type": "pdf", "size": 2048, "created": "2026-12-01"}
tool_b = {"file_type": "pdf", "size": 2050, "created": "2026-12-01"}
diff = [k for k in tool_a if tool_a[k] != tool_b.get(k)]
print("اختلاف في:", diff)`,
    "اختلاف في: ['size']"),
  P('forensics-reporting', 'forensics-reporting', 'تطبيق عملي: فصل المشاهدة عن الاستنتاج',
    ['كل بند في التقرير يُوسم: مشاهدة أو استنتاج. الاستنتاج الذي لا يستند إلى مشاهدة مذكورة يحتاج تبريراً قبل النشر.'],
    `items = [
    {"text": "الملف أُنشئ 09:58", "kind": "observed", "source": "سجل النظام"},
    {"text": "المستخدم هو المسؤول", "kind": "inferred", "source": ""},
]
for it in items:
    if it["kind"] == "inferred" and not it["source"]:
        print("يحتاج تبريراً:", it["text"])`,
    'يحتاج تبريراً: المستخدم هو المسؤول'),
  P('ir-triage', 'ir-triage', 'تطبيق عملي: ترتيب الحوادث حسب الأثر',
    ['الحادثة تُرتب بعدد الأنظمة المتأثرة ووجود بيانات حساسة. هذا يحدد من يعالج أولاً عند ضيق الوقت.'],
    `incidents = [
    {"id": "I-1", "systems": 2, "sensitive": False},
    {"id": "I-2", "systems": 1, "sensitive": True},
]
score = lambda i: i["systems"] * 2 + (5 if i["sensitive"] else 0)
for i in sorted(incidents, key=score, reverse=True):
    print(i["id"], score(i))`,
    'I-2 7\nI-1 4'),
  P('ir-containment', 'ir-containment', 'تطبيق عملي: فحص إجراءات الاحتواء',
    ['كل إجراء احتواء يجب أن يكون له مالك وخيار رجوع. الإجراء الذي لا يمكن التراجع عنه يحتاج موافقة إضافية.'],
    `actions = [
    {"name": "عزل الجهاز", "owner": "الشبكة", "reversible": True},
    {"name": "حذف الحساب", "owner": "", "reversible": False},
]
for a in actions:
    if not a["owner"] or not a["reversible"]:
        print(a["name"], "يحتاج مراجعة")`,
    'حذف الحساب يحتاج مراجعة'),
  P('ir-postmortem', 'ir-postmortem', 'تطبيق عملي: البحث عن فجوات زمنية في الحادثة',
    ['فجوة طويلة بين حدثين في الجدول الزمني تعني أن شيئاً لم يُوثق أو لم يُلاحظ. ابحث عنها قبل كتابة الاستنتاج.'],
    `events = [0, 5, 7, 95, 100]
gaps = [(events[i], events[i + 1]) for i in range(len(events) - 1) if events[i + 1] - events[i] > 30]
print(gaps)`,
    '[(7, 95)]'),
  P('ir-comms', 'ir-comms', 'تطبيق عملي: التحقق من قالب الإشعار',
    ['قالب الإشعار للعملاء يجب أن تُملأ فيه كل الحقول قبل الإرسال. الحقل الفارغ يعرض رسالة ناقصة تضر بالثقة.'],
    `template = "تأثر {system} منذ {start}، ونعمل على {action}."
values = {"system": "البوابة", "start": "10:00", "action": ""}
empty = [k for k, v in values.items() if not v]
print("حقول فارغة:", empty)`,
    "حقول فارغة: ['action']"),
  P('ir-recovery', 'ir-recovery', 'تطبيق عملي: التحقق من الملفات المستعادة',
    ['بعد الاستعادة تطابق بصمة كل ملف مع البصمة المسجلة قبل الحادثة. الملف المختلف لا يُعاد للخدمة دون مراجعة.'],
    `import hashlib
original = {"a.txt": hashlib.sha256(b"one").hexdigest(), "b.txt": hashlib.sha256(b"two").hexdigest()}
restored = {"a.txt": hashlib.sha256(b"one").hexdigest(), "b.txt": hashlib.sha256(b"two!").hexdigest()}
bad = [f for f in original if original[f] != restored.get(f)]
print("يحتاج مراجعة:", bad)`,
    "يحتاج مراجعة: ['b.txt']"),
  P('cyber-risk-access', 'cyber-risk-access', 'تطبيق عملي: مقارنة الصلاحيات بالدور',
    ['كل موظف يجب أن يملك صلاحيات دوره فقط. الصلاحية الزائدة تُكتشف بمقارنة الممنوح بقائمة الدور.'],
    `role_permissions = {"محاسب": {"read_invoices", "write_invoices"}}
granted = {"read_invoices", "write_invoices", "delete_users"}
extra = granted - role_permissions["محاسب"]
print("صلاحيات زائدة:", sorted(extra))`,
    "صلاحيات زائدة: ['delete_users']"),
  P('cyber-readiness', 'cyber-readiness', 'تطبيق عملي: فحص حداثة النسخ الاحتياطي',
    ['النسخة الاحتياطية الأقدم من 24 ساعة تعني أن الخسارة المحتملة كبيرة. قِس العمر وقارنه بالحد المسموح.'],
    `backups = {"db": 3, "files": 30}
limit_hours = 24
late = [name for name, hours in backups.items() if hours > limit_hours]
print("متأخرة:", late)`,
    "متأخرة: ['files']"),
  P('eh-test-plan', 'eh-test-plan', 'تطبيق عملي: استبعاد الاختبارات خارج النطاق',
    ['قبل تنفيذ خطة الاختبار، تُستبعد أي مهمة تستهدف أصلاً خارج التفويض، مهما بدت مفيدة.'],
    `scope = {"portal.example.test", "api.example.test"}
plan = [("portal.example.test", "فحص الترويسات"), ("cdn.example.test", "فحص التخزين")]
out = [t for t, _ in plan if t not in scope]
print("خارج النطاق:", out)`,
    "خارج النطاق: ['cdn.example.test']"),
  P('eh-report-quality', 'eh-report-quality', 'تطبيق عملي: اكتمال وصف النتيجة',
    ['كل نتيجة تحتاج أثراً ومعالجة ومالكاً. النتيجة الناقصة تبقى مفتوحة لأن أحداً لا يعرف ماذا يفعل.'],
    `finding = {"title": "ترويسات مفقودة", "impact": "خطر اعتراض", "fix": "", "owner": "الويب"}
missing = [k for k in ("impact", "fix", "owner") if not finding[k]]
print("ينقص:", missing)`,
    "ينقص: ['fix']"),
  P('ns-network-segmentation', 'ns-network-segmentation', 'تطبيق عملي: حجم الشبكات المعزولة',
    ['حجم الشبكة يحدد عدد العناوين التي يجب إدارتها وحمايتها. الشبكة الكبيرة جداً غالباً تحتاج تقسيماً أدق.'],
    `import ipaddress
for cidr in ["10.0.0.0/24", "10.0.0.0/16"]:
    print(cidr, ipaddress.ip_network(cidr).num_addresses)`,
    '10.0.0.0/24 256\n10.0.0.0/16 65536'),
  P('ns-monitoring', 'ns-monitoring', 'تطبيق عملي: معدل الأحداث في الدقيقة',
    ['معدل الأحداث المرتفع فجأة يستحق النظر. احسب المعدل لكل دقيقة وقارنه بالمعتاد.'],
    `events = 180
minutes = 3
rate = events / minutes
baseline = 40
print(rate, "مرتفع" if rate > 2 * baseline else "طبيعي")`,
    '60.0 طبيعي'),
  P('ws-secure-design', 'ws-secure-design', 'تطبيق عملي: قائمة مراجعة التصميم الآمن',
    ['قبل إطلاق ميزة جديدة تُراجع ضوابطها الأساسية: التحقق، والصلاحيات، والتسجيل. أي ضابط ناقص يُعلَن قبل الإطلاق.'],
    `controls = {"validation": True, "authorization": True, "logging": False}
print("ناقص:", [c for c, ok in controls.items() if not ok])`,
    "ناقص: ['logging']"),
  P('ws-security-testing', 'ws-security-testing', 'تطبيق عملي: نسبة الحالات الفاشلة',
    ['نتائج الاختبار الأمني تُلخص بنسبة الحالات التي فشلت. النسبة تُقارن بين الإصدارات لتعرف هل تتحسن الجودة.'],
    `results = [True, True, False, True, False]
failed = results.count(False)
print(round(failed / len(results) * 100), "%")`,
    '40 %'),
  P('soc-log-analysis', 'soc-log-analysis', 'تطبيق عملي: توزيع الأحداث حسب الساعة',
    ['توزيع الأحداث على ساعات اليوم يكشف النشاط غير المعتاد، مثل تسجيلات دخول كثيفة في وقت لا يعمل فيه أحد.'],
    `from collections import Counter
hours = [9, 9, 10, 3, 3, 3, 9]
top = Counter(hours).most_common(2)
print(top)`,
    '[(9, 3), (3, 3)]'),
  P('soc-detection-quality', 'soc-detection-quality', 'تطبيق عملي: معدل الإنذار الكاذب',
    ['نسبة الإنذارات الكاذبة من إجمالي الإنذارات تبين هل القاعدة مفيدة. ارتفاعها يعني أن الفريق سيتجاهلها.'],
    `alerts = 50
false_positive = 35
print(round(false_positive / alerts * 100), "%")`,
    '70 %'),
  P('rt-exercise-design', 'rt-exercise-design', 'تطبيق عملي: كل مرحلة لها توقع رصد',
    ['كل مرحلة في تمرين المحاكاة يجب أن يقابلها توقع رصد محدد. المرحلة بلا توقع لا تُقاس.'],
    `phases = [{"name": "تصيّد", "expected_alert": "بلاغ المستخدم"}, {"name": "حركة جانبية", "expected_alert": ""}]
no_expectation = [p["name"] for p in phases if not p["expected_alert"]]
print(no_expectation)`,
    "['حركة جانبية']"),
  P('rt-lessons', 'rt-lessons', 'تطبيق عملي: تحويل الدروس إلى إجراءات',
    ['الدرس المستفاد يصبح قيمة عندما يكون له مالك وموعد. احسب الدروس التي تفتقد أحدهما.'],
    `lessons = [{"text": "ضعف كشف الحركة الجانبية", "owner": "الدفاع", "due": "2027-01-15"}, {"text": "بطء البلاغ", "owner": "", "due": ""}]
open_items = [l["text"] for l in lessons if not (l["owner"] and l["due"])]
print(open_items)`,
    "['بطء البلاغ']"),
  P('ma-report-reading', 'ma-report-reading', 'تطبيق عملي: مؤشرات بلا مصدر',
    ['كل مؤشر في التقرير يحمل مصدره. المؤشر بلا مصدر لا يُضاف لقائمة المراقبة قبل التحقق منه.'],
    `indicators = [{"value": "203.0.113.45", "source": "تقرير المورد"}, {"value": "updates.example.test", "source": ""}]
unsourced = [i["value"] for i in indicators if not i["source"]]
print(unsourced)`,
    "['updates.example.test']"),
  P('ma-detection', 'ma-detection', 'تطبيق عملي: مستوى الإنذار حسب عدد المؤشرات',
    ['إنذار واحد لا يكفي للتصعيد، لكن مؤشرين مستقلين يرفعان المستوى. هذا يقلل الإطلاق على حدث معزول.'],
    `def level(n):
    return "تصعيد" if n >= 2 else "مراقبة"
print(level(1), level(3))`,
    'مراقبة تصعيد'),
  P('cs-iam-posture', 'cs-iam-posture', 'تطبيق عملي: حسابات المدراء بلا مصادقة متعددة',
    ['حسابات المدراء هي الأخطر عند اختراقها. أي حساب إداري بلا مصادقة متعددة يُعلن فوراً.'],
    `admins = [{"user": "root-ops", "mfa": True}, {"user": "legacy-admin", "mfa": False}]
print([a["user"] for a in admins if not a["mfa"]])`,
    "['legacy-admin']"),
  P('cs-logging-response', 'cs-logging-response', 'تطبيق عملي: مدة الاحتفاظ بالسجلات',
    ['السجلات تُحفظ مدة كافية لتغطية اكتشاف الحادثة. إذا كانت أقصر من السياسة فالتحقيق القادم سيفتقد الأدلة.'],
    `policy_days = 365
retention = {"auth": 400, "network": 90}
short = [k for k, d in retention.items() if d < policy_days]
print(short)`,
    "['network']"),
  P('cr-hash', 'cr-hash', 'تطبيق عملي: أثر الملح على البصمة',
    ['بدون ملح تعطي كلمة المرور نفسها بصمة واحدة في كل الحسابات، فيكشف تطابق البصمات كلمات مرور شائعة. مع الملح تختلف البصمات.'],
    `import hashlib, os
pw = b"Correct-Horse-9"
print(hashlib.sha256(pw).hexdigest() == hashlib.sha256(pw).hexdigest())
s1, s2 = os.urandom(16), os.urandom(16)
print(hashlib.sha256(s1 + pw).hexdigest() == hashlib.sha256(s2 + pw).hexdigest())`,
    'True\nFalse'),
  P('cr-symmetric', 'cr-symmetric', 'تطبيق عملي: أثر طول المفتاح على حجم البحث',
    ['كل بت إضافي في المفتاح يضاعف عدد المفاتيح الممكنة. لهذا يُعد 128 بت الحد الأدنى المعتمد اليوم، لأن الفرق بين 64 و128 هائل.'],
    `for bits in (64, 128, 256):
    print(bits, 2 ** bits > 2 ** 64)`,
    '64 False\n128 True\n256 True'),
  P('cr-public-key', 'cr-public-key', 'تطبيق عملي: فحص صلاحية الشهادات',
    ['الشهادة منتهية الصلاحية لا يُوثق بها حتى لو كانت مشفرة بقوة. افحص تاريخ الانتهاء قبل قبول الاتصال.'],
    `from datetime import date
today = date(2026, 12, 13)
certs = {"portal": date(2027, 3, 1), "old-api": date(2026, 6, 30)}
print([name for name, exp in certs.items() if exp < today])`,
    "['old-api']"),
  P('crypto-key-lifecycle', 'crypto-key-lifecycle', 'تطبيق عملي: الانتقال المسموح لحالة المفتاح',
    ['للمفتاح حالات محددة مثل نشط ومعلق ومُبطل، ولا ينتقل بينها إلا بالمسارات المسموحة. الانتقال غير المسموح يُرفض ويُسجل.'],
    `allowed = {"active": {"suspended", "retired"}, "suspended": {"active", "retired"}, "retired": set()}
def move(state, target):
    return target in allowed[state]
print(move("active", "suspended"), move("retired", "active"))`,
    'True False'),
  P('crypto-protocol-use', 'crypto-protocol-use', 'تطبيق عملي: إصدارات TLS المسموحة',
    ['الإصدارات القديمة من TLS (1.0 و1.1) معطلة في المعايير الحديثة. فحص الإعداد يكشف الإصدارات الضعيفة قبل النشر.'],
    `enabled = ["TLS1.0", "TLS1.2", "TLS1.3"]
weak = {"TLS1.0", "TLS1.1"}
print([v for v in enabled if v in weak])`,
    "['TLS1.0']"),
];

export const PRACTICE2_BY_LESSON = Object.fromEntries(items.map((i) => [i.lessonId, i.section]));

// Apply every practical section once, to the specialty, deepened and core cyber lessons.
export function applyPractice(packs) {
  const all = { ...PRACTICE_BY_LESSON, ...PRACTICE2_BY_LESSON };
  return packs.map((pack) => ({
    ...pack,
    lessons: pack.lessons.map((l) => (all[l.id] && !(l.sections || []).some((s) => s.title === all[l.id].title)
      ? { ...l, sections: [...(l.sections || []), all[l.id]] } : l)),
  }));
}
