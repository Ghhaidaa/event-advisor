'use strict';
/* اختبار المصادر الحقيقية من الطرفية:
   node scripts/check-sources.js                         ← يختبر المفاتيح فقط
   node scripts/check-sources.js --discover "اسم الفعالية"
   node scripts/check-sources.js --collect "اسم الفعالية" --maps "رابط قوقل ماب" --tags "#وسم1,#وسم2" --x "@حساب"
   يطبع عدد الآراء المسحوبة من كل مصدر وأول ثلاثة نصوص، بدون حفظ أي شي. */
const path = require('path');
const fs = require('fs');
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !line.trim().startsWith('#') && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const { testProvider, collectAll, status } = require('../lib/collect');
const ai = require('../lib/ai');

const args = process.argv.slice(2);
const arg = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };

(async () => {
  console.log('\n— اختبار المفاتيح —');
  for (const s of status()) {
    const r = await testProvider(s.id);
    console.log(`${r.status === 'ok' ? '✓' : r.status === 'not_configured' ? '·' : '✗'} ${s.label}: ${r.message}`);
  }
  if (ai.configured()) {
    try { const r = await ai.test(); console.log('✓ الذكاء الاصطناعي: ' + r.message); }
    catch (e) { console.log('✗ الذكاء الاصطناعي: ' + e.message); }
  } else console.log('· الذكاء الاصطناعي: المفتاح غير مضاف.');

  if (args.includes('--discover')) {
    const { discover } = require('../lib/discover');
    const nm = arg('--discover');
    console.log(`\n— اكتشاف حقيقي لـ «${nm}» من الاسم فقط —`);
    const d = await discover(nm);
    console.log('الحالة:', d.status);
    for (const s of d.steps) console.log(`${s.status === 'ok' ? '✓' : s.status === 'not_configured' ? '·' : '✗'} ${s.label}: ${s.message}`);
    if (d.candidates) d.candidates.forEach((c, i) => console.log(`   ${i + 1}. ${c.name} · ${c.address || ''}`));
    console.log(JSON.stringify(d.profile, null, 1));
    console.log('المصادر:', JSON.stringify(d.evidence, null, 1));
  }
  if (!args.includes('--collect')) return;
  const name = arg('--collect');
  console.log(`\n— سحب حقيقي لـ «${name}» —`);
  const out = await collectAll({ name, location: arg('--location') || '', mapsUrl: arg('--maps') || '', hashtags: arg('--tags') || '', accounts: { x: arg('--x') || '', tiktok: arg('--tiktok') || '' }, from: arg('--from'), to: arg('--to') });
  if (out.place) console.log('المكان من الرابط:', JSON.stringify({ name: out.place.name, placeId: out.place.placeId, dataId: out.place.dataId }));
  if (out.placeError) console.log('تنبيه الرابط:', out.placeError);
  for (const r of out.results) {
    console.log(`\n${r.status === 'ok' ? '✓' : r.status === 'not_configured' ? '·' : '✗'} ${r.label}: ${r.message} (${r.count} رأي)`);
    if (r.meta) console.log('   ', JSON.stringify(r.meta));
    for (const x of (r.rows || []).slice(0, 3)) console.log('   –', (x.date || '') , String(x.text).slice(0, 110));
  }
})().catch(e => { console.error(e); process.exit(1); });
