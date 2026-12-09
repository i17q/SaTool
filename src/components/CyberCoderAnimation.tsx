import { useEffect, useState } from "react";
import { Terminal, ShieldCheck, Lock, Activity } from "lucide-react";

type Props = { language?: "ar" | "en" };

const demoLines = [
  "$ satool security-check --mode demo",
  "[+] Loading sample security checks...",
  "[+] Reviewing HTTPS configuration...",
  "[✓] Transport security example reviewed",
  "$ satool access-review --sample",
  "[+] Checking role and permission examples...",
  "[✓] Authorization scenario: passed (sample)",
  "$ satool session-review --demo",
  "[✓] Session protection example reviewed",
];

export default function CyberCoderAnimation({ language = "ar" }: Props) {
  const [shown, setShown] = useState<string[]>([]);
  const [lineIndex, setLineIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const current = demoLines[lineIndex];
  const isArabic = language === "ar";

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReduceMotion(media.matches);
    updatePreference();
    media.addEventListener("change", updatePreference);
    return () => media.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      setShown(demoLines.slice(0, 5));
      setCharIndex(0);
      return;
    }
    const delay = charIndex < current.length ? 32 : 520;
    const timer = window.setTimeout(() => {
      if (charIndex < current.length) {
        setCharIndex((value) => value + 1);
      } else {
        setShown((lines) => [...lines, current].slice(-5));
        setCharIndex(0);
        setLineIndex((value) => (value + 1) % demoLines.length);
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [charIndex, current, lineIndex, reduceMotion]);

  return (
    <section className="container mx-auto w-full px-4" aria-label={isArabic ? "عرض توضيحي للأمن السيبراني" : "Cybersecurity demo"}>
      <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl border border-cyan-500/20 bg-white shadow-xl shadow-cyan-950/10 dark:bg-slate-950">
        <div className="grid gap-0 lg:grid-cols-[1.1fr_.9fr]">
          <div className="relative min-w-0 overflow-hidden p-5 sm:p-7">
            <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl" />
            <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="ml-2 inline-flex items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                  <Terminal size={14} className="text-cyan-500" /> satool / security-lab
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-[10px] font-bold tracking-wider text-cyan-700 dark:text-cyan-300">
                <Activity size={12} /> {reduceMotion ? (isArabic ? "مخرجات توضيحية" : "SAMPLE OUTPUT") : (isArabic ? "عرض توضيحي مباشر" : "LIVE DEMO")}
              </span>
            </div>

            <div className="relative min-h-[190px] space-y-2 overflow-hidden text-left font-mono text-[11px] leading-6 sm:text-sm" dir="ltr" aria-live="off">
              {shown.map((line, index) => (
                <div key={index} className={line.startsWith("[✓]") ? "text-emerald-600 dark:text-emerald-400" : line.startsWith("[+]") ? "text-slate-600 dark:text-slate-300" : "text-cyan-700 dark:text-cyan-300"}>
                  {line}
                </div>
              ))}
              <div className="flex items-center text-cyan-700 dark:text-cyan-300">
                <span>{current.slice(0, charIndex)}</span>
                {!reduceMotion && <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-cyan-500" />}
              </div>
            </div>
          </div>

          <div className="relative flex flex-col justify-between border-t border-slate-200 bg-slate-50 p-5 dark:border-white/10 dark:bg-slate-900/70 sm:p-7 lg:border-l lg:border-t-0">
            <div>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300">
                <ShieldCheck size={23} />
              </div>
              <p className="text-xs font-bold tracking-[.18em] text-cyan-700 dark:text-cyan-300">{isArabic ? "مختبر SaTool" : "SATOOL LAB"}</p>
              <h2 className="mt-2 text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
                {isArabic ? "الأمن يبدأ بالفهم والتطبيق" : "Security starts with understanding"}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-7 text-slate-600 dark:text-slate-300">
                {isArabic ? "شاهد محاكاة تعليمية لفحوصات الإعدادات والصلاحيات والجلسات، ضمن بيئة تدريب آمنة." : "Watch an educational simulation of configuration, authorization, and session checks in a safe learning environment."}
              </p>
            </div>

            <div className="mt-7 flex items-center justify-between gap-4 border-t border-slate-200 pt-5 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
                  <Lock size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">{isArabic ? "محاكاة تعليمية" : "Educational simulation"}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{isArabic ? "لا يتم تنفيذ فحوصات فعلية" : "No real scans are performed"}</p>
                </div>
              </div>
              <div className="hidden gap-1.5 sm:flex" dir="ltr" aria-hidden="true">
                {Array.from({ length: 8 }, (_, index) => (
                  <span key={index} className={`h-5 w-2 rounded-sm bg-cyan-500/20 ${reduceMotion ? "" : "animate-pulse"}`} style={{ animationDelay: `${index * 110}ms` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
        <p className="border-t border-slate-200 bg-slate-50/80 px-5 py-2 text-[10px] text-slate-500 dark:border-white/10 dark:bg-slate-950 dark:text-slate-500">
          {isArabic ? "النتائج المعروضة أمثلة توضيحية وليست تقرير تدقيق أمني حقيقياً." : "Displayed results are illustrative examples, not a real security audit report."}
        </p>
      </div>
    </section>
  );
}
