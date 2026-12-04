// node shoot.js  (server must run on :5173) -> /workspace/x-wrapped-preview/*.png
const { chromium } = require('playwright-core');
const OUT = '/workspace/x-wrapped-preview/';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, acceptDownloads: true });
  const pg = await ctx.newPage(); pg.on('console', (m) => m.type() === 'error' && console.log('console:', m.text())); pg.on('pageerror', (e) => console.log('pageerror', e.message));
  await pg.goto('http://localhost:5173/?lang=en'); await pg.waitForTimeout(1500);
  await pg.screenshot({ path: OUT + 'landing.png', fullPage: true });
  await pg.goto('http://localhost:5173/full.html?handle=DBug0o&lang=en&shot=1'); await pg.waitForSelector('body[data-ready]'); await pg.waitForTimeout(1800);
  await pg.screenshot({ path: OUT + 'report_sample.png', fullPage: true });
  // card via the real download button
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('text=Download card as PNG')]);
  await dl.saveAs(OUT + 'card_sample.png');
  // french + mobile + error state
  await pg.goto('http://localhost:5173/full.html?handle=DBug0o&lang=fr&shot=1'); await pg.waitForSelector('body[data-ready]'); await pg.waitForTimeout(1500);
  await pg.screenshot({ path: OUT + 'report_sample_fr_top.png', clip: { x: 0, y: 0, width: 1280, height: 1100 } });
  await pg.goto('http://localhost:5173/report.html?handle=someone&lang=en'); await pg.waitForTimeout(1500);
  await pg.screenshot({ path: OUT + 'report_error_state.png' });
  await b.close();
})();
