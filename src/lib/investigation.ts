// Client for the Bounty Lab v2 investigation API (api/bounty-v2.js).
// The server is the source of truth: this module only shapes requests and responses.
import { api } from "./api";

export type CaseTier = "free" | "paid";
export type TaskKind = "analysis" | "hypothesis" | "link" | "timeline" | "conclusion";

export type CaseSummary = {
  id: string; title: string; summary: string; kind: string; level: string; difficulty: number;
  tier: CaseTier; pointsTotal: number; locked: boolean;
  progress: { status: string; score: number; accuracy: number } | null;
};

export type Character = { id: string; name: string; role: string; bio: string };

export type EvidenceItem = {
  id: string; opened: boolean; available: boolean;
  title?: string; kind?: string; characterId?: string | null; occurredAt?: string | null; content?: string;
};

export type TaskItem = {
  id: string; kind: TaskKind; title: string; brief: string; points: number;
  hintsAvailable: number; solved: boolean; attempts: number;
};

export type NoteItem = { id: string; text: string };
export type HypothesisItem = { id: string; text: string; status: "open" | "supported" | "rejected" };
export type LinkItem = { from: string; to: string; label?: string };
export type TimelineItem = { evidenceId: string; note: string };

export type Progress = {
  status: string; score: number; accuracy: number; opened: string[];
  notes: NoteItem[]; hypotheses: HypothesisItem[]; links: LinkItem[]; timeline: TimelineItem[];
  hintsUsed: Record<string, number>; taskPoints: Record<string, { awarded: number; firstTry: boolean }>; completedAt: string | null;
};

export type CaseDetail = {
  id: string; title: string; summary: string; kind: string; level: string; difficulty: number;
  tier: CaseTier; pointsTotal: number; locked: boolean;
  background?: string; goals?: string[]; scope?: string[];
  characters?: Character[]; evidence?: EvidenceItem[]; tasks?: TaskItem[];
  progress: Progress | null;
};

export type SubmitResult = {
  correct: boolean; attempts?: number; remainingAttempts?: number;
  awarded?: number; explanation?: string; alreadySolved?: boolean;
  score?: number; feedback?: string;
};

export type CompleteResult = {
  status: string; tasks: number; score: number; accuracy: number;
  certificate: { certNo: string; issuedAt: string; caseId: string } | null;
  certificateReason: string | null; minAccuracy: number;
};

export type Certificate = { certNo: string; caseId: string; score: number; accuracy: number; issuedAt: string };

const B = "/api/bounty-lab/v2";
const enc = encodeURIComponent;

export const listCases = () => api<{ cases: CaseSummary[]; loggedIn: boolean }>("GET", `${B}/cases`);
export const getCase = (id: string) => api<CaseDetail>("GET", `${B}/cases/${enc(id)}`);
export const startCase = (id: string) => api<{ progress: Progress }>("POST", `${B}/cases/${enc(id)}/start`, {});
export const openEvidence = (id: string, eid: string) =>
  api<{ evidence: EvidenceItem; progress: Progress }>("POST", `${B}/cases/${enc(id)}/evidence/${enc(eid)}/open`, {});
export const saveProgress = (id: string, body: Partial<Pick<Progress, "notes" | "hypotheses" | "links" | "timeline">>) =>
  api<{ progress: Progress }>("PUT", `${B}/cases/${enc(id)}/progress`, body);
export const getHint = (id: string, tid: string, level: number) =>
  api<{ level: number; total: number; text: string }>("POST", `${B}/cases/${enc(id)}/tasks/${enc(tid)}/hint`, { level });
export const submitTask = (id: string, tid: string, answer: unknown) =>
  api<SubmitResult>("POST", `${B}/cases/${enc(id)}/tasks/${enc(tid)}/submit`, { answer });
export const completeCase = (id: string) => api<CompleteResult>("POST", `${B}/cases/${enc(id)}/complete`, {});
export const myCertificates = () => api<{ certificates: Certificate[] }>("GET", `${B}/certificates`);

// ---------- lab: a simulated target per case, open for a limited time ----------
export type LabState = { active: boolean; url: string; expiresAt: string | null; remainingSeconds: number };
export type LabSite = {
  site: { name: string; summary: string };
  staff: { id: string; name: string; role: string }[];
  records: { id: string; title: string; kind: string; content: string; occurredAt: string | null; characterId: string | null }[];
  session: LabState;
};
export const labStatus = (id: string) => api<LabState>("GET", `${B}/cases/${enc(id)}/lab`);
export const startLab = (id: string) => api<LabState>("POST", `${B}/cases/${enc(id)}/lab/start`, {});
export const stopLab = (id: string) => api<LabState>("POST", `${B}/cases/${enc(id)}/lab/stop`, {});
export const labSite = (id: string) => api<LabSite>("GET", `${B}/cases/${enc(id)}/lab/site`);
