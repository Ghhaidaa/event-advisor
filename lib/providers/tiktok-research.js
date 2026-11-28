'use strict';
/* TikTok Research API (الرسمية). متاحة فقط للباحثين الأكاديميين في جهات غير ربحية بعد موافقة TikTok.
   المفاتيح: TIKTOK_CLIENT_KEY و TIKTOK_CLIENT_SECRET
   الحدود: TIKTOK_MAX_VIDEOS (افتراضي ٢٠) و TIKTOK_COMMENTS_PER_VIDEO (افتراضي ٥٠) */
const { requestJson, ProviderError } = require('../http');

const BASE = () => process.env.TIKTOK_API_BASE || 'https://open.tiktokapis.com';
const ck = () => process.env.TIKTOK_CLIENT_KEY || '';
const cs = () => process.env.TIKTOK_CLIENT_SECRET || '';
const maxVideos = () => Math.max(1, Math.min(100, Number(process.env.TIKTOK_MAX_VIDEOS) || 20));
const perVideo = () => Math.max(1, Math.min(100, Number(process.env.TIKTOK_COMMENTS_PER_VIDEO) || 50));

let cached = null;
async function accessToken() {
  if (cached && cached.exp > Date.now() + 60000) return cached.token;
  const body = new URLSearchParams({ client_key: ck(), client_secret: cs(), grant_type: 'client_credentials' });
  const j = await requestJson('TikTok', BASE() + '/v2/oauth/token/', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString()
  });
  if (!j.access_token) throw new ProviderError('TikTok: ما رجع رمز دخول. تأكدوا أن حسابكم معتمد في Research API.', { code: 'unauthorized', detail: JSON.stringify(j).slice(0, 200) });
  cached = { token: j.access_token, exp: Date.now() + (Number(j.expires_in) || 7200) * 1000 };
  return cached.token;
}

const ymd = d => d.toISOString().slice(0, 10).replace(/-/g, '');
const unixDate = s => s ? new Date(Number(s) * 1000).toISOString().slice(0, 10) : null;
const clean = s => String(s || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/i, '').split(/[/?#]/)[0];

async function collect(ctx) {
  const ev = ctx.event;
  const tags = (ev.hashtags || []).map(h => String(h).trim().replace(/^#/, '').replace(/\s+/g, '')).filter(Boolean);
  const accounts = (ev.accounts && ev.accounts.tiktok || []).map(clean).filter(Boolean);
  const words = (ev.names || []).map(s => String(s).trim()).filter(Boolean);
  const or = [];
  if (tags.length) or.push({ operation: 'IN', field_name: 'hashtag_name', field_values: tags });
  if (words.length) or.push({ operation: 'IN', field_name: 'keyword', field_values: words.slice(0, 5) });
  if (!or.length) throw new ProviderError('TikTok: أضيفوا وسمًا أو اسمًا للفعالية.', { code: 'missing_input' });
  /* الواجهة تقبل نطاقًا أقصاه ٣٠ يومًا لكل طلب */
  const end = ev.to ? new Date(ev.to + 'T00:00:00Z') : new Date();
  let startD = ev.from ? new Date(ev.from + 'T00:00:00Z') : new Date(end.getTime() - 29 * 864e5);
  if ((end - startD) / 864e5 > 29) startD = new Date(end.getTime() - 29 * 864e5);
  const tok = await accessToken();
  const vj = await requestJson('TikTok', BASE() + '/v2/research/video/query/?fields=id,video_description,create_time,username,comment_count,like_count', {
    method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: { or }, start_date: ymd(startD), end_date: ymd(end), max_count: maxVideos() })
  });
  if (vj.error && vj.error.code && vj.error.code !== 'ok') throw new ProviderError('TikTok: ' + (vj.error.message || vj.error.code), { code: vj.error.code });
  const videos = (vj.data && vj.data.videos) || [];
  const acc = new Set(accounts.map(a => a.toLowerCase()));
  const rows = [];
  for (const v of videos) {
    const vurl = v.username ? `https://www.tiktok.com/@${v.username}/video/${v.id}` : null;
    if (v.video_description) rows.push({ extId: 'v' + v.id, text: v.video_description, platform: 'tiktok', stars: null, date: unixDate(v.create_time), url: vurl, author: v.username ? '@' + v.username : null, kind: 'caption', official: !!(v.username && acc.has(v.username.toLowerCase())), likes: v.like_count || 0 });
    if (!v.comment_count) continue;
    const cj = await requestJson('TikTok', BASE() + '/v2/research/video/comment/list/?fields=id,video_id,text,like_count,create_time', {
      method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
      body: JSON.stringify({ video_id: Number(v.id), max_count: perVideo(), cursor: 0 })
    });
    for (const c of (cj.data && cj.data.comments) || []) {
      rows.push({ extId: 'c' + c.id, text: c.text, platform: 'tiktok', stars: null, date: unixDate(c.create_time), url: vurl, author: null, kind: 'comment', official: false, likes: c.like_count || 0 });
    }
  }
  return { rows, meta: { videos: videos.length, note: 'بيانات TikTok في Research API قد تتأخر حتى ٤٨ ساعة.' } };
}

async function test() {
  await accessToken();
  return { ok: true, message: 'مفاتيح TikTok Research API تعمل.' };
}

module.exports = {
  id: 'tiktok_research', label: 'تيك توك (Research API)', platform: 'tiktok',
  configured: () => !!(ck() && cs()), collect, test
};
