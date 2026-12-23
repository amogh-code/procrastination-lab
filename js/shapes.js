// Everything on the piazza, built from triangles. Colour rgb, then a surface number the shader knows.
const SELF = m => [-1, 0, 0, m || 0];   // takes the colour of whoever wears it
const tri = (o, a, b, c, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); for (const p of [a, b, c]) o.push(...p, ...n, ...col); };
const quad = (o, a, b, c, d, col) => { tri(o, a, b, c, col); tri(o, a, c, d, col); };
const box = (o, x0, y0, z0, x1, y1, z1, col) => {
  quad(o, [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], col); quad(o, [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1], col);
  quad(o, [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], col); quad(o, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], col); quad(o, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], col);
};
const lathe = (o, rings, n, col, cx = 0, cz = 0, smooth = true) => { // rings: [radius, height, colour?]
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) {
    const [r0, y0] = rings[i], [r1, y1, c] = rings[i + 1], C = c || col, a = (j - .5) / n * 2 * Math.PI, b = (j + .5) / n * 2 * Math.PI, P = (r, y, t) => [cx + r * Math.sin(t), y, cz + r * Math.cos(t)];
    const s = o.length; quad(o, P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a), C);
    if (smooth) { const dy = y1 - y0, dr = r0 - r1, l = Math.hypot(dy, dr) || 1; for (let q = s; q < o.length; q += 10) { const t = Math.atan2(o[q] - cx, o[q + 2] - cz) || 0; if (Math.hypot(o[q] - cx, o[q + 2] - cz) < 1e-6) continue; o[q + 3] = Math.sin(t) * dy / l; o[q + 4] = dr / l; o[q + 5] = Math.cos(t) * dy / l; } }
  }
};
const MARBLE = [.94, .92, .89, 0], GREEN = [.24, .42, .38, 0], ROSE = [.80, .52, .50, 0], RED = [.66, .14, .19, 0], GOLD = [.93, .73, .27, 0], WOOD = [.45, .30, .22, 0], DARK = [.15, .17, .26, 0], ROOF = [.58, .24, .24, 0], LEAF = [.16, .30, .22, 0];

export function build(r) {
  let o = []; quad(o, [-60, 0, -90], [-60, 0, 260], [60, 0, 260], [60, 0, -90], [1, 1, 1, 1]); r.mesh('floor', o);
  o = []; box(o, -.5, 0, -.5, .5, 1, .5, SELF()); r.mesh('box', o);
  o = []; box(o, -.5, 0, -.5, .5, 1, .5, SELF(4)); r.mesh('flat', o);

  // A palace is a box one unit big; the shader paints the arches. Its look travels in the colour.
  o = []; box(o, -.5, 0, -.5, .5, 1, .5, SELF(2)); r.mesh('palace', o);
  o = []; box(o, -.54, 0, -.52, .54, 1, .52, [.94, .92, .88, 0]); r.mesh('cornice', o);

  // The tower: white and green marble, one unit tall
  o = []; const R = .135; let y = 0;
  const band = (h, rad, c) => { lathe(o, [[rad, y], [rad, y + h, c]], 8, c, 0, 0, false); y += h; };
  const ledge = (rad, c = MARBLE) => { lathe(o, [[rad - .02, y], [rad, y + .006, c], [rad, y + .016, c], [0, y + .016, c]], 8, c, 0, 0, false); y += .016; };
  band(.03, R + .02, ROSE); ledge(R + .024);
  for (let f = 0; f < 3; f++) { band(.05, R, MARBLE); band(.012, R + .001, GREEN); band(.075, R, MARBLE); band(.012, R + .001, GREEN); band(.03, R, MARBLE); ledge(R + .018); }
  const top = y; band(.13, R - .03, MARBLE); ledge(R + .012);
  lathe(o, Array.from({ length: 9 }, (_, i) => { const t = i / 8 * Math.PI / 2; return [(R - .008) * Math.cos(t), y + .145 * Math.sin(t)]; }), 8, RED, 0, 0, false); y += .143;
  lathe(o, [[.026, y - .006], [.026, y + .035], [.034, y + .037], [0, y + .06]], 8, MARBLE, 0, 0, false); y += .055;
  lathe(o, [[0, y], [.014, y + .008], [.018, y + .02], [.014, y + .032], [0, 1]], 10, GOLD);
  for (let j = 0; j < 8; j++) { const a = j / 8 * 2 * Math.PI, ap = (R) * Math.cos(Math.PI / 8) + .0025, s = Math.sin(a), c = Math.cos(a); // windows on each face
    const pane = (y0, w, h, col, out = 0) => { const p = [[-w, y0], [-w, y0 + h], [-w * .7, y0 + h + w * .7], [0, y0 + h + w], [w * .7, y0 + h + w * .7], [w, y0 + h], [w, y0]].map(([x, yy]) => [s * (ap + out) + c * x, yy, c * (ap + out) - s * x]); for (let i = 1; i + 1 < p.length; i++) tri(o, p[0], p[i + 1], p[i], col); };
    if (j % 2 === 0) { pane(.046, .036, .09, DARK); } else pane(.09, .018, .06, DARK);
    for (const f of [1, 2]) { pane(.046 + f * .195 + .058, .017, .07, DARK); }
    const q = R - .03; pane(top + .02, .022, .065, DARK, -.03 * Math.cos(Math.PI / 8)); void q; }
  r.mesh('tower', o);

  // A market stall, one unit tall
  o = []; box(o, -.40, 0, -.22, .40, .30, .22, WOOD); box(o, -.43, .30, -.26, .43, .335, .26, [.70, .52, .36, 0]);
  for (const x of [-.40, .37]) for (const z of [-.24, .21]) box(o, x, .3, z, x + .03, .72, z + .03, WOOD);
  const A = [[-.47, .70, -.33], [.47, .70, -.33], [.47, .70, .33], [-.47, .70, .33]], T = [[-.26, .90, 0], [.26, .90, 0]], S3 = [-1, 0, 0, 3];
  quad(o, A[0], T[0], T[1], A[1], S3); quad(o, A[2], T[1], T[0], A[3], S3); tri(o, A[3], T[0], A[0], S3); tri(o, A[1], T[1], A[2], S3); quad(o, [-.47, .62, -.332], [-.47, .70, -.332], [.47, .70, -.332], [.47, .62, -.332], S3);
  const ball = (x, yy, z, rad, c) => lathe(o, Array.from({ length: 6 }, (_, i) => [rad * Math.sin(i / 5 * Math.PI), yy - rad * Math.cos(i / 5 * Math.PI)]), 8, c, x, z);
  for (let i = 0; i < 6; i++) ball(-.33 + i * .062, .37, -.14 + (i % 2) * .05, .036, [.95, .76, .22, 0]); for (let i = 0; i < 3; i++) ball(-.28 + i * .062, .425, -.12, .036, [.95, .78, .26, 0]);
  for (let i = 0; i < 5; i++) ball(.10 + i * .06, .36, -.13 + (i % 2) * .06, .032, [.45, .12, .30, 0]); ball(.22, .41, -.11, .036, [.45, .12, .30, 0]);
  lathe(o, [[.008, .88], [.008, 1.0], [0, 1.0]], 6, GOLD); tri(o, [0, 1, 0], [.15, .965, 0], [0, .93, 0], SELF()); tri(o, [0, .93, 0], [.15, .965, 0], [0, 1, 0], SELF());
  r.mesh('stall', o);
  // Shut for the day
  o = []; box(o, -.43, 0, -.26, .43, .74, .26, WOOD); for (let i = 0; i < 6; i++) box(o, -.43, .04 + i * .115, -.275, .43, .13 + i * .115, -.26, [.54, .37, .27, 0]); box(o, -.47, .74, -.31, .47, .78, .31, [.40, .27, .2, 0]);
  box(o, -.09, .26, -.31, .09, .42, -.27, GOLD); box(o, -.055, .42, -.30, -.03, .50, -.28, GOLD); box(o, .03, .42, -.30, .055, .50, -.28, GOLD); box(o, -.055, .49, -.30, .055, .515, -.28, GOLD); r.mesh('shut', o);

  // A person, one unit tall, seen from anywhere
  o = []; lathe(o, [[.0, 0], [.235, .0], [.215, .12], [.165, .45], [.145, .62], [.10, .74], [.05, .78]], 10, SELF()); lathe(o, [[.0, .76], [.055, .78], [.082, .835], [.085, .885], [.06, .94], [0, .955]], 10, [.80, .60, .48, 0]);
  lathe(o, [[.10, .90], [.112, .925], [.10, .965], [.05, 1], [0, 1]], 10, [-.62, 0, 0, 0]); r.mesh('person', o);

  // Tools
  o = []; box(o, -.09, 0, -.09, .09, .62, .09, WOOD); box(o, -.26, .62, -.10, .26, 1.02, .10, GOLD); box(o, -.18, 1.02, -.05, -.10, 1.26, .05, [.62, .64, .70, 0]); box(o, .10, 1.02, -.05, .18, 1.26, .05, [.62, .64, .70, 0]); box(o, -.18, 1.22, -.05, .18, 1.32, .05, [.62, .64, .70, 0]); box(o, -.04, .72, -.115, .04, .9, -.09, DARK); r.mesh('lock', o);
  o = []; for (let j = 0; j < 3; j++) { const a = j / 3 * 6.283 + .5, s = Math.sin(a) * .34, c = Math.cos(a) * .34; quad(o, [s - .03, 0, c], [-.03, .95, 0], [.03, .95, 0], [s + .03, 0, c], WOOD); quad(o, [s + .03, 0, c], [.03, .95, 0], [-.03, .95, 0], [s - .03, 0, c], WOOD); quad(o, [s, 0, c - .03], [0, .95, -.03], [0, .95, .03], [s, 0, c + .03], WOOD); quad(o, [s, 0, c + .03], [0, .95, .03], [0, .95, -.03], [s, 0, c - .03], WOOD); }
  { const t = []; lathe(t, [[0, -.5], [.075, -.5], [.075, -.1], [.10, -.1], [.10, .3], [.13, .3], [.13, .55], [0, .55]], 12, GOLD); for (let q = 0; q < t.length; q += 10) { const [x, yy, z, a, b, c] = t.slice(q, q + 6); o.push(x, 1.02 + z + yy * .12, yy, a, c + b * .12, b, ...t.slice(q + 6, q + 10)); } } r.mesh('glass', o);
  o = []; box(o, -.5, 0, -.5, .5, 1, .5, [.86, .82, .78, 0]); box(o, -.52, .93, -.54, .52, 1.0, .54, MARBLE); r.mesh('step', o);
  o = []; for (let i = 0; i < 4; i++) box(o, -.32, 0, -1.5 + i * .27, .32, (i + 1) / 4, -.5, [.56, .72, .66, 0]); r.mesh('ramp', o);
  o = []; lathe(o, [[0, 0], [.5, 0], [.5, .8], [.44, 1], [0, 1]], 18, GOLD, 0, 0, true); r.mesh('coin', o);
  o = []; lathe(o, [[.05, 0], [.05, .16]], 6, WOOD); lathe(o, [[.06, .12], [.15, .22], [.16, .42], [.10, .78], [0, 1]], 9, LEAF); r.mesh('cypress', o);
}
