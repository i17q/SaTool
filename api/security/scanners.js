// Static security engines. Files are only READ and pattern-matched; nothing is executed, imported or unpacked here.
// An engine that does not apply to a file is 'not_applicable' and is never counted as passed.
import { checkFile } from '../toolfiles.js';

export const ENGINES = ['file', 'code', 'vulnerability', 'dependency', 'configuration'];
export const SEVERITY = ['critical', 'high', 'medium', 'low', 'informational'];
const RANK = { critical: 5, high: 4, medium: 3, low: 2, informational: 1 };

const lines = (text) => String(text).split(/\r?\n/);
const isText = (name) => /\.(py|txt|js|mjs|jsx|ts|tsx|sh|php|ps1|go|html|css|json|env|ya?ml|cfg|ini|toml)$/i.test(name);

// rules: [id, severity, regex, message]
const CODE_RULES = [
  ['code.eval', 'high', /\beval\s*\(/, 'استخدام eval على مدخلات قد لا تكون موثوقة'],
  ['code.exec', 'high', /\bexec\s*\(/, 'استخدام exec لتنفيذ كود ديناميكي'],
  ['code.pickle', 'high', /\bpickle\.loads?\s*\(/, 'تحميل pickle يسمح بتنفيذ كود عند فك الترميز'],
  ['code.bare-except', 'low', /^\s*except\s*:\s*$/, 'except عام يخفي الأخطاء'],
  ['code.todo-debug', 'informational', /\b(print\(|console\.log\()/, 'مخرجات تصحيح قد تكشف معلومات داخلية'],
];
const JS_RULES = [
  ['js.eval', 'high', /\beval\s*\(/, 'تنفيذ نص ديناميكي عبر eval'],
  ['js.function-constructor', 'high', /\bnew\s+Function\s*\(/, 'إنشاء دالة من نص ديناميكي'],
  ['js.inner-html', 'medium', /\.innerHTML\s*=/, 'إسناد محتوى ديناميكي إلى innerHTML؛ تحقق من تنقية المدخلات'],
  ['js.document-write', 'medium', /\bdocument\.write\s*\(/, 'استخدام document.write قد يسبب حقن محتوى'],
];
const VULN_RULES = [
  ['vuln.sqli', 'high', /\b(SELECT|INSERT|UPDATE|DELETE)\b[^\n]{0,400}?(\+|%s|\.format\(|f["'])/i, 'استعلام SQL مبني بدمج نصوص (احتمال حقن SQL)'],
  ['vuln.shell-true', 'critical', /subprocess\.\w+\([^)\n]{0,400}?shell\s*=\s*True/, 'تشغيل أوامر النظام مع shell=True (حقن أوامر)'],
  ['vuln.os-system', 'high', /\bos\.system\s*\(/, 'استدعاء os.system بمدخلات قد تكون خارجية'],
  ['vuln.yaml-load', 'high', /\byaml\.load\s*\((?![^)\n]{0,400}Loader)/, 'yaml.load بدون SafeLoader'],
  ['vuln.tls-verify-off', 'high', /verify\s*=\s*False/, 'تعطيل التحقق من شهادة TLS'],
  ['vuln.weak-hash', 'medium', /hashlib\.(md5|sha1)\s*\(/, 'خوارزمية تجزئة ضعيفة (MD5/SHA1)'],
];
const CONFIG_RULES = [
  ['config.aws-key', 'critical', /\bAKIA[0-9A-Z]{16}\b/, 'مفتاح AWS مكشوف'],
  ['config.private-key', 'critical', /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/, 'مفتاح خاص مكشوف'],
  ['config.hardcoded-secret', 'high', /(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*["'][^\s"']{6,}["']/i, 'كلمة مرور أو سر مكتوب داخل الملف'],
  ['config.debug-on', 'medium', /\bDEBUG\s*[:=]\s*(true|1)\b/i, 'وضع التصحيح مفعّل في الإعدادات'],
];

function runRules(rules, name, text, engine) {
  const out = [];
  lines(text).forEach((ln, i) => {
    for (const [rule, severity, re, message] of rules) {
      if (re.test(ln)) out.push({ engine, rule, severity, file: name, line: i + 1, message });
    }
  });
  return out;
}

export function fileEngine(name, buf) {
  const ok = checkFile(name, buf);
  if (!ok) return { engine: 'file', status: 'failed', summary: 'نوع الملف أو محتواه غير مقبول', findings: [{ engine: 'file', rule: 'file.invalid', severity: 'high', file: name, line: null, message: 'الملف لا يطابق نوعه المعلن أو حجمه صفر' }] };
  // Archives are accepted as uploads, but this scanner deliberately does not unpack them.
  // Never label an archive as safe when its contents have not been inspected: fail closed so
  // publishing and purchase gates reject it until archive inspection is implemented.
  if (['zip', 'rar', '7z'].includes(ok.ext)) return {
    engine: 'file', status: 'failed', summary: 'محتويات الأرشيف غير مفحوصة؛ يلزم فحص الملفات داخله',
    findings: [{ engine: 'file', rule: 'file.archive-uninspected', severity: 'high', file: name, line: null, message: 'لا يمكن اعتماد الأرشيف كآمن قبل فحص محتوياته' }],
  };
  const tag = buf.subarray(0, 8192).toString('latin1');
  const suspicious = /MZ\x90\x00|\x7fELF|<script/i.test(tag) && !ok.ext.match(/^(zip|rar|7z)$/);
  const findings = suspicious ? [{ engine: 'file', rule: 'file.signature', severity: 'high', file: name, line: null, message: 'توقيع ملف تنفيذي أو سكربت داخل ملف نصي' }] : [];
  return { engine: 'file', status: findings.length ? 'failed' : 'passed', summary: `${ok.ext} • ${buf.length} بايت`, findings };
}

export function codeEngine(name, text) {
  const source = /\.(py|txt|js|mjs|jsx|ts|tsx|sh|php|ps1|go|html|css)$/i.test(name);
  if (!source) return { engine: 'code', status: 'not_applicable', summary: 'لا يوجد محلل كود لهذا النوع', findings: [] };
  // Run cross-language dangerous-pattern checks for every accepted source type.
  // The client-selected language/extension must never turn off the code engine.
  const findings = [
    ...runRules(CODE_RULES, name, text, 'code'),
    ...runRules(JS_RULES.filter(([rule]) => rule !== 'js.eval'), name, text, 'code'),
    ...runRules([
      ['code.process-execution', 'high', /\b(shell_exec|passthru|system|popen|proc_open)\s*\(/i, 'استدعاء دالة تنفذ أوامر النظام'],
      ['code.shell-eval', 'high', /^\s*eval(?:\s|$)/i, 'تنفيذ نص ديناميكي في shell'],
      ['code.powershell-invoke-expression', 'high', /\bInvoke-Expression\b/i, 'تنفيذ نص ديناميكي في PowerShell'],
      ['code.go-process', 'medium', /\bexec\.Command\s*\(/, 'تشغيل عملية خارجية؛ تحقق من مصدر المدخلات'],
    ], name, text, 'code'),
  ];
  return { engine: 'code', status: statusOf(findings), summary: String(findings.length) + ' ملاحظة', findings };
}

export function vulnerabilityEngine(name, text) {
  if (!isText(name)) return { engine: 'vulnerability', status: 'not_applicable', summary: 'ملف ثنائي لا يُفحص نصياً', findings: [] };
  const findings = runRules(VULN_RULES, name, text, 'vulnerability');
  return { engine: 'vulnerability', status: statusOf(findings), summary: 'أنماط ثغرات معروفة (فحص ثابت)', findings };
}

export function dependencyEngine(name, text) {
  if (!/(requirements.*\.txt|package\.json)$/i.test(name)) return { engine: 'dependency', status: 'not_applicable', summary: 'لا يوجد ملف تبعيات', findings: [] };
  const findings = [];
  if (/requirements/i.test(name)) {
    lines(text).forEach((ln, i) => {
      const dep = ln.split('#')[0].trim();
      if (dep && /^[A-Za-z0-9_.-]+$/.test(dep)) findings.push({ engine: 'dependency', rule: 'dep.unpinned', severity: 'low', file: name, line: i + 1, message: `حزمة بدون إصدار ثابت: ${dep}` });
    });
  }
  // known-vulnerability (CVE) lookup needs an external advisory database that is not configured here,
  // so the CVE part reports not_applicable instead of pretending it passed.
  return { engine: 'dependency', status: findings.length ? 'warning' : 'passed', summary: 'تحقق من الإصدارات الثابتة. قاعدة الثغرات المعروفة غير مفعّلة', findings, unsupported: ['cve_lookup'] };
}

export function configurationEngine(name, text) {
  if (!isText(name)) return { engine: 'configuration', status: 'not_applicable', summary: 'ملف ثنائي', findings: [] };
  const findings = runRules(CONFIG_RULES, name, text, 'configuration');
  return { engine: 'configuration', status: statusOf(findings), summary: 'أسرار وإعدادات حساسة', findings };
}

function statusOf(findings) {
  if (findings.some((f) => RANK[f.severity] >= 4)) return 'failed';
  // Informational notes are shown in the report but do not change the status.
  if (findings.some((f) => RANK[f.severity] >= 2)) return 'warning';
  return 'passed';
}

// Runs every engine. A thrown engine becomes status 'error' (never 'passed').
export function runAllEngines(name, buf) {
  const text = buf.subarray(0, 2 * 1024 * 1024).toString('utf8');
  const jobs = {
    file: () => fileEngine(name, buf),
    code: () => codeEngine(name, text),
    vulnerability: () => vulnerabilityEngine(name, text),
    dependency: () => dependencyEngine(name, text),
    configuration: () => configurationEngine(name, text),
  };
  return ENGINES.map((e) => {
    const t0 = Date.now();
    try { return { ...jobs[e](), durationMs: Date.now() - t0 }; }
    catch (err) { return { engine: e, status: 'error', summary: 'فشل المحرك، لا يُحسب كنجاح', findings: [], durationMs: Date.now() - t0 }; }
  });
}

// Overall verdict derived only from engine results.
export function verdictOf(results) {
  const all = results.flatMap((r) => r.findings);
  if (all.some((f) => f.severity === 'critical')) return 'blocked';
  if (results.some((r) => r.status === 'error' || r.status === 'failed')) return 'review_required';
  if (results.some((r) => r.status === 'warning')) return 'warning';
  if (results.every((r) => r.status === 'not_applicable')) return 'review_required';
  return 'passed';
}
