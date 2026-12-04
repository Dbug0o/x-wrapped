// node record_story.js -> /workspace/x-wrapped-preview/story_demo.webm (then ffmpeg -> mp4). Plays the whole story with auto-advance.
const { chromium } = require('playwright-core'); const fs = require('fs');
(async () => {
  const dir = '/tmp/xw_video'; fs.rmSync(dir, { recursive: true, force: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 540, height: 960 }, recordVideo: { dir, size: { width: 540, height: 960 } } });
  const pg = await ctx.newPage();
  await pg.goto('http://localhost:5173/report.html?handle=DBug0o&lang=en&dur=3600&shot=1'); await pg.waitForSelector('body[data-ready]');
  await pg.waitForFunction(() => document.getElementById('stage').dataset.slide === 'final', null, { timeout: 90000 });
  await pg.waitForTimeout(3500);
  await ctx.close(); await b.close();
  const f = fs.readdirSync(dir).find((x) => x.endsWith('.webm')); fs.copyFileSync(dir + '/' + f, '/workspace/x-wrapped-preview/story_demo.webm');
})();
