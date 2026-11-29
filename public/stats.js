/* ================= التحليل الإحصائي للعلاقات (χ²) =================
   حسابات برمجية بحتة، ما يدخل فيها أي نموذج لغوي. تطابق scipy.stats.chi2_contingency
   (تصحيح Yates لجداول 2×2 مثل scipy) وscipy.stats.fisher_exact، ومختبرة ضدها في test/stats.js.
   البديل لما الشروط ما تتحقق: Fisher الدقيق لجداول 2×2، واختبار التبديل (Monte Carlo) للأكبر. */
var STATS = (function () {
  'use strict';
  /* ---------- دوال رياضية ---------- */
  var LG = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  function lnGamma(x) {
    var y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t);
    var s = 1.000000000190015; for (var j = 0; j < 6; j++) s += LG[j] / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  /* Q(a,x) = 1 - P(a,x): سلسلة لـ x < a+1 وكسر مستمر لغيره */
  function gammaQ(a, x) {
    if (x <= 0) return 1;
    var gln = lnGamma(a), i;
    if (x < a + 1) {
      var ap = a, sum = 1 / a, del = sum;
      for (i = 0; i < 1000; i++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; }
      return Math.max(0, 1 - sum * Math.exp(-x + a * Math.log(x) - gln));
    }
    var b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d;
    for (i = 1; i < 1000; i++) {
      var an = -i * (i - a); b += 2;
      d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d; var del2 = d * c; h *= del2; if (Math.abs(del2 - 1) < 1e-15) break;
    }
    return Math.min(1, Math.exp(-x + a * Math.log(x) - gln) * h);
  }
  var chi2sf = function (x, df) { return gammaQ(df / 2, x / 2); };
  var lnFact = function (n) { return lnGamma(n + 1); };

  /* ---------- اختبار χ² للاستقلال (مثل scipy: تصحيح Yates لما df = 1) ---------- */
  function chi2(table) {
    var R = table.length, C = table[0].length, rs = [], cs = [], n = 0, i, j;
    for (i = 0; i < R; i++) { rs[i] = 0; for (j = 0; j < C; j++) rs[i] += table[i][j]; n += rs[i]; }
    for (j = 0; j < C; j++) { cs[j] = 0; for (i = 0; i < R; i++) cs[j] += table[i][j]; }
    var E = [], stat = 0, df = (R - 1) * (C - 1), yates = df === 1, plain = 0;
    for (i = 0; i < R; i++) { E[i] = []; for (j = 0; j < C; j++) {
      var e = rs[i] * cs[j] / n; E[i][j] = e;
      var d = table[i][j] - e; plain += d * d / e;
      if (yates) { var ad = Math.abs(d), corr = Math.min(0.5, ad); d = Math.sign(d) * (ad - corr); }
      stat += d * d / e;
    } }
    var k = Math.min(R, C);
    /* البواقي المعدّلة: |r| > 1.96 يعني الخانة تختلف عن المتوقع بوضوح */
    var res = table.map(function (row, a) { return row.map(function (o, b) { var e = E[a][b]; return (o - e) / Math.sqrt(e * (1 - rs[a] / n) * (1 - cs[b] / n)); }); });
    return { stat: stat, df: df, p: chi2sf(stat, df), expected: E, n: n, rows: rs, cols: cs, yates: yates,
      V: k > 1 ? Math.sqrt(plain / (n * (k - 1))) : 0, residuals: res };
  }

  /* ---------- Fisher الدقيق لجدول 2×2 (ثنائي الطرف مثل scipy) ---------- */
  function fisher(t) {
    var a = t[0][0], b = t[0][1], c = t[1][0], d = t[1][1], r1 = a + b, c1 = a + c, n = a + b + c + d;
    var lo = Math.max(0, c1 - (n - r1)), hi = Math.min(r1, c1);
    var base = lnFact(r1) + lnFact(n - r1) + lnFact(c1) + lnFact(n - c1) - lnFact(n);
    var pr = function (x) { return Math.exp(base - lnFact(x) - lnFact(r1 - x) - lnFact(c1 - x) - lnFact(n - r1 - c1 + x)); };
    var p0 = pr(a), p = 0;
    for (var x = lo; x <= hi; x++) { var q = pr(x); if (q <= p0 * (1 + 1e-7)) p += q; }
    return Math.min(1, p);
  }

  /* ---------- اختبار التبديل بإعادة التوزيع العشوائي مع تثبيت المجاميع ---------- */
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function monteCarlo(table, iters, seed) {
    var R = table.length, C = table[0].length, rl = [], cl = [], i, j, k;
    for (i = 0; i < R; i++) for (j = 0; j < C; j++) for (k = 0; k < table[i][j]; k++) { rl.push(i); cl.push(j); }
    var base = chi2(table), E = base.expected, obsStat = 0;
    for (i = 0; i < R; i++) for (j = 0; j < C; j++) obsStat += Math.pow(table[i][j] - E[i][j], 2) / E[i][j];
    var rnd = rng(seed || 20261129), n = rl.length, ge = 0, cnt = [];
    for (var it = 0; it < iters; it++) {
      for (k = n - 1; k > 0; k--) { var m = Math.floor(rnd() * (k + 1)), tmp = cl[k]; cl[k] = cl[m]; cl[m] = tmp; }
      for (i = 0; i < R; i++) { cnt[i] = cnt[i] || []; for (j = 0; j < C; j++) cnt[i][j] = 0; }
      for (k = 0; k < n; k++) cnt[rl[k]][cl[k]]++;
      var s = 0; for (i = 0; i < R; i++) for (j = 0; j < C; j++) s += Math.pow(cnt[i][j] - E[i][j], 2) / E[i][j];
      if (s >= obsStat - 1e-9) ge++;
    }
    return { p: (ge + 1) / (iters + 1), iters: iters, statPlain: obsStat };
  }

  /* ---------- تصحيح Holm للاختبارات المتعددة ---------- */
  function holm(ps) {
    var m = ps.length, idx = ps.map(function (p, i) { return i; }).sort(function (a, b) { return ps[a] - ps[b]; }), out = [], run = 0;
    idx.forEach(function (i, r) { run = Math.max(run, Math.min(1, (m - r) * ps[i])); out[i] = run; });
    return out;
  }

  /* ---------- بناء الجداول من آراء التحليل ---------- */
  var SENT = [['neg', 'سلبي'], ['neu', 'محايد'], ['pos', 'إيجابي']];
  var SAT = [['low', 'منخفض (١–٢ نجوم)'], ['mid', 'متوسط (٣ نجوم)'], ['high', 'مرتفع (٤–٥ نجوم)']];
  function crosstab(obs, rowKeys, minCol) {
    /* نجمع الفئات القليلة (أقل من minCol رأي) في «أخرى»، وإذا «أخرى» نفسها قليلة نشيلها */
    var tot = {}; obs.forEach(function (o) { tot[o.c] = (tot[o.c] || 0) + 1; });
    var keep = Object.keys(tot).filter(function (c) { return tot[c] >= minCol; }).sort(function (a, b) { return tot[b] - tot[a]; });
    var other = Object.keys(tot).filter(function (c) { return keep.indexOf(c) < 0; }), otherN = other.reduce(function (s, c) { return s + tot[c]; }, 0);
    var cols = keep.slice(), merged = [], dropped = 0;
    if (other.length) { if (otherN >= minCol) { cols.push('__other'); merged = other; } else dropped = otherN; }
    var colIx = {}; cols.forEach(function (c, i) { colIx[c] = i; }); other.forEach(function (c) { if (merged.length) colIx[c] = cols.length - 1; });
    var rowsUsed = rowKeys.filter(function (rk) { return obs.some(function (o) { return o.r === rk[0] && colIx[o.c] != null; }); });
    var rIx = {}; rowsUsed.forEach(function (rk, i) { rIx[rk[0]] = i; });
    var table = rowsUsed.map(function () { return cols.map(function () { return 0; }); });
    obs.forEach(function (o) { if (rIx[o.r] != null && colIx[o.c] != null) table[rIx[o.r]][colIx[o.c]]++; });
    return { table: table, rowKeys: rowsUsed, cols: cols, merged: merged, dropped: dropped };
  }

  function run(items, opt) {
    opt = opt || {};
    var label = opt.label || {}, minN = opt.minN || 20, alpha = 0.05;
    var base = items.filter(function (i) { return i.sent && i.intent !== 'official' && i.intent !== 'planning'; });
    var one = function (arr) { return arr && arr.length === 1; };
    var defs = [
      { id: 'source', name: 'مشاعر الزائر × مصدر الرأي', rowName: 'المشاعر', colName: 'المصدر', rows: SENT,
        obs: base.map(function (i) { return { r: i.sent, c: i.platform }; }), note: 'كل رأي يُحسب مرة وحدة.' },
      { id: 'period', name: 'مشاعر الزائر × فترة الزيارة', rowName: 'المشاعر', colName: 'الفترة', rows: SENT,
        obs: base.filter(function (i) { return i.period; }).map(function (i) { return { r: i.sent, c: i.period }; }), note: 'الآراء اللي لها فترة معروفة.' },
      { id: 'aspect', name: 'مشاعر الزائر × موضوع الرأي', rowName: 'المشاعر', colName: 'الموضوع', rows: SENT,
        obs: base.filter(function (i) { return one(i.aspects); }).map(function (i) { return { r: i.sent, c: i.aspects[0].a }; }), note: 'الآراء اللي تتكلم عن موضوع واحد بس، عشان ما ينحسب الرأي مرتين.' },
      { id: 'area', name: 'مشاعر الزائر × منطقة الفعالية', rowName: 'المشاعر', colName: 'المنطقة', rows: SENT,
        obs: base.filter(function (i) { return one(i.areas); }).map(function (i) { return { r: i.sent, c: i.areas[0] }; }), note: 'الآراء اللي تذكر منطقة وحدة بس.' },
      { id: 'stars', name: 'مستوى الرضا (النجوم) × موضوع الرأي', rowName: 'الرضا', colName: 'الموضوع', rows: SAT,
        obs: items.filter(function (i) { return i.platform === 'gmaps' && i.stars != null && !i.mistap && one(i.aspects) && i.intent !== 'official'; }).map(function (i) { return { r: i.stars <= 2 ? 'low' : i.stars === 3 ? 'mid' : 'high', c: i.aspects[0].a }; }), note: 'تقييمات قوقل ماب اللي فيها نجوم وموضوع واحد.' }
    ];
    var out = [];
    defs.forEach(function (d) {
      var ct = crosstab(d.obs, d.rows, 5), t = ct.table, n = t.reduce(function (s, r) { return s + r.reduce(function (a, b) { return a + b; }, 0); }, 0);
      var res = { id: d.id, name: d.name, rowName: d.rowName, colName: d.colName, note: d.note, n: n, ok: false };
      if (n < minN || ct.rowKeys.length < 2 || ct.cols.length < 2) {
        res.why = n < minN ? 'العينة صغيرة (' + n + ' رأي)، ونحتاج ' + minN + ' على الأقل.' : ct.cols.length < 2 ? 'ما فيه إلا فئة وحدة فيها ٥ آراء أو أكثر، فما فيه شي نقارنه.' : 'كل الآراء في هالمجموعة لها نفس ' + d.rowName + '، فما فيه شي نقارنه.';
        out.push(res); return;
      }
      var c = chi2(t), lowE = 0, cells = 0, minE = Infinity;
      c.expected.forEach(function (r) { r.forEach(function (e) { cells++; if (e < 5) lowE++; if (e < minE) minE = e; }); });
      var assumptionsOk = lowE / cells <= 0.2 && minE >= 1, method, p;
      if (assumptionsOk) { method = 'chi2'; p = c.p; }
      else if (t.length === 2 && t[0].length === 2) { method = 'fisher'; p = fisher(t); }
      else { method = 'montecarlo'; var mc = monteCarlo(t, opt.iters || 4000, opt.seed); p = mc.p; res.iters = mc.iters; }
      Object.assign(res, { ok: true, table: t, expected: c.expected, residuals: c.residuals, rowsTot: c.rows, colsTot: c.cols, chi2: c.stat, df: c.df, p: p, pChi2: c.p, V: c.V, yates: c.yates,
        method: method, lowE: lowE, cells: cells, minE: minE, merged: ct.merged.map(function (x) { return label[x] || x; }), dropped: ct.dropped,
        rowKeys: ct.rowKeys.map(function (r) { return r[0]; }), rowLabels: ct.rowKeys.map(function (r) { return r[1]; }),
        colKeys: ct.cols, colLabels: ct.cols.map(function (x) { return x === '__other' ? 'أخرى' : (label[x] || x); }), alpha: alpha });
      out.push(res);
    });
    var done = out.filter(function (r) { return r.ok; }), adj = holm(done.map(function (r) { return r.p; }));
    done.forEach(function (r, i) { r.pAdj = adj[i]; r.sig = r.pAdj < alpha; r.strength = r.V < 0.1 ? 'ضعيفة جدًا' : r.V < 0.2 ? 'ضعيفة' : r.V < 0.3 ? 'متوسطة' : 'قوية'; r.findings = findings(r); });
    return { tests: out, done: done.length, sig: done.filter(function (r) { return r.sig; }).length, alpha: alpha, correction: 'Holm' };
  }

  /* أهم الخانات: اللي تبعد عن المتوقع (البواقي المعدّلة أكبر من 1.96) */
  function findings(r) {
    var f = [];
    r.residuals.forEach(function (row, i) { row.forEach(function (z, j) {
      if (Math.abs(z) < 1.96) return;
      var o = r.table[i][j], colN = r.colsTot[j], restO = r.rowsTot[i] - o, restN = r.n - colN;
      f.push({ row: r.rowKeys[i], rowLabel: r.rowLabels[i], col: r.colKeys[j], colLabel: r.colLabels[j], z: z, obs: o, exp: r.expected[i][j], share: o / colN, restShare: restN ? restO / restN : 0, colN: colN });
    }); });
    return f.sort(function (a, b) { return Math.abs(b.z) - Math.abs(a.z); });
  }

  return { run: run, chi2: chi2, fisher: fisher, monteCarlo: monteCarlo, holm: holm, chi2sf: chi2sf, crosstab: crosstab };
})();
if (typeof module !== 'undefined') module.exports = STATS;
