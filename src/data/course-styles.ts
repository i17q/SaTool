// Every course gets a look that matches its subject (colors come from the course name).
export interface CourseLook { a: string; b: string; kind: string }

const RULES: [RegExp, CourseLook][] = [
  [/nmap/i, { a: "#14b8a6", b: "#0ea5e9", kind: "مسح" }],
  [/metasploit|ruby/i, { a: "#ef4444", b: "#f97316", kind: "استغلال" }],
  [/wireshark|bettercap|mitm/i, { a: "#0ea5e9", b: "#6366f1", kind: "شبكات" }],
  [/hydra|john|password/i, { a: "#ec4899", b: "#f43f5e", kind: "كلمات المرور" }],
  [/aircrack|واي فاي/i, { a: "#a855f7", b: "#6366f1", kind: "لاسلكي" }],
  [/beef|social engineering|هندسة/i, { a: "#f59e0b", b: "#ef4444", kind: "هندسة اجتماعية" }],
  [/maltego|osint/i, { a: "#06b6d4", b: "#3b82f6", kind: "استخبارات" }],
  [/burp|sqlmap|\bsql\b|javascript/i, { a: "#eab308", b: "#f97316", kind: "ويب" }],
  [/firewall|ids|ips|جدران|كشف/i, { a: "#22c55e", b: "#10b981", kind: "دفاع" }],
  [/forensic|جنائي/i, { a: "#64748b", b: "#8b5cf6", kind: "تحقيق" }],
  [/تشفير|crypto/i, { a: "#8b5cf6", b: "#d946ef", kind: "تشفير" }],
  [/linux|لينكس|bash|powershell/i, { a: "#f59e0b", b: "#78716c", kind: "أنظمة" }],
  [/python|بايثون/i, { a: "#3b82f6", b: "#eab308", kind: "برمجة" }],
  [/c\+\+|assembly|go\b|java\b|جافا/i, { a: "#6366f1", b: "#0ea5e9", kind: "برمجة" }],
  [/شبكات/i, { a: "#3b82f6", b: "#06b6d4", kind: "شبكات" }],
  [/أمن|security/i, { a: "#10b981", b: "#06b6d4", kind: "أمن" }],
  [/اختراق|أندرويد|hack/i, { a: "#f43f5e", b: "#a855f7", kind: "اختراق" }],
];
const FALLBACK: CourseLook[] = [
  { a: "#3b82f6", b: "#8b5cf6", kind: "دورة" },
  { a: "#10b981", b: "#0ea5e9", kind: "دورة" },
  { a: "#f59e0b", b: "#ef4444", kind: "دورة" },
];

export function courseLook(title: string, id = 0): CourseLook {
  for (const [re, look] of RULES) if (re.test(title)) return look;
  return FALLBACK[id % FALLBACK.length];
}

// "🌐 أساسيات الشبكات" -> { emoji: "🌐", name: "أساسيات الشبكات" }
export function splitTitle(title: string): { emoji: string; name: string } {
  const m = title.match(/^([^\p{L}\p{N}]+)\s*(.*)$/u);
  return m ? { emoji: m[1].trim(), name: m[2] } : { emoji: "📘", name: title };
}
