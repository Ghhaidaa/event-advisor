'use strict';
/* Google Places API (New) — واجهة قوقل الرسمية.
   حد قوقل: ٥ تقييمات كحد أقصى لكل مكان (الأكثر صلة)، مع تقييم المكان العام وعدد التقييمات.
   المفتاح: GOOGLE_PLACES_API_KEY */
const { requestJson, ProviderError } = require('../http');

const BASE = () => process.env.GOOGLE_PLACES_BASE || 'https://places.googleapis.com';
const key = () => process.env.GOOGLE_PLACES_API_KEY || '';

async function findPlace(ctx) {
  const p = ctx.place || {};
  if (p.placeId) return { id: p.placeId };
  const textQuery = [p.name || ctx.event.name, ctx.event.location].filter(Boolean).join(' ');
  if (!textQuery) throw new ProviderError('قوقل ماب: أضيفوا رابط قوقل ماب أو اسم الفعالية وموقعها.', { code: 'missing_input' });
  const body = { textQuery, languageCode: 'ar', maxResultCount: 1 };
  if (p.lat != null && p.lng != null) body.locationBias = { circle: { center: { latitude: p.lat, longitude: p.lng }, radius: 3000 } };
  const j = await requestJson('قوقل ماب', BASE() + '/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key(), 'X-Goog-FieldMask': 'places.id' },
    body: JSON.stringify(body)
  });
  const first = (j.places || [])[0];
  if (!first) throw new ProviderError(`قوقل ماب: ما لقينا مكانًا باسم «${textQuery}».`, { code: 'not_found' });
  return { id: first.id };
}

async function collect(ctx) {
  const { id } = await findPlace(ctx);
  const j = await requestJson('قوقل ماب', BASE() + '/v1/places/' + encodeURIComponent(id) + '?languageCode=ar', {
    headers: { 'X-Goog-Api-Key': key(), 'X-Goog-FieldMask': 'id,displayName,formattedAddress,rating,userRatingCount,googleMapsUri,reviews' }
  });
  const rows = (j.reviews || []).map(r => {
    const text = (r.originalText && r.originalText.text) || (r.text && r.text.text) || '';
    return {
      extId: r.name || (id + ':' + (r.publishTime || '') + ':' + text.slice(0, 20)),
      text,
      platform: 'gmaps',
      stars: typeof r.rating === 'number' ? r.rating : null,
      date: r.publishTime ? r.publishTime.slice(0, 10) : null,
      url: r.googleMapsUri || j.googleMapsUri || null,
      author: r.authorAttribution && r.authorAttribution.displayName || null,
      kind: 'review',
      official: false
    };
  });
  return {
    rows,
    meta: {
      placeId: j.id || id,
      placeName: j.displayName && j.displayName.text || null,
      address: j.formattedAddress || null,
      rating: j.rating ?? null,
      totalReviewsOnGoogle: j.userRatingCount ?? null,
      note: 'واجهة قوقل الرسمية ترجع ٥ تقييمات كحد أقصى لكل مكان.'
    }
  };
}

/* اختبار مجاني تقريبًا: بحث نصي يطلب المعرّف فقط (Text Search Essentials IDs Only). */
async function test() {
  const j = await requestJson('قوقل ماب', BASE() + '/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key(), 'X-Goog-FieldMask': 'places.id' },
    body: JSON.stringify({ textQuery: 'Riyadh', maxResultCount: 1 })
  });
  return { ok: Array.isArray(j.places), message: 'المفتاح يعمل وواجهة Places API (New) مفعّلة.' };
}

module.exports = {
  id: 'google_places', label: 'قوقل ماب (الواجهة الرسمية)', platform: 'gmaps',
  configured: () => !!key(), collect, test
};
