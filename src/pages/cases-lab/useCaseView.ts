import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { getCaseLab, errorText, type CaseView } from "@/lib/cases-lab";

type Status = "loading" | "ready" | "error";

// يحمّل قضية من الخادم ويحدّث العرض بعد كل إجراء. العداد يُحسب من الوقت الذي استلمنا فيه الرد.
export function useCaseView(caseId: string) {
  const [view, setView] = useState<CaseView | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string>("");
  const [receivedAt, setReceivedAt] = useState<number>(() => Date.now());
  const [now, setNow] = useState<number>(() => Date.now());
  const busy = useRef(false);

  const accept = useCallback((v: CaseView) => {
    setView(v);
    setReceivedAt(Date.now());
    setStatus("ready");
    setError("");
  }, []);

  const refresh = useCallback(async () => {
    setStatus((s) => (s === "ready" ? s : "loading"));
    try {
      accept(await getCaseLab(caseId));
    } catch (e) {
      setError(errorText(e));
      setStatus("error");
    }
  }, [caseId, accept]);

  useEffect(() => { refresh(); }, [refresh]);

  // تحديث العرض كل ثانية للعداد
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const remainingSeconds = view ? Math.max(0, view.session.remainingSeconds - Math.floor((now - receivedAt) / 1000)) : 0;

  // عند انتهاء العداد نطلب الحالة من الخادم، فهو صاحب القرار
  useEffect(() => {
    if (view?.session.state === "active" && remainingSeconds === 0) refresh();
  }, [remainingSeconds, view?.session.state, refresh]);

  // تنفيذ إجراء مع منع النقر المزدوج، وتحديث العرض من الرد
  const run = useCallback(async <T extends { view: CaseView }>(fn: () => Promise<T>): Promise<T | null> => {
    if (busy.current) return null;
    busy.current = true;
    try {
      const r = await fn();
      accept(r.view);
      return r;
    } catch (e) {
      if (e instanceof ApiError && e.data?.view) accept(e.data.view);
      setError(errorText(e));
      return null;
    } finally {
      busy.current = false;
    }
  }, [accept]);

  return { view, status, error, setError, refresh, run, remainingSeconds };
}
