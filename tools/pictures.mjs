// Plays the real piazza and photographs it, for the pages around it.
// Serve the folder on port 8123, then: node tools/pictures.mjs [laptop|phone|stops|extra]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const which = process.argv[2] || 'laptop', phone = which === 'phone', out = process.env.OUT || 'shots'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: phone ? { width: 390, height: 700 } : { width: 1200, height: 750 }, deviceScaleFactor: phone ? 1.6 : 1, hasTouch: phone, isMobile: phone, acceptDownloads: true })).newPage();
await p.route('https://amogh-code.github.io/signature.js', r => r.fulfill({ body: '', contentType: 'text/javascript' }));
const run = s => p.evaluate(s => { for (let i = 0; i < s * 20; i++) lab.tick(.05, false); }, s), go = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(450); };
const paint = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => { lab.R.last = null; lab.tick(.001); r(); })));
const shot = async n => { await paint(); await p.screenshot({ path: `${out}/${n}${phone ? '-p' : ''}.png` }); };
await p.goto('http://localhost:8123/play.html?step'); await p.waitForFunction('window.lab'); await p.waitForTimeout(600); await run(1);
if (which === 'extra') { // the same street through two eyes, with nothing drawn on top
  for (const [n, w, h, wide, hz] of [['eye', 1500, 900, 21, -.42], ['eye-p', 780, 900, 11, -.2]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    for (const [e, k] of [['calm', .03], ['now', .75]]) { const u = await p.evaluate(([k, wide, hz]) => { const c = lab.cam; lab.see.pulled = 0; lab.see.lk = Math.log(k); lab.tick(.05, false); c.lk.set(Math.log(k)); c.wide.set(wide); c.horizon.set(hz); c.wide.to = wide; c.horizon.to = hz; lab.R.last = null; lab.tick(.0001); return document.querySelector('#stage').toDataURL('image/png'); }, [k, wide, hz]); writeFileSync(`${out}/${n}-${e}.png`, Buffer.from(u.split(',')[1], 'base64')); } }
} else if (which === 'stops') { // each stop with the buttons hidden, for the arches
  await p.setViewportSize({ width: 720, height: 790 }); await p.addStyleTag({ content: 'main,nav,#sound{display:none!important}' }); await p.evaluate(() => lab.see.enter()); await p.evaluate(() => lab.see.pull(-2.4)); await run(2); await shot('stop-pull');
  await go('lens'); await p.evaluate(() => lab.cam.wide.to = 12); await run(1); await shot('stop-lens');
  await go('rescue'); await p.evaluate(() => { lab.rescue.load(4); lab.cam.wide.to = 22; }); await run(2); await shot('stop-rescue');
  await go('crowd'); await p.waitForFunction('lab.plaza.who.length'); await p.evaluate(() => lab.cam.wide.to = 34); await run(20); await shot('stop-crowd');
  await go('end'); await run(2); await shot('stop-end');
} else {
  await p.evaluate(() => lab.see.pull(-2.6)); await run(2); await shot('pull');
  await p.evaluate(() => lab.see.pull(2)); await run(2); await p.click('#go'); await run(3); await shot('caught');
  await go('lens'); await run(1); await shot('lens'); for (let i = 0; i < 10; i++) { await p.click(i % 3 ? '#soon' : '#later'); await run(.2); } await run(2);
  await go('rescue'); await p.evaluate(() => lab.rescue.load(4)); await run(1); await p.evaluate(() => { lab.rescue.tools = [{ kind: 'little', at: 9 }]; }); await run(1); await shot('rescue'); await p.click('#run'); await run(3); for (let i = 0; i < 400 && !(await p.evaluate(() => lab.rescue.run?.won > .95)); i++) await run(.05); await shot('made-it');
  await go('crowd'); await p.waitForFunction('lab.plaza.who.length'); await run(20); await shot('crowd');
  await go('end'); await run(2); await shot('end');
  if (!phone) { const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); await d.saveAs(`${out}/my-lens.jpg`); }
}
await b.close();
