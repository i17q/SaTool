// Paid scenario content is stored in Render's private environment configuration, not in public source control.
let parsed = [];
try { parsed = JSON.parse(process.env.BOUNTY_SCENARIOS_JSON || '[]'); } catch { parsed = []; }
export const BOUNTY_TARGETS = Array.isArray(parsed) ? parsed : [];
