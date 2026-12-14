// Paid scenario content is kept out of public source control. It can come from two private places:
// - BOUNTY_SCENARIOS_JSON (environment variable), and
// - a Render Secret File (default /etc/secrets/BOUNTY_SCENARIOS_JSON, override with BOUNTY_EXTRA_SCENARIOS_FILE).
// When the same id appears in both, the secret file wins: it is the managed, validated source.
// Environment entries are a fallback for ids the file does not define.
import fs from 'node:fs';
import { parseScenarioList } from './bounty-scenario-check.js';
import { describeProblems, formatProblem, summarizeSources } from './bounty-diagnostics.js';

const EXTRA_FILE = process.env.BOUNTY_EXTRA_SCENARIOS_FILE || '/etc/secrets/BOUNTY_SCENARIOS_JSON';

function readExtra() {
  try {
    if (!fs.existsSync(EXTRA_FILE)) return { targets: [], error: null, problems: [] };
    return parseScenarioList(fs.readFileSync(EXTRA_FILE, 'utf8'));
  } catch {
    return { targets: [], error: `تعذر قراءة ملف السيناريوهات الإضافي ${EXTRA_FILE}`, problems: [] };
  }
}

const fromEnv = parseScenarioList(process.env.BOUNTY_SCENARIOS_JSON);
const fromFile = readExtra();
const seen = new Set(fromFile.targets.map((s) => s?.id));
const envOnly = fromEnv.targets.filter((s) => !seen.has(s?.id));

export const BOUNTY_TARGETS = [...fromFile.targets, ...envOnly];
export const BOUNTY_LOAD_ERROR = fromEnv.error || fromFile.error || null;
// Report problems at boot without removing anything: a live scenario that is slightly off keeps working.
// Every line says where the scenario came from, so the server log shows which source is actually served.
if (BOUNTY_LOAD_ERROR) console.warn(`[bounty-lab] ${BOUNTY_LOAD_ERROR}`);
const summary = summarizeSources({ envTargets: fromEnv.targets, fileTargets: fromFile.targets, activeTargets: BOUNTY_TARGETS });
console.warn(`[bounty-lab] sources env=${summary.envCount} file=${summary.fileCount} overriddenByFile=${summary.overriddenByFile} envOnly=${summary.envOnly} active=${summary.activeTotal} activeFromFile=${summary.activeFromFile}`);
for (const d of describeProblems('environment', fromEnv.targets, fromEnv.problems)) console.warn(formatProblem(d));
for (const d of describeProblems('file', fromFile.targets, fromFile.problems)) console.warn(formatProblem(d));
