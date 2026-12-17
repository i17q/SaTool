// AI usage metering, daily token cap and reservations. Every AI call goes through run().
//
// run() reserves an estimate against the daily cap (checked and reserved inside one serial queue, so
// parallel calls in this process cannot all pass the same check), calls the provider, then writes one
// row to ai_usage_logs with status:
//   ok             provider returned usage; tokens = its total
//   usage_unknown  provider returned no usage; tokens = the estimate (charged, so the cap still holds)
//   failed         provider or network error; tokens = 0
// The cap applies only when settings.enabled is true and dailyTokens > 0. Usage is recorded either way.
// Atomicity is per process: the app runs as one web instance (see docs/entitlements.md).

export class AiBudgetError extends Error {
  constructor() { super('ai_budget_reached'); this.code = 'ai_budget_reached'; }
}

// Rough, conservative token estimate: about 2 characters per token, plus the output cap.
export const estimateTokens = (chars, maxOutput) => Math.ceil(chars / 2) + maxOutput;

// input and output tokens as the provider names them (OpenAI-style, Anthropic-style, Gemini-style)
const splitOf = (usage) => {
  if (!usage || typeof usage !== 'object') return { input: null, output: null };
  const input = usage.prompt_tokens ?? usage.input_tokens ?? null;
  const output = usage.completion_tokens ?? usage.output_tokens ?? null;
  return { input: Number.isFinite(input) ? input : null, output: Number.isFinite(output) ? output : null };
};

const tokensOf = (usage) => {
  if (!usage || typeof usage !== 'object') return 0;
  return Number(usage.total_tokens ?? ((usage.prompt_tokens || 0) + (usage.completion_tokens || 0))) || 0;
};

export function makeAiMeter({ db, pconfig }) {
  const dayPrefix = () => `${new Date().toISOString().slice(0, 10)}%`;
  const monthPrefix = () => `${new Date().toISOString().slice(0, 7)}%`;
  let inFlight = 0; // estimated tokens of calls still running in this process
  let queue = Promise.resolve();
  const serial = (fn) => { const run = queue.then(fn); queue = run.catch(() => {}); return run; };

  const settings = async () => {
    const c = (await pconfig.get('ai_budget', {})) || {};
    return { enabled: c.enabled === true, dailyTokens: Math.max(0, Number(c.dailyTokens) || 0) };
  };
  const sumFor = async (prefix) => Number((await db.query(
    'SELECT COALESCE(SUM(tokens), 0) AS t FROM ai_usage_logs WHERE created_at LIKE $1', [prefix])).rows[0]?.t || 0);

  const reserve = (estimate) => serial(async () => {
    const s = await settings();
    if (s.enabled && s.dailyTokens > 0) {
      const used = await sumFor(dayPrefix());
      if (used + inFlight + estimate > s.dailyTokens) throw new AiBudgetError();
    }
    inFlight += estimate;
  });

  const finish = ({ purpose, model, estimate, jobId, status, tokens, input = null, output = null }) => serial(async () => {
    inFlight = Math.max(0, inFlight - estimate);
    await db.query(
      'INSERT INTO ai_usage_logs (job_id, purpose, model, status, tokens, input_tokens, output_tokens, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      [jobId ?? null, purpose, model || null, status, tokens, input, output, new Date().toISOString()]);
  });

  return {
    AiBudgetError,
    // fn() must return { value, usage }. Throwing marks the call as failed and rethrows.
    async run({ purpose, model, estimate, jobId = null, fn }) {
      const est = Math.max(1, Math.ceil(estimate || 1));
      await reserve(est);
      let out;
      try {
        out = await fn();
      } catch (e) {
        await finish({ purpose, model, estimate: est, jobId, status: 'failed', tokens: 0 });
        throw e;
      }
      const total = tokensOf(out?.usage);
      const { input, output } = splitOf(out?.usage);
      if (total > 0) await finish({ purpose, model, estimate: est, jobId, status: 'ok', tokens: total, input, output });
      else await finish({ purpose, model, estimate: est, jobId, status: 'usage_unknown', tokens: est });
      return out.value;
    },

    async settings() { return settings(); },
    async setSettings(next) {
      const cur = await settings();
      const merged = { enabled: typeof next.enabled === 'boolean' ? next.enabled : cur.enabled, dailyTokens: next.dailyTokens ?? cur.dailyTokens };
      await pconfig.set('ai_budget', merged);
      return merged;
    },

    // what the admin panel shows: today, this month, per service, and the data-quality counts
    async stats() {
      const s = await settings();
      const rowsFor = async (prefix) => (await db.query(
        'SELECT purpose, status, COUNT(*) AS n, COALESCE(SUM(tokens), 0) AS t, COALESCE(SUM(input_tokens), 0) AS i, COALESCE(SUM(output_tokens), 0) AS o FROM ai_usage_logs WHERE created_at LIKE $1 GROUP BY purpose, status',
        [prefix])).rows;
      const summarize = (rows) => {
        const byService = {}; const total = { calls: 0, ok: 0, failed: 0, usageUnknown: 0, tokens: 0, inputTokens: 0, outputTokens: 0 };
        for (const r of rows) {
          const svc = byService[r.purpose] || (byService[r.purpose] = { service: r.purpose, calls: 0, ok: 0, failed: 0, usageUnknown: 0, tokens: 0, inputTokens: 0, outputTokens: 0 });
          const n = Number(r.n) || 0; const t = Number(r.t) || 0; const i = Number(r.i) || 0; const o = Number(r.o) || 0;
          svc.calls += n; svc.tokens += t; total.calls += n; total.tokens += t;
          svc.inputTokens += i; svc.outputTokens += o; total.inputTokens += i; total.outputTokens += o;
          if (r.status === 'ok') { svc.ok += n; total.ok += n; }
          else if (r.status === 'failed') { svc.failed += n; total.failed += n; }
          else if (r.status === 'usage_unknown') { svc.usageUnknown += n; total.usageUnknown += n; }
        }
        return { total, byService: Object.values(byService).sort((a, b) => b.tokens - a.tokens) };
      };
      const day = summarize(await rowsFor(dayPrefix()));
      const month = summarize(await rowsFor(monthPrefix()));
      return {
        enabled: s.enabled, dailyTokens: s.dailyTokens, capActive: s.enabled && s.dailyTokens > 0,
        reservedNow: inFlight,
        today: day, month,
        usedToday: day.total.tokens, usedMonth: month.total.tokens,
      };
    },
  };
}
