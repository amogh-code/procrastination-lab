// The live parts of How it's made: a street painted layer by layer, and the lens test at work
import { scene } from './scene.js?v=7';
import { LensFinder, rng } from './model.js?v=7';
import { RED, BLUE } from './street.js?v=7';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- layer by layer ----------
const buttons = [...document.querySelectorAll('#steps button')], CROWD = Array.from({ length: 60 }, (_, i) => { const u = rng(i + 3); return [(u() - .5) * 13, 2 + u() * 24, [RED, BLUE, [.86, .62, .16], [.22, .48, .34], [.45, .22, .5]][i % 5], u() * 6]; });
let upto = calm ? 5 : 1, shown = '', auto = !calm, clock = 0;
const mark = () => buttons.forEach((b, i) => { b.classList.toggle('on', i < upto); b.setAttribute('aria-pressed', i < upto); }); mark();
const live = scene($('#paint'), (R, S, dt, W, H) => {
  if (auto && (clock += dt) > 1.1) { clock = 0; if (upto < 5) { upto++; mark(); } else auto = false; }
  const tall = W / H < 1.1;
  if (upto > 1) S.floor(); if (upto > 2) { S.houses(9.5); S.trees(9.5); } if (upto > 3) { S.tower(30, 14); S.stall(4, 11, 3); S.stall(-4.5, 17, 3); for (const [x, z, c, r] of CROWD) S.person(x, 0, z, 1.7, c, r); }
  const s = Math.round(R.count().triangles).toLocaleString('en'); if (s !== shown) $('#tri').textContent = shown = s;
  return { eye: 5.5, z: 0, k: .055, wide: tall ? 13 : 24, horizon: tall ? .15 : 0, shadows: upto > 4 };
});
buttons.forEach((b, i) => b.onclick = () => { auto = false; upto = i + 1 === upto && i ? i : i + 1; mark(); live?.wake(); });

// ---------- the lens test, looking for a hidden person ----------
const svg = $('#find'), X = pct => 40 + pct * 9.2, tall = k => 100 / (1 + 30 * k), rowY = i => 74 + i * 27; let seed = 7, timer = 0;
function hunt() {
  clearTimeout(timer); const u = rng(seed++ * 97), k = Math.exp(Math.log(.03) + (u() - .5) * 3.2), f = new LensFinder(), rows = []; $('#found').textContent = '';
  for (let i = 0; i < 10; i++) { const q = f.next(), p = 1 / (1 + Math.exp(-5 * Math.log(q.soon * (1 + k * q.wait)))); f.answer(q, u() < p); const r = f.result(); rows.push([tall(r.hi), tall(r.lo), tall(r.k)]); }
  const base = [0, 25, 50, 75, 100].map(v => `<path d="M${X(v)} 52V340" stroke="#d8d2ca"/><text x="${X(v)}" y="366" text-anchor="middle">${v}%</text>`).join('') + '<text x="500" y="392" text-anchor="middle">How tall next month looks to them</text>'; let n = 0;
  const draw = done => { svg.innerHTML = base + rows.slice(0, n).map(([a, b, m], i) => `<rect x="${X(a)}" y="${rowY(i) - 8}" width="${Math.max(4, X(b) - X(a))}" height="16" rx="4" fill="#2c5597" opacity="${.35 + i * .065}"/><circle cx="${X(m)}" cy="${rowY(i)}" r="6" fill="#fff" stroke="#1b2136" stroke-width="2"/>`).join('') + (done ? `<path d="M${X(tall(k))} 44V340" stroke="#a8243a" stroke-width="4"/><text x="${Math.min(880, Math.max(110, X(tall(k))))}" y="34" text-anchor="middle" class="t">Hidden: ${Math.round(tall(k))}%</text>` : ''); };
  const next = () => { n++; const done = n > 10; draw(done); if (!done) timer = setTimeout(next, 260); else { const [a, b, m] = rows[9], t = tall(k); $('#found').textContent = `The test said ${Math.round(m)}%. ` + (t >= a && t <= b ? 'The truth is inside its range.' : 'The truth fell outside its range. That happens about 1 time in 7.'); } };
  if (calm) { n = 10; next(); } else { draw(false); timer = setTimeout(next, 300); }
}
$('#hide').onclick = hunt; let begun = false; new IntersectionObserver(([e]) => { if (e.isIntersecting && !begun) { begun = true; hunt(); } }, { threshold: .4 }).observe(svg);
