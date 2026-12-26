// SaTool Security AI: a separate client that uses FREEMODEL_API_KEY4 only.
// General AI (api/ai.js) is untouched and does not read this key.
const ENDPOINT = 'https://freemodel.in/v1/chat/completions';
const DEFAULT_MODEL = 'deepseek-v4.1-flash-1017';

export function securityAiConfig(env) {
  const key = typeof env.FREEMODEL_API_KEY4 === 'string' ? env.FREEMODEL_API_KEY4.trim() : '';
  return key ? { key, model: env.SECURITY_AI_MODEL || DEFAULT_MODEL, endpoint: ENDPOINT } : null;
}

async function call(cfg, messages, fetchImpl, maxTokens = 800) {
  const t0 = Date.now();
  try {
    const r = await fetchImpl(cfg.endpoint, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({ model: cfg.model, max_tokens: maxTokens, temperature: 0, messages }) });
    const latencyMs = Date.now() - t0;
    if (!r.ok) return { ok: false, status: r.status, latencyMs, error: `upstream_${r.status}` };
    const data = await r.json();
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) return { ok: false, status: r.status, latencyMs, error: 'empty_response' };
    return { ok: true, status: r.status, latencyMs, text, tokens: data?.usage?.total_tokens ?? null, usage: data?.usage ?? null };
  } catch (err) {
    return { ok: false, status: 0, latencyMs: Date.now() - t0, error: 'network_error' };
  }
}

// Shared chat entry point for SaTool Security AI features, including case final grading.
export async function securityAiChat(env, messages, fetchImpl = fetch, maxTokens = 900) {
  const cfg = securityAiConfig(env);
  if (!cfg) return { ok: false, error: 'not_configured' };
  const result = await call(cfg, messages, fetchImpl, maxTokens);
  return { ...result, model: cfg.model };
}

// Real connection test: a tiny request that must come back with content. Never returns the key.
export async function testSecurityAi(env, fetchImpl = fetch) {
  const cfg = securityAiConfig(env);
  if (!cfg) return { ok: false, configured: false, error: 'not_configured' };
  const r = await call(cfg, [{ role: 'user', content: 'Reply with the single word OK.' }], fetchImpl);
  return { configured: true, model: cfg.model, ok: r.ok, status: r.status, latencyMs: r.latencyMs, error: r.error || null };
}

// Explains real scanner findings. Only the findings list is sent, never the tool's source code.
export async function explainFindings(env, findings, fetchImpl = fetch) {
  const cfg = securityAiConfig(env);
  if (!cfg) return { ok: false, error: 'not_configured' };
  const compact = findings.slice(0, 40).map((f) => ({ engine: f.engine, rule: f.rule, severity: f.severity, file: f.file, line: f.line, message: f.message }));
  const messages = [
    { role: 'system', content: 'You are SaTool Security AI. Explain the given static-analysis findings in Arabic: what each issue means, its risk, and a safe fix. Do not invent findings that are not in the list.' },
    { role: 'user', content: JSON.stringify(compact) },
  ];
  const r = await call(cfg, messages, fetchImpl);
  return { ...r, model: cfg.model };
}
