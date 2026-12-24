// The problem, as something you touch: walk towards the stall and watch it outgrow the tower
import { scene, Spring } from './scene.js?v=7';
import { project } from './gl.js?v=7';
import { looks } from './model.js?v=7';
import { RED } from './street.js?v=7';
const $ = s => document.querySelector(s), knob = $('#x'), canvas = $('#walk'), say = $('#verdict'), marks = $('#marks');
const K = .3, TOWER = 24, STALL = 9, HIGH = 3.6, x = new Spring(0, 70, 15); let old = '', touched = false, live;
const word = s => { if (s !== old) { old = s; say.textContent = s; } };
const tall = at => [looks(14, TOWER - at, K), looks(HIGH, STALL - at, K)];
const tell = (at, win) => { if (touched) word(win ? 'Now the stall looks taller. You’d stop here.' : at < 1 ? 'The tower is next month. The stall is tonight.' : 'The tower still looks taller. Keep going.'); };
live = scene(canvas, (R, S, dt, W, H) => {
  const at = x.step(dt), slim = W / H < .8, cam = { x: 0, eye: slim ? 2.6 : 2.3, z: at, k: K, wide: slim ? 8 : 14.5, horizon: slim ? -.02 : -.24 };
  S.piazza(9.5); S.tower(TOWER, 14); S.stall(2.6, STALL, HIGH); const step = Math.min(1, Math.abs(x.v)); S.person(-.2, Math.abs(Math.sin(at * 3.1)) * .12 * step, at, 1.7, RED);
  const [t, s] = tall(at), win = s > t; marks.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const br = (px, z, h, on, d) => { const a = project(cam, px, 0, z, W, H), b = project(cam, px, h, z, W, H); return `<path class="br${on ? ' win' : ''}" d="M${a.x - 9 * d} ${a.y}H${a.x}V${b.y}H${a.x - 9 * d}"/>`; };
  marks.innerHTML = br(-2.6, TOWER, 14, !win, -1) + br(4.6, STALL, HIGH, win, 1);
  tell(at, win);
  return cam;
});
knob.oninput = () => { touched = true; x.to = +knob.value; if (live) live.wake(); else { const [t, s] = tall(x.to); tell(x.to, s > t); } };
let grab = null; canvas.addEventListener('pointerdown', e => { grab = [e.clientX, +knob.value]; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (grab) { knob.value = grab[1] + (e.clientX - grab[0]) / canvas.clientWidth * 14; knob.oninput(); } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null; });
