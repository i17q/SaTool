// غرفة التحقيق: الملخص والأدلة والمهام والموقع. كل التحقق والنقاط من الخادم.
import { useState } from "react";
import { Link, useRoute } from "wouter";
import { useAuth } from "@/lib/auth";
import { useCaseView } from "./useCaseView";
import { SessionBar, EvidenceList, TasksList } from "./shared";
import "./styles.css";

type Tab = "brief" | "evidence" | "tasks" | "site";

export default function CasesLabRoom() {
  const [match, params] = useRoute("/cases-lab/:caseId");
  const caseId = match ? params?.caseId || "" : "";
  const { user } = useAuth() as { user?: unknown };
  const signedIn = !!user;
  const { view, status, error, run, remainingSeconds } = useCaseView(caseId);
  const [tab, setTab] = useState<Tab>("brief");

  if (status === "loading" && !view) return <div className="cl-root"><p className="muted">جارٍ التحميل…</p></div>;
  if (!view) {
    return (
      <div className="cl-root">
        <h1>تعذر فتح القضية</h1>
        <div className="banner bad" role="alert">{error}</div>
        <Link href="/cases-lab" className="btn">العودة للقضايا</Link>
      </div>
    );
  }

  if (view.locked) {
    return (
      <div className="cl-root">
        <div className="crumbs"><Link href="/cases-lab">قضايا التحقيق</Link> / {view.title}</div>
        <h1>{view.title}</h1>
        <div className="row" style={{ marginBottom: 12 }}>
          <span className="tag">{view.level}</span>
          <span className="tag">للمشتركين</span>
        </div>
        <p className="muted">{view.summary}</p>
        <div className="banner" role="note" style={{ margin: "16px 0" }}>
          هذه القضية ضمن الاشتراك المدفوع. الاشتراك يفتح الأدلة والمهام والتلميحات والموقع.
        </div>
        <div className="row">
          <Link href="/plans" className="btn">عرض الخطط</Link>
          <Link href="/cases-lab" className="btn small">العودة للقضايا</Link>
        </div>
      </div>
    );
  }

  const opened = view.evidence.filter((e) => e.opened).length;
  const solved = view.tasks.filter((t) => t.solved).length;

  return (
    <div className="cl-root">
      <div className="crumbs"><Link href="/cases-lab">قضايا التحقيق</Link> / {view.title}</div>
      <h1>{view.title}</h1>
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="tag">{view.level}</span>
        <span className="tag">{view.score.percent}% من النقاط</span>
        {view.score.certificate && <span className="tag ok">{view.score.certificate.label}</span>}
      </div>

      {error && <div className="banner bad" role="alert">{error}</div>}

      <div style={{ margin: "16px 0" }}>
        <SessionBar view={view} remaining={remainingSeconds} run={run} signedIn={signedIn} />
      </div>

      <div className="tabs" role="tablist" aria-label="أقسام القضية">
        {([
          ["brief", "الملخص"],
          ["evidence", `الأدلة (${opened}/${view.evidence.length})`],
          ["tasks", `المهام (${solved}/${view.tasks.length})`],
          ["site", "الموقع الخيالي"],
        ] as [Tab, string][]).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      <section role="tabpanel">
        {tab === "brief" && (
          <div className="card">
            <h2>الملخص</h2>
            <p>{view.briefing}</p>
            <h2 style={{ marginTop: 18 }}>الشخصيات</h2>
            <ul style={{ paddingInlineStart: 18, margin: 0 }}>
              {view.characters.map((c) => (
                <li key={c.id}><strong>{c.name}</strong> <span className="muted">- {c.role}</span></li>
              ))}
            </ul>
          </div>
        )}
        {tab === "evidence" && <EvidenceList view={view} run={run} />}
        {tab === "tasks" && <TasksList view={view} run={run} />}
        {tab === "site" && (
          <div className="card">
            <h2>{view.site.name}</h2>
            <p className="muted">موقع خيالي داخل المحاكاة. الصفحات المرتبطة بالأدلة تظهر بعد فتحها.</p>
            <Link href={`/cases-lab/${view.id}/site`} className="btn primary">افتح الموقع</Link>
          </div>
        )}
      </section>
    </div>
  );
}
