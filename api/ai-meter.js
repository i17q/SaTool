// AI token metering and a daily token cap, shared by every AI call in the app.
// Usage rows go to ai_usage_logs (purpose = service name, job_id empty for non-scan services).
// The cap is read from private config key `ai_budget` as { dailyTokens }. 0 or missing = no cap.
// The check reads the day's total before a call; parallel calls can overshoot it slightly.
export function makeAiMeter({ db, pconfig }) {
  const today = () => new Date().toISOString().slice(0, 10);
  const tokensOf = (usage) => {
    if (!usage || typeof usage !== 'object') return 0;
    return Number(usage.total_tokens ?? ((usage.prompt_tokens || 0) + (usage.completion_tokens || 0))) || 0;
  };
  const usedToday = async () => Number((await db.query(
    'SELECT COALESCE(SUM(tokens), 0) AS t FROM ai_usage_logs WHERE created_at LIKE $1', [`${today()}%`])).rows[0]?.t || 0);
  const capOf = async () => Number((await pconfig.get('ai_budget', {}))?.dailyTokens) || 0;
  return {
    capOf,
    usedToday,
    async setCap(n) {
      await pconfig.set('ai_budget', { dailyTokens: n });
    },
    async allow() {
      const cap = await capOf();
      return cap <= 0 || (await usedToday()) < cap;
    },
    async record(purpose, usage, model, status = 'ok') {
      const t = tokensOf(usage);
      await db.query(
        'INSERT INTO ai_usage_logs (job_id, purpose, model, status, tokens, created_at) VALUES (NULL, $1, $2, $3, $4, $5)',
        [purpose, model || null, status, t || null, new Date().toISOString()]);
    },
    async breakdownToday() {
      const rows = (await db.query(
        'SELECT purpose, COUNT(*) AS calls, COALESCE(SUM(tokens), 0) AS tokens FROM ai_usage_logs WHERE created_at LIKE $1 GROUP BY purpose', [`${today()}%`])).rows;
      return rows.map((r) => ({ service: r.purpose, calls: Number(r.calls) || 0, tokens: Number(r.tokens) || 0 }));
    },
    tokensOf,
  };
}
