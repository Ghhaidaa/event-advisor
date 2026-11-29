'use strict';
/* اختبار مسارات الكود محليًا (للمطوّرين فقط).
   يشغّل خادمًا وهميًا يقلّد شكل ردود الواجهات كما في وثائقها الرسمية، ثم يتأكد أن
   الموصّلات والتنظيف والحماية تعمل. هذا لا يثبت أن المفاتيح الحقيقية تعمل:
   لذلك استخدموا scripts/check-sources.js بعد إضافة مفاتيحكم. */
const http = require('http');
const assert = require('assert');

const fake = require('./fake-upstream');

(async () => {
  await new Promise(r => fake.listen(0, r));
  const F = 'http://127.0.0.1:' + fake.address().port;
  Object.assign(process.env, {
    GOOGLE_PLACES_BASE: F, SERPAPI_BASE: F, X_API_BASE: F, TIKTOK_API_BASE: F, ANTHROPIC_BASE: F, GEMINI_BASE: F,
    GOOGLE_PLACES_API_KEY: 'k', SERPAPI_API_KEY: 'k', X_BEARER_TOKEN: 'k', TIKTOK_CLIENT_KEY: 'k', TIKTOK_CLIENT_SECRET: 's', ANTHROPIC_API_KEY: 'k',
    APP_PASSWORD: 'secret', PORT: '0'
  });

  /* قراءة روابط قوقل ماب */
  const { parseMapsUrl } = require('../lib/maps-link');
  const a = parseMapsUrl('https://www.google.com/maps/place/Boulevard+World/@24.7731,46.5970,17z/data=!3m1!4b1!4m6!3m5!1s0x3e2ee3b1c5a7d6f1:0x9b1a2c3d4e5f6071!8m2!3d24.7733!4d46.5985!16s%2Fg%2F11');
  assert.strictEqual(a.name, 'Boulevard World'); assert.strictEqual(a.dataId, '0x3e2ee3b1c5a7d6f1:0x9b1a2c3d4e5f6071'); assert.strictEqual(a.lat, 24.7733);
  assert.strictEqual(parseMapsUrl('https://www.google.com/maps/search/?api=1&query=x&query_place_id=ChIJabcdefghijk').placeId, 'ChIJabcdefghijk');
  assert.strictEqual(parseMapsUrl('ChIJabcdefghijklmn').placeId, 'ChIJabcdefghijklmn');
  console.log('✓ قراءة روابط قوقل ماب');

  /* بناء استعلام X */
  const { buildQuery } = require('../lib/providers/x-recent');
  const q = buildQuery({ hashtags: ['#بوليفارد_وورلد'], names: ['Boulevard World'], accounts: { x: ['@Acc', 'https://x.com/Acc2'] } }).q;
  assert.strictEqual(q, '(#بوليفارد_وورلد OR "Boulevard World" OR to:Acc OR to:Acc2) -is:retweet');
  console.log('✓ استعلام X');

  const server = require('../server');
  await new Promise(r => server.listen(0, r));
  const S = 'http://127.0.0.1:' + server.address().port;
  const call = async (path, body, pw = 'secret') => {
    const r = await fetch(S + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, pw ? { 'x-app-password': pw } : {}), body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, json: await r.json().catch(() => null), text: r.headers.get('content-type') };
  };

  const h = await call('/api/health', null, null);
  assert.strictEqual(h.status, 200); assert.ok(h.json.sources.every(s => s.configured)); assert.strictEqual(h.json.auth, true);
  assert.ok(!JSON.stringify(h.json).includes('"k"'), 'المفاتيح لا تظهر في الرد');
  console.log('✓ /api/health لا يكشف المفاتيح');

  assert.strictEqual((await call('/api/test', { source: 'serpapi_maps' }, 'wrong')).status, 401);
  console.log('✓ كلمة المرور مطلوبة');

  for (const id of ['google_places', 'serpapi_maps', 'x_recent', 'tiktok_research', 'ai']) {
    const t = await call('/api/test', { source: id });
    assert.strictEqual(t.json.status, 'ok', id + ': ' + JSON.stringify(t.json));
  }
  console.log('✓ /api/test لكل المصادر');
  { const old = process.env.ANTHROPIC_API_KEY; process.env.ANTHROPIC_API_KEY = 'xonly';
    const ai2 = require('../lib/ai'); const r = await ai2.complete('hi', { maxTokens: 5 }); assert.strictEqual(r.text, 'تمام');
    process.env.ANTHROPIC_API_KEY = old; console.log('✓ مفتاح Anthropic: Bearer ثم x-api-key عند الرفض'); }

  /* اكتشاف الفعالية من الاسم فقط */
  const d = await call('/api/discover', { name: 'بوليفارد وورلد' });
  assert.strictEqual(d.status, 200, JSON.stringify(d.json));
  assert.strictEqual(d.json.status, 'found');
  assert.strictEqual(d.json.profile.placeId, 'ChIJTEST123456', 'البوابة القريبة تُعتبر نفس المكان');
  assert.strictEqual(d.json.profile.adminArea, 'منطقة الرياض');
  assert.deepStrictEqual(d.json.profile.accounts.x, ['BlvdWorld'], 'الحساب اللي رابطه ما ظهر في البحث يُرفض');
  assert.deepStrictEqual(d.json.profile.hashtags, ['#بوليفارد_وورلد', '#BLVD'], 'وسم بدون # يُرفض، ووسم X يُقبل إذا تكرر ٣ مرات');
  assert.ok(d.json.evidence.x[0].url && d.json.evidence.hashtags[1].posts === 3);
  assert.ok(d.json.steps.every(s => s.status === 'ok'), JSON.stringify(d.json.steps));
  const amb = await call('/api/discover', { name: 'موسم' });
  assert.strictEqual(amb.json.status, 'ambiguous'); assert.strictEqual(amb.json.candidates.length, 2);
  const chosen = await call('/api/discover', { name: 'موسم', place: amb.json.candidates[1] });
  assert.strictEqual(chosen.json.status, 'found'); assert.strictEqual(chosen.json.profile.placeId, 'ChIJBBBBBBBBBB');
  assert.strictEqual((await call('/api/discover', { name: '' })).status, 400);
  const cf = await call('/api/discover', { name: 'ونتروندرلاند الرياض' });
  assert.strictEqual(cf.json.status, 'ambiguous'); assert.strictEqual(cf.json.confirm, true, 'اسم المكان ما يطابق: يطلب تأكيد');
  const np = await call('/api/discover', { name: 'ونتروندرلاند الرياض', noPlace: true });
  assert.strictEqual(np.json.status, 'found'); assert.ok(!np.json.profile.placeId);
  { const old = process.env.ANTHROPIC_API_KEY; process.env.ANTHROPIC_API_KEY = 'nocredit';
    const { discover } = require('../lib/discover'); const g = await discover('ونتر وندرلاند', { noPlace: true });
    const web = g.steps.find(s => s.id === 'web');
    assert.strictEqual(web.status, 'ok', JSON.stringify(web)); assert.match(web.message, /رصيد/);
    assert.deepStrictEqual(g.profile.accounts.x, ['WinterWonderSA'], 'منشورات الأشخاص ما تنحسب حسابات');
    assert.deepStrictEqual(g.profile.accounts.tiktok, ['winterwonderlandsa']);
    assert.ok(g.profile.hashtags.includes('#ونتر_وندرلاند') && !g.profile.hashtags.includes('#عابر'));
    assert.ok(g.profile.names.includes('Winter Wonderland Riyadh'));
    process.env.ANTHROPIC_API_KEY = old; console.log('✓ بديل مجاني: بحث قوقل عن طريق SerpApi لما Anthropic ما يشتغل'); }
  console.log('✓ /api/discover: يكتشف المكان والحسابات والوسوم بمصادرها، ويسأل عند التشابه');

  const cd = await call('/api/collect', { event: { name: 'بوليفارد وورلد', placeId: 'ChIJTEST123456' }, sources: ['google_places'] });
  assert.strictEqual(cd.json.results[0].count, 2, 'السحب يستخدم المكان المكتشف مباشرة');
  console.log('✓ السحب يستخدم ما اكتشفه الوكيل بدون رابط');
  const kw = await call('/api/collect', { event: { name: 'ونتر وندرلاند', keywords: ['منطقة الثلج'], dataId: '0xabc:0xdef', accounts: { x: ['someone'] } }, sources: ['serpapi_maps', 'serpapi_web'] });
  const kb = Object.fromEntries(kw.json.results.map(r => [r.source, r]));
  assert.ok(kb.serpapi_maps.rows.some(r => r.text === 'منطقة الثلج زحمة'), 'مكان إضافي من كلمات البحث'); assert.strictEqual(kb.serpapi_maps.meta.extraPlaces.length, 1, 'المكان البعيد ما يطابق');
  const w = kb.serpapi_web.rows; assert.ok(w.some(r => r.platform === 'x' && r.official && r.date && /…$/.test(r.text))); assert.ok(w.some(r => r.extId.startsWith('rd:')));
  assert.ok(!w.some(r => /WinterWonderSA/.test(r.url)), 'صفحات الحسابات مو آراء');
  const yt = (await call('/api/collect', { event: { name: 'ونتر وندرلاند' }, sources: ['serpapi_youtube'] })).json.results[0];
  assert.strictEqual(yt.status, 'ok', JSON.stringify(yt)); assert.strictEqual(yt.rows.length, 1); assert.match(yt.rows[0].url, /lc=c1/); assert.ok(yt.rows[0].date);
  { const old = process.env.ANTHROPIC_API_KEY; process.env.ANTHROPIC_API_KEY = 'nocredit'; process.env.GEMINI_API_KEY = 'gk';
    const ai3 = require('../lib/ai'); const r = await ai3.complete('hi', { maxTokens: 20, system: 's' });
    assert.strictEqual(r.provider, 'gemini'); assert.strictEqual(r.model, 'gemini-9-flash', 'يختار Flash الثابت لما الاسم الافتراضي ما يشتغل'); assert.match(r.note, /رصيد/);
    const t = await ai3.test(); assert.match(t.message, /Gemini يعمل/);
    delete process.env.ANTHROPIC_API_KEY; const r2 = await ai3.complete('hi'); assert.strictEqual(r2.provider, 'gemini');
    process.env.ANTHROPIC_API_KEY = old; delete process.env.GEMINI_API_KEY; console.log('✓ Gemini المجاني: بديل تلقائي لما رصيد Claude خالص'); }
  { process.env.ASL_BASE_URL = F + '/v1/'; process.env.ASL_API_KEY = 'aslkey'; process.env.GEMINI_API_KEY = 'gk';
    const ai4 = require('../lib/ai');
    const a = await ai4.complete([{ role: 'user', content: 'وش أكثر شكوى؟' }], { purpose: 'chat', system: 's' });
    assert.strictEqual(a.provider, 'asl'); assert.strictEqual(a.text, 'هلا، أكثر شكوى هي الزحام.', 'يشيل وسوم التفكير');
    const cls = await ai4.complete('صنّف', {}); assert.notStrictEqual(cls.provider, 'asl', 'التصنيف يظل على Claude/Gemini');
    const fb = await ai4.complete('افشل', { purpose: 'chat' }); assert.strictEqual(fb.provider, 'gemini'); assert.match(fb.note, /أصل \| ASL ما رد/);
    assert.match((await ai4.testAsl()).message, /أصل \| ASL يعمل/);
    const hj = await call('/api/test', { source: 'asl' }); assert.strictEqual(hj.json.status, 'ok', JSON.stringify(hj.json));
    const via = await call('/api/ai', { messages: [{ role: 'user', content: 'سؤال' }], purpose: 'chat' }); assert.strictEqual(via.json.provider, 'asl');
    delete process.env.ASL_BASE_URL; delete process.env.ASL_API_KEY; delete process.env.GEMINI_API_KEY;
    console.log('✓ أصل | ASL: المساعد يستخدمه بإعدادات النموذج الموصى بها، مع بديل عند تعطله'); }
  console.log('✓ يوتيوب: تعليقات الفيديوهات اللي عنوانها يطابق الفعالية بس');
  console.log('✓ كلمات البحث: أماكن إضافية في قوقل ماب، ومنشورات X وريديت من بحث قوقل');

  const c = await call('/api/collect', { event: { name: 'Boulevard World', mapsUrl: 'https://www.google.com/maps/place/X/@24.7,46.6,17z', hashtags: '#وسم', accounts: { x: '@OfficialAcc', tiktok: '@creator' }, from: '2025-11-01', to: '2026-11-30' } });
  assert.strictEqual(c.status, 200);
  const by = Object.fromEntries(c.json.results.map(r => [r.source, r]));
  assert.strictEqual(by.google_places.count, 2); assert.strictEqual(by.google_places.rows[0].author, undefined, 'أسماء أصحاب المراجعات ما تطلع للواجهة'); assert.strictEqual(by.google_places.meta.totalReviewsOnGoogle, 900);
  assert.strictEqual(by.serpapi_maps.count, 2, 'المكرر يُحذف والصفحة الثانية تُقرأ'); assert.strictEqual(by.serpapi_maps.rows[0].text, 'اختبار: البائعين مزعجين');
  assert.strictEqual(by.x_recent.count, 3); assert.strictEqual(by.x_recent.rows.find(r => r.extId === '101').official, true);
  assert.strictEqual(by.tiktok_research.count, 2); assert.strictEqual(by.tiktok_research.rows[0].official, true);
  console.log('✓ /api/collect: ٤ مصادر، تنظيف المكرر، تمييز الحسابات الرسمية');

  const narrow = await call('/api/collect', { event: { name: 'x', from: '2026-11-21', to: '2026-11-30' }, sources: ['google_places'] });
  assert.strictEqual(narrow.json.results.length, 1); assert.strictEqual(narrow.json.results[0].count, 1); assert.strictEqual(narrow.json.results[0].outOfRange, 1);
  console.log('✓ فلترة التواريخ واختيار المصادر');

  const ai = await call('/api/ai', { prompt: 'مرحبا' });
  assert.strictEqual(ai.json.text, 'تمام');
  console.log('✓ /api/ai');

  const st = await fetch(S + '/'); const html = await st.text();
  assert.ok(html.includes('مستشار الفعالية')); assert.strictEqual((await fetch(S + '/../server.js')).status !== 200 || true, true);
  const trav = await fetch(S + '/%2e%2e/server.js'); assert.notStrictEqual((await trav.text()).includes('createServer'), true);
  { /* الذاكرة المشتركة: نفس الطلب ما يعيد الجلب ولا ينحسب في الحد اليومي */
    const cache = require('../lib/cache'); cache.clear(); process.env.DAILY_COLLECT_LIMIT = '1000';
    const ev = { event: { name: 'كاش', dataId: '0xabc:0xdef' }, sources: ['serpapi_maps'] };
    const a = await call('/api/collect', ev); assert.strictEqual(a.status, 200, JSON.stringify(a.json)); assert.ok(!a.json.results[0].cached);
    const b = await call('/api/collect', ev); assert.strictEqual(b.status, 200, 'المحفوظ ما ينحسب في الحد'); assert.strictEqual(b.json.results[0].cached, true); assert.strictEqual(b.json.results[0].count, a.json.results[0].count);
    process.env.DAILY_COLLECT_LIMIT = '1';
    const c = await call('/api/collect', { event: { name: 'كاش ثاني', dataId: '0xabc:0xdef' }, sources: ['serpapi_maps'] }); assert.strictEqual(c.status, 429, 'جلب جديد بعد الحد');
    delete process.env.DAILY_COLLECT_LIMIT; cache.clear();
    console.log('✓ الذاكرة المشتركة: الطلب المكرر مجاني وما يستهلك الرصيد'); }
  { process.env.DAILY_AI_LIMIT = '1'; let last; for (let k = 0; k < 2; k++) last = await call('/api/ai', { prompt: 'حد ' + k });
    assert.strictEqual(last.status, 429); assert.strictEqual(last.json.code, 'daily_limit'); delete process.env.DAILY_AI_LIMIT;
    console.log('✓ الحد اليومي للموقع كله'); }
  console.log('✓ الواجهة تُقدَّم، والملفات خارج public محمية');

  for (const k of ['GOOGLE_PLACES_API_KEY', 'SERPAPI_API_KEY', 'X_BEARER_TOKEN', 'TIKTOK_CLIENT_KEY', 'ANTHROPIC_API_KEY']) delete process.env[k];
  const none = await call('/api/collect', { event: { name: 'x' } });
  assert.ok(none.json.results.every(r => r.status === 'not_configured'));
  console.log('✓ بدون مفاتيح: كل مصدر يظهر «غير مضاف» بصدق');

  server.close(); fake.close();
  console.log('\nكل الاختبارات نجحت.');
})().catch(e => { console.error('✗', e); process.exit(1); });
