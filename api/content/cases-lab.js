// قضايا تعليمية خيالية بالكامل (مجانية). الشركات والأشخاص والنطاقات والعناوين خيالية
// أو من نطاقات توثيقية محجوزة (.invalid و203.0.113.0/24 و198.51.100.0/24).
// مفاتيح الإجابة هنا على الخادم فقط، ولا تُرسل للعميل أبداً.
import { CASES_LAB_MORE } from './cases-lab-more.js';
const BASE_CASES = [
  {
    id: 'vendor-invoice',
    title: 'فاتورة المورد الجديدة',
    level: 'سهل',
    tier: 'free',
    summary: 'رسالة تطلب تغيير حساب الدفع للمورد. هل هي حقيقية؟',
    briefing: 'وصل قسم المالية بريد يطلب تحويل مستحقات مورد "الواحة للتوريد" إلى حساب بنكي جديد. مهمتك فحص الرسالة والسجلات وملف المورد قبل أي تحويل.',
    estimatedMinutes: 40,
    characters: [
      { id: 'mona', name: 'منى الطحان', role: 'مسؤولة الحسابات الدائنة' },
      { id: 'faisal', name: 'فيصل المنصوري', role: 'مدير أمن المعلومات' },
    ],
    evidence: [
      { id: 'v-mail', title: 'البريد الوارد', kind: 'رسالة', occurredAt: 'الثلاثاء 09:12', requires: [], characterId: 'mona',
        content: 'من: accounts@alwaha-supply.invalid\nإلى: finance@nasim-desert.example.invalid\nالموضوع: تحديث بيانات الحساب البنكي\n\nمرحباً، نرجو تحويل المستحقات القادمة إلى الحساب الجديد المرفق قريباً. الرجاء عدم الاتصال بنا على الرقم القديم.' },
      { id: 'v-gateway', title: 'سجل بوابة البريد', kind: 'سجل', occurredAt: 'الثلاثاء 09:12', requires: ['v-mail'],
        content: '09:12:04 accept from=203.0.113.47 mailfrom=accounts@alwaha-supply.invalid rcpt=finance@nasim-desert.example.invalid spf=none dkim=none\n09:12:04 note: sender domain not in approved vendor list' },
      { id: 'v-vendor', title: 'ملف المورد المعتمد', kind: 'ملف', occurredAt: 'محفوظ منذ 2024', requires: ['v-gateway'], characterId: 'faisal',
        content: 'المورد: الواحة للتوريد\nالدومين المعتمد: alwaha-supply.example.invalid\nرقم الاتصال المعتمد: مسجل في الملف، لا يُقبل تغييره عبر البريد\nالحساب البنكي الحالي: لا يتغير إلا بنموذج موقّع وتحقق هاتفي من رقم معتمد.' },
    ],
    tasks: [
      { id: 'vi-domain', prompt: 'ما الدومين الذي أُرسلت منه الرسالة؟', requiresEvidence: ['v-mail'],
        acceptedAnswers: ['alwaha-supply.invalid', 'accounts@alwaha-supply.invalid'], points: 10 },
      { id: 'vi-ip', prompt: 'ما عنوان IP المسجل في سجل البوابة؟', requiresEvidence: ['v-gateway'],
        acceptedAnswers: ['203.0.113.47'], points: 15 },
      { id: 'vi-action', prompt: 'ما الإجراء الصحيح قبل تغيير الحساب البنكي؟', requiresEvidence: ['v-vendor'],
        acceptedAnswers: ['التحقق عبر اتصال برقم معتمد في ملف المورد', 'الاتصال بالمورد على رقم معتمد', 'التحقق هاتفياً من رقم معتمد'], points: 20 },
    ],
    hints: [
      { id: 'vi-h1', taskId: 'vi-domain', text: 'انظر إلى عنوان المرسل في الرسالة، ثم قارنه بالحقل mailfrom في السجل.' },
      { id: 'vi-h2', taskId: 'vi-ip', text: 'ابحث في سطر السجل عن الحقل الذي يبدأ بـ from=.' },
      { id: 'vi-h3', taskId: 'vi-action', text: 'ملف المورد يقول إن الرقم المعتمد لا يتغير عبر البريد، فالتحقق يجب أن يكون من قناة مستقلة.' },
    ],
    site: {
      name: 'بوابة الموردين الخيالية',
      pages: [
        { path: '/', title: 'الصفحة الرئيسية', body: 'بوابة خيالية للموردين. الدخول متاح للموظفين المعتمدين فقط.' },
        { path: '/vendors', title: 'الموردون', body: 'قائمة الموردين المعتمدين لهذه الشركة الخيالية: الواحة للتوريد، ومكتب الخليج للخدمات.' },
        { path: '/contact', title: 'اتصل بنا', body: 'للاستفسار عن الدفعات، تواصل مع قسم الحسابات عبر القنوات الداخلية فقط.', requiresEvidence: ['v-vendor'] },
      ],
    },
  },
  {
    id: 'export-after-hours',
    title: 'تصدير بعد الدوام',
    level: 'متوسط',
    tier: 'free',
    summary: 'تصدير بيانات كبير تم ليلاً من حساب خدمة. من فعله؟',
    briefing: 'ظهر تصدير لملف عملاء كبير في الساعة 02:14 من حساب خدمة للتقارير. راجع السجلات والرسائل لتحديد المصدر، ثم اقترح الإجراء الأول.',
    estimatedMinutes: 60,
    characters: [
      { id: 'reem', name: 'ريم الحربي', role: 'محللة تقارير' },
      { id: 'hamad', name: 'حمد العتيبي', role: 'مدير الدعم التقني' },
    ],
    evidence: [
      { id: 'e-access', title: 'سجل الوصول', kind: 'سجل', occurredAt: 'الليلة 02:05 - 02:14', requires: [],
        content: '02:05:11 401 POST /api/login ip=198.51.100.9 user=svc-report\n02:05:19 401 POST /api/login ip=198.51.100.9 user=svc-report\n02:05:27 401 POST /api/login ip=198.51.100.9 user=svc-report\n02:05:36 401 POST /api/login ip=198.51.100.9 user=svc-report\n02:05:44 401 POST /api/login ip=198.51.100.9 user=svc-report\n02:06:02 200 POST /api/login ip=198.51.100.9 user=svc-report\n02:14:37 200 GET /api/export?set=customers ip=198.51.100.9 user=svc-report bytes=48211944' },
      { id: 'e-jobs', title: 'سجل مهام التصدير', kind: 'سجل', occurredAt: 'الليلة 02:14', requires: ['e-access'], characterId: 'reem',
        content: 'job=exp-7731 set=customers account=svc-report status=done\nnote: حساب الخدمة يُستخدم من جدولة التقارير الأسبوعية فقط، ولا يُفترض أن يعمل ليلاً.' },
      { id: 'e-chat', title: 'رسالة داخلية', kind: 'رسالة', occurredAt: 'الأمس 17:40', requires: ['e-jobs'], characterId: 'hamad',
        content: 'ريم: حمد، كلمة مرور حساب تقارير الخدمة ما زالت في ملف مشترك؟\nحمد: نعم، لكن الملف للفريق فقط. الأسبوع الماضي أرسلتها لزميل من الفريق الخارجي لمساعدته.' },
    ],
    tasks: [
      { id: 'e-t1', prompt: 'كم محاولة فاشلة (401) سبقت أول نجاح من نفس العنوان؟', requiresEvidence: ['e-access'],
        acceptedAnswers: ['5', 'خمس', 'خمسة'], points: 15 },
      { id: 'e-t2', prompt: 'ما اسم حساب الخدمة الذي نفّذ التصدير؟', requiresEvidence: ['e-jobs'],
        acceptedAnswers: ['svc-report', 'svc report', 'svc_report'], points: 20 },
      { id: 'e-t3', prompt: 'ما الإجراء الأول الذي يجب تنفيذه؟', requiresEvidence: ['e-chat'],
        acceptedAnswers: ['تعطيل الحساب', 'تعطيل حساب الخدمة', 'ابطال الرمز', 'إبطال الرمز', 'تغيير كلمة المرور'], points: 25 },
    ],
    hints: [
      { id: 'e-h1', taskId: 'e-t1', text: 'عد أسطر 401 المتتالية قبل أول سطر 200 من العنوان نفسه.' },
      { id: 'e-h2', taskId: 'e-t2', text: 'اسم الحساب يظهر في سجل الوصول وفي سجل المهام معاً.' },
      { id: 'e-h3', taskId: 'e-t3', text: 'الإجراء الأول يوقف الوصول المحتمل قبل أي تحقيق آخر.' },
    ],
    site: {
      name: 'لوحة التقارير الخيالية',
      pages: [
        { path: '/', title: 'الرئيسية', body: 'لوحة تقارير داخلية خيالية. الصفحات الحساسة تظهر بعد فتح الأدلة المرتبطة بها.' },
        { path: '/exports', title: 'التصديرات', body: 'سجل التصديرات الأسبوعية. التصدير المجدول يعمل يوم الخميس فقط.', requiresEvidence: ['e-access'] },
        { path: '/team', title: 'الفريق', body: 'فريق التقارير والدعم الخيالي. للتواصل استخدم القنوات الداخلية.', requiresEvidence: ['e-chat'] },
      ],
    },
  },
  {
    id: 'impossible-login',
    title: 'دخول من موقعين',
    level: 'متوسط',
    tier: 'paid',
    summary: 'حساب موظف سجل دخوله من دولتين في وقت قصير. هل هو الموظف فعلاً؟',
    briefing: 'ظهر في سجل الدخول نشاط غير معتاد لحساب موظف. راجع السجل وإدارة الموارد البشرية قبل أن تقرر الإجراء.',
    estimatedMinutes: 45,
    characters: [
      { id: 'omar', name: 'عمر الهاشمي', role: 'محلل بيانات' },
      { id: 'lina', name: 'لينا الكعبي', role: 'مسؤولة الموارد البشرية' },
    ],
    evidence: [
      { id: 'l-log', title: 'سجل الدخول', kind: 'سجل', occurredAt: 'اليوم 08:02 - 08:40', requires: [], characterId: 'omar',
        content: '08:02:11 LOGIN ok user=omar.h country=AE ip=203.0.113.20\n08:31:44 LOGIN ok user=omar.h country=DE ip=198.51.100.77\n08:33:02 LOGIN fail user=omar.h country=DE ip=198.51.100.77 reason=mfa_denied\n08:40:19 LOGIN ok user=omar.h country=DE ip=198.51.100.77 mfa=ok' },
      { id: 'l-hr', title: 'ملاحظة الموارد البشرية', kind: 'رسالة', occurredAt: 'أمس 16:10', requires: ['l-log'], characterId: 'lina',
        content: 'لينا: عمر في إجازة في الإمارات حتى الجمعة، ولم يطلب أي سفر أو مهمة خارج الدولة.' },
    ],
    tasks: [
      { id: 'l-t1', prompt: 'ما الدولة الثانية التي ظهر منها تسجيل الدخول؟', requiresEvidence: ['l-log'],
        acceptedAnswers: ['ألمانيا', 'المانيا', 'Germany', 'DE'], points: 10 },
      { id: 'l-t2', prompt: 'كم دقيقة بين أول تسجيلين ناجحين؟ (تقريبياً)', requiresEvidence: ['l-log'],
        acceptedAnswers: ['29', '29 دقيقة'], points: 15 },
      { id: 'l-t3', prompt: 'ما الإجراء الأول الذي يجب تنفيذه؟', requiresEvidence: ['l-hr'],
        acceptedAnswers: ['إبطال الجلسات', 'ابطال الجلسات', 'تعطيل الجلسات', 'إعادة تعيين كلمة المرور', 'تغيير كلمة المرور'], points: 25 },
    ],
    hints: [
      { id: 'l-h1', taskId: 'l-t1', text: 'قارن حقل country في كل سطر ناجح.' },
      { id: 'l-h2', taskId: 'l-t2', text: 'احسب الفرق بين الطابعين الزمنيين لأول سطرين ناجحين.' },
      { id: 'l-h3', taskId: 'l-t3', text: 'الإجراء الأول يوقف الجلسة المشبوهة قبل أي تحقيق آخر.' },
    ],
    site: {
      name: 'بوابة الموظفين الخيالية',
      pages: [
        { path: '/', title: 'الرئيسية', body: 'بوابة خيالية للموظفين. تسجيل الدخول يتطلب تحقق ثنائي.' },
        { path: '/sessions', title: 'الجلسات النشطة', body: 'قائمة الجلسات المفتوحة لحساب المستخدم. تظهر هنا بعد فتح سجل الدخول.', requiresEvidence: ['l-log'] },
      ],
    },
  },
  {
    id: 'over-privileged-role',
    title: 'دور بصلاحيات مفرطة',
    level: 'صعب',
    tier: 'free',
    summary: 'دور مؤقت للتقارير ما زال يملك صلاحيات حذف وصلاحيات واسعة. كيف نصلحه؟',
    briefing: 'دور صُمم لتصدير تقرير ربع سنوي، لكنه بقي فعالاً منذ 2024 وأُضيفت له صلاحيات واسعة في التزام مؤقت. راجع الإعدادات والتاريخ ثم حدد الإصلاح.',
    estimatedMinutes: 60,
    characters: [
      { id: 'yusuf', name: 'يوسف الشامسي', role: 'مهندس بنية تحتية' },
      { id: 'nour', name: 'نور الحمادي', role: 'مدققة أمنية' },
    ],
    evidence: [
      { id: 'o-policy', title: 'سياسة الدور', kind: 'ملف', occurredAt: 'محفوظة', requires: [], characterId: 'yusuf',
        content: 'role: reports-exporter\nbucket: customers-archive\nactions: ["s3:GetObject", "s3:ListBucket", "s3:DeleteObject"]\nresource: arn:example:bucket/*\nnote: مؤقت للتقرير الربع سنوي، لم يُزَل منذ 2024' },
      { id: 'o-commit', title: 'سجل الالتزام', kind: 'سجل', occurredAt: 'الأسبوع الماضي', requires: ['o-policy'], characterId: 'yusuf',
        content: 'commit a91f: "temp: allow full s3 for debugging"\n+ "Action": "s3:*"\nrole: reports-exporter\nmerged: yes, review: none' },
      { id: 'o-review', title: 'مراجعة الأمن', kind: 'رسالة', occurredAt: 'أمس 11:20', requires: ['o-commit'], characterId: 'nour',
        content: 'نور: الدور دخل الإنتاج بدون مراجعة الصلاحيات، ولا يوجد تاريخ انتهاء له. يحتاج تقييداً فورياً.' },
    ],
    tasks: [
      { id: 'o-t1', prompt: 'ما الصلاحية التي تسمح بحذف الكائنات في الدلو؟', requiresEvidence: ['o-policy'],
        acceptedAnswers: ['s3:DeleteObject', 'DeleteObject'], points: 10 },
      { id: 'o-t2', prompt: 'ما اسم الدور الذي أُضيفت له الصلاحية الواسعة؟', requiresEvidence: ['o-commit'],
        acceptedAnswers: ['reports-exporter', 'reports exporter'], points: 15 },
      { id: 'o-t3', prompt: 'ما المبدأ الذي يجب تطبيقه على الدور؟', requiresEvidence: ['o-review'],
        acceptedAnswers: ['أقل الصلاحيات', 'تطبيق مبدأ أقل الصلاحيات', 'تقييد الصلاحيات لأقل ما يلزم', 'least privilege', 'Least Privilege'], points: 25 },
    ],
    hints: [
      { id: 'o-h1', taskId: 'o-t1', text: 'اقرأ قائمة actions في السياسة واختر الفعل الذي يحذف.' },
      { id: 'o-h2', taskId: 'o-t2', text: 'انظر إلى السطر الذي يحمل role في الالتزام.' },
      { id: 'o-h3', taskId: 'o-t3', text: 'المبدأ يقضي بأن يملك كل دور الحد الأدنى من الصلاحيات التي يحتاجها فقط.' },
    ],
    site: {
      name: 'لوحة الصلاحيات الخيالية',
      pages: [
        { path: '/', title: 'الرئيسية', body: 'لوحة إدارة الصلاحيات الخيالية. التعديلات تتطلب مراجعة ثانية.' },
        { path: '/roles', title: 'الأدوار', body: 'قائمة الأدوار المسجلة في النظام. الدور المؤقت يظهر هنا بعد فتح السياسة.', requiresEvidence: ['o-policy'] },
      ],
    },
  },
];

// الترتيب: سهل ثم متوسط ثم صعب ثم خبير. المجانية: قضية واحدة من كل مستوى سهل ومتوسط وصعب.
export const CASES_LAB = [...BASE_CASES, ...CASES_LAB_MORE];
