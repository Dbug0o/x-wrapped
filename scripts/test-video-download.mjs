// node scripts/test-video-download.mjs
// Needs the site server (default http://127.0.0.1:5177)
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';

const BASE = process.env.XW_URL || 'http://127.0.0.1:5177';
const OUT = '/workspace/x-wrapped-preview/';
const PHASE = process.env.PHASE || 'all'; // shots | record | all
mkdirSync(OUT, { recursive: true });

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });

async function shots() {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, locale: 'en-US' });
  const pg = await ctx.newPage();
  pg.on('console', (m) => console.log('L', m.type(), m.text()));
  pg.on('pageerror', (e) => console.log('L pageerror', e.message));
  await pg.goto(BASE + '/?lang=en', { waitUntil: 'networkidle' });
  await pg.evaluate(() => localStorage.setItem('xw_lang', 'en'));
  await pg.reload({ waitUntil: 'networkidle' });
  await pg.waitForTimeout(1600);
  await pg.screenshot({ path: OUT + 'landing_en.png', fullPage: true });
  console.log('wrote landing_en.png');
  await ctx.close();

  const ctx2 = await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2, locale: 'en-US' });
  const st = await ctx2.newPage();
  st.on('console', (m) => console.log('S', m.type(), m.text()));
  st.on('pageerror', (e) => console.log('S pageerror', e.message));
  await st.goto(BASE + '/report.html?handle=DBug0o&lang=en&slide=99&norecord=1', { waitUntil: 'networkidle' });
  await st.waitForSelector('body[data-ready]');
  await st.waitForFunction(() => document.getElementById('stage')?.dataset.slide === 'final');
  await st.waitForSelector('[data-xw-dlvideo]');
  await st.waitForTimeout(2000);
  const texts = await st.evaluate(() => [...document.querySelectorAll('.btns .btn, .btns a.btn')].map((e) => e.textContent.trim()));
  console.log('end buttons:', texts);
  await st.locator('#stage').screenshot({ path: OUT + 'story_end_buttons.png' });
  console.log('wrote story_end_buttons.png');
  await ctx2.close();

  const ctx3 = await b.newContext({ viewport: { width: 1280, height: 1900 }, deviceScaleFactor: 2, locale: 'en-US' });
  const rp = await ctx3.newPage();
  rp.on('pageerror', (e) => console.log('R pageerror', e.message));
  await rp.goto(BASE + '/full.html?handle=DBug0o&lang=en&shot=1', { waitUntil: 'networkidle' });
  await rp.waitForSelector('body[data-ready]');
  await rp.waitForTimeout(1800);
  const rtexts = await rp.evaluate(() => [...document.querySelectorAll('.storyzone .btn, .cardzone .btn')].map((e) => e.textContent.trim()));
  console.log('report buttons:', rtexts);
  await rp.screenshot({ path: OUT + 'report_en.png', fullPage: false, clip: { x: 0, y: 0, width: 1280, height: 1900 } });
  console.log('wrote report_en.png (poster, pre-record)');
  await ctx3.close();
}

async function record() {
  const ctx = await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1, locale: 'en-US', acceptDownloads: true });
  const pg = await ctx.newPage();
  pg.on('console', (m) => console.log('REC', m.type(), m.text()));
  pg.on('pageerror', (e) => console.log('REC pageerror', e.message));
  const t0 = Date.now();
  await pg.goto(BASE + '/report.html?handle=DBug0o&lang=en', { waitUntil: 'networkidle' });
  await pg.waitForSelector('body[data-ready]');
  const started = await pg.evaluate(() => !!window.__xwBgStarted);
  console.log('background record started:', started, 'ms', Date.now() - t0);
  const caps = await pg.evaluate(async () => {
    const wc = typeof VideoEncoder !== 'undefined';
    let supported = null;
    if (wc) {
      try { supported = (await VideoEncoder.isConfigSupported({ codec: 'avc1.4d001f', width: 540, height: 960, bitrate: 2500000, framerate: 30, avc: { format: 'avc' } })).supported; } catch (e) { supported = String(e); }
    }
    const rec = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported;
    const types = rec ? ['video/mp4','video/webm'].filter((x) => MediaRecorder.isTypeSupported(x)) : [];
    return { wc, supported, mediaRecorderTypes: types, htmlToImage: typeof htmlToImage !== 'undefined' };
  });
  console.log('caps', JSON.stringify(caps));
  await pg.waitForFunction(() => document.getElementById('stage')?.dataset.slide === 'final', null, { timeout: 240000 });
  console.log('reached final at', ((Date.now() - t0) / 1000).toFixed(1), 's');
  const result = await pg.waitForFunction(() => {
    if (window.__xwVideo && window.__xwVideo.blob) return { ok: true, rec: window.__xwRecord, bytes: window.__xwVideo.blob.size, ext: window.__xwVideo.ext, mime: window.__xwVideo.mime };
    if (window.__xwBgError) return { ok: false, error: String(window.__xwBgError && window.__xwBgError.message || window.__xwBgError) };
    return null;
  }, null, { timeout: 120000 });
  const info = await result.jsonValue();
  console.log('record result', info, 'elapsed s', ((Date.now() - t0) / 1000).toFixed(1));
  if (!info.ok) throw new Error('background record failed: ' + info.error);

  await pg.waitForTimeout(400);
  const texts = await pg.evaluate(() => [...document.querySelectorAll('.btns .btn, .btns a.btn')].map((e) => e.textContent.trim()));
  console.log('end buttons after record:', texts);
  await pg.locator('#stage').screenshot({ path: OUT + 'story_end_buttons.png' });
  console.log('updated story_end_buttons.png after record');

  const [dl] = await Promise.all([
    pg.waitForEvent('download', { timeout: 30000 }),
    pg.click('[data-xw-dlvideo]'),
  ]);
  const suggested = dl.suggestedFilename();
  const dest = OUT + 'download_test.' + (info.ext || (suggested.endsWith('.webm') ? 'webm' : 'mp4'));
  await dl.saveAs(dest);
  console.log('saved', dest, 'suggested', suggested);
  try {
    const probe = execSync('ffprobe -v error -show_entries format=duration,format_name,size -show_entries stream=codec_name,codec_type,width,height,nb_frames,r_frame_rate,avg_frame_rate -of json ' + dest, { encoding: 'utf8' });
    console.log('ffprobe', probe);
    writeFileSync(OUT + 'download_test_ffprobe.json', probe);
  } catch (e) { console.log('ffprobe failed', e.message); }

  const rp = await ctx.newPage();
  await rp.setViewportSize({ width: 1280, height: 1900 });
  await rp.goto(BASE + '/full.html?handle=DBug0o&lang=en&shot=1', { waitUntil: 'networkidle' });
  await rp.waitForSelector('body[data-ready]');
  await rp.waitForTimeout(2000);
  const hasVideo = await rp.evaluate(() => !!document.querySelector('.storyframe video'));
  console.log('report player has video:', hasVideo);
  const rtexts = await rp.evaluate(() => [...document.querySelectorAll('.storyzone .btn, .cardzone .btn')].map((e) => e.textContent.trim()));
  console.log('report buttons:', rtexts);
  await rp.screenshot({ path: OUT + 'report_en.png', fullPage: false, clip: { x: 0, y: 0, width: 1280, height: 1900 } });
  console.log('updated report_en.png');
  await ctx.close();
}

try {
  if (PHASE === 'shots' || PHASE === 'all') await shots();
  if (PHASE === 'record' || PHASE === 'all') await record();
} finally {
  await b.close();
}
