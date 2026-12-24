// A live piece of the street on any page. It paints only while you can see it.
import { Renderer } from './gl.js?v=7';
import { build } from './shapes.js?v=7';
import { street, SUN } from './street.js?v=7';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
export class Spring { constructor(x, s = 90, d = 14) { this.x = this.to = x; this.v = 0; this.s = s; this.d = d; } step(dt) { if (calm.matches) { this.x = this.to; this.v = 0; return this.x; } for (let i = 0; i < 4; i++) { this.v += ((this.to - this.x) * this.s - this.v * this.d) * dt / 4; this.x += this.v * dt / 4; } return this.x; } }

export function scene(canvas, frame) { // frame(R, street, dt, W, H) adds the things and returns the camera
  let R; try { R = new Renderer(canvas); build(R); } catch { canvas.closest('.live')?.classList.add('flat'); return null; }
  const S = street(R); let W = 1, H = 1, T = 0, seen = false, last = 0, quiet = 0;
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; const d = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.75 : 2); canvas.width = Math.max(1, Math.round(W * d)); canvas.height = Math.max(1, Math.round(H * d)); };
  const tick = dt => { T += dt; R.begin(); const cam = frame(R, S, dt, W, H); R.draw({ x: 0, light: SUN, half: 15, reach: 46, back: 7, ...cam }, { time: T, week: 7, rest: calm.matches || T - quiet > 20, shadows: cam.shadows !== false }); };
  const loop = now => { if (!seen) return; const dt = Math.min(.05, (now - last) / 1000); last = now; if (!document.hidden) tick(dt); requestAnimationFrame(loop); };
  new ResizeObserver(() => { size(); if (seen) tick(0); }).observe(canvas); size();
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) { last = performance.now(); requestAnimationFrame(loop); } }).observe(canvas);
  canvas.addEventListener('webglcontextrestored', () => location.reload()); canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  return { R, wake: () => { quiet = T; } };
}
