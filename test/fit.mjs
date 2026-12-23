// Fits the crowd to real hand-in days, then checks it on courses it never saw.
import { readFileSync, writeFileSync } from 'node:fs';
import { handinCurve, crowd } from '../js/model.js';
const data = JSON.parse(readFileSync(new URL('../data/handins.json', import.meta.url)));
const mods = Object.keys(data.by_module), add = ms => ms.reduce((s, m) => s.map((x, i) => x + data.by_module[m][i]), Array(43).fill(0));
const toP = v => ({ k: v[0], kSpread: Math.abs(v[1]) + .05, pull: v[2], pullSpread: Math.abs(v[3]) + .02, noise: Math.abs(v[4]) + .05, late: v[5], extra: 1 / (1 + Math.exp(-v[6])) });
const nll = (n, f) => -n.reduce((s, c, i) => s + c * Math.log(f[i] + 1e-9), 0);
function nm(fn, x0) { // Nelder-Mead
  const N = x0.length; let S = [x0, ...x0.map((_, i) => x0.map((v, j) => v + (i === j ? .6 : 0)))].map(x => ({ x, f: fn(x) }));
  for (let it = 0; it < 420; it++) { S.sort((a, b) => a.f - b.f); const w = S[N], c = x0.map((_, j) => S.slice(0, N).reduce((s, q) => s + q.x[j], 0) / N), at = r => { const x = c.map((v, j) => v + r * (w.x[j] - v)); return { x, f: fn(x) }; };
    let r = at(-1); if (r.f < S[0].f) { const e = at(-2); S[N] = e.f < r.f ? e : r; } else if (r.f < S[N - 1].f) S[N] = r; else { r = at(.5); if (r.f < w.f) S[N] = r; else S = S.map(q => { const x = q.x.map((v, j) => (v + S[0].x[j]) / 2); return { x, f: fn(x) }; }); } }
  return S.sort((a, b) => a.f - b.f)[0];
}
const fit = (n, d) => [[-3, .8, -.5, .5, 1, -.5, -2.5], [-1, 1, .3, .3, 1.5, 0, -2.5]].map(s => nm(v => nll(n, handinCurve(toP(v), d)), s)).sort((a, b) => a.f - b.f)[0];
const tv = (n, f) => { const T = n.reduce((a, b) => a + b); return .5 * n.reduce((s, c, i) => s + Math.abs(c / T - f[i]), 0); };
const A = mods.filter((_, i) => i % 2 === 0), B = mods.filter((_, i) => i % 2), a = add(A), b = add(B), all = add(mods), T = x => x.reduce((q, w) => q + w);
const share = (n, i, j) => n.slice(i, j + 1).reduce((x, y) => x + y) / T(n);
const report = { trained_on: A, tested_on: B, n_train: T(a), n_test: T(b) };
for (const d of ['hyperbolic', 'exponential']) { const f = handinCurve(toP(fit(a, d).x), d); report[d] = { test_loglik: Math.round(-nll(b, f)), test_mismatch: +tv(b, f).toFixed(3) }; }
report.floor_mismatch_between_halves = +tv(b, a.map(x => x / T(a))).toFixed(3);
report.even_spread_mismatch = +tv(b, Array(43).fill(1 / 43)).toFixed(3);
const p = toP(fit(all, 'hyperbolic').x), f = handinCurve(p);
report.last_two_days = { real: +share(all, 27, 28).toFixed(3), model: +(f[27] + f[28]).toFixed(3) }; report.late = { real: +share(all, 29, 42).toFixed(3), model: +f.slice(29).reduce((x, y) => x + y).toFixed(3) };
report.params = p; report.median_k = Math.exp(p.k);
console.log(JSON.stringify(report, null, 1)); console.log(all.map((c, i) => `${i - 28}: ${(c / T(all) * 100).toFixed(1)} ${(f[i] * 100).toFixed(1)}`).join(' | '));
for (const g of [[28], [14, 28], [7, 14, 21, 28]]) { const c = crowd({ gates: g, p, people: 20000 }), h = Array(43).fill(0); let l = 0, none = 0; for (const q of c) { if (q.day === null) none++; else h[q.day]++; if (q.late) l++; } console.log(g, 'busiest', Math.max(...h) / 200, 'late', l / 200, 'never', none / 200); }
writeFileSync(new URL('../data/fit.json', import.meta.url), JSON.stringify(report, null, 1));
