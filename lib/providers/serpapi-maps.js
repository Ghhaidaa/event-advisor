'use strict';
/* SerpApi — Google Maps Reviews API (مزوّد بيانات خارجي مدفوع، له خطة مجانية).
   يرجع كل التقييمات مع تواريخها، مرتبة من الأحدث، صفحة بعد صفحة.
   المفتاح: SERPAPI_API_KEY   الحد: SERPAPI_MAX_PAGES (افتراضي ٥ صفحات ≈ ٨٨ تقييمًا) */
const { requestJson, ProviderError } = require('../http');

const BASE = () => process.env.SERPAPI_BASE || 'https://serpapi.com';
const key = () => process.env.SERPAPI_API_KEY || '';
const maxPages = () => Math.max(1, Math.min(20, Number(process.env.SERPAPI_MAX_PAGES) || 5));

function qs(o) { return Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&'); }

async function findDataId(ctx) {
  const p = ctx.place || {};
  if (p.dataId) return { data_id: p.dataId };
  if (p.placeId) return { place_id: p.placeId };
  const q = [p.name || ctx.event.name, ctx.event.location].filter(Boolean).join(' ');
  if (!q) throw new ProviderError('SerpApi: أضيفوا رابط قوقل ماب أو اسم الفعالية وموقعها.', { code: 'missing_input' });
  const params = { engine: 'google_maps', type: 'search', q, hl: 'ar', api_key: key() };
  if (p.lat != null && p.lng != null) params.ll = `@${p.lat},${p.lng},15z`;
  const j = await requestJson('SerpApi', BASE() + '/search.json?' + qs(params));
  if (j.error) throw new ProviderError('SerpApi: ' + j.error, { code: 'provider_error' });
  const hit = j.place_results || (j.local_results || [])[0];
  if (!hit || !(hit.data_id || hit.place_id)) throw new ProviderError(`SerpApi: ما لقينا مكانًا باسم «${q}».`, { code: 'not_found' });
  return hit.data_id ? { data_id: hit.data_id } : { place_id: hit.place_id };
}

async function collect(ctx) {
  const idParam = await findDataId(ctx);
  const from = ctx.event.from || null;
  const rows = [];
  let token = null, pages = 0, placeInfo = null, stoppedByDate = false;
  do {
    const params = Object.assign({ engine: 'google_maps_reviews', hl: 'en', sort_by: 'newestFirst', api_key: key() }, idParam);
    if (token) { params.next_page_token = token; params.num = 20; }
    const j = await requestJson('SerpApi', BASE() + '/search.json?' + qs(params));
    if (j.error) {
      if (/hasn't returned any results/i.test(j.error)) break;
      throw new ProviderError('SerpApi: ' + j.error, { code: 'provider_error' });
    }
    if (!placeInfo && j.place_info) placeInfo = j.place_info;
    for (const r of j.reviews || []) {
      const date = r.iso_date ? String(r.iso_date).slice(0, 10) : null;
      if (from && date && date < from) { stoppedByDate = true; continue; }
      const text = (r.extracted_snippet && r.extracted_snippet.original) || r.snippet || '';
      rows.push({
        extId: r.review_id || (r.link || '') + date,
        text,
        platform: 'gmaps',
        stars: typeof r.rating === 'number' ? r.rating : null,
        date,
        url: r.link || null,
        author: r.user && r.user.name || null,
        kind: 'review',
        official: false
      });
    }
    token = j.serpapi_pagination && j.serpapi_pagination.next_page_token;
    pages++;
  } while (token && pages < maxPages() && !stoppedByDate);
  return {
    rows,
    meta: {
      placeName: placeInfo && placeInfo.title || null,
      rating: placeInfo && placeInfo.rating || null,
      totalReviewsOnGoogle: placeInfo && placeInfo.reviews || null,
      pagesUsed: pages,
      note: `استهلكنا ${pages} عملية بحث من رصيد SerpApi.`
    }
  };
}

/* اختبار مجاني: معلومات الحساب لا تُحسب من الرصيد. */
async function test() {
  const j = await requestJson('SerpApi', BASE() + '/account.json?' + qs({ api_key: key() }));
  if (j.error) throw new ProviderError('SerpApi: ' + j.error, { code: 'unauthorized' });
  const left = j.total_searches_left ?? j.plan_searches_left;
  return { ok: true, message: 'المفتاح يعمل' + (left != null ? ` · المتبقي هذا الشهر: ${left} عملية بحث` : '') + (j.plan_name ? ` · الخطة: ${j.plan_name}` : '') };
}

module.exports = {
  id: 'serpapi_maps', label: 'قوقل ماب (SerpApi)', platform: 'gmaps',
  configured: () => !!key(), collect, test
};
