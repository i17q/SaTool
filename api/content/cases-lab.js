// قضايا تعليمية خيالية بالكامل (مجانية). الشركات والأشخاص والنطاقات والعناوين خيالية
// أو من نطاقات توثيقية محجوزة (.invalid و203.0.113.0/24 و198.51.100.0/24).
// مفاتيح الإجابة هنا على الخادم فقط، ولا تُرسل للعميل أبداً.
export const CASES_LAB = [
  {
    id: 'vendor-invoice',
    title: 'فاتورة المورد الجديدة',
    level: 'مبتدئ',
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
];
