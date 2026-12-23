import { Renderer, project, ground } from './gl.js';
import { build } from './shapes.js';
import { looks, LensFinder, walk, crowd, rng, LITTLE, HORIZON } from './model.js';
import { LEVELS } from './levels.js';

const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
const stage = $('#stage'), marks = $('#marks'), tags = $('#tags'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const text = (el, s) => { if (el.textContent !== s) el.textContent = s; }, show = (el, on) => { el.hidden = !on; };
const short = () => tall && H < 740 ? Math.max(1, (W / H / .462) ** 2) : 1, low = () => !tall && H < 480; // small phones, and phones on their side
let W = 1, H = 1, tall = false, T = 0, R;

// ---------- weight ----------
class Spring { constructor(x, stiff = 90, damp = 12) { this.x = this.to = x; this.v = 0; this.s = stiff; this.d = damp; } set(x) { this.x = this.to = x; this.v = 0; } step(dt) { if (calm.matches) { this.x = this.to; this.v = 0; return this.x; } for (let i = 0; i < 4; i++) { this.v += ((this.to - this.x) * this.s - this.v * this.d) * dt / 4; this.x += this.v * dt / 4; } return this.x; } }
const cam = { x: new Spring(0, 40, 11), eye: new Spring(2.4, 40, 11), z: new Spring(0, 60, 14), lk: new Spring(Math.log(.9), 48, 8), wide: new Spring(20, 40, 11), horizon: new Spring(-.1, 40, 11), half: 15, reach: 46, back: 7, light: [-.58, .60, -.55] };
{ const l = Math.hypot(...cam.light); cam.light = cam.light.map(v => v / l); }
const view = () => ({ x: cam.x.x, eye: cam.eye.x, z: cam.z.x, k: Math.exp(cam.lk.x), wide: cam.wide.x, horizon: cam.horizon.x, light: cam.light, half: cam.half, reach: cam.reach, back: cam.back });
const aim = o => { for (const k in o) k === 'k' ? cam.lk.to = Math.log(o.k) : cam[k].to = o[k]; };

// ---------- a little sound, only after a touch ----------
const SAVE = 'procrastination-lab'; let saved = {}; try { saved = JSON.parse(localStorage.getItem(SAVE) || '{}'); } catch { /* private window */ }
const keep = o => { Object.assign(saved, o); try { localStorage.setItem(SAVE, JSON.stringify(saved)); } catch { /* fine */ } };
const thumb = matchMedia('(pointer: coarse)').matches, buzz = ms => { if (thumb && !calm.matches) try { navigator.vibrate?.(ms); } catch { /* no motor */ } };
let loud = false; $('#sound').onclick = () => { loud = !loud; $('#sound').setAttribute('aria-pressed', loud); $('#sound').setAttribute('aria-label', loud ? 'Turn sound off' : 'Turn sound on'); if (loud) { wake(); setTimeout(bell, 60); } };
let ac; const wake = () => { if (loud) try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { /* silent is fine */ } };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);
function ring(f, vol = .12, long = 1.6, parts = [1, 2.76, 5.4]) { if (!loud || !ac || ac.state !== 'running') return; parts.forEach((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(vol / (i + 1) ** 1.5, ac.currentTime); g.gain.exponentialRampToValueAtTime(1e-4, ac.currentTime + long / (i + 1)); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + long); }); }
const bell = () => ring(392), tap = () => ring(150, .05, .07, [1, 1.6]), thud = () => { ring(84, .16, .3, [1, 1.5]); buzz(12); };

// ---------- brackets that measure how tall things look, and small labels ----------
let markup = '', tagPool = [], tagN = 0;
function bracket(v, x, z, h, win, side = 1) { const a = project(v, x, 0, z, W, H), b = project(v, x, h, z, W, H); if (a.w < .05) return; const px = a.x, t = 9 * side; markup += `<path class="br${win ? ' win' : ''}" d="M${px - t} ${a.y}H${px}V${b.y}H${px - t}"/>`; }
function tag(s, x, y, cls = '') { const b = tagPool[tagN] || tags.appendChild(tagPool[tagN] = document.createElement('b')); tagN++; b.hidden = false; text(b, s); b.className = cls; b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }

// ---------- the piazza ----------
const palaces = []; { const u = rng(11); for (const s of [-1, 1]) for (let z = -46; z < 170;) { const d = 6 + Math.floor(u() * 3) * 2, h = 6.1 + Math.floor(u() * 3) * 2.5; palaces.push([s, z + d / 2, d, h, Math.floor(u() * 4)]); z += d + (u() < .3 ? 3 : 0); } }
const cypress = []; { const u = rng(5); for (const s of [-1, 1]) for (let z = 4; z < 150; z += 9 + u() * 9) cypress.push([s, z, 3.4 + u() * 2]); }
function piazza(edge) {
  R.add('floor', 0, 0, 0, 1);
  for (const [s, z, d, h, c] of palaces) { R.add('palace', s * (edge + 3), 0, z, 6, h, d, 0, h, (c + .5) / 20, 0); R.add('cornice', s * (edge + 3), h, z, 6.3, .28, d + .4); }
  for (const [s, z, h] of cypress) R.add('cypress', s * (edge - 1.1), 0, z, h);
}
const person = (x, y, z, h, c, rot = 0) => R.add('person', x, y, z, h, h, h, rot, ...c);
const tower = (z, h, x = 0) => R.add('tower', x, 0, z, h);
const stall = (x, z, h, c = [.70, .13, .20], squash = 1) => R.add('stall', x, 0, z, h, h * squash, h, 0, ...c);

// ================= 1. Pull =================
const see = {
  tower: 24, stall: 9, x: new Spring(0, 120, 20), lk: Math.log(.9), pulled: 0, walking: false, caught: 0, seen: false, hop: 0,
  enter() { this.x.set(0); this.walking = false; this.caught = 0; aim({ x: 0, eye: tall ? 2.7 : 2.3, z: 0, wide: tall ? 10.5 : 23, horizon: tall ? -.30 : -.52, k: Math.exp(this.lk) }); cam.half = 15; cam.reach = 46; cam.back = 7; this.buttons(); },
  buttons() { const on = this.pulled > 1.2; show($('#go'), on); show($('#toLens'), on); show($('#pull'), !on); },
  pull(d) { this.pulled += Math.abs(d); this.lk = clamp(this.lk + d, Math.log(.012), Math.log(1.6)); cam.lk.to = this.lk; if (this.pulled > .8 && !this.caught) text($('#seeLine'), 'It never moved. ' + (this.lk < Math.log(.25) ? 'You got more patient.' : 'You got less patient.')); this.buttons(); },
  down(p) { this.grab = p; }, move(p) { if (this.grab) { const d = p.y - this.grab.y; if (!this.way && d) this.way = Math.sign(d); this.pull(-(d * (this.way || 1)) / H * 5.2); this.grab = p; } }, up() { this.grab = null; },
  wheel(d) { this.pull(-clamp(d, -80, 80) * .004); }, key(k) { if (k === 'ArrowDown') this.pull(-.35); if (k === 'ArrowUp') this.pull(.35); },
  frame(dt) {
    if (!this.pulled && !calm.matches && T % 3 < dt && T > 1 && T < 30) cam.lk.v = -2.6; const k = Math.exp(cam.lk.x); let x = this.x.x, line;
    if (this.walking) {
      if (this.caught > 0) { this.caught -= dt; if (this.caught <= 0) { this.walking = false; this.caught = 0; } }
      else {
        const nx = x + dt * 3.4; const at = this.stall - .7;
        if (x < at && nx >= at && looks(3, .7, k) > looks(14, this.tower - at, k)) { this.x.set(at); this.caught = 2.6; line = 'Up close, the stall looks taller.'; thud(); this.stuck = true; }
        else { this.x.set(nx); if (Math.floor(nx) !== Math.floor(x)) tap(); if (nx >= this.tower - 2.2) { this.walking = false; line = 'From far away or close up, the tower won.'; bell(); this.back = 1.6; } }
      }
    } else if (this.back > 0) { this.back -= dt; if (this.back <= 0) { this.x.to = 0; } this.x.step(dt); } else this.x.step(dt);
    if (line) text($('#seeLine'), line);
    text($('#go'), this.stuck && !this.walking ? 'Try again' : 'Walk');
    x = this.x.x; cam.z.set(x); const v = view();
    piazza(9.5); tower(this.tower, 14); stall(2.5, this.stall, 3);
    const mv = this.walking && !this.caught; person(this.caught ? lerp(-.2, 1.1, clamp((2.6 - this.caught) * 2, 0, 1)) : -.2, mv ? Math.abs(Math.sin(T * 9)) * .12 : 0, x, 1.7, [.70, .13, .20], this.caught ? -.9 : 0);
    if (this.pulled > .8 && x < this.stall) { const a = looks(14, this.tower - x, k), b = looks(3, this.stall - x, k); bracket(v, -2.6, this.tower, 14, a > b, -1); bracket(v, 4.1, this.stall, 3, b >= a, 1); }
  },
  go() { if (this.walking) return; this.stuck = false; this.back = 0; this.x.set(this.x.x > 1 ? 0 : this.x.x); this.walking = true; text($('#seeLine'), ''); this.seen = true; },
};
$('#go').onclick = () => see.go(); $('#pull').onclick = () => see.pull(-1.3);

// ================= 2. Your lens =================
const rupee = /Calcutta|Kolkata/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''), money = f => rupee ? '₹' + (Math.round(f * 40) * 50).toLocaleString('en-IN') : '$' + Math.round(f * 100);
const span = d => d === 3 ? 'in 3 days' : d === 7 ? 'in a week' : d === 14 ? 'in 2 weeks' : d === 30 ? 'in a month' : `in ${d / 30} months`;
const ASK = 10;
const lens = {
  f: null, q: null, res: saved.lens || null, a: new Spring(0, 130, 11), b: new Spring(0, 130, 11), n: 0, x: 0,
  enter() { if (!this.res) this.start(); else this.reveal(); },
  start() { this.f = new LensFinder(); this.res = null; this.n = 0; this.a.set(0); this.b.set(0); $('#lensTiles').innerHTML = '<li></li>'.repeat(ASK); aim({ x: 0, eye: 2.6, z: 0, wide: tall ? 8.5 : 19, horizon: tall ? .02 : low() ? .42 : -.02, k: .02 }); cam.half = 12; cam.reach = 40; cam.back = 7; show($('#pair'), true); show($('#lensTiles'), true); show($('#scale'), false); show($('#again'), false); show($('#toRescue'), false); text($('#lensHead'), 'Which would you take?'); text($('#lensLine'), ''); this.ask(); },
  ask() { const q = this.q = this.f.next(); $('#soon').innerHTML = `<b>${money(q.soon)}</b><span>today</span>`; $('#later').innerHTML = `<b>${money(1)}</b><span>${span(q.wait)}</span>`; this.a.to = q.soon; this.b.to = 1; },
  pick(soon) { if (!this.q) return; wake(); ring(soon ? 620 : 740, .06, .5, [1, 2.4]); (soon ? this.a : this.b).v = 5; this.f.answer(this.q, soon); $('#lensTiles').children[this.n].classList.add('gone'); this.n++; if (this.n < ASK) this.ask(); else { this.q = null; this.res = this.f.result(); keep({ lens: this.res }); this.reveal(); } },
  reveal() {
    const { k, lo, hi } = this.res, pct = q => 100 / (1 + 30 * q), me = pct(k); this.x = 0; see.lk = Math.log(clamp(k, .004, 1.6));
    aim({ x: 0, eye: tall ? 2.7 : 2.3, z: 0, wide: tall ? 10.5 : 23, horizon: tall ? -.12 : -.18, k: clamp(k, .004, 1.6) }); cam.reach = 46;
    show($('#pair'), false); show($('#lensTiles'), false); show($('#scale'), true); show($('#again'), true); show($('#toRescue'), true);
    text($('#lensHead'), 'This is your lens.'); text($('#lensLine'), `A tower a month away looks ${Math.round(me)}% of its height to you.`);
    $('.fuzz').style.left = pct(hi) + '%'; $('.fuzz').style.width = Math.max(1, pct(lo) - pct(hi)) + '%'; $('.me').style.left = me + '%'; bell();
  },
  key(k) { if (k === 'ArrowLeft') this.pick(true); if (k === 'ArrowRight') this.pick(false); },
  frame(dt) {
    piazza(this.res ? 9.5 : 14);
    if (this.res) { tower(30, 14); person(-.2, 0, 0, 1.7, [.13, .36, .62]); bracket(view(), -2.6, 30, 14, true, -1); return; }
    const X = tall ? 2.1 : 4.3; for (const [x, s] of [[-X, this.a], [X, this.b]]) { const n = Math.max(0, s.step(dt)) * 26; R.add('step', x, 0, 2, 2.6, .5, 2.6); for (let i = 0; i < n; i++) { const f = Math.min(1, n - i); R.add('coin', x + Math.sin(i * 7.7) * .05, .5 + i * .17, 2 + Math.cos(i * 5.1) * .05, 1.75, .16 * f, 1.75); } }
  },
};
$('#soon').onclick = () => lens.pick(true); $('#later').onclick = () => lens.pick(false); $('#again').onclick = () => lens.start();

// ================= 3. Rescue =================
const NAMES = { little: 'Tower', lock: 'Lock', ramp: 'Steps', glass: 'Scope', push: 'Push' };
const ICON = { little: '<path fill="#fff" stroke="#1b2136" stroke-width="2" d="M14 44V18h14v26z"/><path fill="#a8243a" d="M12 18a9 11 0 0 1 18 0z"/><circle cx="21" cy="5" r="2.6" fill="#c99524"/><path fill="#1b2136" d="M18 44V34a3 3 0 0 1 6 0v10z"/>', lock: '<path fill="none" stroke="#6d7380" stroke-width="5" d="M13 22v-7a8 8 0 0 1 16 0v7"/><path fill="#edba45" stroke="#1b2136" stroke-width="2" d="M8 21h26v19H8z"/><circle cx="21" cy="30" r="3.4" fill="#1b2136"/>', ramp: '<path fill="#8fc0ae" stroke="#1b2136" stroke-width="2" d="M4 42v-8h9v-8h9v-8h9v-8h8v32z"/>', glass: '<path stroke="#73503a" stroke-width="3" d="M21 24 11 44M21 24l10 20M21 24v18"/><path fill="#edba45" stroke="#1b2136" stroke-width="2" d="m5 24 25-13 4 8L9 32z"/>', push: '<path fill="#a8243a" stroke="#1b2136" stroke-width="2" d="M4 20 9 8h16l5 12z"/><path fill="#73503a" d="M7 26h20v14H7z"/><path stroke="#1b2136" stroke-width="3" fill="none" d="M31 33h9m-4-5 5 5-5 5"/>' };
const rescue = {
  i: 0, L: null, tools: [], offs: [], shut: [], run: null, drag: null, done: new Set(saved.done || []), px: 0, back: new Spring(0, 120, 20), touched: false,
  side: s => s.left ? -1 : 1, stallX(i) { return this.side(this.L.stalls[i]) * (1.2 + this.offs[i].x); },
  enter() { this.load(this.L ? this.i : Math.min(LEVELS.length - 1, [...Array(9).keys()].find(i => !this.done.has(i)) ?? 0)); },
  load(i) {
    this.i = i; this.last = null; const L = this.L = LEVELS[i]; this.back.set(0); this.tools = []; this.run = null; this.drag = null; this.offs = L.stalls.map(s => new Spring(s.off, 110, 11)); this.shut = L.stalls.map(() => false); this.px = 0; this.pop = {};
    text($('#who'), `Get ${L.who} there in time.`); text($('#hint'), L.line); $('#days').innerHTML = '<li></li>'.repeat(L.days);
    $('#levels').innerHTML = LEVELS.map((l, j) => `<button aria-label="Level ${j + 1}, ${l.who}" ${j === i ? 'aria-current="true"' : ''} class="${this.done.has(j) ? 'done' : ''}">${j + 1}</button>`).join('');
    [...$('#levels').children].forEach((b, j) => b.onclick = () => this.load(j));
    show($('#run'), true); show($('#next'), false); text($('#run'), 'Go'); this.tray(); this.plan();
  },
  plan() { const n = this.L.length; aim({ x: 0, eye: tall ? 14 : 10.5, z: -1.6, wide: tall ? 15 * short() : 30, horizon: tall ? (short() > 1.2 ? .37 : .50) : .56, k: tall ? .055 : .07 }); if (tall) cam.eye.to = 15 + (n - 14) * .3; cam.half = 13; cam.reach = 38; cam.back = 6; },
  tray() {
    const have = Object.entries(this.L.tools); $('#tray').innerHTML = have.map(([k]) => `<button class="tool ${this.tools.filter(t => t.kind === k).length >= this.L.tools[k] ? 'used' : ''}" data-kind="${k}" aria-label="${NAMES[k]}. Press Enter to place, then arrow keys to move"><svg viewBox="0 0 42 46">${ICON[k]}</svg>${NAMES[k]}</button>`).join('');
    for (const b of $('#tray').children) { const kind = b.dataset.kind; b.onpointerdown = e => { if (this.run) this.reset(); if (kind === 'push') return; e.preventDefault(); this.from = [e.clientX, e.clientY]; b.focus(); b.setPointerCapture?.(e.pointerId); let t = this.tools.filter(q => q.kind === kind); t = t.length >= this.L.tools[kind] ? t[0] : (this.tools.push({ kind, at: -1 }), this.tools.at(-1)); t.was = t.at; this.last = t; this.drag = { t, el: b }; }; b.onpointermove = e => { if (this.drag && Math.hypot(e.clientX - this.from[0], e.clientY - this.from[1]) >= 10) this.follow(e.clientX, e.clientY - (e.pointerType === 'touch' ? 46 : 0)); }; b.onclick = () => { if (kind === 'push') { if (this.run) this.reset(); this.keys({ key: 'ArrowRight', preventDefault() {} }, kind); thud(); } }; b.onpointerup = e => { if (this.drag?.t && Math.hypot(e.clientX - this.from[0], e.clientY - this.from[1]) < 10) { const t = this.drag.t; t.at = t.was > 0 ? t.was % (this.L.length - 1) + 1 : 2; this.pop[kind] = 1; } else if (this.drag?.t) this.follow(e.clientX, e.clientY - (e.pointerType === 'touch' ? 46 : 0)); this.drop(); }; b.onpointercancel = () => this.drop(); b.onkeydown = e => this.keys(e, kind); }
  },
  keys(e, kind) {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!d && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (this.run) this.reset();
    if (kind === 'push') { const n = this.L.stalls.length, cur = this.offs.findIndex(o => o.to > 2), nx = cur < 0 ? 0 : (cur + (d || 1) + n + 1) % (n + 1); this.offs.forEach((o, i) => o.to = i === nx ? 4 : this.L.stalls[i].off); return; }
    let t = this.tools.find(q => q.kind === kind); if (!t) { t = { kind, at: 0 }; this.tools.push(t); } t.at = clamp(t.at + (d || 1), 1, this.L.length - 1); this.pop[kind] = 1; tap();
  },
  spot(x, y) { const g = ground(view(), x, y, W, H); return g && Math.abs(g.x) < 6 && g.z > -.5 && g.z < this.L.length + 1.5 ? g : null; },
  follow(x, y) { const g = this.spot(x, y), at = g ? clamp(Math.round(g.z), 1, this.L.length - 1) : -1; if (at !== this.drag.t.at) { this.drag.t.at = at; this.pop[this.drag.t.kind] = 1; if (at > 0) tap(); } },
  drop() { if (!this.drag) return; if (this.drag.t) { if (this.drag.t.at < 0) this.tools = this.tools.filter(t => t !== this.drag.t); else thud(); } const el = this.drag.el; this.drag = null; const k = document.activeElement?.dataset?.kind; this.tray(); if (el && k) $(`[data-kind=${k}]`)?.focus({ preventScroll: true }); },
  down(p) {
    this.touched = true; if (this.run) { if (this.run.over) this.reset(); return; } const g = ground(view(), p.x, p.y, W, H); if (!g) return;
    let best = null; if (this.L.tools.push) this.L.stalls.forEach((s, i) => { const a = project(view(), this.stallX(i), 0, s.at, W, H), b = project(view(), this.stallX(i), s.h, s.at, W, H), r = Math.max(34, (a.y - b.y) * .6); if (Math.abs(p.x - a.x) < r && p.y > b.y - 14 && p.y < a.y + 22) best = { stall: i }; });
    if (!best) { const t = this.tools.find(t => { const a = project(view(), 0, 0, t.at, W, H), b = project(view(), 0, 3, t.at, W, H); return Math.abs(p.x - a.x) < 40 && p.y > b.y - 10 && p.y < a.y + 20; }); if (t) best = { t }; else if (this.last && this.tools.includes(this.last) && Math.abs(g.x) < 2.6 && g.z > .4 && g.z < this.L.length - .4) { best = { t: this.last }; this.last.at = clamp(Math.round(g.z), 1, this.L.length - 1); this.pop[this.last.kind] = 1; } if (best?.t) this.last = best.t; }
    this.drag = best; if (best?.stall !== undefined) best.dx = g.x - this.stallX(best.stall);
  },
  move(p) { if (!this.drag || this.drag.el) return; if (this.drag.t) return this.follow(p.x, p.y); const i = this.drag.stall, a = view(), w = 1 + a.k * (this.L.stalls[i].at - a.z), x = a.x + (p.x / W * 2 - 1) * w * a.wide / 2; this.offs[i].to = clamp(x * this.side(this.L.stalls[i]) - 1.2, .3, 4.6); },
  up() { if (!this.drag || this.drag.el) return; if (this.drag.stall !== undefined) { const i = this.drag.stall, far = this.offs[i].to > 2; this.offs.forEach((o, j) => { if (j !== i && far) o.to = this.L.stalls[j].off; }); this.offs[i].to = far ? 4 : this.L.stalls[i].off; thud(); this.drag = null; } else this.drop(); },
  placed() { const t = this.tools.filter(t => t.at > 0).map(t => ({ ...t })); this.offs.forEach((o, i) => { if (o.to > 2) t.push({ kind: 'push', stall: i, off: 4 }); }); return t; },
  reset() { this.run = null; this.px = 0; this.shut = this.L.stalls.map(() => false); show($('#run'), true); show($('#next'), false); text($('#run'), 'Go'); text($('#hint'), this.L.line);[...$('#days').children].forEach(l => l.className = ''); this.plan(); },
  start() { if (this.run && !this.run.over) return; if (this.run) this.reset(); const r = walk(this.L, this.placed()); this.run = { r, i: 0, t: 0, wait: .9, day: 0, over: false, why: '' }; show($('#run'), false); aim({ eye: tall ? 3.4 : 3, wide: tall ? 9.5 : 19, horizon: tall ? -.02 : -.24, k: this.L.k, z: 0 }); cam.reach = 40; },
  spend(n, lost) { for (let j = 0; j < n; j++) { const li = $('#days').children[this.run.day++]; if (li) li.className = lost ? 'lost' : 'gone'; } },
  frame(dt) {
    const L = this.L, v = view(), run = this.run; if (L.tools.push && !this.touched && !run && !calm.matches && T % 2.4 < dt && T - touched < 20) this.offs[0].v = 5; this.offs.forEach(o => o.step(dt)); let y = 0, x = 0, rot = 0;
    if (run) {
      const ev = run.r.log[run.i]; cam.lk.to = Math.log(ev.k);
      if (run.wait > 0) run.wait -= dt;
      else if (!run.over) {
        if (!run.met) { run.met = true; // what happens on this tile
          if (ev.lock) { if (ev.lock.agreed) { this.shut[ev.lock.stall] = true; ring(880, .08, .5); } else { run.why = 'The stall already looked taller. The lock was refused.'; thud(); } run.wait = .55; }
          else if (ev.step?.stuck || ev.stall?.caught) { const s = ev.step?.stuck ? ev.step : ev.stall; run.hold = 1.5; run.kind = ev.step?.stuck ? 'step' : 'stall'; this.spend(s.cost, true); run.why = run.kind === 'step' ? 'The step looked taller than the tower.' : 'The stall looked taller than the tower.'; text($('#hint'), run.why); thud(); }
        } else if (run.hold > 0) { run.hold -= dt; }
        else if (ev.x < L.length) { run.t += dt * 3.1; if (run.t >= 1) { run.t = 0; run.i++; run.met = false; run.hold = 0; this.spend(1); tap(); if (this.tools.some(t => t.kind === 'little' && t.at === run.i)) ring(660, .1, 1); } }
        else { run.over = true; if (run.r.made) { bell(); this.done.add(this.i); keep({ done: [...this.done] }); $('#levels').children[this.i].classList.add('done'); text($('#hint'), `${L.who} made it.`); show($('#next'), true); text($('#next'), this.i + 1 < LEVELS.length ? 'Next' : 'Meet the crowd'); } else { text($('#hint'), run.why || 'Too late.'); show($('#run'), true); text($('#run'), 'Try again'); } }
      }
      this.back.to = run.hold > 0 ? (run.kind === 'step' ? .8 : Math.max(.5, ev.stall.stall !== undefined ? L.stalls[ev.stall.stall].off : .5)) : 0; this.px = Math.min(L.length, run.i + run.t) - this.back.step(dt); cam.z.to = Math.min(this.px, L.length - 3.2);
      const st = L.steps?.find(s => Math.abs(this.px - s.at) < .5); if (st) y = st.h; else if (run.t) y = Math.abs(Math.sin(run.t * Math.PI)) * .16;
      if (run.hold > 0 && run.kind === 'stall') { const s = this.side(L.stalls[ev.stall.stall]); x = -s * .3; rot = -s * 1.1; } if (run.hold > 0 && run.kind === 'step') { y = 0; x = Math.sin(run.hold * 9) * .12; }
      if (ev.stall || ev.step) { const s = ev.stall ? ev.stall : ev.step; if (run.hold > 0 || (run.met && run.t < .4)) { const win = ev.stall ? s.caught : s.stuck, tz = ev.pull.at, th = tz === L.length ? L.tower : LITTLE, seenT = looks(th, tz - v.z, v.k), q0 = ev.stall ? L.stalls[s.stall] : null; if (!q0 || (looks(q0.h, q0.at - v.z, v.k) > seenT) === win) bracket(v, tz === L.length ? -2.4 : -1.1, tz, th, !win, -1); if (q0 && win) bracket(v, this.stallX(s.stall) + this.side(q0) * q0.h * .5, q0.at, q0.h, true, this.side(q0)); } }
    }
    piazza(9.5); tower(L.length, L.tower * (run?.over && run.r.made ? 1 + .02 * Math.sin(T * 12) * Math.exp(-(T % 9)) : 1)); // shut gate when late
    if (run?.over && !run.r.made) { R.add('box', 0, 0, L.length - 2.1, 3, 3.4, .16, 0, .30, .20, .16); for (let q = -1; q <= 1; q++) R.add('box', q * .95, .1, L.length - 2.2, .12, 3.2, .12, 0, .78, .60, .24); }
    L.stalls.forEach((s, i) => { const o = this.offs[i]; if (this.shut[i]) R.add('shut', this.stallX(i), 0, s.at, s.h); else stall(this.stallX(i), s.at, s.h, [.70, .13, .20], 1 - clamp(Math.abs(o.v) * .012, 0, .12)); });
    (L.steps || []).forEach(s => R.add('step', 0, 0, s.at, 2.6, s.h, .9));
    for (const k in this.pop) this.pop[k] = Math.max(0, this.pop[k] - dt * 3.2);
    for (const t of this.tools) if (t.at > 0) { const up = 1 + .25 * Math.sin((this.pop[t.kind] || 0) * 6) * (this.pop[t.kind] || 0), passed = run && this.px > t.at + .2; if (t.kind === 'little') { if (!passed) R.add('tower', 0, 0, t.at, LITTLE / up, LITTLE * up, LITTLE / up); } if (t.kind === 'lock') R.add('lock', -1.15, 0, t.at, 1.3 / up, 1.3 * up, 1.3); if (t.kind === 'glass') R.add('glass', -.75, 0, t.at, 1.5 / up, 1.5 * up, 1.5); if (t.kind === 'ramp') { const s = L.steps?.find(q => q.at === t.at); R.add('ramp', 0, 0, t.at, 3.2, (s ? s.h : 1.4) * up, 1.1); } if (!run) R.add('flat', 0, .012, t.at, 1.02, .01, 1.02, 0, .95, .78, .34); }
    person(x, y, this.px, 1.7, L.cloak, rot);
  },
};
$('#run').onclick = () => rescue.start(); $('#next').onclick = () => { if (rescue.i + 1 < LEVELS.length) rescue.load(rescue.i + 1); else location.hash = 'crowd'; };

// ================= 4. Crowd =================
const COL = .72, FIRST = 7, ROW = .30, dayX = d => (d - HORIZON) * COL + 4.6;
const plaza = {
  gates: [HORIZON], fit: null, real: null, who: [], peak: 0, clock: 0, drag: -1,
  async load() { show($('#retry'), false); text($('#crowdLine'), 'The crowd is on its way…'); try { await this.get(); } catch { show($('#retry'), true); text($('#crowdLine'), 'The crowd got lost on the way.'); } },
  async get() { const [f, r] = await Promise.all(['fit', 'handins'].map(n => fetch(new URL(`../data/${n}.json`, import.meta.url)).then(q => { if (!q.ok) throw 0; return q.json(); }))); this.fit = f.params; const c = Array(43).fill(0); for (const m of Object.values(r.by_module)) m.forEach((n, i) => c[i] += n); const t = c.reduce((a, b) => a + b); this.real = c.map(n => n / t * 1000); if (room === this) this.sim(); },
  enter() { aim({ x: 0, eye: tall ? 30 : 15, z: 0, wide: tall ? 33 * short() : 40, horizon: tall ? .40 : low() ? .9 : .56, k: .03 }); cam.half = 21; cam.reach = 42; cam.back = 8; if (this.fit) this.sim(); },
  sim() {
    const all = crowd({ people: 2400, gates: this.gates, p: this.fit, seed: 7 }).filter(q => q.day !== null).slice(0, 1000), n = Array(43).fill(0), u = rng(21); // everyone here does hand it in, like the real data
    all.sort((a, b) => a.day - b.day); this.counts = Array(43).fill(0);
    this.who = all.map(q => { const s = n[q.day]++, tx = dayX(q.day) + ((s % 3) - 1) * .22, tz = FIRST + Math.floor(s / 3) * ROW; const C = [[.70, .13, .20], [.13, .36, .62], [.86, .62, .16], [.22, .48, .34], [.45, .22, .50], [.90, .86, .80]]; return { ...q, tx, tz, x: (u() - .5) * 30, z: -2.5 + u() * 7, ph: u() * 6.3, c: C[Math.floor(u() * 6)], at: q.day + u() * .9 }; });
    this.max = Math.max(...n); this.clock = calm.matches ? 60 : 0; this.peak = 0; this.said = false; this.day = -1;
    const w = this.gates.length; text($('#crowdLine'), ''); text($('#crowdHead'), `A thousand people. ${['One deadline', 'Two deadlines', 'Three deadlines', 'Four deadlines', 'Five deadlines', 'Six deadlines'][w - 1]}.`); show($('#less'), true); $('#less').disabled = w <= 1; $('#more').disabled = w >= 6;
  },
  set(g) { this.gates = g.sort((a, b) => a - b); this.sim(); },
  down(p) { const v = view(); this.drag = this.gates.findIndex((g, i) => i < this.gates.length - 1 && Math.hypot(project(v, dayX(g), 1.2, FIRST - 1.2, W, H).x - p.x) < 24 && Math.abs(project(v, dayX(g), 1.2, FIRST - 1.2, W, H).y - p.y) < 60); },
  move(p) { if (this.drag < 0) return; const v = view(), w = 1 + v.k * (FIRST - 1.2 - v.z), x = v.x + (p.x / W * 2 - 1) * w * v.wide / 2, d = clamp(Math.round((x - 4.6) / COL + HORIZON), 2, HORIZON - 2); if (!this.gates.includes(d)) { this.gates[this.drag] = d; tap(); this.moved = true; } },
  up() { if (this.drag >= 0 && this.moved) this.set([...this.gates]); this.drag = -1; this.moved = false; },
  frame(dt) {
    piazza(19); const v = view(), on = this.who.length > 0; $('#r-crowd').classList.toggle('empty', !on); if (!on) return;
    this.clock += dt * (this.clock < 18 ? 5 : 3.2); const c = this.clock, day = Math.floor(c); let live = 0; const n = this.counts; n.fill(0);
    for (const q of this.who) {
      const t = clamp((c - q.at) / 1.6, 0, 1); let x, z, y = 0, rot;
      if (t <= 0) { x = q.x + Math.sin(T * .5 + q.ph) * .5; z = q.z + Math.cos(T * .4 + q.ph * 2) * .3; rot = q.ph + Math.sin(T * .3 + q.ph); }
      else { const e = t < 1 ? 1 - (1 - t) ** 2 : 1; x = lerp(q.x, q.tx, e); z = lerp(q.z, q.tz, e); y = t < 1 ? Math.abs(Math.sin(t * 16)) * .14 : 0; rot = t < 1 ? Math.atan2(q.tx - q.x, q.tz - q.z) : 0; if (t === 1) n[q.day]++; }
      R.add('person', x, y, z, 1.05, 1.05, 1.05, rot, ...q.c); if (t < 1) live++;
    }
    for (const [x, z] of [[-13, 1.2], [-6, 3.4], [1.5, .8], [8, 3], [14, 1]]) stall(x, z, 2.6);
    this.gates.forEach((g, i) => { const last = i === this.gates.length - 1; R.add('tower', dayX(g), 0, FIRST - 1.2, last ? 4.6 : 2.8); R.add('flat', dayX(g) + COL / 2, .02, FIRST + 14, .10, .012, 28, 0, .66, .14, .22); });
    this.peak = Math.max(...n); text($('#peak'), String(this.peak));
    if (this.real && this.gates.length === 1) for (let i = 0; i < 43; i++) { const h = this.real[i]; if (h > .5) R.add('box', dayX(i), 1.22, FIRST + h / 3 * ROW - .1, COL * .96, .12, .2, 0, 1, .78, .2); }
    const lab = (d, s) => { const p = project(v, dayX(d), 0, FIRST - (tall ? 2.6 : 2.2), W, H); tag(s, clamp(p.x, 58, W - 56), p.y); }; lab(this.gates.at(-1), 'Due'); lab(0, '4 weeks early'); lab(42, '2 weeks late');
    if (this.gates.length === 1 && this.real) { const p = project(v, dayX(28), 0, FIRST + this.real[28] / 3 * ROW, W, H); tag('Gold: real hand-ins', clamp(p.x + (tall ? 40 : 110), 80, W - 90), p.y - 18, 'gold'); }
    if (!live && !this.said) { this.said = true; bell(); text($('#crowdLine'), this.gates.length === 1 ? 'Now add a deadline.' : this.max < 180 ? 'The rush melts. About as many are late.' : 'Drag the small towers apart.'); }
  },
};
$('#more').onclick = () => { if (!plaza.fit) return; const m = plaza.gates.length + 1; plaza.set(Array.from({ length: m }, (_, i) => Math.round(HORIZON * (i + 1) / m))); }; $('#less').onclick = () => { if (!plaza.fit) return; const m = Math.max(1, plaza.gates.length - 1); plaza.set(Array.from({ length: m }, (_, i) => Math.round(HORIZON * (i + 1) / m))); }; $('#play').onclick = () => { if (plaza.fit) plaza.sim(); };

// ================= 5. End =================
const end = {
  k: () => clamp(lens.res?.k ?? .05, .004, 1.2),
  enter() { aim({ x: 0, eye: 2.4, z: 0, wide: tall ? 10 : 23, horizon: tall ? .1 : -.4, k: this.k() }); cam.half = 15; cam.reach = 46; const r = lens.res; show($('#mine'), !!r); show($('#noLens'), !r); if (r) { const n = Math.round(100 / (1 + 30 * r.k)); text($('#myPct'), n + '%'); text($('#save'), thumb && navigator.canShare ? 'Share my lens' : 'Save my lens'); } },
  scene() { piazza(9.5); tower(30, 14); person(-.2, 0, 0, 1.7, [.13, .36, .62]); },
  frame() { piazza(9.5); tower(30, 14); person(-.2, 0, 0, 1.7, [.13, .36, .62]); },
  // One still of the tower through the visitor's own lens, with the number under it
  async picture() {
    const w = 1080, h = 1350, cut = 1010, was = [stage.width, stage.height]; stage.width = w; stage.height = cut; R.begin(); this.scene(); R.draw({ x: 0, eye: 2.6, z: 0, k: this.k(), wide: 13, horizon: -.3, light: cam.light, half: 15, reach: 46, back: 7 }, { time: 40, week: 7 });
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(stage, 0, 0); [stage.width, stage.height] = was;
    g.fillStyle = '#f1ece6'; g.fillRect(0, cut, w, h - cut); for (let i = 0; i < 27; i++) { g.fillStyle = i % 2 ? '#8fa9a2' : '#f1ece6'; g.fillRect(i * 40, cut, 40, 40); }
    g.fillStyle = '#1b2136'; g.font = '92px Forum, serif'; g.fillText('How I see next month', 64, cut + 160); g.font = '500 40px "Alegreya Sans", sans-serif'; g.fillText(`${$('#myPct').textContent} of its real height. What do you see?`, 66, cut + 222); g.fillStyle = '#a8243a'; g.font = '800 34px "Alegreya Sans", sans-serif'; g.fillText('amogh-code.github.io/procrastination-lab', 66, cut + 290);
    return new Promise(done => c.toBlob(done, 'image/jpeg', .9));
  },
  async save() {
    const b = await this.picture(), f = new File([b], 'my-lens.jpg', { type: 'image/jpeg' });
    if (thumb && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-lens.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); text($('#save'), 'Saved'); setTimeout(() => text($('#save'), 'Save my lens'), 1800);
  },
};
$('#save').onclick = () => end.save();

// ---------- rooms ----------
const ROOMS = { see, lens, rescue, crowd: plaza, end }; let room = null;
function route(first) { const h = location.hash.slice(1), id = ROOMS[h] ? h : 'see'; tall = innerWidth / innerHeight < .8; room = ROOMS[id]; document.body.dataset.room = id; if (first !== true || id !== 'see') keep({ room: id }); tuck(); document.querySelectorAll('nav a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); room.enter(); if (first === true) for (const k of ['x', 'eye', 'z', 'lk', 'wide', 'horizon']) cam[k].set(cam[k].to); }
const tuck = () => window.Amogh?.tuck?.(thumb && tall && room !== end); addEventListener('load', tuck); // on a phone the name steps aside for the room bar
addEventListener('hashchange', route);
function size() { const d = Math.min(devicePixelRatio || 1, 2) * scale; const w = innerWidth, h = innerHeight, was = tall; W = w; H = h; stage.width = Math.max(1, Math.round(w * d)); stage.height = Math.max(1, Math.round(h * d)); marks.setAttribute('viewBox', `0 0 ${w} ${h}`); tall = w / h < .8; if (room && was !== tall && !rescue.run) room.enter(); }
let scale = 1, slow = 0; addEventListener('resize', size);
const at = e => ({ x: e.clientX, y: e.clientY });
let held = false; stage.addEventListener('pointerdown', e => { held = true; stage.setPointerCapture?.(e.pointerId); room.down?.(at(e)); }); stage.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') room.move?.(at(e)); });
// a fast flick may only report where it ended, so the release counts as a move too
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => { if (n === 'pointerup' && held) room.move?.(at(e)); held = false; room.up?.(); });
stage.addEventListener('wheel', e => { room.wheel?.(e.deltaY); }, { passive: true });
const main = () => room === see ? ($('#go').hidden ? $('#pull') : $('#go')) : room === lens ? ($('#toRescue').hidden ? null : $('#toRescue')) : room === rescue ? [$('#next'), $('#run')].find(b => !b.hidden) : room === plaza ? $('#more') : null;
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const n = '12345'.indexOf(e.key); if (n >= 0) { location.hash = Object.keys(ROOMS)[n]; return; } if (room === plaza && '+=-'.includes(e.key)) { (e.key === '-' ? $('#less') : $('#more')).click(); return; } if (e.key === 'Enter' && !e.target.closest?.('a,button')) { main()?.click(); return; } if (e.target.closest?.('nav,#tray')) return; if (/^Arrow/.test(e.key) && room.key) { e.preventDefault(); room.key(e.key); } });

let touched = 0; for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'hashchange']) addEventListener(n, () => { touched = T; }, { passive: true }); // after 20 quiet seconds the clouds stop too
function tick(dt, draw = true) {
  T += dt; for (const k of ['x', 'eye', 'z', 'lk', 'wide', 'horizon']) if (!(k === 'z' && room === see)) cam[k].step(dt);
  markup = ''; tagN = 0; R.begin(); room.frame(dt); if (draw) R.draw(view(), { time: T, week: room === plaza ? 0 : 7, rest: calm.matches || T - touched > 20 }); if (marks.innerHTML !== markup) marks.innerHTML = markup; for (let i = tagN; i < tagPool.length; i++) tagPool[i].hidden = true;
}
function sorry() { const p = document.createElement('p'); p.id = 'sorry'; p.innerHTML = 'This browser can’t draw in 3D. Try another one, or <a href="how.html">see how it works in pictures</a>.'; document.body.append(p); document.body.classList.add('ready'); }
try {
  R = new Renderer(stage); build(R); size(); route(true); plaza.load(); $('#retry').onclick = () => plaza.load(); document.body.classList.add('ready');
  if (new URLSearchParams(location.search).has('step')) window.lab = { R, tick, rescue, plaza, see, lens, cam, view, project, get W() { return W; }, get H() { return H; } }; // for tests: move time by hand
  else { let last = performance.now(); const loop = now => { const ms = now - last; last = now; if (!document.hidden) { tick(Math.min(.05, ms / 1000)); if (ms > 34 && ms < 200) slow++; else slow = Math.max(0, slow - .5); if (slow > 45 && scale > .5) { scale *= .75; slow = 0; size(); } } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  stage.addEventListener('webglcontextlost', e => { e.preventDefault(); }); stage.addEventListener('webglcontextrestored', () => location.reload());
} catch (e) { console.error(e); sorry(); }
