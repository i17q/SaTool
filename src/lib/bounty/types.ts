// Bounty Lab content model. Every scenario is a closed, fictional, text-only simulation:
// no real hosts, accounts, credentials or working attack code. The learner reasons about a described
// situation and writes findings and fixes.
export type Level = "مبتدئ" | "متوسط" | "متقدم";

export interface Mission {
  id: string;                       // unique inside the scenario, e.g. "m1"
  title: string;
  brief: string;                    // the fictional situation, 3-6 sentences
  background: string[];             // technical background and core concepts, 3-5 short paragraphs
  steps: string[];                  // safe analysis steps the learner follows (reading/reasoning, never attacking), 4-7 steps
  hints: [string, string, string];  // progressive: nudge, stronger clue, almost the answer
  example: { title: string; body: string }; // a worked example on a DIFFERENT fictional system than the mission itself
  criteria: string[];               // completion checklist the learner self-verifies, 3-5 items
  summary: string[];                // what to take away, 3-4 points shown after completion
  skills: string[];                 // 2-4 short skill names gained
}

export interface Scenario {
  id: string;
  name: string;                     // fictional company
  ar: string;                       // Arabic descriptor
  category: string;
  industry: string;
  level: Level;
  duration: string;
  tags: string[];
  description: string;
  scope: string[];                  // rules and boundaries
  learning: string[];               // learning goals
  intro: string[];                  // longer scenario explainer, 2-4 paragraphs
  glossary: { term: string; def: string }[]; // 4-6 terms used in this scenario
  refs: { name: string; url: string }[];     // 2-4 trusted references (OWASP, MITRE CWE, PortSwigger, ...)
  missions: Mission[];              // exactly 3
}
