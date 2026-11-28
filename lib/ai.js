'use strict';
/* الذكاء الاصطناعي من الخادم عبر Anthropic Messages API (المفتاح لا يصل للمتصفح).
   المفتاح: ANTHROPIC_API_KEY   النموذج: ANTHROPIC_MODEL (افتراضي claude-haiku-5-5) */
const { requestJson, ProviderError } = require('./http');

const BASE = () => process.env.ANTHROPIC_BASE || 'https://api.anthropic.com';
const key = () => process.env.ANTHROPIC_API_KEY || '';
const model = () => process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';

function configured() { return !!key(); }

function toMessages(input) {
  if (typeof input === 'string') return [{ role: 'user', content: input }];
  if (!Array.isArray(input) || !input.length) throw new ProviderError('الذكاء الاصطناعي: لا يوجد نص.', { code: 'bad_request' });
  return input.slice(-20).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '').slice(0, 60000) }));
}

/* طلب لـ Anthropic: نرسل المفتاح بالطريقة الموثّقة الحالية (Authorization: Bearer)،
   وإذا رُفض بـ 401 نجرّب الطريقة القديمة (x-api-key). بعض أنواع المفاتيح تقبل وحدة دون الثانية. */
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

async function complete(input, { maxTokens = 2000, system } = {}) {
  const body = { model: model(), max_tokens: Math.min(4000, maxTokens), messages: toMessages(input) };
  if (system) body.system = String(system).slice(0, 8000);
  const j = await anthropicPost('الذكاء الاصطناعي', '/v1/messages', body);
  const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  return { text, model: j.model || model() };
}

async function test() {
  const r = await complete('رد بكلمة واحدة: تمام', { maxTokens: 10 });
  return { ok: !!r.text, message: 'مفتاح Anthropic يعمل (' + r.model + ').' };
}

module.exports = { configured, complete, test, anthropicPost };
