import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS } from '../js/levels.js';
import { walk, looks, LensFinder, rng, crowd, handinCurve } from '../js/model.js';

// The camera claim: a pinhole camera 1/k behind you, scaled so things at your feet are life size.
for (const k of [.01, .24, 2]) for (const D of [0, 3, 40]) { const back = 1 / k, focal = back; assert.ok(Math.abs(focal * 7 / (D + back) - looks(7, D, k)) < 1e-12); }

// Levels
const options = (L) => { // every way to place the tools
  let sets = [[]];
  for (const [kind, n] of Object.entries(L.tools)) for (let i = 0; i < n; i++) {
    const one = [null]; if (kind === 'push') L.stalls.forEach((_, s) => one.push({ kind, stall: s, off: 4 })); else for (let at = 1; at < L.length; at++) one.push({ kind, at });
    sets = sets.flatMap(s => one.map(o => o ? [...s, o] : s));
  }
  return sets;
};
for (const [i, L] of LEVELS.entries()) {
  const all = options(L), won = all.filter(t => walk(L, t).made), used = Object.values(L.tools).reduce((a, b) => a + b);
  console.log(i + 1, L.who, `${won.length}/${all.length} placements work`, 'fewest tools', Math.min(...won.map(t => t.length)), 'of', used, 'e.g.', JSON.stringify(won.sort((a, b) => a.length - b.length)[0]));
  assert.ok(!walk(L).made, 'should fail with no tools'); assert.ok(won.length, 'should be solvable'); assert.ok(won.length / all.length <= .5, 'too easy'); assert.equal(Math.min(...won.map(t => t.length)), used, 'every tool should be needed');
}

// The lens test finds the right lens for made-up people whose impatience we know
const u = rng(3); let err = 0, inside = 0; const N = 300, xs = [], ys = [];
for (let i = 0; i < N; i++) {
  const lk = Math.log(.01) + u.normal() * 1.3, k = Math.exp(lk), f = new LensFinder();
  for (let q = 0; q < 10; q++) { const a = f.next(), p = 1 / (1 + Math.exp(-5 * Math.log(a.soon * (1 + k * a.wait)))); f.answer(a, u() < p); }
  const r = f.result(); xs.push(lk); ys.push(Math.log(r.k)); err += Math.abs(Math.log(r.k) - lk); if (k >= r.lo * .99 && k <= r.hi * 1.01) inside++;
}
const mean = a => a.reduce((x, y) => x + y) / a.length, mx = mean(xs), my = mean(ys), cor = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / Math.sqrt(xs.reduce((s, x) => s + (x - mx) ** 2, 0) * ys.reduce((s, y) => s + (y - my) ** 2, 0));
console.log('lens test, 10 questions: correlation', cor.toFixed(2), 'typical miss ×' + Math.exp(err / N).toFixed(2), '80% range held', (inside / N * 100).toFixed(0) + '%');
assert.ok(cor > .85); assert.ok(inside / N > .7);

// The crowd's dice agree with the exact sum, and match the real curve
const fit = JSON.parse(readFileSync(new URL('../data/fit.json', import.meta.url))), exact = handinCurve(fit.params), h = Array(43).fill(0), c = crowd({ people: 40000, p: fit.params }).filter(q => q.day !== null);
c.forEach(q => h[q.day]++); assert.ok(.5 * exact.reduce((s, x, i) => s + Math.abs(x - h[i] / c.length), 0) < .03);
assert.ok(fit.hyperbolic.test_mismatch < .16);
console.log('all good');
