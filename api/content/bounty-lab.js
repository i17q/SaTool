// Paid scenario content is stored in Render's private environment configuration, not in public source control.
import { parseScenarioList } from './bounty-scenario-check.js';
const result = parseScenarioList(process.env.BOUNTY_SCENARIOS_JSON);
export const BOUNTY_TARGETS = result.targets;
export const BOUNTY_LOAD_ERROR = result.error;
// Report problems at boot without removing anything: a live scenario that is slightly off keeps working.
if (result.error) console.warn(`[bounty-lab] ${result.error}`);
for (const p of result.problems || []) console.warn(`[bounty-lab] scenario ${p.id || `#${p.index}`}: ${p.problems.join('؛ ')}`);
