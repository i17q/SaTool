// Paid scenario content is kept out of public source control. It can come from two private places:
// - BOUNTY_SCENARIOS_JSON (environment variable), and
// - a Render Secret File (default /etc/secrets/BOUNTY_SCENARIOS_JSON, override with BOUNTY_EXTRA_SCENARIOS_FILE).
// Environment entries win when the same id appears in both.
import fs from 'node:fs';
import { parseScenarioList } from './bounty-scenario-check.js';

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
const seen = new Set(fromEnv.targets.map((s) => s?.id));
const extra = fromFile.targets.filter((s) => !seen.has(s?.id));

export const BOUNTY_TARGETS = [...fromEnv.targets, ...extra];
export const BOUNTY_LOAD_ERROR = fromEnv.error || fromFile.error || null;
const problems = [...(fromEnv.problems || []), ...(fromFile.problems || [])];

// Report problems at boot without removing anything: a live scenario that is slightly off keeps working.
if (BOUNTY_LOAD_ERROR) console.warn(`[bounty-lab] ${BOUNTY_LOAD_ERROR}`);
for (const p of problems) console.warn(`[bounty-lab] scenario ${p.id || `#${p.index}`}: ${p.problems.join('؛ ')}`);
