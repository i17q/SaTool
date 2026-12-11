import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { endCaseLab, openEvidenceLab, answerTaskLab, resetCaseLab, revealHintLab, startCaseLab, type CaseView, type TaskView, type EvidenceView } from "@/lib/cases-lab";

const fmt = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
};

type Run = <T extends { view: CaseView }>(fn: () => Promise<T>) => Promise<T | null>;

export function SessionBar({ view, remaining, run, signedIn }: { view: CaseView; remaining: number; run: Run; signedIn: boolean }) {
  const s = view.session.state;
  const id = view.id;
  if (s === "none") {
    return (
      <div className="card row">
        <div>
          <strong>الجلسة لم تبدأ</strong>
          <div className="muted" style={{ fontSize: 14 }}>مدة الجلسة {view.session.durationMinutes} دقيقة، وتبدأ مرة واحدة فقط.</div>
        </div>
        <div className="spacer" />
        {signedIn ? (
          <button className="btn primary" onClick={() => run(() => startCaseLab(id))}>ابدأ الجلسة</button>
        ) : (
          <Link href="/login" className="btn primary">سجّل الدخول لتبدأ</Link>
        )}
      </div>
    );
  }
  if (s === "active") {
    return (
      <div className="card row">
        <div>
          <div className="muted" style={{ fontSize: 13 }}>الوقت المتبقي</div>
          <div className="clock">{fmt(remaining)}</div>
        </div>
        <div className="spacer" />
        <button className="btn" onClick={() => run(() => endCaseLab(id))}>إنهاء الجلسة</button>
      </div>
    );
  }
  if (s === "finished") {
    return <div className="banner ok" role="status">انتهت الجلسة بإنجاز القضية أو بإنهائها. الإجابات مقفلة.</div>;
  }
  return (
    <div className="banner bad" role="alert">
      <div className="row">
        <div>انتهت الجلسة ({view.session.durationMinutes} دقيقة). لم تعد الأدلة والمهام قابلة للتفاعل.</div>
        <div className="spacer" />
        <button className="btn" onClick={() => run(() => resetCaseLab(id))}>إعادة ضبط القضية</button>
      </div>
    </div>
  );
}

export function EvidenceList({ view, run }: { view: CaseView; run: Run }) {
  const who = (id: string | null) => view.characters.find((c) => c.id === id);
  return (
    <div className="grid">
      {view.evidence.map((ev: EvidenceView) => {
        const w = who(ev.characterId);
        return (
          <article key={ev.id} className={`card ${ev.available || ev.opened ? "" : "locked"}`}>
            <div className="row">
              <h2 style={{ margin: 0 }}>{ev.title}</h2>
              <span className="tag">{ev.kind}</span>
              <span className="tag">{ev.occurredAt}</span>
              {w && <span className="tag info">{w.name}</span>}
            </div>
            {ev.opened && ev.content ? (
              <pre className="evidence-pre">{ev.content}</pre>
            ) : ev.available ? (
              <div className="row" style={{ marginTop: 10 }}>
                <span className="muted">دليل متاح للفتح.</span>
                <div className="spacer" />
                <button className="btn" disabled={!view.active} onClick={() => run(() => openEvidenceLab(view.id, ev.id))}>افتح الدليل</button>
              </div>
            ) : (
              <p className="muted" style={{ marginTop: 10, marginBottom: 0 }}>
                مقفل. يتطلب فتح: {ev.requires.join("، ")}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function TasksList({ view, run }: { view: CaseView; run: Run }) {
  if (view.tasks.length === 0) return <p className="muted">لا توجد مهام ظاهرة بعد. افتح الأدلة أولاً.</p>;
  const hiddenCount = view.score.max > 0 ? view.evidence.filter((e) => !e.opened).length : 0;
  return (
    <div className="grid">
      {view.tasks.map((t) => (
        <TaskCard key={t.id} caseId={view.id} task={t} active={view.active} run={run} />
      ))}
      {hiddenCount > 0 && <p className="muted">مهام أخرى تظهر بعد فتح مزيد من الأدلة.</p>}
    </div>
  );
}

function TaskCard({ caseId, task, active, run }: { caseId: string; task: TaskView; active: boolean; run: Run }) {
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const nextHint = task.hints.find((h) => !h.used);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!active || task.solved) return;
    const r = await run(() => answerTaskLab(caseId, task.id, answer));
    if (!r) return;
    if (r.correct) {
      setFeedback({ ok: true, text: `إجابة صحيحة. حصلت على ${r.earned} نقطة.` });
      setAnswer("");
    } else {
      setFeedback({ ok: false, text: "الإجابة غير صحيحة. حاول مرة أخرى." });
    }
  }

  return (
    <article className="card">
      <div className="row">
        <h2 style={{ margin: 0 }}>{task.prompt}</h2>
        <div className="spacer" />
        <span className="tag">{task.points} نقطة</span>
        {task.solved ? <span className="tag ok">محلولة</span> : task.wrongAttempts > 0 ? <span className="tag warn">محاولات خاطئة: {task.wrongAttempts}</span> : null}
      </div>

      {!task.solved && (
        <form onSubmit={onSubmit} className="row" style={{ marginTop: 12 }}>
          <input
            className="text"
            style={{ flex: "1 1 220px" }}
            value={answer}
            maxLength={300}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="اكتب إجابتك"
            aria-label={`إجابة: ${task.prompt}`}
            disabled={!active}
          />
          <button className="btn primary" type="submit" disabled={!active || !answer.trim()}>تحقق</button>
        </form>
      )}

      <div className="task-feedback" role="status" aria-live="polite">
        {feedback ? (
          <span className={feedback.ok ? "ok" : "bad"}>{feedback.text}</span>
        ) : task.solved ? (
          <span className="ok">تم حل هذه المهمة. حصلت على {task.earned ?? 0} نقطة.</span>
        ) : null}
      </div>

      {!task.solved && nextHint && (
        <div className="row" style={{ marginTop: 6 }}>
          <button className="btn small" disabled={!active} onClick={() => run(() => revealHintLab(caseId, nextHint.id))}>
            تلميح (يخصم 25% من هذه المهمة)
          </button>
        </div>
      )}
      {task.hints.filter((h) => h.used && h.text).map((h) => (
        <p key={h.id} className="reveal" role="note">{h.text}</p>
      ))}
    </article>
  );
}

