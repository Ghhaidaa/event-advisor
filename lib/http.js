'use strict';
/* طلبات HTTP مع مهلة ورسائل خطأ واضحة بالعربي. لا تُطبع المفاتيح أبدًا. */

class ProviderError extends Error {
  constructor(message, { status, code, detail } = {}) {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
    this.code = code || 'provider_error';
    this.detail = detail;
  }
}

function arabicHttpError(service, status, bodyText) {
  const short = String(bodyText || '').slice(0, 300);
  let why = '';
  try { const j = JSON.parse(bodyText); why = String((j.error && (j.error.message || j.error)) || j.message || j.detail || '').slice(0, 140); } catch (e) {}
  if (why && typeof why === 'string') why = ' · ' + why;
  if (/credit balance is too low/i.test(short)) return new ProviderError(`${service}: رصيد حساب Anthropic خلص أو ما انضاف. أضيفوا رصيد من Plans & Billing في Claude Console.`, { status, code: 'payment_required', detail: short });
  if (status === 400) return new ProviderError(`${service}: الطلب غير صحيح (400)${why || '. راجعوا رابط الموقع أو الوسوم.'}`, { status, code: 'bad_request', detail: short });
  if (status === 401) return new ProviderError(`${service}: المفتاح غير صحيح أو منتهي (401)${why}`, { status, code: 'unauthorized', detail: short });
  if (status === 402) return new ProviderError(`${service}: الرصيد أو الاشتراك لا يكفي (402)${why}`, { status, code: 'payment_required', detail: short });
  if (status === 403) return new ProviderError(`${service}: الوصول مرفوض (403). غالبًا الخدمة غير مفعّلة في حسابكم أو تحتاج موافقة${why}`, { status, code: 'forbidden', detail: short });
  if (status === 404) return new ProviderError(`${service}: لم يُعثر على المورد (404).`, { status, code: 'not_found', detail: short });
  if (status === 429) return new ProviderError(`${service}: تجاوزتم حد الطلبات المسموح (429). جرّبوا بعد قليل.`, { status, code: 'rate_limited', detail: short });
  if (status >= 500) return new ProviderError(`${service}: الخدمة نفسها تواجه مشكلة (${status}).`, { status, code: 'upstream_error', detail: short });
  return new ProviderError(`${service}: خطأ غير متوقع (${status}).`, { status, code: 'http_error', detail: short });
}

async function request(service, url, { method = 'GET', headers = {}, body, timeoutMs = 25000, redirect = 'follow' } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, { method, headers, body, signal: ctl.signal, redirect });
  } catch (e) {
    if (e && e.name === 'AbortError') throw new ProviderError(`${service}: انتهت مهلة الاتصال.`, { code: 'timeout' });
    throw new ProviderError(`${service}: تعذّر الاتصال بالخدمة (${e && e.message ? e.message : 'network'}).`, { code: 'network' });
  } finally {
    clearTimeout(t);
  }
  return res;
}

async function requestJson(service, url, opts = {}) {
  const res = await request(service, url, opts);
  const text = await res.text();
  if (!res.ok) throw arabicHttpError(service, res.status, text);
  try {
    return text ? JSON.parse(text) : {};
  } catch (e) {
    throw new ProviderError(`${service}: رد غير مفهوم من الخدمة.`, { code: 'bad_json', detail: text.slice(0, 200) });
  }
}

module.exports = { ProviderError, request, requestJson };
