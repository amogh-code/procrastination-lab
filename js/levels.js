// Eight people to rescue. Every level is checked by test/check.mjs: it fails with no tools,
// it can be solved, and not every placement works.
export const LEVELS = [
  { who: 'Bianca', line: 'Drag the stall out of her way.', cloak: [.70, .13, .20], k: .8, length: 14, days: 15, tower: 14, stalls: [{ at: 6, h: 3, off: .5, cost: 4 }], tools: { push: 1 } },
  { who: 'Tommaso', line: 'His tower is far. Give him a near one.', cloak: [.13, .36, .62], k: .8, length: 18, days: 19, tower: 14, stalls: [{ at: 7, h: 3, off: .8, cost: 4 }], tools: { little: 1 } },
  { who: 'Lucrezia', line: 'Lock the stall while it still looks small.', cloak: [.86, .62, .16], k: 2, length: 15, days: 16, tower: 14, stalls: [{ at: 7, h: 3, off: .4, cost: 4 }], tools: { lock: 1 } },
  { who: 'Matteo', line: 'One of these steps stops him. Ramp it.', cloak: [.22, .48, .34], k: .7, length: 15, days: 16, tower: 14, steps: [{ at: 3, h: 1.7, cost: 4 }, { at: 9, h: 2.4, cost: 4 }], stalls: [], tools: { ramp: 1 } },
  { who: 'Ginevra', line: 'Two stalls, one little tower.', cloak: [.45, .22, .50], k: 1, length: 19, days: 20, tower: 14, stalls: [{ at: 7, h: 2.6, off: .6, cost: 3 }, { at: 8, h: 2.6, off: .6, cost: 3, left: true }], tools: { little: 1 } },
  { who: 'Niccolò', line: 'The lock works early. The little tower works late.', cloak: [.12, .42, .46], k: 2.4, length: 19, days: 20, tower: 14, stalls: [{ at: 3, h: 3, off: .5, cost: 4 }, { at: 11, h: 3, off: .5, cost: 4, left: true }], tools: { lock: 1, little: 1 } },
  { who: 'Caterina', line: 'A telescope brings the far tower close, for six tiles.', cloak: [.70, .13, .20], k: 1, length: 20, days: 21, tower: 14, stalls: [{ at: 4, h: 3, off: .5, cost: 3 }, { at: 8, h: 3, off: .5, cost: 3, left: true }, { at: 12, h: 3, off: .5, cost: 3 }], tools: { glass: 1, push: 1 } },
  { who: 'Lorenzo', line: 'Everything at once.', cloak: [.13, .36, .62], k: 1.4, length: 21, days: 22, tower: 14, steps: [{ at: 3, h: 1.5, cost: 3 }], stalls: [{ at: 7, h: 2.8, off: .5, cost: 3 }, { at: 14, h: 3, off: .5, cost: 3, left: true }], tools: { little: 1, lock: 1, ramp: 1 } },
];
