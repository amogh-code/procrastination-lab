// The street every page shares: palaces, trees, and the few things you meet on it
import { rng } from './model.js?v=7';

export const palaces = []; { const u = rng(11); for (const s of [-1, 1]) for (let z = -46; z < 170;) { const d = 6 + Math.floor(u() * 3) * 2, h = 6.1 + Math.floor(u() * 3) * 2.5; palaces.push([s, z + d / 2, d, h, Math.floor(u() * 4)]); z += d + (u() < .3 ? 3 : 0); } }
export const cypress = []; { const u = rng(5); for (const s of [-1, 1]) for (let z = 4; z < 150; z += 9 + u() * 9) cypress.push([s, z, 3.4 + u() * 2]); }
export const SUN = (v => { const l = Math.hypot(...v); return v.map(q => q / l); })([-.58, .60, -.55]);
export const RED = [.70, .13, .20], BLUE = [.13, .36, .62];

export function street(R) {
  const houses = edge => { for (const [s, z, d, h, c] of palaces) { R.add('palace', s * (edge + 3), 0, z, 6, h, d, 0, h, (c + .5) / 20, 0); R.add('cornice', s * (edge + 3), h, z, 6.3, .28, d + .4); } };
  const trees = edge => { for (const [s, z, h] of cypress) R.add('cypress', s * (edge - 1.1), 0, z, h); };
  const floor = () => R.add('floor', 0, 0, 0, 1);
  return {
    floor, houses, trees,
    piazza(edge) { floor(); houses(edge); trees(edge); },
    person: (x, y, z, h, c, rot = 0) => R.add('person', x, y, z, h, h, h, rot, ...c),
    tower: (z, h, x = 0) => R.add('tower', x, 0, z, h),
    stall: (x, z, h, c = RED, squash = 1) => R.add('stall', x, 0, z, h, h * squash, h, 0, ...c),
  };
}
