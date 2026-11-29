'use strict';
/* ذاكرة مشتركة بين كل الزوار: إذا أحد جمع آراء فعالية، اللي بعده ياخذ نفس النتيجة بدون ما نصرف من رصيد المصادر.
   CACHE_TTL_HOURS (افتراضي ١٢ ساعة). في الذاكرة فقط، وتنمسح إذا أُعيد تشغيل الخادم. */
const store = new Map();
const MAX = 400;
const ttl = () => Math.max(0, Number(process.env.CACHE_TTL_HOURS || 12)) * 3600e3;
const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v);
function key(...parts) { return parts.map(stable).join('|'); }
function get(k) {
  const e = store.get(k);
  if (!e) return null;
  if (Date.now() - e.at > ttl()) { store.delete(k); return null; }
  return e;
}
function set(k, value) {
  if (!ttl()) return;
  store.delete(k); store.set(k, { at: Date.now(), value });
  while (store.size > MAX) store.delete(store.keys().next().value);
}
function clear() { store.clear(); }
module.exports = { key, get, set, clear, size: () => store.size };
