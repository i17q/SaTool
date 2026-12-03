// Python lab tasks. Output is compared in the browser; the server only stores code and completion.
export interface PyTask { id: string; title: string; body: string[]; starter: string; expected: string; hint: string }

export const PY_TASKS: PyTask[] = [
  { id: "hello", title: "أول برنامج: الطباعة",
    body: ["الدالة print تعرض نصاً على الشاشة. النص يُكتب بين علامتي اقتباس.", "المطلوب: اطبع العبارة Hello, SaTool بالضبط."],
    starter: "# اكتب كودك هنا\n", expected: "Hello, SaTool", hint: 'print("Hello, SaTool")' },
  { id: "variables", title: "المتغيرات",
    body: ["المتغير اسم يحفظ قيمة: name = \"Sara\". يمكنك طباعته أو استخدامه لاحقاً.", "المطلوب: عرّف المتغير age بقيمة 20 ثم اطبعه."],
    starter: "age = \n", expected: "20", hint: "age = 20\nprint(age)" },
  { id: "fstring", title: "دمج النصوص مع القيم",
    body: ["النص المسبوق بحرف f يقبل قيماً داخل أقواس معقوفة: f\"مرحباً {name}\".", "المطلوب: باستخدام المتغيرين، اطبع: Sara is 20 years old"],
    starter: 'name = "Sara"\nage = 20\n', expected: "Sara is 20 years old", hint: 'print(f"{name} is {age} years old")' },
  { id: "if", title: "الشروط",
    body: ["if تنفّذ كوداً فقط إذا تحقق الشرط، وelse لغير ذلك. انتبه للمسافة البادئة بعد النقطتين.", "المطلوب: إذا كان score أكبر من أو يساوي 50 اطبع Pass وإلا اطبع Fail."],
    starter: "score = 72\n", expected: "Pass", hint: 'if score >= 50:\n    print("Pass")\nelse:\n    print("Fail")' },
  { id: "loop", title: "الحلقات",
    body: ["for تكرر كوداً لعدد من المرات. range(1, 6) تعطي الأرقام من 1 إلى 5.", "المطلوب: اطبع مجموع الأرقام من 1 إلى 5 (الناتج 15)."],
    starter: "total = 0\n", expected: "15", hint: "for i in range(1, 6):\n    total += i\nprint(total)" },
  { id: "function", title: "الدوال",
    body: ["الدالة تجمّع كوداً تعيد استخدامه: def square(n): return n * n.", "المطلوب: عرّف دالة square تعيد مربع الرقم، ثم اطبع square(7)."],
    starter: "", expected: "49", hint: "def square(n):\n    return n * n\n\nprint(square(7))" },
  { id: "list", title: "القوائم",
    body: ["القائمة تحفظ عدة قيم: nums = [3, 1, 2]. الدالة sorted ترتبها، وlen تعطي عددها.", "المطلوب: اطبع القائمة مرتبة تصاعدياً ثم عدد عناصرها، كل واحد في سطر."],
    starter: "nums = [5, 2, 9, 1]\n", expected: "[1, 2, 5, 9]\n4", hint: "print(sorted(nums))\nprint(len(nums))" },
  { id: "debug", title: "تصحيح الأخطاء",
    body: ["الكود التالي فيه خطآن. شغّله، اقرأ رسالة الخطأ، وأصلحه حتى يطبع 6 ثم 12.", "تلميح: رسالة الخطأ تذكر رقم السطر."],
    starter: "def double(n)\n    return n * 2\n\nprint(double(3)\nprint(double(6))\n", expected: "6\n12", hint: "ينقص النقطتان بعد double(n) وينقص قوس إغلاق في print(double(3))." },
];
