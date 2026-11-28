'use strict';
/* قراءة رابط قوقل ماب: يفك الروابط المختصرة، ويستخرج اسم المكان والإحداثيات
   ومعرّف المكان (place_id) ومعرّف البيانات (data_id) إن وُجدت. */
const { request } = require('./http');

const SHORT_HOSTS = /^(maps\.app\.goo\.gl|goo\.gl|g\.co)$/i;

async function resolveShort(url, maxHops = 5) {
  let current = url;
  for (let i = 0; i < maxHops; i++) {
    let host;
    try { host = new URL(current).hostname; } catch { return current; }
    if (!SHORT_HOSTS.test(host)) return current;
    const res = await request('رابط قوقل ماب', current, { redirect: 'manual', timeoutMs: 10000 });
    const loc = res.headers.get('location');
    if (!loc) return current;
    current = new URL(loc, current).toString();
  }
  return current;
}

function parseMapsUrl(raw) {
  const out = { placeId: null, dataId: null, name: null, lat: null, lng: null, url: raw || null };
  if (!raw) return out;
  const s = String(raw).trim();
  if (/^ChIJ[\w-]{10,}$/.test(s)) { out.placeId = s; return out; }
  let u;
  try { u = new URL(s); } catch { return out; }
  const full = decodeURIComponent(u.pathname + u.search + u.hash);

  const qpid = u.searchParams.get('query_place_id') || u.searchParams.get('place_id');
  if (qpid) out.placeId = qpid;
  const q = u.searchParams.get('q') || '';
  const m0 = q.match(/place_id:([\w-]+)/);
  if (m0) out.placeId = m0[1];

  const mData = full.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i);
  if (mData) out.dataId = mData[1];
  const mPid = full.match(/!19s(ChIJ[\w-]+)/);
  if (mPid && !out.placeId) out.placeId = mPid[1];

  const mPlace = u.pathname.match(/\/maps\/place\/([^/@]+)/);
  if (mPlace) out.name = decodeURIComponent(mPlace[1]).replace(/\+/g, ' ').trim();
  else if (q && !m0) out.name = q.replace(/\+/g, ' ').trim();

  const mAt = full.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  const m3d = full.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  const ll = m3d || mAt;
  if (ll) { out.lat = Number(ll[1]); out.lng = Number(ll[2]); }
  return out;
}

async function readMapsLink(raw) {
  if (!raw) return parseMapsUrl('');
  const resolved = await resolveShort(String(raw).trim());
  const p = parseMapsUrl(resolved);
  p.url = resolved;
  return p;
}

module.exports = { readMapsLink, parseMapsUrl };
