// X Wrapped story: full-screen vertical slides, auto-advance with progress bars, tap / click / arrow keys.
const handle = (params.get('handle') || '').replace(/^@/, '');
const BASE_DUR = +(params.get('dur') || 0) || 0;       // ?dur=3500 speeds the demo up
const stage = document.getElementById('stage');
let R = null, slides = [], idx = 0, elapsed = 0, slideReady = true, enterToken = 0, paused = false, last = 0, raf = 0, holdTimer = 0, held = false;

const GRAD = {
  intro: ['#1030ff', '#7a1bff', '#00c8ff'], posts: ['#ff2d95', '#ff7a18', '#ffc400'], likes: ['#00e0a4', '#0a8cff', '#5a2bff'], best: ['#ffe000', '#ff9a00', '#ff3d2e'],
  rhythm: ['#7a2bff', '#d500c8', '#ff3d7a'], contact: ['#00e5ff', '#43f0b0', '#b6ff6a'], fans: ['#ff5a2f', '#e0207a', '#7a1bff'], comment: ['#fff04a', '#ffae2e', '#ff5d5d'],
  orbit: ['#050a2a', '#0f2a9a', '#06103a'], vibe: ['#a02bff', '#4a00e0', '#0a1fd0'], honest: ['#0fb49a', '#1479c8', '#2a2bc8'], final: ['#02040f', '#0b1a66', '#1a0a4a'],
};
const DARK = new Set(['posts', 'best', 'contact', 'comment']); // slides with dark text on bright backgrounds
// Slide timings are the original pace (pre-slowdown). The orbit slide gets +2 s so the circle can finish forming.
const yearMode = () => R.coverage && R.coverage.mode === 'year';
const monthName = (m, style = 'long') => new Intl.DateTimeFormat(LANG === 'fr' ? 'fr-CA' : 'en-US', { month: style, timeZone: 'UTC' }).format(new Date(Date.UTC(R.year || 2026, m - 1, 1)));
const dayName = (iso) => new Intl.DateTimeFormat(LANG === 'fr' ? 'fr-CA' : 'en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
const stat = (id) => R.key_stats.find((s) => s.id === id);
const d = (n) => `--d:${(n * 0.18).toFixed(2)}s`;
const count = (v, fmt, delay = 0.35) => h('span', { 'data-count': v, 'data-fmt': fmt || 'int', 'data-delay': delay }, '0');
const bin = (seed) => { let s = ''; for (let i = 0; i < 40; i++) { let row = ''; for (let j = 0; j < 30; j++) row += ((i * 31 + j * 17 + seed * 7 + (i * j) % 5) % 3 ? '1' : '0') + ' '; s += row + '\n'; } return s; };

function slide(id, seed, children, cls = '') {
  const g = GRAD[id];
  return h('div', { class: `slide ${DARK.has(id) ? 'dark' : ''} ${cls}`, style: `--g1:${g[0]};--g2:${g[1]};--g3:${g[2]}` },
    h('div', { class: 'bg' }), h('div', { class: 'bin' }, bin(seed)), h('div', { class: 'scan' }), h('div', { class: 'content' }, children));
}
const glitch = (txt, cls = 'huge') => h('div', { class: cls + ' slam' }, h('span', { class: 'glitch', 'data-text': txt }, txt));

function buildSlides() {
  const p = R.profile, S = [];
  const sample = !yearMode(), y = R.year || new Date().getFullYear();
  const wp = R.window.posts, spanDays = Math.max(1, (new Date(wp.to) - new Date(wp.from)) / 864e5);
  const wide = sample && spanDays > 200; // a sample of days spread over the whole year (not a recent window)
  const yDays = Math.max(1, ((R.coverage && R.coverage.to ? new Date(R.coverage.to) : new Date()) - new Date(Date.UTC(y, 0, 1))) / 864e5);
  const postsStat = stat('posts'), likesStat = stat('likes'), viewsStat = stat('views');
  // 1 intro
  S.push({ id: 'intro', dur: 5000, build: () => slide('intro', 1, [
    h('div', { class: 'k a', style: d(0) }, `${y} · ${t('s_intro_k')}`),
    h('div', { class: 'ava pop', style: d(1) }, h('i'), h('i'), h('i'), h('img', { src: avatarSrc(p.avatar_url), alt: '' })),
    glitch(t('s_intro_t', y)),
    h('div', { class: 'mid a', style: d(4) }, nm(p.name)),
    h('div', { class: 'sub a', style: d(5) }, '@' + p.username + ' · ' + t('s_intro_s')),
    sample && R.coverage ? h('div', { class: 'chip warn a', style: d(7) }, '◌ ' + loc(R.coverage.note)) : null], 'intro') });
  // 2 posts
  S.push({ id: 'posts', dur: 5200, build: () => { const per = postsStat.value / (sample ? spanDays : yDays); return slide('posts', 2, [
    h('div', { class: 'k a' }, t('s_posts_a')),
    h('div', { class: 'big slam', style: d(1) }, count(postsStat.value)),
    h('div', { class: 'mid a', style: d(3) }, wide ? t('s_posts_b2', y) : t('s_posts_b', y, sample)),
    h('div', { class: 'sub a', style: d(5) }, wide ? t('s_posts_c2') : t('s_posts_c', per >= 10 ? Math.round(per) : per.toFixed(1))),
    sample && R.coverage ? h('div', { class: 'chip warn a', style: d(6) }, '◌ ' + (wide ? t('cov_sample2') : t('cov_sample'))) : null]); } });
  // 3 likes + views
  S.push({ id: 'likes', dur: 5600, build: () => slide('likes', 3, [
    h('div', { class: 'k a' }, loc(likesStat.label)),
    h('div', { class: 'big slam', style: d(1) }, count(likesStat.value)),
    h('div', { class: 'mid a', style: d(3) }, t('s_likes_b')),
    viewsStat ? h('div', { class: 'huge m a', style: d(4) + ';font-size:calc(var(--u)*54px)' }, count(viewsStat.value, 'int', 0.9)) : null,
    viewsStat ? h('div', { class: 'sub a', style: d(5) }, loc(viewsStat.label).toLowerCase()) : null,
    h('div', { class: 'chip a', style: d(6) }, t('s_likes_c', (likesStat.value / Math.max(1, R.window.posts.count)).toFixed(1)))]) });
  // 4 best post
  const bp = R.best_posts.by_likes[0];
  if (bp) S.push({ id: 'best', dur: 6200, build: () => { const { text, had } = cleanText(bp.text); return slide('best', 4, [
    h('div', { class: 'k a' }, t('s_best_k')),
    h('div', { class: 'xpost pop', style: d(2) },
      h('div', { class: 'hd' }, h('img', { src: avatarSrc(p.avatar_url), alt: '' }), h('div', null, h('b', null, nm(p.name)), h('span', null, '@' + p.username + ' · ' + fmtDate(bp.created_at)))),
      h('div', { class: 'tx' }, text || '…'), had ? h('div', { class: 'media' }, '▶ ' + t('media').toUpperCase()) : null,
      h('div', { class: 'mt' }, h('span', null, '♥ ', h('b', null, count(bp.metrics.likes, 'int', 1.1))), h('span', null, '◉ ', h('b', null, fmtNum(bp.metrics.views))), h('span', null, '↩ ', h('b', null, fmtNum(bp.metrics.replies))))),
    h('div', { class: 'sub a', style: d(8) }, `${fmtNum(bp.metrics.likes)} ${t('likes')} · ${fmtNum(bp.metrics.views)} ${t('views')}`)]); } });
  // 5 rhythm
  S.push({ id: 'rhythm', dur: 6800, build: () => {
    let head, bars, labs, extra = [];
    if (R.monthly && R.best_month) {
      const mo = R.monthly, byLikes = R.best_month.basis === 'likes' && R.best_month.likes != null, max = Math.max(1, ...mo.map((m) => (byLikes ? m.likes : m.posts) || 0));
      head = [h('div', { class: 'k a' }, t('s_month_k')), h('div', { class: 'big m slam', style: d(1) }, h('span', { class: 'glitch', 'data-text': monthName(R.best_month.month).toUpperCase() }, monthName(R.best_month.month).toUpperCase())),
        h('div', { class: 'mid a', style: d(3) }, count(byLikes ? R.best_month.likes : R.best_month.posts), ' ' + (byLikes ? t('likes') : t('s_month_b')))];
      bars = mo.map((m) => ({ v: (byLikes ? m.likes : m.posts) / max, top: m.month === R.best_month.month })); labs = mo.map((m) => monthName(m.month, 'narrow'));
      if (R.streak) extra.push(h('div', { class: 'chip a', style: d(9) }, '🔥 ' + t('s_streak', R.streak.days)));
      if (wide) extra.push(h('div', { class: 'chip warn a', style: d(9) }, '◌ ' + t('s_sample_hint2')));
    } else {
      const days = R.activity.by_day, bd = R.activity.busiest_day || days.reduce((a, b) => (b.posts > a.posts ? b : a), days[0]); const max = Math.max(1, ...days.map((x) => x.posts));
      head = [h('div', { class: 'k a' }, t('s_day_k')), h('div', { class: 'big m slam', style: d(1) }, h('span', { class: 'glitch', 'data-text': dayName(bd.date).toUpperCase() }, dayName(bd.date).toUpperCase())),
        h('div', { class: 'mid a', style: d(3) }, count(bd.posts), ' ' + t('s_month_b'))];
      bars = days.map((x) => ({ v: x.posts / max, top: x.date === bd.date })); labs = days.map((x) => fmtDate(x.date));
      extra.push(h('div', { class: 'chip warn a', style: d(9) }, '◌ ' + t('s_sample_hint')));
    }
    return slide('rhythm', 5, [...head, h('div', { class: 'a', style: d(4) }, h('div', { class: 'mbars' }, bars.map((b, i) => h('div', null, h('i', { class: b.top ? 'top' : '', 'data-h': Math.max(3, b.v * 100), style: `transition-delay:${0.5 + i * 0.07}s` })))), h('div', { class: 'mlab' }, labs.map((l) => h('span', null, l)))), ...extra]); } });
  // 6 top contact
  const c0 = R.top_contacts[0];
  if (c0) S.push({ id: 'contact', dur: 5600, build: () => slide('contact', 6, [
    h('div', { class: 'k a' }, t('s_contact_k')),
    h('img', { class: 'pbig pop', style: d(1), src: avatarSrc(c0.avatar_url), alt: '' }),
    h('div', { class: 'huge slam', style: d(3) }, h('span', { class: 'glitch', 'data-text': nm(c0.name) }, nm(c0.name))),
    h('div', { class: 'sub a', style: d(4) }, '@' + c0.username),
    h('div', { class: 'big m a', style: d(5) + ';font-size:calc(var(--u)*84px)' }, count(c0.interactions, 'int', 1)),
    h('div', { class: 'sub a', style: d(6) }, t('s_contact_b', fmtNum(c0.interactions)).replace(fmtNum(c0.interactions) + ' ', '')),
    c0.mentioned_you_back ? h('div', { class: 'chip a', style: d(7) }, t('s_contact_c', c0.mentioned_you_back)) : null], 'center-t') });
  // 7 podium
  if (R.top_engagers.length >= 3) S.push({ id: 'fans', dur: 6200, build: () => { const E = R.top_engagers.slice(0, 3), order = [1, 0, 2], max = E[0].mentions_of_you; return slide('fans', 7, [
    h('div', { class: 'k a' }, t('s_fans_k')),
    h('div', { class: 'podium' }, order.map((i, k) => { const e = E[i]; const hh = 24 + 44 * (e.mentions_of_you / max); return h('div', { class: 'col a' + (i === 0 ? ' f' : ''), style: d(2 + (i === 0 ? 3 : i === 1 ? 1 : 2)).replace('--d:', '--d:') },
      h('img', { src: avatarSrc(e.avatar_url), alt: '' }), h('div', { class: 'nm' }, '@' + e.username), h('div', { class: 'blk', 'data-h': hh, style: `transition-delay:${0.9 + (2 - i) * 0.45}s;color:${i === 0 ? '#e0207a' : '#2a0a24'}` }, h('b', null, i + 1 === 1 ? '1' : String(i + 1)), h('span', null, `${fmtNum(e.mentions_of_you)} ${t('s_fans_b')}`))); }))]); } });
  // 8 best comment
  const bc = R.best_comments[0];
  if (bc) S.push({ id: 'comment', dur: 6200, build: () => { const q = cleanText(bc.text).text.replace(/^(@\w+\s+)+/, '') || '…'; return slide('comment', 8, [
    h('div', { class: 'k a' }, t('s_comment_k')),
    h('div', { class: 'bubble pop', style: d(2) }, '“' + q + '”'),
    h('div', { class: 'byline a', style: d(5) }, h('img', { src: avatarSrc(bc.author.avatar_url), alt: '' }), h('div', null, h('b', null, nm(bc.author.name)), h('span', null, '@' + bc.author.username + ' · ' + fmtNum(bc.metrics.likes) + ' ' + t('likes'))))]); } });
  // 9 orbit
  const members = R.interaction_circle.rings.reduce((a, r) => a + r.members.length, 0);
  S.push({ id: 'orbit', dur: 8800, build: () => { const el = circleEl(R.interaction_circle.rings, p.avatar_url); return slide('orbit', 9, [
    h('div', { class: 'k a' }, t('s_orbit_k')), h('div', { class: 'huge a', style: d(1) }, h('span', { class: 'glitch', 'data-text': t('s_orbit_k') }, t('s_orbit_k'))),
    h('div', { class: 'orbit', 'data-orbit': 1 }, el), h('div', { class: 'sub a', style: d(9) + ';text-align:center;align-self:center' }, t('s_orbit_b', members))]); } });
  // 10 vibe
  S.push({ id: 'vibe', dur: 6000, build: () => slide('vibe', 10, [
    h('div', { class: 'k a' }, t('s_vibe_k')), glitch(loc(R.persona.title), 'huge'),
    h('div', { class: 'mid a', style: d(4) + ';font-weight:500;font-size:calc(var(--u)*27px)' }, loc(R.persona.tagline))]) });
  // 11 honest
  const A = R.analysis;
  S.push({ id: 'honest', dur: 9500, build: () => slide('honest', 11, [
    h('div', { class: 'k a' }, t('s_honest_k')),
    ...A.what_works.slice(0, 2).map((x, i) => h('div', { class: 'pt a', style: d(2 + i * 2) }, h('small', null, t('works')), loc(x))),
    A.what_to_try[0] ? h('div', { class: 'pt try a', style: d(6) }, h('small', null, t('s_try')), loc(A.what_to_try[0])) : null]) });
  // 12 final
  S.push({ id: 'final', dur: Infinity, build: () => slide('final', 12, [
    h('div', { class: 'k a' }, `${y} · ${t('s_wrap_k')}`),
    h('div', { class: 'cardfit pop', style: d(1) }, cardEl(R)),
    h('div', { class: 'btns a', style: d(4) },
      h('button', { class: 'btn', 'data-xw-dlvideo': '1', onclick: (e) => { e.stopPropagation(); downloadStoryVideo(e.currentTarget); } }, h('span', null, '⬇ '), h('span', { class: 'lbl' }, t('dl_video'))),
      h('button', { class: 'btn ghost', 'data-xw-postx': '1', onclick: (e) => { e.stopPropagation(); postStoryToX(e.currentTarget); } }, h('span', { class: 'lbl' }, t('share_x'))),
      h('button', { class: 'btn ghost', onclick: (e) => { e.stopPropagation(); go(0); } }, '↻ ' + t('s_watch_again')),
      h('a', { class: 'btn ghost', href: 'full.html?handle=' + p.username + '&lang=' + LANG, onclick: (e) => e.stopPropagation() }, t('s_full') + ' →'))], 'final') });
  return S;
}

// ---------- engine ----------
function setU() { const w = stage.getBoundingClientRect().width; stage.style.setProperty('--u', (w / 540).toFixed(4)); }
function animateCounts(root) {
  root.querySelectorAll('[data-count]').forEach((el) => {
    const target = +el.dataset.count, fmt = el.dataset.fmt, delay = +el.dataset.delay * 1000, dur = 1500; const t0 = performance.now() + delay;
    const fmtv = (v) => fmt === 'percent' ? v.toFixed(2) + '%' : fmtNum(Math.round(v));
    const tick = (now) => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (now - t0) / dur)); el.textContent = fmtv(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
    el.textContent = fmtv(0); requestAnimationFrame(tick);
  });
}
function runReveals(root) {
  // grow bars / podium, pop the orbit avatars one by one
  setTimeout(() => { root.querySelectorAll('[data-h]').forEach((el) => { el.style.height = el.dataset.h + '%'; }); }, 60);
  const orb = root.querySelector('[data-orbit]');
  if (orb) {
    const rings = [...orb.querySelectorAll('.ring')], ms = [...orb.querySelectorAll('.m')], ctr = orb.querySelector('.ctr'), svg = orb.querySelector('svg');
    setTimeout(() => ctr.classList.add('on'), 300); rings.forEach((r, i) => setTimeout(() => r.classList.add('on'), 600 + i * 300)); setTimeout(() => svg.classList.add('on'), 900);
    ms.forEach((m, i) => setTimeout(() => m.classList.add('on'), 900 + i * 110));
  }
}
function chrome() {
  stage.querySelectorAll('.bars,.topbar,.pausedtag,.taphint,.credit').forEach((e) => e.remove());
  const p = R.profile;
  stage.append(
    h('div', { class: 'bars' }, slides.map(() => h('i', null, h('b')))),
    h('div', { class: 'topbar' }, h('div', { class: 'who' }, h('img', { src: avatarSrc(p.avatar_url), alt: '' }), '@' + p.username), langSwitch(() => { slides = buildSlides(); chrome(); enter(idx, true); })),
    h('div', { class: 'pausedtag' }, t('paused')), creditEl(false));
}
function bars() { const b = stage.querySelectorAll('.bars i b'); b.forEach((el, i) => { const dur = slides[i].dur; el.style.width = i < idx ? '100%' : i === idx ? (isFinite(dur) ? Math.min(100, (elapsed / dur) * 100) : 100) + '%' : '0%'; }); }
function enter(i, keepTime) {
  idx = Math.max(0, Math.min(slides.length - 1, i)); if (!keepTime) elapsed = 0;
  stage.querySelectorAll('.slide').forEach((e) => e.remove());
  const el = slides[idx].build(); stage.prepend(el); el.dataset.id = slides[idx].id;
  stage.dataset.slide = slides[idx].id; stage.dataset.idx = idx;
  if (idx < slides.length - 1 && !el.querySelector('.taphint')) stage.append(h('div', { class: 'taphint' }, t('tap')));
  else stage.querySelectorAll('.taphint').forEach((e) => e.remove());
  animateCounts(el); bars();
  if (slides[idx] && slides[idx].id === 'final' && typeof xwRefreshVideoButtons === 'function') queueMicrotask(xwRefreshVideoButtons);
  // hold the clock and the avatar pop-ins until this slide's images are loaded (max 3 s), so nothing is cut short on slow connections
  const token = ++enterToken, imgs = [...el.querySelectorAll('img')].filter((i) => !i.complete);
  if (!imgs.length) { slideReady = true; runReveals(el); }
  else { slideReady = false; Promise.race([Promise.all(imgs.map((i) => new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }))), new Promise((r) => setTimeout(r, 3000))]).then(() => { if (token !== enterToken) return; slideReady = true; runReveals(el); }); }
}
function go(i) {
  if (window.__xwRecording && slides[idx] && slides[idx].id === 'final' && i !== idx) return;
  stage.querySelectorAll('.taphint').forEach((e) => e.remove()); enter(i);
}
const next = () => go(Math.min(slides.length - 1, idx + 1)), prev = () => go(Math.max(0, idx - 1));
function loop(now) {
  if (!last) last = now; const dt = now - last; last = now;
  if (!paused && R && slideReady) { const dur = slides[idx].dur * (BASE_DUR ? BASE_DUR / 6000 : 1); if (isFinite(dur)) { elapsed += dt; if (elapsed >= dur) { if (idx < slides.length - 1) { go(idx + 1); } } } }
  if (R) { const dur = slides[idx].dur * (BASE_DUR ? BASE_DUR / 6000 : 1); const b = stage.querySelectorAll('.bars i b'); b.forEach((el, i) => { const dd = slides[i].dur * (BASE_DUR ? BASE_DUR / 6000 : 1); el.style.width = i < idx ? '100%' : i === idx ? (isFinite(dd) ? Math.min(100, (elapsed / dd) * 100) : 100) + '%' : '0%'; }); }
  raf = requestAnimationFrame(loop);
}
function bind() {
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button,a,.lang')) return; held = false; holdTimer = setTimeout(() => { held = true; paused = true; stage.classList.add('paused'); }, 220); });
  const up = (e) => { clearTimeout(holdTimer); if (e.target.closest && e.target.closest('button,a,.lang')) return; if (held) { held = false; paused = false; stage.classList.remove('paused'); return; }
    if (!R) return; const r = stage.getBoundingClientRect(); (e.clientX - r.left < r.width * 0.33 ? prev : next)(); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', () => { clearTimeout(holdTimer); paused = false; held = false; stage.classList.remove('paused'); });
  addEventListener('keydown', (e) => { if (!R) return; if (['ArrowRight', ' ', 'Enter', 'PageDown'].includes(e.key)) { e.preventDefault(); next(); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); } else if (e.key === 'p') { paused = !paused; stage.classList.toggle('paused', paused); } });
  addEventListener('resize', setU);
}
function loadingView() { stage.replaceChildren(h('div', { class: 'slide', style: '--g1:#1030ff;--g2:#7a1bff;--g3:#00c8ff' }, h('div', { class: 'bg' }), h('div', { class: 'bin' }, bin(3)), h('div', { class: 'loadwrap' }, h('div', { class: 'loader' }, h('h2', null, '@' + handle), h('div', { class: 'bin', style: 'position:static;animation:none;color:#fff;font-size:calc(var(--u)*15px)' }, t('loading') + '…'), h('div', { class: 'bar' }, h('i')))))); }
function errorView(msg) { stage.replaceChildren(h('div', { class: 'slide', style: '--g1:#2a0a3a;--g2:#10163a;--g3:#050816' }, h('div', { class: 'bg' }), h('div', { class: 'loadwrap' }, h('div', { class: 'errbox', style: 'padding:24px' }, h('h2', null, t('errTitle')), h('p', null, loc(msg)), h('div', { class: 'btns' }, h('a', { class: 'btn', href: './' }, t('back')), h('a', { class: 'btn ghost', href: 'report.html?handle=DBug0o' }, t('trySample'))))))); }
async function start() {
  setU(); bind(); loadingView();
  const res = await loadReport(handle);
  if (res.error && res.error.code === 'demo_only') {
    const app = h('div', { class: 'wrap', id: 'app' });
    document.getElementById('stage').replaceWith(app);
    return paintDemoOnlyPage(app, handle);
  }
  if (res.error) return errorView(res.error.message);
  R = res.report; document.title = `@${R.profile.username} · ${R.year} · X Wrapped`;
  slides = buildSlides(); stage.replaceChildren(); chrome();
  const startAt = +(params.get('slide') || 0); enter(startAt);
  if (params.get('pause')) { paused = true; stage.classList.add('paused'); }
  if (params.get('shot')) document.body.classList.add('shot'); document.body.dataset.ready = '1'; raf = requestAnimationFrame(loop);
  if (!params.get('shot') && !params.get('norecord') && startAt === 0 && typeof xwStartBackgroundRecord === 'function') xwStartBackgroundRecord();
  if (slides[idx] && slides[idx].id === 'final' && typeof xwRefreshVideoButtons === 'function') queueMicrotask(xwRefreshVideoButtons);
}
start();
