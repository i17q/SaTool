// Turns a Python traceback into a learner-friendly explanation in Arabic or English.
// Pure function (no DOM) so it can be unit-tested with node. Technical names (error types, names from the code) stay as written.
const T = {
  ar: {
    line: (n) => `في السطر ${n}`,
    SyntaxError: ['خطأ في كتابة الجملة: بايثون لم يستطع فهم هذا السطر.', 'تحقق من الأقواس وعلامات الاقتباس والنقطتين (:) بعد if وfor وdef، ومن أن الكلمات مكتوبة بشكل صحيح.'],
    unterminatedString: ['نص بدأ بعلامة اقتباس ولم يُغلق.', 'أضف علامة الاقتباس الناقصة في نهاية النص، وتأكد أن نوعي علامتي البداية والنهاية متطابقان.'],
    neverClosed: ['فتحت قوساً ولم تغلقه.', 'ابحث عن القوس أو الحاصرة المفتوحة وأغلقها بالعلامة المقابلة ) أو ] أو }.'],
    expectedColon: ['ينقص النقطتان (:) في نهاية السطر.', 'الجمل التي تفتح كتلة جديدة (if, for, while, def, class, else) تنتهي دائماً بـ :'],
    IndentationError: ['خطأ في المسافات البادئة: الإزاحة في بداية السطر غير صحيحة.', 'كل سطر داخل if أو for أو def يجب أن يُزاح بنفس العدد من المسافات (4 مسافات هي الأفضل). لا تخلط بين Tab والمسافات.'],
    NameError: (n) => [`الاسم ${n} غير معرَّف: استخدمته قبل أن تنشئه أو كتبته بشكل مختلف.`, 'تحقق من حالة الأحرف (a تختلف عن A)، ومن أنك أعطيته قيمة قبل استخدامه، ومن أن النص مكتوب بين علامتي اقتباس.'],
    TypeError: ['نوع القيمة لا يناسب هذه العملية، مثل جمع نص مع رقم أو استدعاء شيء ليس دالة.', 'حوّل النوع عند الحاجة: str() للنص و int() للرقم، وتحقق من عدد المعاملات التي تمررها للدالة.'],
    ValueError: ['النوع صحيح لكن القيمة غير مناسبة، مثل int("abc").', 'تحقق من القيمة قبل تحويلها، أو استخدم try/except لمعالجة القيم الخاطئة.'],
    IndexError: ['طلبت عنصراً برقم موضع غير موجود في القائمة أو النص.', 'ترقيم المواضع يبدأ من 0 وآخر موضع هو len(x) - 1. اطبع len(x) لتعرف طول القائمة.'],
    KeyError: (k) => [`المفتاح ${k} غير موجود في القاموس.`, 'تحقق من كتابة المفتاح بالضبط، أو استخدم d.get(مفتاح) للحصول على قيمة افتراضية بدل الخطأ.'],
    ZeroDivisionError: ['قسمت على صفر وهذا غير ممكن رياضياً.', 'تأكد أن المقسوم عليه ليس صفراً قبل القسمة باستخدام if.'],
    AttributeError: ['هذا الكائن لا يملك الخاصية أو الدالة التي طلبتها.', 'تأكد من اسم الدالة ومن نوع الكائن (type(x))، فدوال النص تختلف عن دوال القائمة.'],
    ModuleNotFoundError: (m) => [`المكتبة ${m} غير متوفرة في هذه البيئة.`, 'المختبر يدعم مكتبات بايثون القياسية فقط. تأكد من اسم المكتبة.'],
    RecursionError: ['استدعت الدالة نفسها مرات كثيرة جداً دون أن تتوقف.', 'أضف شرط توقف (base case) يعيد قيمة دون استدعاء ذاتي، وتأكد أن كل استدعاء يقترب منه.'],
    default: ['حدث خطأ أثناء تشغيل البرنامج.', 'اقرأ آخر سطر من الرسالة: فيه نوع الخطأ وسببه. ثم افحص السطر المذكور.'],
  },
  en: {
    line: (n) => `at line ${n}`,
    SyntaxError: ['Syntax error: Python could not understand this line.', 'Check brackets, quotes and the colon (:) after if, for and def, and that keywords are spelled correctly.'],
    unterminatedString: ['A string started with a quote and was never closed.', 'Add the missing closing quote and make sure both quote marks match.'],
    neverClosed: ['A bracket was opened but never closed.', 'Find the open bracket and close it with the matching ) ] or }.'],
    expectedColon: ['A colon (:) is missing at the end of the line.', 'Statements that open a block (if, for, while, def, class, else) end with :'],
    IndentationError: ['Indentation error: the spaces at the start of the line are wrong.', 'Every line inside an if, for or def must be indented by the same amount (4 spaces is best). Do not mix Tab and spaces.'],
    NameError: (n) => [`The name ${n} is not defined: it was used before it was created or spelled differently.`, 'Check letter case, make sure it has a value before use, and that text is inside quotes.'],
    TypeError: ['The value type does not fit this operation, e.g. adding text to a number or calling something that is not a function.', 'Convert types when needed: str() for text, int() for numbers, and check how many arguments you pass.'],
    ValueError: ['The type is right but the value is not, e.g. int("abc").', 'Validate the value before converting it, or handle bad values with try/except.'],
    IndexError: ['You asked for a position that does not exist in the list or string.', 'Positions start at 0 and the last one is len(x) - 1. Print len(x) to see the length.'],
    KeyError: (k) => [`The key ${k} does not exist in the dictionary.`, 'Check the exact spelling of the key, or use d.get(key) to get a default instead of an error.'],
    ZeroDivisionError: ['You divided by zero, which is not possible.', 'Check that the divisor is not zero with an if before dividing.'],
    AttributeError: ['This object has no such attribute or method.', 'Check the method name and the object type with type(x); string methods differ from list methods.'],
    ModuleNotFoundError: (m) => [`The module ${m} is not available in this environment.`, 'The lab supports the Python standard library only. Check the module name.'],
    RecursionError: ['A function called itself too many times without stopping.', 'Add a base case that returns without recursing, and make sure each call moves toward it.'],
    default: ['An error occurred while running the program.', 'Read the last line of the message: it has the error type and its cause. Then inspect the line it points to.'],
  },
};

export function explainError(raw, lang = 'ar') {
  const text = String(raw || '').trim();
  if (!text) return null;
  const t = T[lang] || T.ar;
  const lines = text.split('\n').map((l) => l.trimEnd()).filter(Boolean);
  const last = lines[lines.length - 1] || '';
  const m = /^([A-Za-z_][A-Za-z0-9_.]*(?:Error|Exception|Interrupt|Exit|Warning)):?\s*(.*)$/.exec(last);
  let type = m ? m[1].split('.').pop() : '';
  const msg = m ? m[2] : last;
  // the learner's own frame is the last one that points at the submitted code (<exec> or <string>)
  let lineNo = null;
  for (const l of lines) { const f = /File "<(?:exec|string|stdin|unknown)>", line (\d+)/.exec(l); if (f) lineNo = Number(f[1]); }
  if (!type) return { type: '', line: lineNo, title: t.default[0], tip: t.default[1], original: text };
  if (type === 'IndentationError' || type === 'TabError') { const [a, b] = t.IndentationError; return { type, line: lineNo, title: a, tip: b, original: text }; }
  let pair;
  if (type === 'SyntaxError') {
    if (/unterminated string|unterminated triple|EOL while scanning/i.test(msg)) pair = t.unterminatedString;
    else if (/was never closed|unexpected EOF/i.test(msg)) pair = t.neverClosed;
    else if (/expected ':'/i.test(msg)) pair = t.expectedColon;
    else if (/unindent|unexpected indent|expected an indented block/i.test(msg)) pair = t.IndentationError;
    else pair = t.SyntaxError;
  } else if (type === 'NameError') { const n = /name '([^']+)'/.exec(msg); pair = t.NameError(n ? n[1] : '?'); }
  else if (type === 'KeyError') { pair = t.KeyError(msg || '?'); }
  else if (type === 'ModuleNotFoundError') { const n = /named '([^']+)'/.exec(msg); pair = t.ModuleNotFoundError(n ? n[1] : '?'); }
  else if (type === 'UnboundLocalError') { pair = t.NameError((/variable '([^']+)'|name '([^']+)'/.exec(msg) || [])[1] || '?'); }
  else pair = t[type] && Array.isArray(t[type]) ? t[type] : t.default;
  return { type, line: lineNo, title: pair[0], tip: pair[1], original: text };
}
export const lineLabel = (n, lang = 'ar') => (T[lang] || T.ar).line(n);
