// node record_story.js -> /workspace/x-wrapped-preview/story_demo.webm (then ffmpeg -> mp4). Plays the whole story with auto-advance.
const { chromium } = require('playwright-core'); const fs = require('fs');
(async () => {
  const dir = '/tmp/xw_video'; fs.rmSync(dir, { recursive: true, force: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 540, height: 960 }, recordVideo: { dir, size: { width: 540, height: 960 } } });
  const pg = await ctx.newPage();
  await pg.goto('http://localhost:5173/report.html?handle=DBug0o&lang=en&shot=1'); await pg.waitForSelector('body[data-ready]');
  const timings = await pg.evaluate(() => slides.map((x) => [x.id, x.dur]));
  console.log(JSON.stringify(timings), 'total s =', timings.reduce((a, b) => a + (isFinite(b[1]) ? b[1] : 0), 0) / 1000);
  // sample the orbit slide every 250 ms: report avatars visible vs total just before it advances
  const orbitLog = []; const poll = setInterval(async () => { try { const r = await pg.evaluate(() => { const st = document.getElementById('stage'); if (st.dataset.slide !== 'orbit') return null; const m = st.querySelectorAll('.circle .m'); return [m.length, st.querySelectorAll('.circle .m.on').length, Math.round(elapsed)]; }); if (r) orbitLog.push(r); } catch (e) {} }, 250);
  await pg.waitForFunction(() => document.getElementById('stage').dataset.slide === 'final', null, { timeout: 240000 });
  await pg.waitForTimeout(3500); clearInterval(poll);
  const full = orbitLog.find((r) => r[1] === r[0]); console.log('orbit: total avatars', orbitLog[0][0], '| all visible at elapsed ms', full && full[2], '| last sample before advance', JSON.stringify(orbitLog[orbitLog.length - 1]), '| hold after full ms', full && orbitLog[orbitLog.length - 1][2] - full[2]);
  await ctx.close(); await b.close();
  const f = fs.readdirSync(dir).find((x) => x.endsWith('.webm')); fs.copyFileSync(dir + '/' + f, '/workspace/x-wrapped-preview/story_demo.webm');
})();
