(() => {
  const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('procrastination-lab') || '{}'); } catch { /* private window */ }
  const NAMES = { see: 'the tower', lens: 'your lens', rescue: 'the rescue', crowd: 'the crowd', end: 'the ending' }, skip = $('.skip');
  if (NAMES[saved.room]) { skip.hidden = false; skip.href = 'play.html#' + saved.room; skip.textContent = 'Welcome back. Skip to ' + NAMES[saved.room]; }
  addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === 'Escape') && !e.target.closest('a,button,input') && !e.metaKey && !e.ctrlKey) $('.go .btn').click(); });

  // The three pictures only move while you can see them
  const films = document.querySelectorAll('video');
  if (!calm && 'IntersectionObserver' in window) { const eye = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .3 }); films.forEach(v => eye.observe(v)); }

  // The guess: a hundred cloaked people
  const REAL = 55, box = $('#people'), mine = $('#mine'), says = $('#says'), told = $('#told');
  box.innerHTML = '<svg viewBox="0 0 20 34"><circle cx="10" cy="6" r="4.600"/><path d="M10 10c5 0 6 9 8 23H2C4 19 5 10 10 10z"/></svg>'.repeat(100);
  const all = [...box.children], paint = () => { const n = +mine.value; says.textContent = n; all.forEach((p, i) => p.classList.toggle('on', i < n)); };
  const hide = () => { box.classList.remove('shown'); all.forEach(p => p.classList.remove('real')); told.textContent = ''; $('#tell').textContent = 'See the answer'; };
  mine.oninput = () => { hide(); paint(); }; paint();
  $('#tell').onclick = () => {
    if (box.classList.contains('shown')) return hide();
    const n = +mine.value, off = Math.abs(n - REAL); box.classList.add('shown');
    all.forEach((p, i) => { p.style.setProperty('--i', calm ? 0 : i); p.classList.toggle('real', i < REAL); });
    told.textContent = `${REAL} of them. ` + (off <= 5 ? 'You know people well.' : n < REAL ? 'The rush is bigger than you thought.' : 'People are a bit better than you thought.'); $('#tell').textContent = 'Guess again';
  };
})();
