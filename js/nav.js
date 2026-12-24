// The doors: on a phone they sit above the name at the top of a page, and drop to the edge once you scroll
(() => {
  const b = document.body, at = () => { const y = scrollY, end = document.documentElement.scrollHeight - innerHeight - y; b.dataset.at = y < 60 ? 'top' : end < 60 ? 'end' : 'mid'; };
  addEventListener('scroll', at, { passive: true }); addEventListener('resize', at); at();
  addEventListener('keydown', e => { if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.target.closest('a,button,input,summary')) document.querySelector('[data-go]').click(); });
})();
