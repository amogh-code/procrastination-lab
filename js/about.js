// Slide between two eyes on one street
(() => {
  const box = document.querySelector('#split'), cut = document.querySelector('#cut'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let x = +cut.value, to = x, v = 0, run = false, touched = false;
  const put = () => box.style.setProperty('--cut', x + '%');
  const step = () => { v += (to - x) * .16; v *= .72; x += v; put(); if (Math.abs(to - x) + Math.abs(v) > .02) requestAnimationFrame(step); else run = false; };
  const go = n => { to = n; if (calm) { x = n; put(); return; } if (!run) { run = true; requestAnimationFrame(step); } };
  cut.oninput = () => { touched = true; go(+cut.value); }; put();
  if (!calm) setTimeout(() => { if (!touched) { go(28); setTimeout(() => { if (!touched) go(62); }, 900); } }, 900); // a nudge, to show it slides
})();
