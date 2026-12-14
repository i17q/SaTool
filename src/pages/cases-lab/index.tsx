// قائمة قضايا التحقيق وصفحة النتائج، ضمن تخطيط SaTool.
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { getCaseLab, listCasesLab, errorText, type CaseSummary, type CaseView } from "@/lib/cases-lab";
import "./styles.css";

const STATE_TAG: Record<string, [string, string]> = {
  none: ["", "لم تبدأ"],
  active: ["info", "جلسة نشطة"],
  expired: ["bad", "انتهت الجلسة"],
  finished: ["", "منتهية"],
};

const TRACKS: { key: CaseSummary["track"]; title: string; hint: string }[] = [
  { key: "open", title: "قضايا مفتوحة", hint: "قضايا يكون فيها الحل واضحاً عند جمع الأدلة الصحيحة." },
  { key: "investigation", title: "تحقيقات", hint: "قضايا متعددة الخيوط تتطلب ربط الأدلة من أكثر من مصدر." },
  { key: "regular", title: "قضايا عادية", hint: "قضايا تدريبية للتعرف على الخطوات الأساسية للتحقيق." },
];

export default function CasesLabList() {
  const [data, setData] = useState<{ cases: CaseSummary[]; signedIn: boolean } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    listCasesLab().then(setData).catch((e) => setError(errorText(e)));
  }, []);

  return (
    <div className="cl-root">
      <h1>قضايا التحقيق</h1>
      <p className="muted">قضايا تعليمية خيالية بالكامل. كل قضية لها جلسة مدتها ساعتان بعد البدء.</p>
      {data && !data.signedIn && <div className="banner" role="note">سجّل الدخول لبدء القضايا وحفظ التقدم.</div>}
      {error && <div className="banner bad" role="alert">{error}</div>}
      {data && TRACKS.map((t) => {
        const items = data.cases.filter((c) => c.track === t.key);
        if (!items.length) return null;
        return (
        <section key={t.key} style={{ marginTop: 22 }}>
          <h2>{t.title}</h2>
          <p className="muted">{t.hint}</p>
          <div className="grid two" style={{ marginTop: 10 }}>
          {items.map((c) => {
            const pct = c.tasksTotal ? Math.round((c.tasksSolved / c.tasksTotal) * 100) : 0;
            const [tone, label] = STATE_TAG[c.sessionState] || ["", ""];
            return (
              <article key={c.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="row">
                  <span className="tag">{c.level}</span>
                  <span className="tag">{c.estimatedMinutes} دقيقة تقريباً</span>
                  {c.tier === "paid" && <span className="tag">للمشتركين</span>}
                  <div className="spacer" />
                  {!c.locked && <span className={`tag ${tone}`}>{label}</span>}
                </div>
                <h2 style={{ margin: 0 }}>
                  <Link href={`/cases-lab/${c.id}`} style={{ color: "inherit", textDecoration: "none" }}>{c.title}</Link>
                </h2>
                <p className="muted" style={{ margin: 0 }}>{c.summary}</p>
                {!c.locked && (
                <div>
                  <div className="row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                    <span className="muted">المهام المحلولة</span>
                    <span>{c.tasksSolved} / {c.tasksTotal}</span>
                  </div>
                  <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`تقدم ${c.title}`}>
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </div>
                )}
                <div className="row" style={{ marginTop: "auto" }}>
                  {c.locked ? (
                    <Link href="/plans" className="btn">الاشتراك لفتح القضية</Link>
                  ) : (
                    <Link href={`/cases-lab/${c.id}`} className="btn">
                      {c.tasksSolved > 0 || c.sessionState !== "none" ? "متابعة" : "افتح القضية"}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
          </div>
        </section>
        );
      })}
      <div className="row" style={{ marginTop: 20 }}>
        <Link href="/cases-lab/results" className="btn small min-h-[44px]">النتائج والشهادات</Link>
      </div>
    </div>
  );
}

export function CasesLabResults() {
  const [items, setItems] = useState<CaseView[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    listCasesLab()
      .then((l) => Promise.all(l.cases.map((c) => getCaseLab(c.id))))
      .then(setItems)
      .catch((e) => setError(errorText(e)));
  }, []);

  const total = items?.reduce((s, v) => s + v.score.earned, 0) ?? 0;
  const max = items?.reduce((s, v) => s + v.score.max, 0) ?? 0;

  return (
    <div className="cl-root">
      <h1>النتائج والشهادات</h1>
      <p className="muted">الشهادة تُمنح عند إكمال كل مهام القضية بنسبة 60% أو أكثر. الشهادات هنا تجريبية وليست شهادات رسمية.</p>
      {error && <div className="banner bad" role="alert">{error}</div>}
      {items && (
        <>
          <div className="card" style={{ margin: "16px 0" }}>
            <div className="stat">{total} <span className="muted" style={{ fontSize: 16 }}>/ {max} نقطة</span></div>
            <div className="stat-label">مجموع النقاط في القضايا</div>
          </div>
          <section className="grid">
            {items.map((v) => {
              const label = v.locked ? "مقفلة بالاشتراك" : v.score.certificate ? "حصلت على شهادة تجريبية" : v.score.complete ? "أكملت القضية دون الحد المطلوب" : "لم تكمل القضية بعد";
              const solved = v.tasks.filter((t) => t.solved).length;
              return (
                <article key={v.id} className="card">
                  <div className="row">
                    <h2 style={{ margin: 0 }}>{v.title}</h2>
                    <div className="spacer" />
                    <span className="tag">{v.level}</span>
                  </div>
                  <p className="muted" style={{ margin: "8px 0" }}>{label} · {v.score.percent}% من النقاط</p>
                  {v.score.certificate && (
                    <div className="banner ok" style={{ margin: 0 }}>
                      <strong>{v.score.certificate.label}</strong>
                      <div className="ltr-code">{v.score.certificate.id}</div>
                    </div>
                  )}
                  <div style={{ marginTop: 10 }}>
                    <Link href={`/cases-lab/${v.id}`} className="btn small">فتح القضية</Link>
                  </div>
                  <span className="sr-only">{solved} مهام محلولة</span>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
