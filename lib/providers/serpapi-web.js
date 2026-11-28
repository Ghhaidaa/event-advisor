'use strict';
/* بحث قوقل عن طريق SerpApi (نفس مفتاح قوقل ماب): يجيب منشورات X وفيديوهات تيك توك ونقاشات
   ريديت اللي فهرسها قوقل وتذكر الفعالية، بدون مفتاح X أو تيك توك.
   النص هو مقتطف قوقل من المنشور نفسه، مع رابطه الأصلي. كل بحث يستهلك عملية من رصيد SerpApi.
   الحد: SERPAPI_WEB_MAX (افتراضي ٤ عمليات بحث لكل سحب) */
const { requestJson, ProviderError } = require('../http');

const BASE = () => process.env.SERPAPI_BASE || 'https://serpapi.com';
const key = () => String(process.env.SERPAPI_API_KEY || '').trim();
const maxSearches = () => Math.max(1, Math.min(12, Number(process.env.SERPAPI_WEB_MAX) || 2));
const qs = o => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');

function classify(link) {
  let u; try { u = new URL(link); } catch (e) { return null; }
  const h = u.hostname.replace(/^www\.|^m\.|^mobile\./, ''), seg = u.pathname.split('/').filter(Boolean);
  if ((h === 'x.com' || h === 'twitter.com') && seg[1] === 'status' && /^\d+$/.test(seg[2] || '')) return { platform: 'x', kind: 'comment', author: seg[0], extId: 'x:' + seg[2] };
  if (h === 'tiktok.com' && /^@/.test(seg[0] || '') && seg[1] === 'video') return { platform: 'tiktok', kind: 'caption', author: seg[0].slice(1), extId: 'tt:' + seg[2] };
  if (h.endsWith('reddit.com') && seg[0] === 'r' && seg[2] === 'comments') return { platform: 'other', kind: 'comment', author: null, extId: 'rd:' + seg[3] };
  return null;
}
function toDate(s) {
  if (!s) return null;
  const rel = String(s).match(/(\d+)\s*(day|days|week|weeks|month|months|يوم|أيام|أسبوع|أسابيع|شهر|أشهر)/i);
  if (rel) { const n = +rel[1], unit = rel[2]; const d = /week|أسبوع|أسابيع/i.test(unit) ? 7 : /month|شهر|أشهر/i.test(unit) ? 30 : 1; return new Date(Date.now() - n * d * 864e5).toISOString().slice(0, 10); }
  const t = Date.parse(s); return isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}
const cleanSnippet = s => String(s || '').replace(/\s*\.\.\.\s*$/, '…').replace(/^\w{3} \d{1,2}, \d{4}\s*[—-]\s*/, '').trim();

function terms(ev) {
  const t = [];
  const push = x => { x = String(x || '').trim(); if (x && !t.some(y => y.toLowerCase() === x.toLowerCase())) t.push(x); };
  (ev.keywords || []).forEach(push);
  (ev.names || []).slice(0, 2).forEach(push);
  (ev.hashtags || []).slice(0, 2).forEach(push);
  return t;
}

async function collect(ctx) {
  const ev = ctx.event, list = terms(ev);
  if (!list.length) throw new ProviderError('بحث قوقل: ما فيه اسم أو كلمة بحث للفعالية.', { code: 'missing_input' });
  const acc = new Set([...(ev.accounts.x || []), ...(ev.accounts.tiktok || [])].map(a => String(a).replace(/^@/, '').toLowerCase()));
  const plan = [];
  for (const term of list) {
    const q = term.startsWith('#') ? term : '"' + term.replace(/"/g, '') + '"';
    plan.push(q + ' site:x.com', q + ' (site:tiktok.com OR site:reddit.com)');
  }
  const rows = [], seen = new Set();
  let used = 0, errors = 0, seenRes = 0;
  for (const q of plan.slice(0, maxSearches())) {
    let j;
    try { j = await requestJson('بحث قوقل', BASE() + '/search.json?' + qs({ engine: 'google', q, hl: 'ar', gl: 'sa', num: 20, api_key: key() })); used++; }
    catch (e) { errors++; if (!rows.length && errors >= 2) throw e; continue; }
    if (j.error && !/hasn't returned any results/i.test(j.error)) { if (/invalid api key|run out|limit/i.test(j.error)) throw new ProviderError('بحث قوقل: ' + j.error, { code: 'provider_error' }); continue; }
    seenRes += (j.organic_results || []).length;
    for (const r of j.organic_results || []) {
      const c = r && r.link && classify(r.link);
      if (!c || seen.has(c.extId)) continue;
      const text = cleanSnippet(r.snippet);
      if (text.length < 8) continue;
      seen.add(c.extId);
      rows.push({ extId: c.extId, text, platform: c.platform, kind: c.kind, url: r.link, date: toDate(r.date), author: c.author, official: !!(c.author && acc.has(c.author.toLowerCase())), stars: null });
    }
  }
  return { rows, meta: { searches: used, note: `استهلكنا ${used} عملية بحث من رصيد SerpApi. قوقل رجّع ${seenRes} نتيجة، منها ${rows.length} منشور يذكر الفعالية.` + (rows.length ? ' النص مقتطف قوقل من المنشور الأصلي وقد يكون مختصرًا.' : ' قوقل يأرشف منشورات قليلة من X وتيك توك، فهالمصدر يجيب أحيانًا صفر.') } };
}

async function test() {
  const j = await requestJson('SerpApi', BASE() + '/account.json?' + qs({ api_key: key() }));
  if (j.error) throw new ProviderError('SerpApi: ' + j.error, { code: 'unauthorized' });
  return { ok: true, message: 'المفتاح يعمل لبحث قوقل.' };
}

module.exports = {
  id: 'serpapi_web', label: 'بحث قوقل: منشورات X وتيك توك وريديت (SerpApi)', platform: 'web',
  configured: () => !!key(), collect, test, classify
};
