// موقع خيالي مغلق لكل قضية. الصفحات المرتبطة بالأدلة لا تظهر إلا بعد فتحها والجلسة نشطة.
import { useState } from "react";
import { Link, useRoute } from "wouter";
import { useCaseView } from "./useCaseView";
import "./styles.css";

export default function CasesLabSite() {
  const [match, params] = useRoute("/cases-lab/:caseId/site");
  const caseId = match ? params?.caseId || "" : "";
  const { view, status, error } = useCaseView(caseId);
  const [current, setCurrent] = useState("/");

  if (status === "loading" && !view) return <div className="cl-root"><p className="muted">جارٍ التحميل…</p></div>;
  if (!view) {
    return (
      <div className="cl-root">
        <div className="banner bad" role="alert">{error}</div>
        <Link href="/cases-lab" className="btn">العودة للقضايا</Link>
      </div>
    );
  }

  if (!view.active) {
    return (
      <div className="cl-root">
        <div className="crumbs"><Link href={`/cases-lab/${view.id}`}>العودة للقضية</Link></div>
        <h1>{view.site.name}</h1>
        <div className="banner bad" role="alert">
          {view.session.state === "expired" ? "انتهت الجلسة، ولا يمكن فتح الموقع الآن." : "الموقع يفتح بعد بدء جلسة القضية."}
        </div>
      </div>
    );
  }

  const page = view.site.pages.find((p) => p.path === current) ?? view.site.pages[0];
  return (
    <div className="cl-root">
      <div className="crumbs"><Link href={`/cases-lab/${view.id}`}>العودة للقضية</Link></div>
      <div className="banner" role="note">محاكاة تعليمية مغلقة. هذه الصفحات خيالية ولا تمثل موقعاً حقيقياً.</div>
      <h1>{view.site.name}</h1>
      <div className="sitebox" style={{ marginTop: 14 }}>
        <div className="sitebar" role="group" aria-label="صفحات الموقع">
          {view.site.pages.map((p) => (
            <button
              key={p.path}
              aria-pressed={page.path === p.path}
              disabled={p.locked}
              title={p.locked ? "مقفلة حتى تفتح الأدلة المرتبطة" : undefined}
              onClick={() => setCurrent(p.path)}
            >
              {p.locked ? `${p.title} (مقفلة)` : p.title}
            </button>
          ))}
        </div>
        <article className="sitebody">
          <h2>{page.title}</h2>
          <p>{page.body ?? "هذه الصفحة مقفلة."}</p>
        </article>
      </div>
    </div>
  );
}
