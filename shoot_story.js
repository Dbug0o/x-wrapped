// node shoot_story.js -> story_01.png .. (540x960) using ?slide=N&pause=1 so each slide is captured after its animation.
const { chromium } = require('playwright-core');
const OUT = '/workspace/x-wrapped-preview/';
const which = (process.argv[2] || '0,1,3,4,6,8,9,10,11').split(',').map(Number);
const handle = process.argv[3] || 'DBug0o';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => console.log('pageerror', e.message)); pg.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  let n = 1;
  for (const s of which) {
    await pg.goto(`http://localhost:5173/report.html?handle=${handle}&lang=${process.env.LANGX || 'en'}&slide=${s}&pause=1&shot=1`); await pg.waitForSelector('body[data-ready]'); await pg.waitForTimeout(4200);
    const f = `${OUT}${process.env.PREFIX || 'story'}_${String(n++).padStart(2, '0')}.png`; await pg.screenshot({ path: f }); console.log(f);
  }
  await b.close();
})();
