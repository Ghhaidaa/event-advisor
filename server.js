'use strict';
/* خادم مستشار الفعالية — Node.js 18+ بدون أي مكتبات خارجية.
   يقدّم الواجهة من public/، ويوفّر واجهات /api للسحب التلقائي والذكاء الاصطناعي.
   كل المفاتيح تُقرأ من متغيرات البيئة ولا تُرسل للمتصفح أبدًا. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/* قراءة ملف .env محليًا (على الاستضافة تُضبط المتغيرات من لوحة التحكم) */
(function loadEnv() {
  const f = path.join(__dirname, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    let v = m[2];
    if (/^".*"$|^'.*'$/.test(v)) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
})();

/* نشيل المسافات والأسطر الزايدة من المفاتيح (تصير كثير وقت اللصق في لوحة الاستضافة) */
for (const k of Object.keys(process.env)) if (/(_KEY|_TOKEN|_SECRET|PASSWORD|_MODEL)$/.test(k) && typeof process.env[k] === 'string') process.env[k] = process.env[k].trim();

const { collectAll, testProvider, status, PROVIDERS, needsFetch } = require('./lib/collect');
const { discover } = require('./lib/discover');
const cache = require('./lib/cache');
const ai = require('./lib/ai');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const VERSION = '1.0.0';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };

function send(res, code, obj, extra) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {}));
  res.end(body);
}

function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(Object.assign(new Error('الطلب كبير جدًا'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      const t = Buffer.concat(chunks).toString('utf8');
      if (!t) return resolve({});
      try { resolve(JSON.parse(t)); } catch { reject(Object.assign(new Error('JSON غير صالح'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

/* حماية اختيارية بكلمة مرور حتى لا يستهلك غيركم رصيد المفاتيح */
function authorized(req) {
  const pw = String(process.env.APP_PASSWORD || '').trim();
  if (!pw) return true;
  let got = String(req.headers['x-app-password'] || '');
  try { got = decodeURIComponent(got); } catch (e) {}
  got = got.trim();
  const a = crypto.createHash('sha256').update(got).digest();
  const b = crypto.createHash('sha256').update(pw).digest();
  return crypto.timingSafeEqual(a, b);
}

/* حد يومي للموقع كله (لكل الزوار مع بعض) عشان الرصيد المجاني ما يخلص فجأة لما يكون الموقع عام.
   DAILY_COLLECT_LIMIT (افتراضي ٤٠ جلب جديد) · DAILY_DISCOVER_LIMIT (٤٠) · DAILY_AI_LIMIT (٤٠٠). النتائج المحفوظة في الذاكرة المشتركة ما تنحسب · ويتصفّر كل يوم بتوقيت الرياض */
const daily = { day: '', n: {} };
function overDaily(bucket) {
  const day = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  if (daily.day !== day) { daily.day = day; daily.n = {}; }
  const max = Number(process.env['DAILY_' + bucket.toUpperCase() + '_LIMIT']) || { collect: 40, discover: 40, ai: 400 }[bucket];
  daily.n[bucket] = (daily.n[bucket] || 0) + 1;
  return daily.n[bucket] > max;
}
const DAILY_MSG = 'وصل الموقع لحده اليومي من هذي الخدمة عشان نحافظ على الرصيد المجاني. جرّبوا بكرة، أو استخدموا البيانات الموجودة.';

/* حد بسيط للطلبات لكل عنوان IP */
const hits = new Map();
function limited(req, bucket, max, windowMs) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const k = bucket + ':' + ip, now = Date.now();
  const arr = (hits.get(k) || []).filter(t => now - t < windowMs);
  arr.push(now); hits.set(k, arr);
  return arr.length > max;
}

async function api(req, res, url) {
  const p = url.pathname;
  if (p === '/api/health' && req.method === 'GET') {
    return send(res, 200, { ok: true, version: VERSION, auth: !!String(process.env.APP_PASSWORD || '').trim(), sources: status(), ai: { configured: ai.configured(), providers: ai.providers(), keyShape: process.env.ANTHROPIC_API_KEY ? (/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(String(process.env.ANTHROPIC_API_KEY || '')) ? 'ok' : 'unexpected') : null }, time: new Date().toISOString() });
  }
  if (!authorized(req)) return send(res, 401, { error: 'كلمة المرور غير صحيحة.', code: 'unauthorized' });

  if (p === '/api/test' && req.method === 'POST') {
    if (limited(req, 'test', 20, 60000)) return send(res, 429, { error: 'طلبات كثيرة، انتظروا دقيقة.' });
    const b = await readBody(req);
    if (b.source === 'asl') {
      if (!ai.hasAsl()) return send(res, 200, { id: 'asl', status: 'not_configured', message: 'رابط خادم أصل (ASL_BASE_URL) غير مضاف.' });
      try { const r = await ai.testAsl(); return send(res, 200, { id: 'asl', status: 'ok', message: r.message, testedAt: new Date().toISOString() }); }
      catch (e) { return send(res, 200, { id: 'asl', status: 'error', message: e.message, testedAt: new Date().toISOString() }); }
    }
    if (b.source === 'ai') {
      if (!ai.configured()) return send(res, 200, { id: 'ai', status: 'not_configured', message: 'المفتاح غير مضاف في إعدادات الخادم.' });
      try { const r = await ai.test(); return send(res, 200, { id: 'ai', status: 'ok', message: r.message, testedAt: new Date().toISOString() }); }
      catch (e) { return send(res, 200, { id: 'ai', status: 'error', message: e.message, testedAt: new Date().toISOString() }); }
    }
    return send(res, 200, await testProvider(String(b.source || '')));
  }

  if (p === '/api/collect' && req.method === 'POST') {
    const b = await readBody(req);
    if (!b.event || !(b.event.name || b.event.mapsUrl)) return send(res, 400, { error: 'أضيفوا اسم الفعالية أو رابط قوقل ماب.' });
    const ids = Array.isArray(b.sources) ? b.sources.filter(id => PROVIDERS.some(x => x.id === id)) : null;
    /* الحد اليومي ينحسب بس إذا فيه مصدر لازم نجلبه من جديد (المحفوظ في الذاكرة المشتركة مجاني) */
    const fresh = needsFetch(b.event, ids);
    if (fresh && limited(req, 'collect', 6, 60000)) return send(res, 429, { error: 'طلبات سحب كثيرة، انتظروا دقيقة.', code: 'rate_limited' });
    if (fresh && overDaily('collect')) return send(res, 429, { error: DAILY_MSG, code: 'daily_limit' });
    const out = await collectAll(b.event, ids);
    return send(res, 200, out);
  }

  if (p === '/api/discover' && req.method === 'POST') {
    const b = await readBody(req);
    const dk = cache.key('discover', String(b.name || '').trim().toLowerCase(), b.place ? (b.place.placeId || b.place.dataId || '') : '', !!b.noPlace, b.keywords || []), dh = cache.get(dk);
    if (dh) return send(res, 200, Object.assign({}, dh.value, { cached: true }));
    if (limited(req, 'discover', 8, 60000)) return send(res, 429, { error: 'طلبات كثيرة، انتظروا دقيقة.', code: 'rate_limited' });
    if (overDaily('discover')) return send(res, 429, { error: DAILY_MSG, code: 'daily_limit' });
    try { const out = await discover(b.name, { place: b.place || null, noPlace: !!b.noPlace, keywords: b.keywords || [] }); if (!(out.steps || []).some(s => s.status === 'error')) cache.set(dk, out); return send(res, 200, out); }
    catch (e) { return send(res, e.code === 'bad_request' ? 400 : 502, { error: e.message, code: e.code }); }
  }
  if (p === '/api/ai' && req.method === 'POST') {
    if (!ai.configured()) return send(res, 503, { error: 'الذكاء الاصطناعي غير مفعّل في الخادم.', code: 'not_configured' });
    if (limited(req, 'ai', 40, 60000)) return send(res, 429, { error: 'طلبات كثيرة، انتظروا دقيقة.', code: 'rate_limited' });
    if (overDaily('ai')) return send(res, 429, { error: DAILY_MSG, code: 'daily_limit' });
    const b = await readBody(req, 2 * 1024 * 1024);
    try { return send(res, 200, await ai.complete(b.messages || b.prompt, { maxTokens: b.maxTokens, system: b.system, purpose: b.purpose === 'chat' ? 'chat' : null })); }
    catch (e) { return send(res, e.status === 429 ? 429 : 502, { error: e.message, code: e.code }); }
  }
  return send(res, 404, { error: 'مسار غير موجود.' });
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || !path.extname(rel)) rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('غير موجود'); }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': /\.(html|js|css)$/.test(rel) ? 'no-cache' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin'
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    serveStatic(req, res, url);
  } catch (e) {
    console.error('[server]', e && e.message);
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : 'خطأ داخلي في الخادم.' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`مستشار الفعالية يعمل على http://localhost:${PORT}`);
    for (const s of status()) console.log(`  ${s.configured ? '✓' : '·'} ${s.label}${s.configured ? '' : ' (غير مضاف)'}`);
    console.log(`  ${ai.configured() ? '✓' : '·'} الذكاء الاصطناعي${ai.configured() ? '' : ' (غير مضاف)'}`);
    if (!process.env.APP_PASSWORD) console.log('  تنبيه: APP_PASSWORD غير مضاف، أي شخص يعرف الرابط يقدر يستهلك رصيد المفاتيح.');
  });
}
module.exports = server;
