import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Q = { type: "mcq" | "tf" | "order"; q: string; options: string[]; answer?: number; why?: string };
type Sec = { title: string; body: string[]; example?: string; note?: string; [k: string]: unknown };
type Exercise = { kind?: "py" | "web"; title: string; task: string; hint?: string; hints?: string[]; starter?: string; expected?: string; solution?: string; checks?: { sel: string; msg: string; count?: number; text?: string }[] };
export interface LessonDoc { title: string; minutes: number; level: string; intro: string; goals: string[]; sections: Sec[]; terms: { term: string; def: string }[]; summary: string[]; quiz: Q[]; exercises?: Exercise[]; published?: boolean; [k: string]: unknown }
interface Check { problems: string[]; stats: { sections: number; chars: number; quiz: number; terms: number; exercises: number; hasLab: boolean } }

const inp = "w-full rounded-lg border bg-background px-3 py-2 text-sm";
const small = "rounded-lg border px-3 py-1 text-xs hover:bg-accent";
const lines = (a: string[]) => a.join("\n");
const toLines = (s: string) => s.split("\n");
const PROBLEM_TEXT: Record<string, string> = {
  title: "العنوان مطلوب", intro: "المقدمة قصيرة (40 حرفاً على الأقل)", "goals(2+)": "هدفان على الأقل", "sections(2+)": "قسمان على الأقل",
  "content(4000+ chars)": "نص الشرح أقل من 4,000 حرف", "summary(2+)": "ملخص من نقطتين على الأقل", "quiz(8+)": "الاختبار يحتاج 8 أسئلة صحيحة على الأقل", "exercises(3+)": "أضف 3 تدريبات عملية مكتملة على الأقل",
};
const blankQ = (): Q => ({ type: "mcq", q: "", options: ["", "", "", ""], answer: 0, why: "" });
const blankExercise = (i: number): Exercise => ({ kind: "py", title: "تدريب عملي " + (i + 1), task: "", hint: "", hints: ["", "", ""], starter: "# اكتب حلك هنا\n", expected: "", solution: "" });

export default function LessonForm({ value, onChange }: { value: LessonDoc; onChange: (v: LessonDoc) => void }) {
  const [check, setCheck] = useState<Check | null>(null);
  const set = (p: Partial<LessonDoc>) => onChange({ ...value, ...p });
  useEffect(() => {
    const h = setTimeout(() => { api<Check>("POST", "/api/admin/learn/lesson-check", { lesson: value }).then(setCheck).catch(() => setCheck(null)); }, 500);
    return () => clearTimeout(h);
  }, [value]);
  const setSec = (i: number, p: Partial<Sec>) => set({ sections: value.sections.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const setQ = (i: number, p: Partial<Q>) => set({ quiz: value.quiz.map((q, k) => (k === i ? { ...q, ...p } : q)) });
  const exercises = value.exercises || [];
  const setExercise = (i: number, p: Partial<Exercise>) => set({ exercises: exercises.map((x, k) => k === i ? { ...x, ...p } : x) });
  const move = <T,>(arr: T[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c; };

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-[1fr_110px_150px] gap-3">
        <input className={inp} placeholder="عنوان الدرس" value={value.title} onChange={(e) => set({ title: e.target.value })} />
        <input className={inp} type="number" min={1} placeholder="الدقائق" value={value.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} />
        <select className={inp} value={value.level} onChange={(e) => set({ level: e.target.value })}><option value="beginner">مبتدئ</option><option value="intermediate">متوسط</option><option value="advanced">متقدم</option><option value="expert">خبير</option><option value="specialist">متخصص</option><option value="master">احترافي</option></select>
      </div>
      <textarea className={inp} rows={3} placeholder="مقدمة الدرس (جملتان على الأقل)" value={value.intro} onChange={(e) => set({ intro: e.target.value })} />
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-xs text-muted-foreground">أهداف الدرس، سطر لكل هدف<textarea className={`${inp} mt-1`} rows={3} value={lines(value.goals)} onChange={(e) => set({ goals: toLines(e.target.value) })} /></label>
        <label className="text-xs text-muted-foreground">ملخص الدرس، سطر لكل نقطة<textarea className={`${inp} mt-1`} rows={3} value={lines(value.summary)} onChange={(e) => set({ summary: toLines(e.target.value) })} /></label>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between"><h3 className="font-bold text-sm">أقسام الشرح ({value.sections.length})</h3><button type="button" className={small} onClick={() => set({ sections: [...value.sections, { title: "", body: [""] }] })}>+ قسم</button></div>
        {value.sections.map((s, i) => (
          <div key={i} className="rounded-xl border p-3 space-y-2">
            <div className="flex gap-2"><input className={inp} placeholder={`عنوان القسم ${i + 1}`} value={s.title} onChange={(e) => setSec(i, { title: e.target.value })} />
              <button type="button" className={small} onClick={() => set({ sections: move(value.sections, i, -1) })}>↑</button><button type="button" className={small} onClick={() => set({ sections: move(value.sections, i, 1) })}>↓</button>
              <button type="button" className={`${small} text-rose-400`} onClick={() => confirm("حذف القسم؟") && set({ sections: value.sections.filter((_, k) => k !== i) })}>حذف</button></div>
            <textarea className={inp} rows={6} placeholder="نص الشرح. اترك سطراً فارغاً بين الفقرات." value={s.body.join("\n\n")} onChange={(e) => setSec(i, { body: e.target.value.split(/\n\s*\n/) })} />
            <div className="grid sm:grid-cols-2 gap-2">
              <textarea className={`${inp} font-mono`} dir="ltr" rows={3} placeholder="مثال أو كود (اختياري)" value={s.example || ""} onChange={(e) => setSec(i, { example: e.target.value })} />
              <textarea className={inp} rows={3} placeholder="ملاحظة مهمة (اختياري)" value={s.note || ""} onChange={(e) => setSec(i, { note: e.target.value })} />
            </div>
          </div>))}
      </div>

      <label className="block text-xs text-muted-foreground">المصطلحات، سطر لكل مصطلح بالشكل: المصطلح | تعريفه
        <textarea className={`${inp} mt-1`} rows={3} value={value.terms.map((t) => `${t.term} | ${t.def}`).join("\n")} onChange={(e) => set({ terms: e.target.value.split("\n").map((l) => { const [a, ...r] = l.split("|"); return { term: (a || "").trim(), def: r.join("|").trim() }; }) })} /></label>

      <section className="space-y-3 rounded-2xl border border-cyan-400/25 bg-cyan-400/[0.035] p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="font-bold text-sm">التطبيق العملي والتمارين البرمجية ({exercises.length})</h3><p className="mt-1 text-xs leading-6 text-muted-foreground">أضف تدريبات قابلة للتنفيذ، مع وصف واضح ومدخلات وناتج متوقع وتلميحات تدريجية. استهدف 3 تدريبات أو أكثر لكل درس.</p></div>
          <button type="button" className={small} onClick={() => set({ exercises: [...exercises, blankExercise(exercises.length)] })}>+ إضافة تدريب</button>
        </div>
        {exercises.length === 0 && <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">لا توجد تدريبات بعد. أضف أول تدريب عملي ليطبّق المتعلم ما فهمه.</p>}
        {exercises.map((x, i) => (
          <article key={i} className="space-y-3 rounded-xl border bg-card p-3">
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-xs text-cyan-300">التدريب {i + 1}</b>
              <input className={inp + " min-w-0 flex-1"} value={x.title} placeholder="عنوان التدريب" onChange={(e) => setExercise(i, { title: e.target.value })} />
              <button type="button" className={small} disabled={i === 0} onClick={() => set({ exercises: move(exercises, i, -1) })} aria-label="تحريك التدريب للأعلى">↑</button>
              <button type="button" className={small} disabled={i === exercises.length - 1} onClick={() => set({ exercises: move(exercises, i, 1) })} aria-label="تحريك التدريب للأسفل">↓</button>
              <button type="button" className={small + " text-rose-400"} onClick={() => confirm("حذف التدريب؟") && set({ exercises: exercises.filter((_, k) => k !== i) })}>حذف</button>
            </div>
            <textarea className={inp} rows={3} value={x.task} placeholder="المطلوب بالتفصيل: ما الذي سينفذه المتعلم؟ وما الشروط التي يجب مراعاتها؟" onChange={(e) => setExercise(i, { task: e.target.value })} />
            <div className="grid gap-2 sm:grid-cols-2">
              <textarea className={inp} rows={3} value={x.hint || ""} placeholder="تلميح مختصر يساعد دون كشف الحل" onChange={(e) => setExercise(i, { hint: e.target.value })} />
              <textarea className={inp} rows={3} value={lines(x.hints || [])} placeholder="تلميحات متدرجة، سطر لكل تلميح" onChange={(e) => setExercise(i, { hints: toLines(e.target.value).slice(0, 3) })} />
            </div>
            <label className="block text-xs text-muted-foreground">بداية الكود — يراها المتعلم ويكمل عليها
              <textarea dir="ltr" spellCheck={false} className={inp + " mt-1 font-mono text-xs"} rows={5} value={x.starter || ""} onChange={(e) => setExercise(i, { starter: e.target.value })} />
            </label>
            {x.kind === "web" ? <p className="text-xs text-muted-foreground">هذا تدريب ويب؛ تم الإبقاء على اختبارات المعاينة المرتبطة به دون تغيير.</p> : <>
              <label className="block text-xs text-muted-foreground">الناتج المتوقع للتحقق الآلي
                <textarea dir="ltr" className={inp + " mt-1 font-mono text-xs"} rows={2} value={x.expected || ""} onChange={(e) => setExercise(i, { expected: e.target.value })} />
              </label>
              <label className="block text-xs text-muted-foreground">الحل النموذجي — لا يظهر إلا بعد محاولات المتعلم
                <textarea dir="ltr" spellCheck={false} className={inp + " mt-1 font-mono text-xs"} rows={5} value={x.solution || ""} onChange={(e) => setExercise(i, { solution: e.target.value })} />
              </label>
            </>}
          </article>
        ))}
      </section>

      <div className="space-y-2">
        <div className="flex items-center justify-between"><h3 className="font-bold text-sm">أسئلة الاختبار ({value.quiz.length})</h3><button type="button" className={small} onClick={() => set({ quiz: [...value.quiz, blankQ()] })}>+ سؤال</button></div>
        {value.quiz.map((q, i) => (
          <div key={i} className="rounded-xl border p-3 space-y-2">
            <div className="flex gap-2">
              <select className={`${inp} !w-44`} value={q.type} onChange={(e) => { const type = e.target.value as Q["type"]; setQ(i, type === "tf" ? { type, options: ["صح", "خطأ"], answer: 0 } : type === "order" ? { type, options: ["الخطوة الأولى", "الثانية", "الثالثة"], answer: undefined } : { type, options: q.options.length >= 3 ? q.options : ["", "", "", ""], answer: 0 }); }}>
                <option value="mcq">اختيار من متعدد</option><option value="tf">صح أو خطأ</option><option value="order">ترتيب خطوات</option></select>
              <input className={inp} placeholder="نص السؤال" value={q.q} onChange={(e) => setQ(i, { q: e.target.value })} />
              <button type="button" className={`${small} text-rose-400`} onClick={() => set({ quiz: value.quiz.filter((_, k) => k !== i) })}>حذف</button>
            </div>
            {q.type === "mcq" && <>
              <div className="space-y-1">{q.options.map((o, k) => (
                <div key={k} className="flex items-center gap-2"><input type="radio" name={`ans${i}`} checked={q.answer === k} onChange={() => setQ(i, { answer: k })} title="الإجابة الصحيحة" />
                  <input className={inp} placeholder={`الخيار ${k + 1}`} value={o} onChange={(e) => setQ(i, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} />
                  {q.options.length > 2 && <button type="button" className={small} onClick={() => setQ(i, { options: q.options.filter((_, j) => j !== k), answer: Math.min(q.answer ?? 0, q.options.length - 2) })}>×</button>}</div>))}
                {q.options.length < 6 && <button type="button" className={small} onClick={() => setQ(i, { options: [...q.options, ""] })}>+ خيار</button>}</div>
              <p className="text-xs text-muted-foreground">الدائرة المحددة هي الإجابة الصحيحة.</p></>}
            {q.type === "tf" && <div className="flex gap-4 text-sm">{["صح", "خطأ"].map((l, k) => <label key={k} className="flex items-center gap-1"><input type="radio" name={`ans${i}`} checked={q.answer === k} onChange={() => setQ(i, { answer: k })} />الإجابة: {l}</label>)}</div>}
            {q.type === "order" && <label className="block text-xs text-muted-foreground">الخطوات بالترتيب الصحيح، سطر لكل خطوة (يُخلط الترتيب للمتعلم)
              <textarea className={`${inp} mt-1`} rows={4} value={lines(q.options)} onChange={(e) => setQ(i, { options: toLines(e.target.value) })} /></label>}
            <input className={inp} placeholder="تفسير الإجابة الصحيحة (يظهر بعد الحل)" value={q.why || ""} onChange={(e) => setQ(i, { why: e.target.value })} />
          </div>))}
      </div>

      <div className={`rounded-xl border p-3 text-sm ${check && !check.problems.length && check.stats.chars >= 4000 && check.stats.quiz >= 8 && check.stats.exercises >= 3 ? "border-green-500/40 bg-green-500/10" : "bg-secondary/40"}`}>
        {!check ? "جارٍ الفحص..." : <>
          <div className="text-xs text-muted-foreground mb-1">{check.stats.sections} أقسام، {check.stats.chars} حرفاً، {check.stats.quiz} أسئلة صالحة، {check.stats.terms} مصطلحات، {check.stats.exercises} تدريبات عملية</div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg border bg-background p-2"><div className="flex justify-between gap-2 text-xs"><span>عمق الشرح</span><b>{Math.min(100, Math.round(check.stats.chars / 4000 * 100))}%</b></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{width: Math.min(100, check.stats.chars / 4000 * 100) + "%"}}/></div><p className="mt-1 text-[11px] text-muted-foreground">{check.stats.chars.toLocaleString("ar")} / 4,000 حرف</p></div>
            <div className="rounded-lg border bg-background p-2"><div className="flex justify-between gap-2 text-xs"><span>أسئلة الفهم</span><b>{Math.min(100, Math.round(check.stats.quiz / 8 * 100))}%</b></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{width: Math.min(100, check.stats.quiz / 8 * 100) + "%"}}/></div><p className="mt-1 text-[11px] text-muted-foreground">{check.stats.quiz} / 8 أسئلة</p></div>
            <div className="rounded-lg border bg-background p-2"><div className="flex justify-between gap-2 text-xs"><span>التطبيق العملي</span><b>{Math.min(100, Math.round(check.stats.exercises / 3 * 100))}%</b></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{width: Math.min(100, check.stats.exercises / 3 * 100) + "%"}}/></div><p className="mt-1 text-[11px] text-muted-foreground">{check.stats.exercises} / 3 تدريبات</p></div>
          </div>
          {check.problems.length ? <ul className="list-disc ps-5 space-y-0.5">{check.problems.map((p) => <li key={p}>{PROBLEM_TEXT[p] || p}</li>)}</ul> : check.stats.chars >= 4000 && check.stats.quiz >= 8 && check.stats.exercises >= 3 ? <div>اكتمل الفحص الأساسي ومعايير جودة المحتوى المستهدفة.</div> : <div className="text-amber-500">اجتاز الفحص الأساسي؛ أكمل مؤشرات الجودة أعلاه لدرس أعمق قبل النشر.</div>}</>}
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(value.published)} onChange={(e) => set({ published: e.target.checked })} />نشر الدرس للمتعلمين{check?.problems.length ? " (لن ينجح قبل إكمال النواقص)" : ""}</label>
    </div>
  );
}
