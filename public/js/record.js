// Client-side story recorder + X share. No server, no OAuth, nothing posted on anyone's behalf.
// Prefers an H.264 MP4 (X-uploadable). Falls back to WebM if the browser cannot encode MP4.
const XW_W = 540, XW_H = 960, XW_FPS = 12, XW_FINAL_HOLD = 2500;
const XW_DB = 'xw-videos', XW_STORE = 'videos';

function xwSiteLink() {
  const o = location.origin || '';
  if (/^https?:/.test(o) && !/localhost|127\.0\.0\.1/.test(o)) return new URL('.', document.baseURI).href;
  return 'https://github.com/Dbug0o/x-wrapped';
}
function xwShareText(year) {
  const y = year || (window.R && R.year) || new Date().getFullYear();
  return t('share_text', y) + '\n' + xwSiteLink();
}
function xwDownloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function xwSetLabel(btn, text, busy) {
  if (!btn) return;
  if (busy != null) btn.disabled = !!busy;
  if (text == null) return;
  const lbl = btn.querySelector('.lbl');
  const sm = btn.querySelector('.lbl-sm');
  if (lbl) lbl.textContent = text;
  if (sm) sm.textContent = busy ? text : (sm.dataset.short || sm.textContent);
  if (!lbl && !sm) btn.childNodes.forEach((n) => { if (n.nodeType === 3) n.textContent = text; });
}

function xwIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(XW_DB, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(XW_STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function xwSaveVideo(rec) {
  window.__xwVideo = rec;
  try {
    const db = await xwIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(XW_STORE, 'readwrite');
      tx.objectStore(XW_STORE).put(rec, rec.handle);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (e) { console.warn('xw idb save', e); }
}
async function xwLoadVideo(handle) {
  if (window.__xwVideo && window.__xwVideo.handle === handle) return window.__xwVideo;
  try {
    const db = await xwIdb();
    const rec = await new Promise((resolve, reject) => {
      const tx = db.transaction(XW_STORE, 'readonly');
      const r = tx.objectStore(XW_STORE).get(handle);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => reject(r.error);
    });
    db.close();
    if (rec && rec.blob) { window.__xwVideo = rec; return rec; }
  } catch (e) {}
  return null;
}

function xwPickRecorderMime() {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
  const types = [
    'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  return types.find((x) => MediaRecorder.isTypeSupported(x)) || '';
}
async function xwWebCodecsConfig(w, h) {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const codec of ['avc1.4d001f', 'avc1.42001f', 'avc1.42E01E']) {
    try {
      const r = await VideoEncoder.isConfigSupported({ codec, width: w, height: h, bitrate: 2_500_000, framerate: XW_FPS, avc: { format: 'avc' } });
      if (r && r.supported) return { codec, width: w, height: h, bitrate: 2_000_000, framerate: XW_FPS, avc: { format: 'avc' }, hardwareAcceleration: 'prefer-software', latencyMode: 'quality' };
    } catch (e) {}
  }
  return null;
}

const xwAvatarData = new Map();
async function xwInlineAvatars(root) {
  const imgs = [...(root || document).querySelectorAll('img')];
  await Promise.all(imgs.map(async (img) => {
    const src = img.currentSrc || img.src;
    if (!src || src.startsWith('data:') || src.startsWith('blob:')) return;
    if (xwAvatarData.has(src)) { if (img.src !== xwAvatarData.get(src)) img.src = xwAvatarData.get(src); return; }
    try {
      const r = await fetch(src);
      const b = await r.blob();
      const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
      xwAvatarData.set(src, data);
      img.src = data;
    } catch (e) {}
  }));
}
async function xwSnapshot(canvas) {
  const st = document.getElementById('stage');
  if (!st || typeof htmlToImage === 'undefined') return;
  await xwInlineAvatars(st);
  const c = await htmlToImage.toCanvas(st, {
    width: st.clientWidth,
    height: st.clientHeight,
    pixelRatio: canvas.width / Math.max(1, st.clientWidth),
    cacheBust: false,
    filter: (n) => !(n.classList && (n.classList.contains('taphint') || n.classList.contains('pausedtag') || n.classList.contains('btns') || n.classList.contains('lang'))),
  });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(c, 0, 0, canvas.width, canvas.height);
}

async function xwRecordLive(opts) {
  const hold = (opts && opts.finalHold) != null ? opts.finalHold : XW_FINAL_HOLD;
  const canvas = document.createElement('canvas');
  canvas.width = XW_W; canvas.height = XW_H;
  window.__xwRecording = true;
  document.body.classList.add('recording');
  const t0 = performance.now();
  const wc = await xwWebCodecsConfig(XW_W, XW_H);
  let result;
  try {
    if (wc) {
      result = await xwEncodeWebCodecs(canvas, wc, t0, hold);
    } else if (typeof MediaRecorder !== 'undefined') {
      result = await xwEncodeMediaRecorder(canvas, t0, hold);
    } else {
      throw Object.assign(new Error('unsupported'), { code: 'unsupported' });
    }
  } finally {
    window.__xwRecording = false;
    document.body.classList.remove('recording');
  }
  return result;
}

function xwWaitForFinal(hold) {
  return new Promise((resolve) => {
    const started = Date.now();
    let entered = 0;
    const tick = () => {
      const onFinal = typeof slides !== 'undefined' && slides[idx] && slides[idx].id === 'final' && slideReady;
      if (onFinal) {
        if (!entered) entered = Date.now();
        if (Date.now() - entered >= hold) return resolve();
      }
      if (Date.now() - started > 200000) return resolve();
      requestAnimationFrame(tick);
    };
    tick();
  });
}

async function xwEncodeWebCodecs(canvas, cfg, t0, hold) {
  const { Muxer, ArrayBufferTarget } = await import(xwUrl('vendor/mp4-muxer.mjs'));
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, video: { codec: 'avc', width: canvas.width, height: canvas.height }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let encErr = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => { try { muxer.addVideoChunk(chunk, meta); } catch (e) { encErr = e; } },
    error: (e) => { encErr = e; console.warn('xw encoder', e); },
  });
  encoder.configure(cfg);
  let n = 0, busy = false;
  const paint = async () => {
    if (busy || encoder.state !== 'configured') return;
    busy = true;
    try {
      while (encoder.state === 'configured' && encoder.encodeQueueSize > 8) {
        await new Promise((r) => setTimeout(r, 8));
      }
      if (encoder.state !== 'configured') return;
      await xwSnapshot(canvas);
      if (encoder.state !== 'configured') return;
      const ts = Math.max(0, Math.round((performance.now() - t0) * 1000));
      const frame = new VideoFrame(canvas, { timestamp: ts, duration: Math.round(1e6 / XW_FPS) });
      encoder.encode(frame, { keyFrame: n % (XW_FPS * 2) === 0 });
      frame.close();
      n++;
    } catch (e) { console.warn('xw paint', e); }
    finally { busy = false; }
  };
  const iv = setInterval(paint, 1000 / XW_FPS);
  await paint();
  await xwWaitForFinal(hold);
  clearInterval(iv);
  while (busy) await new Promise((r) => setTimeout(r, 20));
  if (encoder.state === 'configured') await paint();
  while (busy) await new Promise((r) => setTimeout(r, 20));
  try {
    if (encoder.state === 'configured') {
      while (encoder.encodeQueueSize > 0) await new Promise((r) => setTimeout(r, 10));
      await encoder.flush();
    }
  } catch (e) { console.warn('xw flush', e, encErr); }
  try { if (encoder.state !== 'closed') encoder.close(); } catch (e) {}
  muxer.finalize();
  if (n < 8) throw encErr || new Error('too few frames');
  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  return { blob, mime: 'video/mp4', ext: 'mp4', via: 'webcodecs-avc', frames: n };
}

async function xwEncodeMediaRecorder(canvas, t0, hold) {
  const mime = xwPickRecorderMime();
  if (!mime) throw Object.assign(new Error('unsupported'), { code: 'unsupported' });
  const stream = canvas.captureStream(XW_FPS);
  let rec;
  try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000 }); }
  catch (e) { rec = new MediaRecorder(stream); }
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise((res) => { rec.onstop = res; });
  rec.start(200);
  const paint = async () => { try { await xwSnapshot(canvas); } catch (e) {} };
  const iv = setInterval(paint, 1000 / XW_FPS);
  await paint();
  await xwWaitForFinal(hold);
  await paint();
  clearInterval(iv);
  rec.stop();
  await stopped;
  const used = rec.mimeType || mime;
  const isMp4 = /mp4/i.test(used);
  const blob = new Blob(chunks, { type: isMp4 ? 'video/mp4' : (used || 'video/webm') });
  return { blob, mime: blob.type, ext: isMp4 ? 'mp4' : 'webm', via: 'mediarecorder:' + used };
}

async function xwStartBackgroundRecord() {
  if (window.__xwBgStarted || window.__xwVideo) return;
  window.__xwBgStarted = true;
  window.__xwBgPromise = (async () => {
    try {
      await document.fonts.ready;
      const out = await xwRecordLive();
      const handle = (R && R.profile && R.profile.username) || 'wrapped';
      const rec = { ...out, handle, name: 'x-wrapped-' + handle + '.' + out.ext };
      await xwSaveVideo(rec);
      window.__xwRecord = { mime: rec.mime, via: rec.via, bytes: rec.blob.size, frames: rec.frames || null };
      xwRefreshVideoButtons();
      return rec;
    } catch (e) {
      console.error('xw background record', e);
      window.__xwBgError = e;
      xwRefreshVideoButtons();
      throw e;
    }
  })();
  return window.__xwBgPromise;
}

async function xwEnsureVideo(btn) {
  const handle = (window.R && R.profile && R.profile.username) || (window.__xwVideo && window.__xwVideo.handle);
  const cached = handle && await xwLoadVideo(handle);
  if (cached) return cached;
  if (window.__xwBgPromise) {
    xwSetLabel(btn, t('dl_recording'), true);
    try { return await window.__xwBgPromise; }
    finally { xwSetLabel(btn, null, false); }
  }
  if (typeof go === 'function' && window.R) {
    xwSetLabel(btn, t('dl_recording'), true);
    try {
      go(0);
      const out = await xwRecordLive();
      const h = R.profile.username;
      const rec = { ...out, handle: h, name: 'x-wrapped-' + h + '.' + out.ext };
      await xwSaveVideo(rec);
      window.__xwRecord = { mime: rec.mime, via: rec.via, bytes: rec.blob.size, frames: rec.frames || null };
      return rec;
    } finally { xwSetLabel(btn, null, false); }
  }
  if (handle) {
    location.href = 'report.html?handle=' + encodeURIComponent(handle) + (typeof LANG === 'string' ? '&lang=' + LANG : '');
    return null;
  }
  throw Object.assign(new Error('unsupported'), { code: 'unsupported' });
}

function xwRefreshVideoButtons() {
  const ready = !!(window.__xwVideo && window.__xwVideo.blob);
  const pending = !!(window.__xwBgPromise && !window.__xwVideo);
  const fail = !!window.__xwBgError && !ready;
  document.querySelectorAll('[data-xw-dlvideo]').forEach((btn) => {
    if (pending) xwSetLabel(btn, t('dl_recording'), true);
    else if (fail) xwSetLabel(btn, t('dl_video'), false);
    else xwSetLabel(btn, t('dl_video'), false);
  });
  document.querySelectorAll('[data-xw-postx]').forEach((btn) => {
    if (pending) xwSetLabel(btn, t('dl_recording'), true);
    else xwSetLabel(btn, t('share_x'), false);
  });
  document.querySelectorAll('[data-xw-player]').forEach((el) => xwMountPlayer(el));
}

async function downloadStoryVideo(btn) {
  try {
    const v = await xwEnsureVideo(btn);
    if (!v) return;
    if (v.ext !== 'mp4') alert(t('dl_video_webm'));
    xwDownloadBlob(v.blob, v.name);
    xwSetLabel(btn, t('dl_video'), false);
  } catch (e) {
    console.error(e);
    alert(t('dl_video_fail'));
    xwSetLabel(btn, t('dl_video'), false);
  }
}

function xwCanShare(file) {
  try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); }
  catch (e) { return false; }
}

async function postStoryToX(btn) {
  try {
    const v = await xwEnsureVideo(btn);
    if (!v) return;
    const text = xwShareText(window.R && R.year);
    const file = new File([v.blob], v.name, { type: v.ext === 'mp4' ? 'video/mp4' : (v.mime || 'video/webm') });
    try {
      if (xwCanShare(file)) { await navigator.share({ files: [file], text }); xwSetLabel(btn, t('share_x'), false); return; }
    } catch (e) {
      if (e && e.name === 'AbortError') { xwSetLabel(btn, t('share_x'), false); return; }
    }
    if (xwCanShare(file)) {
      xwSetLabel(btn, t('share_ready'), false);
      const once = async (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        btn.removeEventListener('click', once);
        try { await navigator.share({ files: [file], text }); }
        catch (err) { if (!err || err.name !== 'AbortError') xwFallbackPost(v, text); }
        xwSetLabel(btn, t('share_x'), false);
      };
      btn.addEventListener('click', once);
      return;
    }
    xwFallbackPost(v, text);
    xwSetLabel(btn, t('share_x'), false);
  } catch (e) {
    console.error(e);
    alert(t('dl_video_fail'));
    xwSetLabel(btn, t('share_x'), false);
  }
}

function xwFallbackPost(v, text) {
  xwDownloadBlob(v.blob, v.name);
  alert(t('share_attach'));
  window.open('https://x.com/intent/post?text=' + encodeURIComponent(text), '_blank', 'noopener');
}

function xwMountPlayer(host) {
  if (!host) return;
  const rec = window.__xwVideo;
  const handle = host.dataset.handle || (rec && rec.handle) || '';
  const storyHref = 'report.html?handle=' + encodeURIComponent(handle) + (typeof LANG === 'string' ? '&lang=' + LANG : '');
  if (rec && rec.blob) {
    const url = URL.createObjectURL(rec.blob);
    host.replaceChildren(
      h('video', { class: 'storyplay', controls: true, playsinline: true, src: url }),
    );
  } else {
    host.replaceChildren(
      h('a', { class: 'storyposter', href: storyHref }, h('span', null, '▶ ' + t('s_watch_again'))),
    );
  }
}

async function xwPrepareReportPlayer(handle) {
  await xwLoadVideo(handle);
  xwRefreshVideoButtons();
}
