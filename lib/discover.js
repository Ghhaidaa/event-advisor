'use strict';
/* اكتشاف الفعالية من اسمها فقط.
   الوكيل يبحث بنفسه عن: مكان الفعالية في قوقل ماب، الحسابات الرسمية، الوسوم، والمدينة.
   كل معلومة تُرجع مع مصدرها الحقيقي (معرّف قوقل، رابط صفحة ويب ظهر فعلًا في نتائج البحث، أو عدد مرات ظهور الوسم في X).
   لا يُخترع شيء: إذا ما لقينا معلومة بمصدر، نتركها فاضية ونقول ليش. */
const { requestJson, ProviderError } = require('./http');

const env = k => String(process.env[k] || '').trim();
const PLACES = () => env('GOOGLE_PLACES_BASE') || 'https://places.googleapis.com';
const SERP = () => env('SERPAPI_BASE') || 'https://serpapi.com';
const XB = () => env('X_API_BASE') || 'https://api.x.com';
const ANT = () => env('ANTHROPIC_BASE') || 'https://api.anthropic.com';
const qs = o => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');

function km(a, b) {
  if (a.lat == null || b.lat == null) return Infinity;
  const R = 6371, r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* ---------- ١. المكان في قوقل ماب ---------- */
async function placesSearch(name) {
  const j = await requestJson('قوقل ماب', PLACES() + '/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', 'X-Goog-Api-Key': env('GOOGLE_PLACES_API_KEY'),
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.addressComponents,places.googleMapsUri,places.websiteUri,places.rating,places.userRatingCount'
    },
    body: JSON.stringify({ textQuery: name, languageCode: 'ar', regionCode: 'SA', maxResultCount: 5 })
  });
  return (j.places || []).map(p => {
    const adm = (p.addressComponents || []).find(c => (c.types || []).includes('administrative_area_level_1'));
    return {
      id: 'gp:' + p.id, placeId: p.id, dataId: null,
      name: p.displayName && p.displayName.text || name,
      address: p.formattedAddress || '', adminArea: adm ? adm.longText : '',
      lat: p.location ? p.location.latitude : null, lng: p.location ? p.location.longitude : null,
      mapsUrl: p.googleMapsUri || null, website: p.websiteUri || null,
      rating: p.rating ?? null, reviews: p.userRatingCount || 0, source: 'google_places'
    };
  });
}
async function serpSearch(name) {
  const j = await requestJson('SerpApi', SERP() + '/search.json?' + qs({ engine: 'google_maps', type: 'search', q: name, hl: 'ar', gl: 'sa', api_key: env('SERPAPI_API_KEY') }));
  if (j.error && !/hasn't returned any results/i.test(j.error)) throw new ProviderError('SerpApi: ' + j.error, { code: 'provider_error' });
  const list = j.place_results ? [j.place_results] : (j.local_results || []);
  return list.slice(0, 5).map(p => ({
    id: 'sp:' + (p.data_id || p.place_id), placeId: p.place_id || null, dataId: p.data_id || null,
    name: p.title || name, address: p.address || '', adminArea: '',
    lat: p.gps_coordinates ? p.gps_coordinates.latitude : null, lng: p.gps_coordinates ? p.gps_coordinates.longitude : null,
    mapsUrl: p.place_id ? 'https://www.google.com/maps/place/?q=place_id:' + p.place_id : null, website: p.website || null,
    rating: p.rating ?? null, reviews: p.reviews || 0, source: 'serpapi_maps'
  })).filter(p => p.placeId || p.dataId);
}
/* هل اسم المكان يطابق اسم الفعالية؟ نطبّع العربي ونتجاهل أسماء المدن والكلمات العامة */
const CITY = /^(?:رياض|جده|جدة|مكه|مكة|دمام|خبر|طايف|طائف|مدينه|مدينة|ابها|علا|riyadh|jeddah|jiddah|dammam|khobar|mecca|makkah|medina|alula|abha|saudi|السعوديه|سعوديه|ksa|في|في|the|of)$/;
const normA = t => String(t || '').toLowerCase().replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[^a-z0-9\u0621-\u064A\s]/g, ' ');
const toks = t => normA(t).split(/\s+/).map(w => w.replace(/^ال(?=..)/, '')).filter(w => w.length >= 3 && !CITY.test(w));
function nameMatches(names, placeName) {
  const pt = toks(placeName), pc = pt.join('');
  if (!pc) return false;
  return names.some(n => { const nt = toks(n), nc = nt.join(''); if (!nc) return false;
    return nc === pc || nc.includes(pc) || pc.includes(nc) || nt.some(w => w.length >= 4 && pt.some(x => x === w || (x.length >= 4 && (x.includes(w) || w.includes(x))))); });
}

/* نختار تلقائيًا إذا كان الأول واضحًا: الوحيد، أو تقييماته أكثر بثلاث مرات، أو البقية فروع لنفس المكان (أقل من ٣ كم). */
function pickPlace(list) {
  if (!list.length) return { place: null, ambiguous: false };
  const s = list.slice().sort((a, b) => b.reviews - a.reviews);
  const [top, ...rest] = s;
  const clear = !rest.length || rest.every(o => o.reviews * 3 <= top.reviews || km(top, o) < 3);
  return clear ? { place: top, ambiguous: false, others: rest.length } : { place: null, ambiguous: true, candidates: s };
}

/* ---------- ٢. البحث في الويب (Claude + أداة البحث الرسمية) ---------- */
const WEB_PROMPT = name => `ابحث في الويب عن الفعالية أو الوجهة الترفيهية «${name}» (غالبًا في السعودية).
أريد معلومات رسمية فقط تساعدنا نجمع آراء الزوار عنها:
- الحسابات الرسمية في X وتيك توك وإنستقرام (اسم المستخدم فقط)
- الوسوم (الهاشتاقات) الرسمية أو الأكثر استخدامًا
- المدينة، وتواريخ الموسم الحالي أو الأخير إن وُجدت
- أسماء أخرى للفعالية (عربي/إنجليزي)
- إذا وجدت أكثر من فعالية مختلفة بنفس الاسم، اذكرها.
لا تخمّن. كل معلومة لازم يكون لها رابط صفحة ظهرت لك في نتائج البحث.
أجب بكتلة JSON واحدة فقط بهذا الشكل:
{"names":[{"v":"","url":""}],"city":{"v":"","url":""},"x":[{"v":"","url":""}],"tiktok":[{"v":"","url":""}],"instagram":[{"v":"","url":""}],"hashtags":[{"v":"#","url":""}],"season":{"from":"YYYY-MM-DD","to":"YYYY-MM-DD","url":""},"website":{"v":"","url":""},"other_events":[{"name":"","city":"","url":""}]}`;

async function webSearch(name) {
  const tool = { type: env('ANTHROPIC_WEB_SEARCH_TOOL') || 'web_search_20250305', name: 'web_search', max_uses: Number(env('WEB_SEARCH_MAX_USES')) || 5, user_location: { type: 'approximate', country: 'SA' } };
  const messages = [{ role: 'user', content: WEB_PROMPT(name) }];
  const urls = new Set();
  let text = '', j = null;
  for (let turn = 0; turn < 3; turn++) {
    j = await require('./ai').anthropicPost('بحث الويب', '/v1/messages', { model: env('ANTHROPIC_MODEL') || 'claude-haiku-5-5', max_tokens: 3000, messages, tools: [tool] }, 120000);
    for (const b of j.content || []) {
      if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) b.content.forEach(r => r.url && urls.add(r.url));
      if (b.type === 'text') { text += b.text; (b.citations || []).forEach(c => c.url && urls.add(c.url)); }
    }
    if (j.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: j.content });
  }
  const m = text.match(/\{[\s\S]*\}/);
  let raw = {};
  try { raw = m ? JSON.parse(m[0]) : {}; } catch (e) { raw = {}; }
  /* نقبل المعلومة فقط إذا رابطها ظهر فعلًا في نتائج البحث */
  const ok = o => o && o.v && o.url && urls.has(o.url);
  const arr = (a, re) => (Array.isArray(a) ? a : []).filter(ok).map(o => ({ v: String(o.v).trim(), url: o.url })).filter(o => !re || re.test(o.v));
  const handle = /^@?[A-Za-z0-9_.]{2,30}$/;
  const clean = o => Object.assign(o, { v: o.v.replace(/^@/, '') });
  const season = raw.season && raw.season.url && urls.has(raw.season.url) && /^\d{4}-\d{2}-\d{2}$/.test(raw.season.from || '') ? { from: raw.season.from, to: /^\d{4}-\d{2}-\d{2}$/.test(raw.season.to || '') ? raw.season.to : null, url: raw.season.url } : null;
  return {
    searched: urls.size,
    names: arr(raw.names).slice(0, 4),
    city: ok(raw.city) ? raw.city : null,
    x: arr(raw.x, handle).map(clean).slice(0, 4),
    tiktok: arr(raw.tiktok, handle).map(clean).slice(0, 4),
    instagram: arr(raw.instagram, handle).map(clean).slice(0, 4),
    hashtags: arr(raw.hashtags, /^#\S{2,60}$/).slice(0, 6),
    website: ok(raw.website) ? raw.website : null,
    season,
    others: (Array.isArray(raw.other_events) ? raw.other_events : []).filter(o => o && o.name && o.url && urls.has(o.url)).slice(0, 5)
  };
}

/* ---------- ٢ب. بديل مجاني: بحث قوقل عن طريق SerpApi (نفس مفتاح قوقل ماب) ----------
   نأخذ الحسابات من روابط صفحات الحسابات نفسها اللي ظهرت في النتائج (مو منشورات أشخاص)،
   والوسوم من روابط الوسوم أو اللي تكررت في النتائج مرتين أو أكثر. */
const RESERVED = /^(?:i|home|search|explore|hashtag|intent|share|login|signup|settings|messages|notifications|p|reel|reels|stories|tv|tag|discover|music|video|accounts|about|legal|privacy|help|watch|live|foryou|following)$/i;
function handleFrom(u) {
  let url; try { url = new URL(u); } catch (e) { return null; }
  const h = url.hostname.replace(/^www\.|^m\.|^mobile\./, ''), seg = url.pathname.split('/').filter(Boolean);
  if ((h === 'x.com' || h === 'twitter.com') && seg.length === 1 && !RESERVED.test(seg[0]) && /^[A-Za-z0-9_]{2,15}$/.test(seg[0])) return { k: 'x', v: seg[0] };
  if (h === 'tiktok.com' && seg.length === 1 && /^@[A-Za-z0-9_.]{2,30}$/.test(seg[0])) return { k: 'tiktok', v: seg[0].slice(1) };
  if (h === 'instagram.com' && seg.length === 1 && !RESERVED.test(seg[0]) && /^[A-Za-z0-9_.]{2,30}$/.test(seg[0])) return { k: 'instagram', v: seg[0] };
  return null;
}
function tagFrom(u) {
  let url; try { url = new URL(u); } catch (e) { return null; }
  const h = url.hostname.replace(/^www\.|^m\./, ''), seg = url.pathname.split('/').filter(Boolean).map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
  if ((h === 'x.com' || h === 'twitter.com') && seg[0] === 'hashtag' && seg[1]) return '#' + seg[1];
  if (h === 'tiktok.com' && seg[0] === 'tag' && seg[1]) return '#' + seg[1];
  if (h === 'instagram.com' && seg[0] === 'explore' && seg[1] === 'tags' && seg[2]) return '#' + seg[2];
  return null;
}
async function googleWeb(name) {
  const q = '"' + name.replace(/"/g, '') + '" (site:x.com OR site:twitter.com OR site:tiktok.com OR site:instagram.com)';
  const j = await requestJson('بحث قوقل', SERP() + '/search.json?' + qs({ engine: 'google', q, hl: 'ar', gl: 'sa', num: 20, api_key: env('SERPAPI_API_KEY') }));
  if (j.error && !/hasn't returned any results/i.test(j.error)) throw new ProviderError('بحث قوقل: ' + j.error, { code: 'provider_error' });
  const res = (j.organic_results || []).filter(r => r && r.link);
  const out = { searched: res.length, names: [], city: null, x: [], tiktok: [], instagram: [], hashtags: [], website: null, season: null, others: [] };
  const seen = new Set(), tagN = {};
  for (const r of res) {
    const hd = handleFrom(r.link);
    if (hd && !seen.has(hd.k + ':' + hd.v.toLowerCase())) { seen.add(hd.k + ':' + hd.v.toLowerCase()); if (out[hd.k].length < 3) out[hd.k].push({ v: hd.v, url: r.link }); }
    const t = tagFrom(r.link); if (t) { const k = t.toLowerCase(); tagN[k] = tagN[k] || { v: t, url: r.link, n: 0 }; tagN[k].n += 2; }
    for (const m of String((r.title || '') + ' ' + (r.snippet || '')).match(/#[\p{L}\p{N}_]{2,60}/gu) || []) { const k = m.toLowerCase(); tagN[k] = tagN[k] || { v: m, url: r.link, n: 0 }; tagN[k].n++; }
  }
  out.hashtags = Object.values(tagN).filter(o => o.n >= 2).sort((a, b) => b.n - a.n).slice(0, 5).map(o => ({ v: o.v, url: o.url }));
  const kg = j.knowledge_graph;
  if (kg && kg.title && kg.title !== name) out.names.push({ v: kg.title, url: kg.website || (res[0] && res[0].link) });
  return out;
}
async function webAny(name) {
  let err = null;
  if (env('ANTHROPIC_API_KEY')) { try { const w = await webSearch(name); w.engine = 'claude'; return w; } catch (e) { err = e; } }
  if (env('SERPAPI_API_KEY')) { const w = await googleWeb(name); w.engine = 'google'; if (err) w.fallbackFrom = err.message; return w; }
  throw err;
}

/* ---------- ٣. الوسوم الأكثر استخدامًا فعلًا في X (آخر ٧ أيام) ---------- */
async function xHashtags(names) {
  const q = '(' + names.slice(0, 3).map(n => '"' + n.replace(/"/g, '') + '"').join(' OR ') + ') -is:retweet';
  const j = await requestJson('X', XB() + '/2/tweets/search/recent?' + qs({ query: q, max_results: 100, 'tweet.fields': 'entities' }), { headers: { Authorization: 'Bearer ' + env('X_BEARER_TOKEN') } });
  const c = {};
  (j.data || []).forEach(t => ((t.entities && t.entities.hashtags) || []).forEach(h => { const k = h.tag.toLowerCase(); c[k] = c[k] || { v: '#' + h.tag, n: 0 }; c[k].n++; }));
  return { posts: (j.data || []).length, tags: Object.values(c).filter(o => o.n >= 3).sort((a, b) => b.n - a.n).slice(0, 5) };
}

/* ---------- المنسّق ---------- */
async function discover(rawName, opts = {}) {
  const name = String(rawName || '').trim().slice(0, 120);
  if (!name) throw new ProviderError('اكتبوا اسم الفعالية.', { code: 'bad_request' });
  const steps = [], ev = {};
  const out = { query: name, status: 'found', steps, evidence: ev, profile: { names: [name], hashtags: [], accounts: { x: [], tiktok: [], instagram: [] } }, at: new Date().toISOString() };
  const P = out.profile;
  const add = (field, value, source, url, extra) => { (ev[field] = ev[field] || []).push(Object.assign({ value, source, url: url || null }, extra || {})); };

  /* نبدأ البحث في الويب بالتوازي: أسماؤه البديلة تساعدنا نتأكد من المكان */
  const KW = (Array.isArray(opts.keywords) ? opts.keywords : String(opts.keywords || '').split(/[,،\n]+/)).map(x => String(x).trim()).filter(x => x && !x.startsWith('#')).slice(0, 5);
  const webOn = !!(env('ANTHROPIC_API_KEY') || env('SERPAPI_API_KEY')) && !opts.skipWeb;
  const webP = webOn ? webAny(name).then(w => ({ w }), e => ({ e })) : null;

  /* ١. المكان */
  let place = opts.place && (opts.place.placeId || opts.place.dataId) ? opts.place : null;
  if (place) steps.push({ id: 'place', label: 'تحديد المكان في قوقل ماب', status: 'ok', message: 'اخترتم: ' + place.name });
  else if (opts.noPlace) steps.push({ id: 'place', label: 'تحديد المكان في قوقل ماب', status: 'not_found', message: 'اخترتم أن المكان مو من النتائج، فنكمّل بالاسم.' });
  else {
    const engines = [];
    if (env('GOOGLE_PLACES_API_KEY')) engines.push(['google_places', placesSearch]);
    if (env('SERPAPI_API_KEY')) engines.push(['serpapi_maps', serpSearch]);
    if (!engines.length) steps.push({ id: 'place', label: 'تحديد المكان في قوقل ماب', status: 'not_configured', message: 'ما فيه مفتاح قوقل ماب أو SerpApi على الخادم.' });
    else {
      let list = [], err = null;
      for (const [, fn] of engines) { try { list = await fn(name); if (list.length) break; } catch (e) { err = e; } }
      const pk = pickPlace(list);
      let confirm = false, names = [name].concat(KW);
      if (webP) { const r = await webP; if (r.w) names = names.concat(r.w.names.map(o => o.v)); }
      if (!pk.ambiguous && pk.place) confirm = !nameMatches(names, pk.place.name);
      /* إذا المكان ما طابق، نعيد البحث في قوقل ماب بالأسماء الثانية اللي لقيناها في الويب (مثل الاسم الإنجليزي) */
      if ((confirm || !pk.place) && names.length > 1) {
        for (const alt of names.slice(1, 3)) {
          let l2 = [];
          for (const [, fn] of engines) { try { l2 = await fn(alt); if (l2.length) break; } catch (e) {} }
          const hit = l2.slice().sort((x, y) => y.reviews - x.reviews).find(c => nameMatches(names, c.name));
          if (hit) { pk.place = hit; pk.ambiguous = false; confirm = false; list = l2; break; }
          list = list.concat(l2.filter(c => !list.some(o => o.id === c.id)));
        }
      }
      if (pk.ambiguous || confirm) {
        out.status = 'ambiguous';
        out.confirm = confirm;
        const cs = pk.ambiguous ? pk.candidates : list.slice().sort((a, b) => b.reviews - a.reviews).slice(0, 4);
        if (!cs.length) { out.status = 'found'; }
        out.candidates = cs.map(c => ({ id: c.id, name: c.name, address: c.address, reviews: c.reviews, rating: c.rating, placeId: c.placeId, dataId: c.dataId, lat: c.lat, lng: c.lng, mapsUrl: c.mapsUrl, website: c.website, adminArea: c.adminArea, source: c.source }));
        steps.push({ id: 'place', label: 'تحديد المكان في قوقل ماب', status: 'ambiguous', message: confirm ? 'قوقل ماب رجّع «' + pk.place.name + '»، واسمه ما يطابق اسم الفعالية. تأكدوا إنه المقصود.' : 'لقينا ' + list.length + ' أماكن بأسماء قريبة. اختاروا المقصود.' });
        return out;
      }
      place = pk.place;
      if (place) steps.push({ id: 'place', label: 'تحديد المكان في قوقل ماب', status: 'ok', message: place.name + (place.address ? ' · ' + place.address : ''), count: 1 });
      else steps.push({ id: 'place', label: 'تحديد المكان في قوقل ماب', status: err ? 'error' : 'not_found', message: err ? err.message : 'قوقل ماب ما رجّع مكانًا بهذا الاسم.' });
    }
  }
  if (place) {
    Object.assign(P, { placeId: place.placeId || null, dataId: place.dataId || null, placeName: place.name, location: place.address || '', adminArea: place.adminArea || '', mapsUrl: place.mapsUrl || '', lat: place.lat, lng: place.lng });
    add('place', place.name, place.source, place.mapsUrl, { reviews: place.reviews, rating: place.rating });
    if (place.address) add('location', place.address, place.source, place.mapsUrl);
    if (place.website) { P.website = place.website; add('website', place.website, place.source, place.mapsUrl); }
  }

  /* ٢. الويب */
  if (!webOn) steps.push({ id: 'web', label: 'البحث في الويب عن الحسابات والوسوم', status: 'not_configured', message: 'ما فيه مفتاح Anthropic ولا SerpApi على الخادم.' });
  else {
    try {
      const r = await webP; if (r.e) throw r.e;
      const w = r.w;
      w.names.forEach(o => { if (!P.names.includes(o.v)) { P.names.push(o.v); add('names', o.v, 'web', o.url); } });
      w.x.forEach(o => { P.accounts.x.push(o.v); add('x', '@' + o.v, 'web', o.url); });
      w.tiktok.forEach(o => { P.accounts.tiktok.push(o.v); add('tiktok', '@' + o.v, 'web', o.url); });
      w.instagram.forEach(o => { P.accounts.instagram.push(o.v); add('instagram', '@' + o.v, 'web', o.url); });
      w.hashtags.forEach(o => { if (!P.hashtags.includes(o.v)) { P.hashtags.push(o.v); add('hashtags', o.v, 'web', o.url); } });
      if (w.city && !P.location) { P.location = w.city.v; add('location', w.city.v, 'web', w.city.url); }
      if (w.city) P.city = w.city.v;
      if (w.website && !P.website) { P.website = w.website.v; add('website', w.website.v, 'web', w.website.url); }
      if (w.season) { P.season = { from: w.season.from, to: w.season.to }; add('season', w.season.from + (w.season.to ? ' → ' + w.season.to : ''), 'web', w.season.url); }
      const found = w.x.length + w.tiktok.length + w.instagram.length + w.hashtags.length + w.names.length;
      steps.push({ id: 'web', label: 'البحث في الويب عن الحسابات والوسوم', status: found ? 'ok' : 'not_found', count: found, message: (w.engine === 'google' ? 'بحث قوقل (SerpApi): ' : '') + (found ? 'قرأنا ' + w.searched + ' نتيجة، وأخذنا فقط المعلومات اللي لها رابط.' : 'قرأنا ' + w.searched + ' نتيجة وما لقينا حسابات أو وسوم مؤكدة برابط.') + (w.fallbackFrom ? ' (استخدمنا قوقل لأن Anthropic ما اشتغل: ' + w.fallbackFrom + ')' : '') });
      if (!place && w.others.length >= 2) {
        out.status = 'ambiguous';
        out.candidates = w.others.map((o, i) => ({ id: 'web:' + i, name: o.name, address: o.city || '', url: o.url, source: 'web' }));
        steps.push({ id: 'pick', label: 'تمييز الفعالية', status: 'ambiguous', message: 'فيه أكثر من فعالية بنفس الاسم. اختاروا المقصودة.' });
        return out;
      }
    } catch (e) { steps.push({ id: 'web', label: 'البحث في الويب عن الحسابات والوسوم', status: 'error', message: e.message }); console.warn('[discover]', e.status || '', e.message); }
  }

  /* ٣. وسوم X */
  if (!env('X_BEARER_TOKEN')) steps.push({ id: 'xtags', label: 'الوسوم المستخدمة فعلًا في X', status: 'not_configured', message: 'ما فيه مفتاح X على الخادم.' });
  else {
    try {
      const t = await xHashtags(P.names);
      t.tags.forEach(o => { if (!P.hashtags.some(h => h.toLowerCase() === o.v.toLowerCase())) { P.hashtags.push(o.v); add('hashtags', o.v, 'x', null, { posts: o.n }); } });
      steps.push({ id: 'xtags', label: 'الوسوم المستخدمة فعلًا في X', status: t.tags.length ? 'ok' : 'not_found', count: t.tags.length, message: 'فحصنا ' + t.posts + ' منشورًا من آخر ٧ أيام' + (t.tags.length ? '.' : '، وما فيه وسم تكرر ٣ مرات أو أكثر.') });
    } catch (e) { steps.push({ id: 'xtags', label: 'الوسوم المستخدمة فعلًا في X', status: 'error', message: e.message }); console.warn('[discover]', e.status || '', e.message); }
  }

  P.hashtags = P.hashtags.slice(0, 8);
  if (!place && !P.hashtags.length && !P.accounts.x.length && !P.accounts.tiktok.length) out.status = steps.every(s => s.status === 'not_configured') ? 'unavailable' : 'not_found';
  return out;
}

module.exports = { discover, pickPlace, webSearch, googleWeb, nameMatches, handleFrom, tagFrom };
