'use strict';
/* الخصوصية: ما نرجع أسماء أصحاب المراجعات والمنشورات للواجهة أبدًا. نخلي النص والتاريخ والرابط الأصلي بس */
const stripPersonal = r => { const o = Object.assign({}, r); delete o.author; delete o.user; return o; };
/* منسّق السحب: يقرأ معلومات الفعالية، يشغّل المصادر المفعّلة بالتوازي،
   ينظّف النتائج (نص فارغ، تكرار، خارج نطاق التواريخ) ويرجع حالة كل مصدر بصدق. */
const { readMapsLink } = require('./maps-link');
const PROVIDERS = [
  require('./providers/google-places'),
  require('./providers/serpapi-maps'),
  require('./providers/x-recent'),
  require('./providers/tiktok-research'),
  require('./providers/serpapi-web'),
  require('./providers/serpapi-youtube')
];

const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const list = v => (Array.isArray(v) ? v : String(v || '').split(/[,،\n]+/)).map(x => String(x).trim()).filter(Boolean).slice(0, 20);

function normalizeEvent(raw) {
  raw = raw || {};
  const name = String(raw.name || '').trim().slice(0, 120);
  return {
    name,
    location: String(raw.location || '').trim().slice(0, 120),
    mapsUrl: String(raw.mapsUrl || '').trim().slice(0, 1000),
    placeId: /^[\w-]{10,300}$/.test(String(raw.placeId || '')) ? String(raw.placeId) : null,
    dataId: /^0x[0-9a-f]+:0x[0-9a-f]+$/i.test(String(raw.dataId || '')) ? String(raw.dataId) : null,
    placeName: String(raw.placeName || '').trim().slice(0, 160),
    lat: Number.isFinite(+raw.lat) && raw.lat !== null && raw.lat !== '' ? +raw.lat : null,
    lng: Number.isFinite(+raw.lng) && raw.lng !== null && raw.lng !== '' ? +raw.lng : null,
    hashtags: list(raw.hashtags),
    keywords: list(raw.keywords).slice(0, 5),
    names: list(raw.names).length ? list(raw.names) : (name ? [name] : []),
    accounts: { x: list(raw.accounts && raw.accounts.x), tiktok: list(raw.accounts && raw.accounts.tiktok) },
    from: isDate(raw.from) ? raw.from : null,
    to: isDate(raw.to) ? raw.to : null
  };
}

function status() {
  return PROVIDERS.map(p => ({ id: p.id, label: p.label, platform: p.platform, configured: p.configured() }));
}

async function testProvider(id) {
  const p = PROVIDERS.find(x => x.id === id);
  if (!p) return { id, status: 'error', message: 'مصدر غير معروف.' };
  if (!p.configured()) return { id, status: 'not_configured', message: 'المفتاح غير مضاف في إعدادات الخادم.' };
  try {
    const r = await p.test();
    return { id, status: r.ok ? 'ok' : 'error', message: r.message, testedAt: new Date().toISOString() };
  } catch (e) {
    return { id, status: 'error', message: e.message || 'فشل الاختبار', code: e.code, testedAt: new Date().toISOString() };
  }
}

const cache = require('./cache');
/* مفتاح الذاكرة لكل مصدر: يعتمد على معلومات الفعالية اللي تأثر على النتيجة بس */
function cacheKey(p, event) {
  const e = Object.assign({}, event); delete e.lat; delete e.lng;
  return cache.key('collect', p.id, e);
}
/* هل يحتاج الطلب جلب جديد من المصادر؟ (عشان الحد اليومي ينحسب بس على الجلب الفعلي) */
function needsFetch(rawEvent, onlyIds) {
  const event = normalizeEvent(rawEvent);
  return PROVIDERS.filter(p => (!onlyIds || !onlyIds.length || onlyIds.includes(p.id)) && p.configured()).some(p => !cache.get(cacheKey(p, event)));
}

async function collectAll(rawEvent, onlyIds) {
  const event = normalizeEvent(rawEvent);
  let place = null, placeError = null;
  if (event.placeId || event.dataId) {
    place = { placeId: event.placeId, dataId: event.dataId, name: event.placeName || null, lat: event.lat, lng: event.lng, from: 'discovery' };
  } else if (event.mapsUrl) {
    try { place = await readMapsLink(event.mapsUrl); } catch (e) { placeError = e.message; }
  }
  const ctx = { event, place: place || {} };
  const chosen = PROVIDERS.filter(p => !onlyIds || !onlyIds.length || onlyIds.includes(p.id));
  const results = await Promise.all(chosen.map(async p => {
    const base = { source: p.id, label: p.label, platform: p.platform, collectedAt: new Date().toISOString() };
    if (!p.configured()) return Object.assign(base, { status: 'not_configured', count: 0, rows: [], message: 'المفتاح غير مضاف في إعدادات الخادم.' });
    const ck = cacheKey(p, event), hit = cache.get(ck);
    if (hit) return Object.assign({}, hit.value, { cached: true, collectedAt: new Date(hit.at).toISOString() });
    try {
      const { rows, meta } = await p.collect(ctx);
      const seen = new Set();
      const clean = [];
      let outOfRange = 0, empty = 0;
      for (const r of rows) {
        const text = String(r.text || '').replace(/\s+/g, ' ').trim();
        if (text.length < 2) { empty++; continue; }
        if (r.date && ((event.from && r.date < event.from) || (event.to && r.date > event.to))) { outOfRange++; continue; }
        const k = p.id + ':' + r.extId;
        if (seen.has(k)) continue;
        seen.add(k);
        clean.push(Object.assign({}, r, { text, source: p.id }));
      }
      const result = Object.assign(base, { status: 'ok', count: clean.length, fetched: rows.length, outOfRange, empty, rows: clean.map(stripPersonal), meta, message: clean.length ? 'تم السحب.' : 'الاتصال نجح لكن ما فيه آراء مطابقة في هذي الفترة.' });
      cache.set(ck, result);
      return result;
    } catch (e) {
      console.warn(`[collect:${p.id}]`, e.status || '', e.code || '', e.message || e);
      return Object.assign(base, { status: 'error', count: 0, rows: [], code: e.code, message: e.message || 'فشل السحب' });
    }
  }));
  return { event, place, placeError, results, finishedAt: new Date().toISOString() };
}

module.exports = { collectAll, testProvider, status, normalizeEvent, PROVIDERS, needsFetch };
