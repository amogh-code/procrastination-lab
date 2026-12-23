// The whole model. No drawing in here, so it can be tested on its own.

// ---- one idea: later looks smaller ----
// A thing worth H that is D days away feels like H / (1 + kD). That is also exactly how tall
// it looks to a camera standing 1/k days behind you, so k is a lens.
export const looks = (height, days, k) => height / (1 + k * Math.max(0, days));

// ---- repeatable randomness ----
export function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  u.normal = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  return u;
}
export function phi(x) { // normal curve, area to the left
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const p = 0.3989422804 * Math.exp(-x * x / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - p : p;
}

// ---- finding your lens ----
// Keeps a belief over 61 levels of impatience and 5 levels of wobble, and always asks the
// question whose answer it is least able to predict but would learn most from.
const KS = Array.from({ length: 61 }, (_, i) => Math.exp(-8 + i * 7.5 / 60)), WOBBLE = [1.2, 2.5, 5, 10, 20];
const SOON = [0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.68, 0.76, 0.84, 0.9, 0.95, 0.98], WAITS = [3, 7, 14, 30, 60, 120, 180];
const chance = (soon, wait, k, w) => 0.02 + 0.96 / (1 + Math.exp(-w * Math.log(soon * (1 + k * wait)))); // of taking the sooner one
const ent = p => -(p * Math.log(p) + (1 - p) * Math.log(1 - p));
export class LensFinder {
  constructor() {
    this.b = []; for (const k of KS) for (const w of WOBBLE) this.b.push({ k, w, p: Math.exp(-0.5 * ((Math.log(k) + 4.4) / 1.9) ** 2) });
    this.asked = []; this.norm();
  }
  norm() { const s = this.b.reduce((a, c) => a + c.p, 0); for (const c of this.b) c.p /= s; }
  next() {
    let best = null;
    for (const wait of WAITS) for (const soon of SOON) {
      const seen = this.asked.filter(q => q.wait === wait).length + 3 * this.asked.filter(q => q.wait === wait && q.soon === soon).length;
      let m = 0, h = 0;
      for (const c of this.b) { const q = chance(soon, wait, c.k, c.w); m += c.p * q; h += c.p * ent(q); }
      const gain = (ent(m) - h) * (1 - 0.12 * Math.min(6, seen));
      if (!best || gain > best.gain) best = { soon, wait, gain };
    }
    return best;
  }
  answer(q, tookSooner) {
    this.asked.push({ ...q, tookSooner });
    for (const c of this.b) { const p = chance(q.soon, q.wait, c.k, c.w); c.p *= tookSooner ? p : 1 - p; }
    this.norm();
  }
  result() {
    const by = KS.map(k => ({ k, p: 0 })); for (const c of this.b) by.find(x => x.k === c.k).p += c.p;
    const at = q => { let s = 0; for (const x of by) { s += x.p; if (s >= q) return x.k; } return by.at(-1).k; };
    return { k: Math.exp(by.reduce((s, x) => s + x.p * Math.log(x.k), 0)), lo: at(0.1), hi: at(0.9) };
  }
}

// ---- one walker on the piazza ----
// world: { k, length, days, tower, stalls:[{at,h,off,cost}], steps:[{at,h,cost}] }
// tools: [{ kind:'little', at } | { kind:'lock', at } | { kind:'ramp', at } | { kind:'glass', at } | { kind:'push', stall, off }]
export const LITTLE = 5, GLASS_REACH = 6;
export function walk(world, tools = []) {
  const stalls = world.stalls.map((s, i) => { const p = tools.find(t => t.kind === 'push' && t.stall === i); return { ...s, off: p ? p.off : s.off ?? 1, i, shut: false }; });
  const littles = tools.filter(t => t.kind === 'little').map(t => t.at), locks = tools.filter(t => t.kind === 'lock').map(t => t.at);
  const ramps = tools.filter(t => t.kind === 'ramp').map(t => t.at), glasses = tools.filter(t => t.kind === 'glass').map(t => t.at);
  const log = []; let day = 0;
  for (let x = 0; x <= world.length; x++) {
    const k = glasses.some(g => x >= g && x < g + GLASS_REACH) ? world.k / 4 : world.k;
    let best = { size: looks(world.tower, world.length - x, k), at: world.length };
    for (const p of littles) if (p > x) { const s = looks(LITTLE, p - x, k); if (s > best.size) best = { size: s, at: p }; }
    const ev = { x, day, k, pull: best };
    if (locks.includes(x)) {
      const s = stalls.find(q => q.at > x && !q.shut);
      if (s) { const size = looks(s.h, Math.hypot(s.at - x, s.off), k); const agreed = best.size > size; if (agreed) s.shut = true; ev.lock = { stall: s.i, size, agreed }; }
    }
    const step = (world.steps || []).find(q => q.at === x);
    if (step) { const h = ramps.includes(x) ? step.h / 4 : step.h; const stuck = h >= best.size; ev.step = { size: h, stuck, cost: step.cost }; if (stuck) day += step.cost; }
    const s = stalls.find(q => q.at === x);
    if (s && !s.shut) { const size = looks(s.h, s.off, k); const caught = size >= best.size; ev.stall = { stall: s.i, size, caught, cost: s.cost }; if (caught) day += s.cost; }
    log.push(ev);
    if (x < world.length) day++;
  }
  return { log, day, made: day <= world.days };
}

// ---- a thousand people and a deadline ----
// Each day a person starts if the reward, seen from that day, beats that day's temptation.
// spread: how people differ. All six numbers are fitted to real hand-in days (see test/fit.mjs).
export const HORIZON = 28, AFTER = 14;
export function startChance(D, k, pull, p) { return phi((pull - Math.log(1 + k * Math.max(0, D)) + (D < 0 ? p.late : 0)) / p.noise); }
export function crowd({ people = 1000, gates = [HORIZON], p, seed = 7 }) {
  const u = rng(seed), out = [], g = [...gates].sort((a, b) => a - b);
  for (let i = 0; i < people; i++) {
    const k = Math.exp(p.k + p.kSpread * u.normal()), pull = p.pull + p.pullSpread * u.normal(), part = i % g.length;
    const open = part ? g[part - 1] : 0; let due = g[part]; if (u() < p.extra) due += 7;
    let t = Math.min(open, HORIZON + AFTER), day = null;
    for (; t <= HORIZON + AFTER; t++) if (u() < startChance(due - t, k, pull, p)) { day = t; break; }
    out.push({ k, part, day, due: g[part], late: day === null || day > g[part] });
  }
  return out;
}
// The same thing worked out exactly instead of by dice, for fitting.
const NODES = Array.from({ length: 13 }, (_, i) => -2.4 + i * 0.4), WT = NODES.map(z => Math.exp(-z * z / 2)), WS = WT.reduce((a, b) => a + b, 0);
export function handinCurve(p, discount = 'hyperbolic') {
  const f = new Float64Array(HORIZON + AFTER + 1); let total = 0;
  for (let a = 0; a < 13; a++) for (let b = 0; b < 13; b++) for (const ext of [0, 7]) {
    const w = WT[a] * WT[b] / WS / WS * (ext ? p.extra : 1 - p.extra), k = Math.exp(p.k + p.kSpread * NODES[a]), pull = p.pull + p.pullSpread * NODES[b];
    let alive = w;
    for (let t = 0; t < f.length; t++) {
      const D = HORIZON + ext - t, loss = discount === 'hyperbolic' ? Math.log(1 + k * Math.max(0, D)) : k * Math.max(0, D);
      const h = alive * phi((pull - loss + (D < 0 ? p.late : 0)) / p.noise);
      f[t] += h; alive -= h; total += h;
    }
  }
  return Array.from(f, x => x / total); // among those who hand in inside the window, like the data
}
