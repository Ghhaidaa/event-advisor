'use strict';
/* X API v2 — Recent search (الرسمية). تغطي آخر ٧ أيام فقط، وتُحسب كل تغريدة مقروءة من الرصيد.
   المفتاح: X_BEARER_TOKEN   الحد: X_MAX_PAGES (افتراضي ٢ صفحة × ١٠٠ تغريدة) */
const { requestJson, ProviderError } = require('../http');

const BASE = () => process.env.X_API_BASE || 'https://api.x.com';
const token = () => process.env.X_BEARER_TOKEN || '';
const maxPages = () => Math.max(1, Math.min(10, Number(process.env.X_MAX_PAGES) || 2));

const clean = s => String(s || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').split(/[/?#]/)[0];

function buildQuery(ev) {
  const terms = [];
  for (const h of ev.hashtags || []) { const t = String(h).trim().replace(/^#/, ''); if (t) terms.push('#' + t.replace(/\s+/g, '_')); }
  for (const n of ev.names || []) { const t = String(n).trim(); if (t) terms.push('"' + t.replace(/"/g, '') + '"'); }
  const accounts = (ev.accounts && ev.accounts.x || []).map(clean).filter(Boolean);
  for (const a of accounts) terms.push('to:' + a);
  if (!terms.length) throw new ProviderError('X: أضيفوا وسمًا أو اسمًا للفعالية أو حسابها الرسمي.', { code: 'missing_input' });
  let q = '(' + terms.join(' OR ') + ') -is:retweet';
  while (q.length > 512 && terms.length > 1) { terms.pop(); q = '(' + terms.join(' OR ') + ') -is:retweet'; }
  return { q, accounts };
}

async function collect(ctx) {
  const { q, accounts } = buildQuery(ctx.event);
  const acc = new Set(accounts.map(a => a.toLowerCase()));
  const sevenDaysAgo = new Date(Date.now() - 6.9 * 864e5);
  let start = sevenDaysAgo;
  if (ctx.event.from) { const f = new Date(ctx.event.from + 'T00:00:00Z'); if (f > start) start = f; }
  const rows = [];
  let next = null, pages = 0, read = 0;
  do {
    const p = new URLSearchParams({
      query: q, max_results: '100',
      'tweet.fields': 'created_at,lang,author_id,public_metrics,in_reply_to_user_id',
      expansions: 'author_id', 'user.fields': 'username,name',
      start_time: start.toISOString().replace(/\.\d{3}Z$/, 'Z')
    });
    if (next) p.set('next_token', next);
    const j = await requestJson('X', BASE() + '/2/tweets/search/recent?' + p.toString(), { headers: { Authorization: 'Bearer ' + token() } });
    const users = {};
    for (const u of (j.includes && j.includes.users) || []) users[u.id] = u;
    for (const t of j.data || []) {
      const u = users[t.author_id] || {};
      read++;
      rows.push({
        extId: t.id,
        text: t.text,
        platform: 'x',
        stars: null,
        date: t.created_at ? t.created_at.slice(0, 10) : null,
        url: u.username ? `https://x.com/${u.username}/status/${t.id}` : `https://x.com/i/web/status/${t.id}`,
        author: u.username ? '@' + u.username : null,
        kind: 'comment',
        official: !!(u.username && acc.has(u.username.toLowerCase())),
        likes: t.public_metrics && t.public_metrics.like_count || 0
      });
    }
    next = j.meta && j.meta.next_token;
    pages++;
  } while (next && pages < maxPages());
  return { rows, meta: { query: q, postsRead: read, pagesUsed: pages, note: 'البحث في X يغطي آخر ٧ أيام فقط.' } };
}

/* اختبار رخيص: جلب حساب واحد بالاسم. */
async function test() {
  const j = await requestJson('X', BASE() + '/2/users/by/username/XDevelopers', { headers: { Authorization: 'Bearer ' + token() } });
  return { ok: !!(j.data && j.data.id), message: 'رمز X يعمل.' };
}

module.exports = {
  id: 'x_recent', label: 'X (الواجهة الرسمية)', platform: 'x',
  configured: () => !!token(), collect, test, buildQuery
};
