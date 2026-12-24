// Opens every page at six sizes and checks that a visitor can use it.
// node test/pages.mjs [address] [comma list of sizes]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const U = process.argv[2] || 'http://localhost:8123/', only = process.argv[3]?.split(','), out = process.env.SHOTS;
const SIZES = { wide: [1440, 900], short: [1280, 680], tablet: [820, 1180, 1], phone: [390, 844, 1], small: [360, 640, 1], tiny: [320, 568, 1], side: [844, 390, 1] };
const proxy = process.env.HTTPS_PROXY && U.startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined;
const b = await chromium.launch({ proxy, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const [name, [width, height, touch]] of Object.entries(SIZES)) {
  if (only && !only.includes(name)) continue;
  const c = await b.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, ignoreHTTPSErrors: !!proxy }), p = await c.newPage(), say = s => { bad++; console.log(name, s); };
  if (process.env.SIGN) await c.route('https://amogh-code.github.io/signature.js', r => r.fulfill({ path: process.env.SIGN, contentType: 'text/javascript' }));
  p.on('pageerror', e => say('error: ' + e.message)); p.on('response', r => r.status() >= 400 && say(r.status() + ' ' + r.url()));
  for (const page of ['', 'product.html', 'about.html', 'made.html']) {
    await p.goto(U + page); await p.waitForTimeout(700); const at = page || 'home';
    if (out) await p.screenshot({ path: `${out}/${name}-${at.replace('.html', '')}.jpg`, type: 'jpeg', quality: 80 });
    for (const s of await p.evaluate(async width => {
      const o = [], R = e => e.getBoundingClientRect(), sees = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && e.checkVisibility() && R(e).width > 0; };
      const start = [...document.querySelectorAll('a[href="play.html"]')].filter(sees).find(e => { const r = R(e); return r.top >= 0 && r.bottom <= innerHeight + 2; }); if (!start) o.push('no Start in sight');
      const sign = document.querySelector('#amogh-signature'), text = [...document.querySelectorAll('h1,h2,p,a,button,b,li')].filter(sees).filter(e => { const r = R(e); return r.left < 225 && r.right > 5 && r.bottom > innerHeight - 58 && r.top < innerHeight - 4 && !e.closest('.doors,.go') && e.childNodes.length; }); if (sign && innerWidth > 820 && text.length) o.push('under the name: ' + text[0].textContent.trim().slice(0, 40));
      for (const e of document.querySelectorAll('img')) { e.loading = 'eager'; await e.decode().catch(() => o.push('picture missing: ' + e.currentSrc)); }
      if (document.documentElement.scrollWidth > width) o.push('wider than the screen: ' + document.documentElement.scrollWidth);
      for (const e of document.querySelectorAll('h1,h2,p,span,b,svg text')) { if (!sees(e) || e.closest('.rail,.loggia')) continue; const r = R(e); if (r.right > width + 1 || r.left < -1) o.push('off the side: ' + e.textContent.trim().slice(0, 40)); }
      for (const e of document.querySelectorAll('a,button,input,summary')) { if (!sees(e)) continue; e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); await new Promise(requestAnimationFrame); if (!sees(e)) continue; const r = R(e), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (!e.contains(t) && !t?.contains(e)) o.push('covered: ' + (e.textContent || e.id).trim().slice(0, 30) + ' by ' + (t?.className || t?.tagName)); if (matchMedia('(pointer: coarse)').matches && r.height < 43.5) o.push('small: ' + (e.textContent || e.id).trim().slice(0, 30) + ' ' + Math.round(r.height)); }
      scrollTo(0, 0); return o;
    }, width)) say(`${at}: ${s}`);
    if (out) { await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${name}-${at.replace('.html', '')}-full.jpg`, type: 'jpeg', quality: 70, fullPage: true }); }
  }
  await c.close();
}
console.log(bad ? `${bad} to fix` : 'all pages good'); await b.close(); process.exit(bad ? 1 : 0);
