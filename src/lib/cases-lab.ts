// عميل قضايا التحقيق التعليمية. الخادم هو المرجع لكل شيء: الجلسة والفتح والنقاط والشهادة.
import { api, ApiError } from "@/lib/api";

export type SessionState = "none" | "active" | "expired" | "finished";

export interface CaseSummary {
  id: string;
  title: string;
  level: string;
  summary: string;
  estimatedMinutes: number;
  tasksTotal: number;
  tasksSolved: number;
  sessionState: SessionState;
  track: "open" | "investigation" | "regular";
  tier: "free" | "paid";
  locked: boolean;
}

export interface EvidenceView {
  id: string;
  title: string;
  kind: string;
  occurredAt: string;
  characterId: string | null;
  opened: boolean;
  available: boolean;
  requires: string[];
  content: string | null;
}

export interface HintView {
  id: string;
  used: boolean;
  text: string | null;
}

export interface TaskView {
  id: string;
  prompt: string;
  points: number;
  solved: boolean;
  earned: number | null;
  wrongAttempts: number;
  hints: HintView[];
}

export interface CaseView {
  id: string;
  title: string;
  level: string;
  summary: string;
  briefing: string | null;
  tier: "free" | "paid";
  locked: boolean;
  estimatedMinutes: number;
  characters: { id: string; name: string; role: string }[];
  session: { state: SessionState; remainingSeconds: number; durationMinutes: number };
  score: { earned: number; max: number; percent: number; complete: boolean; certificate: { id: string; label: string } | null };
  evidence: EvidenceView[];
  tasks: TaskView[];
  site: { name: string; pages: { path: string; title: string; locked: boolean; body: string | null }[] };
  active: boolean;
}

const B = "/api/cases-lab";
const enc = encodeURIComponent;

export const listCasesLab = () => api<{ cases: CaseSummary[]; signedIn: boolean }>("GET", `${B}/cases`);
export const getCaseLab = (id: string) => api<CaseView>("GET", `${B}/cases/${enc(id)}`);
export const startCaseLab = (id: string) => api<{ ok: boolean; view: CaseView }>("POST", `${B}/cases/${enc(id)}/start`, {});
export const openEvidenceLab = (id: string, eid: string) =>
  api<{ ok: boolean; view: CaseView }>("POST", `${B}/cases/${enc(id)}/evidence/${enc(eid)}/open`, {});
export const answerTaskLab = (id: string, tid: string, answer: string) =>
  api<{ ok: boolean; correct: boolean; earned?: number; view: CaseView }>("POST", `${B}/cases/${enc(id)}/tasks/${enc(tid)}/answer`, { answer });
export const revealHintLab = (id: string, hid: string) =>
  api<{ ok: boolean; view: CaseView }>("POST", `${B}/cases/${enc(id)}/hints/${enc(hid)}`, {});
export const endCaseLab = (id: string) => api<{ ok: boolean; view: CaseView }>("POST", `${B}/cases/${enc(id)}/end`, {});
export const resetCaseLab = (id: string) => api<{ ok: boolean; view: CaseView }>("POST", `${B}/cases/${enc(id)}/reset`, {});

// رسالة عربية مفهومة لكل رمز خطأ من الخادم
export function errorText(e: unknown): string {
  if (!(e instanceof ApiError)) return "تعذر الاتصال بالخادم. حاول مرة أخرى.";
  switch (e.code) {
    case "unauthorized": return "سجّل الدخول لمتابعة القضية.";
    case "session_inactive": return "الجلسة غير نشطة. ابدأ جلسة أو أعد ضبط القضية.";
    case "session_active": return "لا يمكن إعادة الضبط أثناء الجلسة.";
    case "already_started": return "بدأت الجلسة من قبل.";
    case "already_solved": return "هذه المهمة محلولة.";
    case "locked": return "هذا العنصر مقفل حتى تفتح الأدلة المرتبطة به.";
    case "too_many_attempts": return "تجاوزت عدد المحاولات المسموح لهذه المهمة.";
    case "empty_answer": return "اكتب إجابة أولاً.";
    case "bad_request": return "الإجابة طويلة جداً.";
    case "not_found": return "العنصر غير موجود.";
    case "subscription_required": return "هذه القضية ضمن الاشتراك المدفوع.";
    default: return "حدث خطأ غير متوقع.";
  }
}
