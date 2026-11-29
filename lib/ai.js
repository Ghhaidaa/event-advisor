'use strict';
/* الذكاء الاصطناعي من الخادم (المفاتيح لا تصل للمتصفح). يدعم مزوّدين:
   - Anthropic Claude: ANTHROPIC_API_KEY  ·  ANTHROPIC_MODEL (افتراضي claude-haiku-5-5)
   - Google Gemini (فيه خطة مجانية): GEMINI_API_KEY  ·  GEMINI_MODEL (افتراضي gemini-flash-latest)
   AI_PROVIDER: auto (افتراضي: Claude أولًا، وإذا رصيده خالص أو رُفض نكمّل بـ Gemini) أو anthropic أو gemini */
const { requestJson, ProviderError } = require('./http');

const env = k => String(process.env[k] || '').trim();
const BASE = () => env('ANTHROPIC_BASE') || 'https://api.anthropic.com';
const GBASE = () => env('GEMINI_BASE') || 'https://generativelanguage.googleapis.com';
const key = () => env('ANTHROPIC_API_KEY');
const gkey = () => env('GEMINI_API_KEY');
const model = () => env('ANTHROPIC_MODEL') || 'claude-haiku-5-5';
const mode = () => (env('AI_PROVIDER') || 'auto').toLowerCase();
/* أصل | ASL: نموذج SAAI السعودي (saai-sa/ASL-4B-v1)، يُخدم عبر أي واجهة متوافقة مع OpenAI:
   مساحة Hugging Face فيها llama.cpp (مجلد hf-space)، أو Inference Endpoint، أو vLLM.
   ASL_BASE_URL (مثل https://USER-asl.hf.space) · ASL_API_KEY · ASL_MODEL (افتراضي saai-sa/ASL-4B-v1) */
const aslBase = () => env('ASL_BASE_URL').replace(/\/+$/, '').replace(/\/v1$/, '');
const hasAsl = () => !!aslBase();

const hasClaude = () => !!key() && mode() !== 'gemini';
const hasGemini = () => !!gkey() && mode() !== 'anthropic';
function configured() { return hasAsl() || hasClaude() || hasGemini(); }
function providers() { return { asl: hasAsl(), anthropic: hasClaude(), gemini: hasGemini() }; }

function toMessages(input) {
  if (typeof input === 'string') return [{ role: 'user', content: input }];
  if (!Array.isArray(input) || !input.length) throw new ProviderError('الذكاء الاصطناعي: لا يوجد نص.', { code: 'bad_request' });
  return input.slice(-20).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 60000) }));
}

/* ---------- Anthropic ---------- */
/* نرسل المفتاح بـ Authorization: Bearer، وإذا رُفض بـ 401 نجرّب x-api-key. */
let AUTH_MODE = null;
async function anthropicPost(service, path, body, timeoutMs = 90000) {
  const base = { 'content-type': 'application/json', 'anthropic-version': '2023-06-01' };
  const modes = AUTH_MODE === 'x-api-key' ? ['x-api-key', 'bearer'] : ['bearer', 'x-api-key'];
  let last;
  for (const m of modes) {
    const headers = Object.assign({}, base, m === 'bearer' ? { Authorization: 'Bearer ' + key() } : { 'x-api-key': key() });
    try { const j = await requestJson(service, BASE() + path, { method: 'POST', timeoutMs, headers, body: JSON.stringify(body) }); AUTH_MODE = m; return j; }
    catch (e) { last = e; if (e.status !== 401) throw e; }
  }
  throw last;
}
async function claude(msgs, { maxTokens, system }) {
  const body = { model: model(), max_tokens: Math.min(4000, maxTokens), messages: msgs };
  if (system) body.system = String(system).slice(0, 8000);
  const j = await anthropicPost('Claude', '/v1/messages', body);
  return { text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join(''), model: j.model || model(), provider: 'anthropic' };
}

/* ---------- Gemini ---------- */
let GMODEL = null;
async function pickGeminiModel() {
  /* إذا الاسم الافتراضي ما اشتغل، نختار من قائمة الموديلات المتاحة للمفتاح نفسه: Flash ثابت أولًا */
  const j = await requestJson('Gemini', GBASE() + '/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': gkey() } });
  const ok = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, ''));
  const score = n => (/flash/.test(n) ? 0 : 10) + (/lite/.test(n) ? 0 : 1) + (/preview|exp|image|tts|live|audio/.test(n) ? 5 : 0);
  ok.sort((a, b) => score(a) - score(b) || b.localeCompare(a));
  if (!ok.length) throw new ProviderError('Gemini: ما فيه موديل متاح لهذا المفتاح.', { code: 'provider_error' });
  return ok[0];
}
async function gemini(msgs, { maxTokens, system }) {
  const body = {
    contents: msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    generationConfig: { maxOutputTokens: Math.min(4000, maxTokens), thinkingConfig: { thinkingBudget: 0 } }
  };
  if (system) body.systemInstruction = { parts: [{ text: String(system).slice(0, 8000) }] };
  const call = m => requestJson('Gemini', GBASE() + '/v1beta/models/' + encodeURIComponent(m) + ':generateContent', { method: 'POST', timeoutMs: 90000, headers: { 'content-type': 'application/json', 'x-goog-api-key': gkey() }, body: JSON.stringify(body) });
  let m = GMODEL || env('GEMINI_MODEL') || 'gemini-flash-lite-latest', j;
  try { j = await call(m); }
  catch (e) {
    if (e.status !== 404 && e.status !== 400) throw e;
    /* بعض الموديلات ما تقبل إيقاف التفكير: نجرّب بدونه، وإذا الموديل مو موجود نختار من القائمة */
    if (e.status === 400 && /think/i.test(e.message + ' ' + (e.detail || ''))) { delete body.generationConfig.thinkingConfig; j = await call(m); }
    else { m = await pickGeminiModel(); try { j = await call(m); } catch (e2) { if (e2.status !== 400) throw e2; delete body.generationConfig.thinkingConfig; j = await call(m); } }
  }
  GMODEL = m;
  const c = (j.candidates || [])[0];
  const text = c && c.content && (c.content.parts || []).map(p => p.text || '').join('') || '';
  if (!text && j.promptFeedback && j.promptFeedback.blockReason) throw new ProviderError('Gemini رفض الطلب: ' + j.promptFeedback.blockReason, { code: 'provider_error' });
  return { text, model: j.modelVersion || m, provider: 'gemini' };
}

/* ---------- أصل | ASL ---------- */
/* إعدادات التوليد الموصى بها في بطاقة النموذج (وضع بدون تفكير): temperature 0.7، top_p 0.8، top_k 20،
   min_p 0، presence_penalty 1.0، repetition_penalty 1.0. ونطفي التفكير من قالب المحادثة. */
const stripThink = t => String(t || '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/^[\s\S]*?<\/think>/, '').trim();
async function asl(msgs, { maxTokens, system }) {
  const messages = (system ? [{ role: 'system', content: String(system).slice(0, 8000) }] : []).concat(msgs);
  const headers = { 'content-type': 'application/json' };
  if (env('ASL_API_KEY')) headers.Authorization = 'Bearer ' + env('ASL_API_KEY');
  const body = { model: env('ASL_MODEL') || 'saai-sa/ASL-4B-v1', messages, max_tokens: Math.min(2048, maxTokens),
    temperature: 0.7, top_p: 0.8, top_k: 20, min_p: 0, presence_penalty: 1.0, repetition_penalty: 1.0,
    chat_template_kwargs: { enable_thinking: false } };
  const j = await requestJson('أصل | ASL', aslBase() + '/v1/chat/completions', { method: 'POST', timeoutMs: Number(env('ASL_TIMEOUT_MS')) || 150000, headers, body: JSON.stringify(body) });
  const c = (j.choices || [])[0], text = stripThink(c && c.message && c.message.content);
  if (!text) throw new ProviderError('أصل | ASL: رجّع رد فاضي.', { code: 'provider_error' });
  return { text, model: j.model || body.model, provider: 'asl' };
}
async function testAsl() {
  const r = await asl([{ role: 'user', content: 'رد بكلمة وحدة: تمام' }], { maxTokens: 20 });
  return { ok: true, message: 'أصل | ASL يعمل (' + r.model + ').' };
}

/* ---------- الموحّد ---------- */
let CLAUDE_DOWN_UNTIL = 0, CLAUDE_DOWN_WHY = '';
async function complete(input, { maxTokens = 2000, system, purpose } = {}) {
  const msgs = toMessages(input), o = { maxTokens, system };
  /* المساعد يستخدم أصل | ASL إذا هو مضاف. وإذا ما رد، نكمّل بالموديل الثاني ونقول هذا بوضوح */
  let aslErr = null;
  if (hasAsl() && (purpose === 'chat' || (!hasClaude() && !hasGemini()))) { try { return await asl(msgs, o); } catch (e) { console.warn('[ai:asl]', e.status || '', e.message); aslErr = e; if (!hasClaude() && !hasGemini()) throw e; } }
  const r = await completeOther(msgs, o);
  if (aslErr) r.note = 'أصل | ASL ما رد (' + aslErr.message + ')، فجاوب ' + (r.provider === 'gemini' ? 'Gemini' : 'Claude') + '.';
  return r;
}
async function completeOther(msgs, o) {
  if (hasClaude() && !(hasGemini() && Date.now() < CLAUDE_DOWN_UNTIL)) {
    try { return await claude(msgs, o); }
    catch (e) {
      console.warn('[ai:claude]', e.status || '', e.message);
      if (!hasGemini()) throw e;
      /* رصيد خالص أو مفتاح مرفوض أو ضغط: نكمّل بـ Gemini ونتجنب Claude ٦ ساعات (زر «اختبار» يعيد المحاولة) */
      if ([400, 401, 402, 403, 429, 529].includes(e.status) || e.code === 'payment_required') { CLAUDE_DOWN_UNTIL = Date.now() + 6 * 3600e3; CLAUDE_DOWN_WHY = e.message; }
      else throw e;
    }
  }
  if (hasGemini()) { const r = await gemini(msgs, o); if (CLAUDE_DOWN_WHY && hasClaude()) r.note = 'استخدمنا Gemini لأن Claude ما اشتغل: ' + CLAUDE_DOWN_WHY; return r; }
  throw new ProviderError('الذكاء الاصطناعي غير مفعّل في الخادم.', { code: 'not_configured' });
}

async function test() {
  CLAUDE_DOWN_UNTIL = 0;
  const r = await complete('رد بكلمة واحدة: تمام', { maxTokens: 20 });
  const name = r.provider === 'gemini' ? 'Gemini' : r.provider === 'asl' ? 'أصل | ASL' : 'Claude';
  return { ok: !!r.text, message: name + ' يعمل (' + r.model + ').' + (r.note ? ' ' + r.note : ''), provider: r.provider };
}

module.exports = { configured, providers, complete, test, testAsl, hasAsl, anthropicPost, stripThink };
