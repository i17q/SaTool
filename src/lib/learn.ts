// Types shared by the learning pages. Content and grading live on the server (api/learn.js).
export type Level = "beginner" | "intermediate" | "advanced" | "expert" | "specialist" | "master";
export const LEVEL_NAME: Record<Level, string> = { beginner: "مبتدئ", intermediate: "متوسط", advanced: "متقدم", expert: "خبير", specialist: "متخصص", master: "احترافي" };
export const LEVEL_COLOR: Record<Level, string> = {
  beginner: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
  intermediate: "text-sky-400 bg-sky-500/10 border-sky-500/30",
  advanced: "text-violet-400 bg-violet-500/10 border-violet-500/30",
  expert: "text-amber-400 bg-amber-500/10 border-amber-500/30",
  specialist: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
  master: "text-rose-400 bg-rose-500/10 border-rose-500/30",
};

export interface TrackCard { id: string; title: string; description: string; icon: string; level: Level; category: string; units: number; lessons: number; minutes: number; done: number; certified: boolean; points: number }
export interface LessonProgress { best: number; done: boolean; seconds: number; lab: boolean; at?: string | null }
export interface ExamProgress { best: number; passed: boolean; attempts: number; at?: string | null; certNo?: string | null }
export interface TrackDetail {
  track: { id: string; title: string; description: string; icon: string; level: Level; goals: string[]; skills: string[]; requirements: string; points: number; visual?: { layout: 'board'|'grid'|'timeline'; theme: 'cyber'|'blueprint'|'minimal'; accent: 'cyan'|'blue'|'violet'|'amber' } };
  units: { id: string; title: string; state: { lessonsDone: boolean; examOpen: boolean; examPassed: boolean }; exam: ExamProgress | null;
    lessons: { id: string; title: string; minutes: number; level: Level; quiz: number; hasLab: boolean; hasExercises?: boolean; labPremium?: boolean; labLocked?: boolean; contentPremium?: boolean; contentLocked?: boolean; unlocked: boolean; progress: LessonProgress | null }[] }[];
  final: { open: boolean; best?: number; passed?: boolean; attempts?: number; certNo?: string | null; at?: string | null };
  passPercent: number;
}
export interface Section { title: string; body: string[]; example?: string; code?: string; note?: string; image?: string; imageCaption?: string; video?: string; table?: { head: string[]; rows: string[][] } }
export type Activity =
  | { type: "match"; title: string; pairs: { left: string; right: string }[] }
  | { type: "order"; title: string; items: string[] }
  | { type: "sort"; title: string; buckets: { name: string; items: string[] }[] };
export interface Question { id: string; type: "mcq" | "tf" | "order"; q: string; options: { i: number; t: string }[] }
export interface LabStep { type: string; q: string; options: string[]; answer: number; why: string }
export interface PublicLabStep { id: string; q: string; options: { i: number; t: string }[] }
export interface Lesson {
  id: string; trackId: string; title: string; minutes: number; level: Level; intro: string; goals: string[]; prereqs: string[];
  sections: Section[]; terms: { term: string; def: string }[]; summary: string[]; cards: { front: string; back: string }[];
  activity?: Activity; contentLocked?: boolean; labLocked?: boolean; requiredPlan?: string | null; lab?: { title: string; scenario: string; steps: PublicLabStep[] };
  exercises?: { kind?: "py" | "web"; title: string; task: string; starter: string; expected?: string; hint: string; hints?: string[]; solution?: string; hasSolution?: boolean; tries?: number; done?: boolean; checks?: { sel: string; msg: string; count?: number; text?: string; css?: Record<string, string>; attr?: Record<string, string>; click?: string }[] }[];
}
export interface GradeDetail { id: string; ok: boolean; why: string; q: string; correct?: string | string[] }
export interface GradeResult { score: number; passed: boolean; passPercent: number; detail: GradeDetail[]; reward: number; points?: number; certNo?: string | null }
import { api } from "./api";
import type { CertInfo } from "@/components/LearnCertificate";
export type StoredCert = CertInfo & { trackId: string };
export const myCertificates = () => api<{ certificates: StoredCert[] }>("GET", "/api/learn/certificates").then((r) => r.certificates);

export interface SpecCard { id: string; cat: string; ar: string; en: string; icon: string; level: Level; levels?: Level[]; hours: number; desc: string; available: boolean; maintenance: boolean; lessons: number; done: number; next?: { trackId: string; lessonId: string; title: string; minutes: number } | null; practice?: { done: number; total: number } }
export interface SpecList { categories: { id: string; name: string }[]; max: number; core: string; plan: string[]; specs: SpecCard[] }
export interface SpecDetail {
  spec: SpecCard & { goals: string[]; skills: string[]; prereqs: { id: string; ar: string }[] };
  stats: { practice?: { done: number; total: number }; units: number; lessons: number; done: number; minutes: number; labs: number; quizzes: number; exams: number };
  curriculum: { id: string; title: string; level: Level; goals: string[]; skills: string[]; requirements: string; visual?: { layout: 'board'|'grid'|'timeline'; theme: 'cyber'|'blueprint'|'minimal'; accent: 'cyan'|'blue'|'violet'|'amber' }; final: boolean;
    units: { id: string; title: string; lessons: { id: string; title: string; minutes: number; done: boolean; hasLab: boolean; hasExercises?: boolean; quiz: number }[] }[] }[];
  inPlan: boolean; core: boolean; planFull: boolean;
}

export interface ProfileData {
  id: number; username: string; displayName: string; bio: string; role: string; avatarV: number; joinedAt: string;
  streak?: { current: number; best: number };
  level: { level: number; xp: number; from: number; to: number; pct: number }; tier: { name: string; icon: string }; rank: number; members: number;
  stats: { points: number; certificates: number; messages: number; contests: number; tools: number; lessons: number; pyTasks: number };
  specs: { main: { id: string; ar: string; icon: string; lessons: number; done: number; maintenance: boolean }; extra: { id: string; ar: string; icon: string; lessons: number; done: number; maintenance: boolean }[] };
  skills: string[]; badges: { id: string; icon: string; name: string; on: boolean }[]; certificates: { no: string; title: string; at: string }[];
  activity?: { messages: { text: string; at: string }[]; tools: { name: string; at: string; hasFile: boolean }[]; contests: { event: string; status: string; at: string }[]; certificates: { no: string; title: string; at: string }[] };
  privacy?: string; isMe?: boolean;
}
