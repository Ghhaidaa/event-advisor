'use strict';
/* يتأكد أن حسابات χ² وFisher في public/stats.js تطابق scipy.stats (القيم المرجعية من scipy 1.18:
   chi2_contingency وfisher_exact وcontingency.association). */
const assert = require('assert');
const S = require('../public/stats.js');
const REF = {"T": [[[12, 5], [3, 9]], [[30, 10, 5], [20, 25, 10], [15, 15, 30]], [[2, 8, 40, 5], [10, 3, 12, 6]], [[100, 3], [60, 1]], [[7, 1], [2, 6]], [[0, 5, 9], [4, 4, 4]]], "R": [{"chi2": 4.171457749766574, "p": 0.04111041419430694, "df": 1, "E": [[8.793103448275861, 8.206896551724139], [6.206896551724138, 5.793103448275862]], "V": 0.4493225526306476, "fisher": 0.02532768703367614}, {"chi2": 33.61167227833895, "p": 8.951183769913321e-07, "df": 4, "E": [[18.28125, 14.0625, 12.65625], [22.34375, 17.1875, 15.46875], [24.375, 18.75, 16.875]], "V": 0.3240933135222157}, {"chi2": 17.433975213447354, "p": 0.0005753766562385433, "df": 3, "E": [[7.674418604651163, 7.034883720930233, 33.25581395348837, 7.034883720930233], [4.325581395348837, 3.9651162790697674, 18.74418604651163, 3.9651162790697674]], "V": 0.4502450910524508}, {"chi2": 0.0, "p": 1.0, "df": 1, "E": [[100.48780487804878, 2.5121951219512195], [59.51219512195122, 1.4878048780487805]], "V": 0.03989481634448608, "fisher": 1.0}, {"chi2": 4.063492063492063, "p": 0.043819792802674805, "df": 1, "E": [[4.5, 3.5], [4.5, 3.5]], "V": 0.629940788348712, "fisher": 0.040559440559440565}, {"chi2": 5.9153439153439145, "p": 0.05193969433792489, "df": 2, "E": [[2.1538461538461537, 4.846153846153846, 7.0], [1.8461538461538463, 4.153846153846154, 6.0]], "V": 0.47698346670846725}]};
const close = (a, b, k) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), k + ': ' + a + ' ≠ ' + b);
REF.T.forEach((t, i) => {
  const c = S.chi2(t), r = REF.R[i];
  close(c.stat, r.chi2, 'chi2'); close(c.p, r.p, 'p'); assert.strictEqual(c.df, r.df); close(c.V, r.V, 'V');
  c.expected.forEach((row, a) => row.forEach((e, b) => close(e, r.E[a][b], 'E')));
  if (r.fisher != null) close(S.fisher(t), r.fisher, 'fisher');
});
assert.deepStrictEqual(S.holm([0.01, 0.04, 0.03, 0.2]).map(x => +x.toFixed(10)), [0.04, 0.09, 0.09, 0.2]);
const mc = S.monteCarlo([[0, 5, 9], [4, 4, 4]], 20000, 7); assert.ok(Math.abs(mc.p - REF.R[5].p) < 0.01, 'monte carlo ≈ chi2 p');
/* بناء الجداول من آراء: فئات قليلة تنضم لـ«أخرى»، والعينة الصغيرة ترجع سبب بدل نتيجة */
const items = [];
for (let k = 0; k < 60; k++) items.push({ sent: k % 3 === 0 ? 'neg' : 'pos', platform: k < 40 ? 'gmaps' : 'x', period: k % 2 ? '1' : '2', aspects: k % 5 ? [{ a: 'wait' }] : [{ a: 'price' }], areas: [], stars: null, intent: 'visited' });
items.push({ sent: 'neg', platform: 'tiktok', aspects: [], areas: [], intent: 'visited' });
const R = S.run(items, { label: { gmaps: 'قوقل ماب', x: 'X', wait: 'الانتظار', price: 'الأسعار' } });
const src = R.tests.find(t => t.id === 'source');
assert.ok(src.ok && src.n === 60 && src.dropped === 1, 'تيك توك (رأي واحد) ينشال لأنه أقل من ٥');
assert.ok(R.tests.find(t => t.id === 'area').why, 'ما فيه مناطق: يرجع سبب');
assert.ok(R.tests.filter(t => t.ok).every(t => t.pAdj >= t.p), 'تصحيح Holm');
console.log('✓ الإحصاء: χ² وFisher وCramér’s V تطابق scipy، وHolm، وبناء الجداول');
