'use strict';
/* تعليقات يوتيوب عن طريق SerpApi (نفس مفتاح قوقل ماب):
   نبحث في يوتيوب باسم الفعالية، ناخذ الفيديوهات اللي عنوانها يطابق الفعالية، ونسحب أحدث تعليقاتها.
   التكلفة: بحث واحد + عمليتين لكل فيديو. الحد: SERPAPI_YT_VIDEOS (افتراضي ٢ فيديو) */
const { requestJson, ProviderError } = require('../http');

const BASE = () => process.env.SERPAPI_BASE || 'https://serpapi.com';
const key = () => String(process.env.SERPAPI_API_KEY || '').trim();
const maxVideos = () => Math.max(1, Math.min(6, Number(process.env.SERPAPI_YT_VIDEOS) || 2));
const qs = o => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');

function vid(link) { const m = String(link || '').match(/[?&]v=([\w-]{6,})|youtu\.be\/([\w-]{6,})|\/shorts\/([\w-]{6,})/); return m ? (m[1] || m[2] || m[3]) : null; }
function relDate(s) {
  if (!s) return null;
  const m = String(s).match(/(\d+)\s*(second|minute|hour|day|week|month|year|ثانية|دقيقة|ساعة|يوم|أسبوع|شهر|سنة)/i);
  if (!m) { const t = Date.parse(s); return isNaN(t) ? null : new Date(t).toISOString().slice(0, 10); }
  const u = m[2].toLowerCase(), n = +m[1];
  const days = /year|سنة/.test(u) ? 365 : /month|شهر/.test(u) ? 30 : /week|أسبوع/.test(u) ? 7 : /day|يوم/.test(u) ? 1 : 0;
  return new Date(Date.now() - n * days * 864e5).toISOString().slice(0, 10);
}

async function collect(ctx) {
  const ev = ctx.event, { nameMatches } = require('../discover');
  const names = [ev.name].concat(ev.names || [], ev.keywords || []).filter(Boolean);
  const q = [ev.name].concat((ev.keywords || []).slice(0, 1)).join(' ');
  if (!q.trim()) throw new ProviderError('يوتيوب: ما فيه اسم للفعالية.', { code: 'missing_input' });
  let calls = 0;
  const s = await requestJson('يوتيوب', BASE() + '/search.json?' + qs({ engine: 'youtube', search_query: q, hl: 'ar', gl: 'sa', api_key: key() })); calls++;
  if (s.error && !/hasn't returned any results/i.test(s.error)) throw new ProviderError('يوتيوب: ' + s.error, { code: 'provider_error' });
  const vids = (s.video_results || []).map(v => ({ id: vid(v.link), title: v.title || '' })).filter(v => v.id && nameMatches(names, v.title)).slice(0, maxVideos());
  const rows = [], used = [];
  for (const v of vids) {
    let page;
    try { page = await requestJson('يوتيوب', BASE() + '/search.json?' + qs({ engine: 'youtube_video', v: v.id, hl: 'ar', gl: 'sa', api_key: key() })); calls++; } catch (e) { continue; }
    const newest = (page.comments_sorting_token || []).find(t => /newest|الأحدث/i.test(t.title || ''));
    const tok = (newest && newest.token) || page.comments_next_page_token;
    if (!tok) { used.push({ title: v.title, comments: 0 }); continue; }
    let c;
    try { c = await requestJson('يوتيوب', BASE() + '/search.json?' + qs({ engine: 'youtube_video', v: v.id, next_page_token: tok, hl: 'ar', gl: 'sa', api_key: key() })); calls++; } catch (e) { continue; }
    let n = 0;
    for (const cm of c.comments || []) {
      const text = String(cm.content || '').trim();
      if (text.length < 4) continue;
      const date = relDate(cm.published_date);
      if (ev.from && date && date < ev.from) continue;
      rows.push({ extId: 'yt:' + (cm.comment_id || v.id + text.slice(0, 40)), text, platform: 'other', kind: 'comment', url: cm.link || ('https://www.youtube.com/watch?v=' + v.id + (cm.comment_id ? '&lc=' + cm.comment_id : '')), date, author: cm.channel && cm.channel.name || null, likes: cm.extracted_vote_count || 0, official: false, stars: null, place: 'يوتيوب: ' + v.title.slice(0, 80) });
      n++;
    }
    used.push({ title: v.title, comments: n });
  }
  return { rows, meta: { videos: used, note: `استهلكنا ${calls} عملية بحث من رصيد SerpApi.` + (used.length ? ' الفيديوهات: ' + used.map(x => '«' + x.title.slice(0, 50) + '» (' + x.comments + ')').join('، ') + '.' : ' ما لقينا فيديوهات عنوانها يطابق الفعالية.') } };
}

async function test() {
  const j = await requestJson('SerpApi', BASE() + '/account.json?' + qs({ api_key: key() }));
  if (j.error) throw new ProviderError('SerpApi: ' + j.error, { code: 'unauthorized' });
  return { ok: true, message: 'المفتاح يعمل لتعليقات يوتيوب.' };
}

module.exports = { id: 'serpapi_youtube', label: 'تعليقات يوتيوب (SerpApi)', platform: 'other', configured: () => !!key(), collect, test, vid, relDate };
