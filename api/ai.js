// Site assistant: answers general tech questions and anything about SaTool itself.
// Provider is picked from environment variables. AI_PROVIDER can force one; AI_MODEL overrides its default model.
// With no key at all it still answers questions about the site from built-in knowledge.
import { PLANS, PACKS, AUTHOR_PERCENT, FREE_PUBLISH_DAYS } from './economy.js';
import { MISSIONS } from './missions.js';

const DEFAULT_MODEL = { freemodel: 'deepseek-v4.1-flash-1017', anthropic: 'claude-haiku-5-5', openai: 'gpt-4o-mini', gemini: 'gemini-2.0-flash' };
const PLAN_NAME = { free: 'المجانية', basic: 'الأساسية', pro: 'الاحترافية', elite: 'النخبة' };
const MAX_HISTORY = 8;
let freeModelKeyCursor = 0;

export function pickProvider(env, geminiKey) {
  const freeModelKeys = [env.FREEMODEL_API_KEY, env.FREEMODEL_API_KEY_2, env.FREEMODEL_API_KEY_3].filter((key) => typeof key === 'string' && key.trim());
  const keys = { freemodel: freeModelKeys[0], anthropic: env.ANTHROPIC_API_KEY, openai: env.OPENAI_API_KEY, gemini: geminiKey || env.GEMINI_API_KEY };
  const forced = env.AI_PROVIDER;
  const name = forced && keys[forced] ? forced : ['freemodel', 'anthropic', 'openai', 'gemini'].find((k) => keys[k]);
  return name ? { name, key: keys[name], keys: name === 'freemodel' ? freeModelKeys : [keys[name]], model: env.AI_MODEL || DEFAULT_MODEL[name] } : null;
}

async function callProvider(p, fetchImpl, system, turns) {
  if (p.name === 'freemodel') {
    const keys = p.keys?.length ? p.keys : [p.key];
    // Distribute new requests across configured keys, then fail over if a key is limited.
    const start = freeModelKeyCursor % keys.length;
    freeModelKeyCursor += 1;
    let lastStatus = 0;
    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[(start + i) % keys.length];
      const r = await fetchImpl('https://freemodel.in/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: p.model, max_tokens: 1000, messages: [{ role: 'system', content: system }, ...turns] }) });
      if (r.ok) return (await r.json()).choices?.[0]?.message?.content || '';
      lastStatus = r.status;
      // Try the next configured key when this key is invalid, forbidden, out of quota, or rate-limited.
      if (![401, 402, 403, 429].includes(r.status)) throw new Error(`freemodel ${r.status}`);
    }
    throw new Error(`freemodel ${lastStatus || 'all_keys_failed'}`);
  }
  if (p.name === 'anthropic') {
    const r = await fetchImpl('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': p.key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: p.model, max_tokens: 1000, system, messages: turns }) });
    if (!r.ok) throw new Error(`anthropic ${r.status}`);
    return (await r.json()).content?.map((c) => c.text || '').join('') || '';
  }
  if (p.name === 'openai') {
    const r = await fetchImpl('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${p.key}` },
      body: JSON.stringify({ model: p.model, max_tokens: 1000, messages: [{ role: 'system', content: system }, ...turns] }) });
    if (!r.ok) throw new Error(`openai ${r.status}`);
    return (await r.json()).choices?.[0]?.message?.content || '';
  }
  const r = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${p.model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': p.key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: turns.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] })), generationConfig: { temperature: 0.6, maxOutputTokens: 1000 } }) });
  if (!r.ok) throw new Error(`gemini ${r.status}`);
  return (await r.json()).candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export function mountAi(app, { db, auth, wrap, fetchImpl, env = process.env, geminiKey }) {
  const provider = () => pickProvider(env, geminiKey);

  async function tracks() {
    try {
      const { rows } = await db.query('SELECT data FROM learn_tracks WHERE published = 1 ORDER BY sort LIMIT 20');
      return rows.map((r) => { try { return JSON.parse(r.data).title; } catch { return null; } }).filter(Boolean);
    } catch { return []; }
  }

  // the facts the assistant may state about the site; built from the same constants the server enforces
  async function siteFacts() {
    const t = await tracks();
    const money = (n) => `$${n}`;
    return [
      'SaTool منصة عربية للأمن السيبراني والبرمجة. أقسامها:',
      `- خريطة التعلم (/roadmap): ${t.length ? `المسارات المنشورة حالياً: ${t.join('، ')}.` : 'مسارات تعليمية.'} كل درس بست مراحل مع اختبار وتطبيق عملي، واختبار لكل وحدة واختبار نهائي يمنح شهادة بها رمز QR للتحقق (/verify/رقم الشهادة). الشهادات في خزنة خاصة بالمستخدم (/certificates).`,
      '- المهام (/tasks): مهمتان يومية (إحداهما سهلة) ومهمتان أسبوعيتان وثلاث شهرية، صعبة ومكافآتها نقاط، ويتحقق منها السيرفر.',
      '- التحديات (/challenges): فريقان أزرق (دفاع) وأحمر (هجوم أخلاقي)، الاختيار نهائي. مهام فردية بالترتيب ومهام جماعية تحتاج ثلاثة أعضاء مختلفين، ودردشة عامة ودردشة لكل فريق.',
      '- عجلة الحظ (/roulette): دورة واحدة يومياً بجوائز صغيرة من 0 إلى 100 نقطة.',
      '- أدوات المجتمع (/community-tools): أعضاء ينشرون أدوات مجانية أو مدفوعة بالنقاط. النشر لمشتركي احترافي فما فوق بلا حد، والمجانية والأساسية أداة كل ' + FREE_PUBLISH_DAYS + ' أيام. عند بيع أداة: ' + AUTHOR_PERCENT + '% لصاحبها و5% للإدارة و5% للخزينة. شحن النقاط غير خاضع لضريبة.',
      '- منشئ الملفات (/file-creator) والمحرر البرمجي (/code-editor) والدعم الفني (/support): التذاكر خاصة بين صاحبها والإدارة فقط.',
      `- الخطط: ${Object.entries(PLANS).map(([id, p]) => (p.days ? `${PLAN_NAME[id]} ${p.days} يوماً بـ ${p.points} نقطة أو ${money(p.usd)}` : `${PLAN_NAME[id]} مجانية دائماً`)).join('، ')}. الدفع بالدولار يتم عبر واتساب مع الإدارة.`,
      `- شحن النقاط (/recharge): ${PACKS.map((p) => `${p.points} نقطة بـ ${money(p.usd)}`).join('، ')}. أقصى كمية شراء 25000 نقطة.`,
      `- مكافآت المهام: ${MISSIONS.map((m) => `${m.title} (${m.reward} نقطة)`).join('، ')}.`,
    ].join('\n');
  }

  // used when no provider is configured, so the assistant is still useful for site questions
  const TOPICS = [
    [/خطط|خط[ةه]|اشتراك|plan|احترافي|نخبة/i, 'plans'], [/شحن|نقاط|سعر|recharge|دولار|واتس/i, 'recharge'], [/شهاد|qr|تحقق/i, 'cert'],
    [/تحدي|فريق|challenge/i, 'challenges'], [/مهم[ةه]|يومي|اسبوع|أسبوع|شهري|mission/i, 'tasks'], [/أدوات المجتمع|ادوات المجتمع|انشر|نشر|بيع/i, 'community'],
    [/تعلم|درس|مسار|roadmap|اختبار/i, 'learn'], [/عجل|روليت|حظ/i, 'roulette'], [/دعم|تذكر|مشكل/i, 'support'],
  ];
  const sections = (facts) => Object.fromEntries([['plans', 'الخطط'], ['recharge', 'شحن النقاط'], ['cert', 'الشهادات'], ['challenges', 'التحديات'], ['tasks', 'المهام'], ['community', 'أدوات المجتمع'], ['learn', 'خريطة التعلم'], ['roulette', 'عجلة الحظ'], ['support', 'الدعم']].map(([k, w]) => [k, facts.split('\n').filter((l) => l.includes(w) || (k === 'cert' && l.includes('شهاد')))]));
  async function offline(q) {
    const facts = await siteFacts();
    const hit = TOPICS.find(([re]) => re.test(q));
    const lines = hit ? sections(facts)[hit[1]] : [];
    if (!lines?.length) return 'المساعد الذكي العام غير مفعّل حالياً، لكن أستطيع الإجابة عن أقسام الموقع. اسأل مثلاً عن الخطط أو شحن النقاط أو المهام أو التحديات أو الشهادات أو أدوات المجتمع.';
    return lines.join('\n');
  }

  const use = new Map();
  app.get('/api/ai/status', auth, wrap(async (_req, res) => { const p = provider(); res.json({ enabled: Boolean(p), provider: p?.name || null }); }));

  app.post('/api/ai/ask', auth, wrap(async (req, res) => {
    const q = req.body?.question;
    if (typeof q !== 'string' || !q.trim() || q.length > 2000) return res.status(400).json({ error: 'invalid_question' });
    const now = Date.now();
    const recent = (use.get(req.user.id) || []).filter((t) => now - t < 3_600_000);
    if (recent.length >= 30) return res.status(429).json({ error: 'rate_limited' });
    recent.push(now); use.set(req.user.id, recent);
    const p = provider();
    if (!p) return res.json({ answer: await offline(q), provider: null });
    const hist = Array.isArray(req.body?.history) ? req.body.history.filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string').slice(-MAX_HISTORY).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) })) : [];
    while (hist.length && hist[0].role !== 'user') hist.shift();
    const merged = []; // providers require alternating roles
    for (const m of [...hist, { role: 'user', content: q.trim() }]) { if (merged.length && merged[merged.length - 1].role === m.role) merged[merged.length - 1].content += `\n${m.content}`; else merged.push({ ...m }); }
    const me = req.user;
    const plan = (await db.query('SELECT plan FROM user_plans WHERE user_id = $1 AND (expires_at IS NULL OR expires_at > $2)', [me.id, new Date().toISOString()]).catch(() => ({ rows: [] }))).rows[0]?.plan || 'free';
    const system = [
      'أنت مساعد SaTool الذكي، شخصيتك ودودة وطبيعية وواعية بسياق المحادثة، ولست روبوت خدمة عملاء يكرر عبارات جاهزة. تحدث مع المستخدم بشكل إنساني محترم وبأسلوب خليجي/عربي بسيط يناسب طريقته، واستخدم الفصحى عند الشرح التقني.',
      'افهم الأحاديث اليومية والمجاملات: إذا قال المستخدم السلام أو كيف الحال أو شكراً، رد عليه برد طبيعي قصير ومناسب، ولا تحوّل كل مجاملة إلى عرض خدمات أو قائمة خيارات. لا تكرر الترحيب أو سؤال كيف أساعدك في كل رسالة، ولا تكرر اسمه دون حاجة.',
      'كن متفاعلاً: تذكّر موضوع المحادثة القريب، اسأل سؤال توضيح واحداً فقط إذا احتجت، وناقش رأي المستخدم باحترام. لا تبالغ في المدح ولا تدّعِ مشاعر أو تجارب بشرية. اجعل الرد قصيراً في الدردشة العادية، ومنظماً ومفصلاً عندما يطلب شرحاً أو خطوات.',
      'اكتب Markdown نظيفاً عند الحاجة: عناوين قصيرة، نقاط واضحة، وجداول فقط عندما تفيد. لا تضع رموز Markdown مهروبة أو تكرر النص نفسه.',
      'أنت خبير في البرمجة والأمن السيبراني الدفاعي والتعليمي، وتعرف منصة SaTool جيداً. ساعد المستخدم خطوة بخطوة وبأمثلة مناسبة لمستواه.',
      'إذا سأل المستخدم عن المنصة (أسعار، خطط، أقسام، قواعد) فاعتمد فقط على الحقائق أدناه ولا تخترع ميزة أو سعراً غير مذكور؛ وإن لم تجد الجواب قل ذلك بوضوح.',
      'ساعد في الأمن السيبراني الدفاعي والتعليمي. ارفض كتابة برمجيات خبيثة أو إرشاد لاختراق أنظمة دون تصريح.',
      `المستخدم: ${me.display_name || me.username}، خطته: ${PLAN_NAME[plan] || plan}، رصيده ${me.points} نقطة.`,
      'حقائق المنصة:', await siteFacts(),
    ].join('\n');
    try { res.json({ answer: (await callProvider(p, fetchImpl, system, merged)) || 'لم أستطع صياغة إجابة، أعد المحاولة.', provider: p.name }); }
    catch (e) { console.error('ai', e.message); res.status(502).json({ error: 'ai_failed' }); }
  }));
}
