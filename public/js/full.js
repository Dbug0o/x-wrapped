if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const handle = (params.get('handle') || '').replace(/^@/, '');
let REPORT = null, STATE = 'loading', ERR = null, ERR_CODE = null;

function secHead(title, sub, eyebrow) {
  return h('div', { class: 'sechead' }, h('div', null, h('div', { class: 'eyebrow' }, '// ' + (eyebrow || title)), h('h2', null, title)), sub ? h('p', null, sub) : null);
}
function personRow(p, i, count, countLabel, extra) {
  return h('div', { class: 'person' }, h('span', { class: 'rk' }, String(i + 1).padStart(2, '0')), h('img', { src: avatarSrc(p.avatar_url), alt: '', loading: 'lazy' }),
    h('div', { class: 'n' }, h('b', null, nm(p.name)), h('span', null, '@' + p.username + (extra ? ' · ' + extra : ''))), h('div', { class: 'c' }, fmtNum(count), h('small', null, countLabel)));
}
function monthBars(mo) {
  const max = Math.max(1, ...mo.map((m) => m.posts)); const fm = new Intl.DateTimeFormat(LANG === 'fr' ? 'fr-CA' : 'en-US', { month: 'short', timeZone: 'UTC' });
  return h('div', null, h('div', { class: 'bars', style: 'height:150px' }, mo.map((m) => h('i', { style: `height:${Math.max(2, (m.posts / max) * 100)}%`, title: `${fm.format(new Date(Date.UTC(2026, m.month - 1, 1)))}: ${fmtNum(m.posts)}` }))), h('div', { class: 'axis' }, mo.map((m) => h('span', null, fm.format(new Date(Date.UTC(2026, m.month - 1, 1))).slice(0, 3)))));
}
function postEl(p, i, withAuthor) {
  const { text, had } = cleanText(p.text), m = p.metrics;
  return h('div', { class: 'post' }, h('div', { class: 'rk' }, String(i + 1).padStart(2, '0')),
    h('div', null, h('div', null, h('span', { class: 'kd' }, t('k_' + p.kind)), had ? h('span', { class: 'kd' }, t('media')) : null, h('span', { class: 'mono', style: 'color:var(--muted);font-size:12px' }, fmtDate(p.created_at))),
      h('div', { class: 'tx', style: 'margin-top:8px' }, text || '…'),
      h('div', { class: 'mt' }, h('span', null, h('b', null, fmtNum(m.likes)), ' ' + t('likes')), h('span', null, h('b', null, fmtNum(m.views)), ' ' + t('views')), h('span', null, h('b', null, fmtNum(m.replies)), ' ' + t('replies')), h('span', null, h('b', null, fmtNum(m.reposts)), ' ' + t('reposts')))),
    h('a', { class: 'go', href: p.url, target: '_blank', rel: 'noopener' }, t('link') + ' ↗'));
}
function barChart(items, keyFn, labels, cls) {
  const max = Math.max(1, ...items.map((i) => i.posts));
  return h('div', null, h('div', { class: 'bars ' + (cls || '') }, items.map((i) => h('i', { style: `height:${Math.max(2, (i.posts / max) * 100)}%`, title: `${keyFn(i)}: ${i.posts} ${t('posts_w')} · ${fmtNum(i.likes)} ${t('likes')}` }))), h('div', { class: 'axis' }, labels.map((l) => h('span', null, l))));
}

function scaleShareCards() {
  document.querySelectorAll('.cardscale').forEach((el) => {
    const s = el.getBoundingClientRect().width / 540;
    el.style.setProperty('--s', String(s));
    el.style.height = (675 * s) + 'px';
  });
}
// ---------- page ----------
function render() {
  const app = document.getElementById('app'); app.replaceChildren();
  const nav = h('div', { class: 'nav' }, h('a', { class: 'logo', href: './' }, h('i', null, '✦'), h('span', null, 'X ', h('b', null, 'Wrapped'))), langSwitch(render));
  if (STATE === 'loading') { app.append(nav); return loading(app); }
  if (STATE === 'error') {
    if (ERR_CODE === 'demo_only') return paintDemoOnlyPage(app, handle);
    app.append(nav); return errorView(app);
  }
  const r = REPORT, p = r.profile; document.title = `@${p.username} · X Wrapped`;
  const tabs = { by_likes: t('by_likes'), by_views: t('by_views'), by_replies: t('by_replies') };
  const postsBox = h('div'); let tab = 'by_likes';
  const tabBar = h('div', { class: 'tabs' });
  const drawPosts = () => { postsBox.replaceChildren(...r.best_posts[tab].map((x, i) => postEl(x, i))); tabBar.replaceChildren(...Object.entries(tabs).map(([k, v]) => h('button', { class: k === tab ? 'on' : '', onclick: () => { tab = k; drawPosts(); } }, v))); };
  drawPosts();
  const dlBtn = h('button', { class: 'btn', onclick: () => downloadCard(dlBtn, p.username) }, h('span', null, '⬇ '), h('span', { class: 'lbl' }, t('dl')));
  const copy = h('button', { class: 'btn ghost', onclick: () => { navigator.clipboard?.writeText(location.href); copy.textContent = t('copied'); setTimeout(() => (copy.textContent = t('copy')), 1400); } }, t('copy'));
  const dlVid = h('button', { class: 'btn', 'data-xw-dlvideo': '1', onclick: () => downloadStoryVideo(dlVid) }, h('span', null, '⬇ '), h('span', { class: 'lbl' }, t('dl_video')), h('span', { class: 'lbl-sm', 'data-short': t('dl_video_short') }, t('dl_video_short')));
  const postX = h('button', { class: 'btn ghost', 'data-xw-postx': '1', onclick: () => postStoryToX(postX) }, h('span', { class: 'lbl' }, t('share_x')), h('span', { class: 'lbl-sm', 'data-short': t('share_x_short') }, t('share_x_short')));
  const player = h('div', { class: 'storyplayer', 'data-xw-player': '1', 'data-handle': p.username });
  const w = r.window;
  const circleLegend = ['both', 'out', 'in'].map((d) => h('div', { class: 'it', style: `--c:${DIR[d]}` }, h('span', { class: 'dot' }), h('div', null, h('b', null, t('lg_' + d)), h('span', null, t('lg_' + d + '_d')))));
  const a = r.analysis;
  const list = (items, c) => h('ul', { style: `--c:${c}` }, items.map((x) => h('li', null, loc(x))));
  const goShare = () => document.querySelector('.sharezone')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const based = `${t('window')} ${fmtNum(w.posts.count)} ${t('posts_w')} + ${fmtNum(w.mentions.count)} ${t('mentions_w')} · ${fmtDate(w.posts.from)} ${t('to')} ${fmtDate(w.posts.to)} · ${t('utc')}`;
  const heroTile = (s, label) => h('div', { class: 'tile' }, label, h('b', null, s ? fmtStat(s) : '—'));
  const heroVisual = h('div', { class: 'report-hero-visual', 'aria-hidden': 'true' },
    h('div', { class: 'mock report-mock' },
      h('div', { class: 'row' },
        h('img', { class: 'av', src: avatarSrc(p.avatar_url), alt: '' }),
        h('div', { class: 'who' }, h('b', null, nm(p.name)), h('span', null, '@' + p.username))),
      h('div', { class: 'tiles' },
        heroTile(statOf(r, 'posts', 0), t('card_posts')),
        heroTile(statOf(r, 'likes', 1), t('card_likes')),
        heroTile(statOf(r, 'views', 2), t('card_views')),
        heroTile(statOf(r, 'engagement', 3), t('card_eng'))),
      h('div', { class: 'mock-circle' }, circleEl(r.interaction_circle.rings.slice(0, 2), p.avatar_url, { diam: [46, 74], size: [15, 11.5] }))));
  app.append(
    h('div', { class: 'report-hero' },
      nav,
      h('div', { class: 'report-hero-body' },
        h('div', { class: 'report-hero-classic' },
          h('div', { class: 'rhead' }, h('img', { class: 'pic', src: avatarSrc(p.avatar_url), alt: '' }),
            h('div', { class: 'grow' }, h('h1', null, nm(p.name)), h('div', { class: 'meta' }, `@${p.username} · ${fmtNum(p.followers)} followers`),
              h('div', { class: 'meta' }, based)),
            h('a', { class: 'btn ghost', href: './' }, t('back'))),
          r.coverage ? h('div', { class: 'covr ' + r.coverage.mode }, h('b', null, r.coverage.mode === 'year' ? '● ' + t('cov_year') : '◌ ' + t('cov_sample')), ' ', loc(r.coverage.note), ' ', h('a', { href: 'report.html?handle=' + p.username }, t('back_story'))) : null,
          h('div', { class: 'persona' }, h('div', { class: 'eyebrow' }, '// ' + (LANG === 'fr' ? 'ton profil' : 'your vibe')), h('div', { class: 't' }, loc(r.persona.title)), h('div', { class: 'tag' }, loc(r.persona.tagline)))),
        h('div', { class: 'report-hero-desk' },
          h('div', { class: 'report-hero-copy' },
            h('div', { class: 'eyebrow' }, '> ' + t('tagline')),
            h('div', { class: 'report-id' },
              h('img', { class: 'pic', src: avatarSrc(p.avatar_url), alt: '' }),
              h('div', null, h('div', { class: 'nm' }, nm(p.name)), h('div', { class: 'meta' }, `@${p.username} · ${fmtNum(p.followers)} followers`), h('div', { class: 'meta' }, based))),
            h('h1', null, h('em', { class: 'glitch', 'data-text': loc(r.persona.title) }, loc(r.persona.title))),
            h('p', { class: 'lead' }, loc(r.persona.tagline)),
            r.coverage ? h('div', { class: 'hero-note ' + r.coverage.mode }, h('b', null, r.coverage.mode === 'year' ? '● ' + t('cov_year') : '◌ ' + t('cov_sample')), ' ', loc(r.coverage.note)) : null,
            h('div', { class: 'actions' },
              h('a', { class: 'btn ghost', href: './' }, t('back')),
              h('a', { class: 'btn ghost', href: 'report.html?handle=' + p.username + '&lang=' + LANG }, t('back_story')))),
          heroVisual)),
      h('button', { class: 'scrolldown', type: 'button', onclick: goShare }, h('span', null, t('scroll_hint')), h('span', { class: 'chev', 'aria-hidden': 'true' }, '↓'))),
    h('section', { class: 'sharezone' },
      h('div', { class: 'sharecol' },
        h('div', { class: 'sharecap' }, h('div', { class: 'eyebrow' }, '// story'), h('h2', null, t('story_player'))),
        h('div', { class: 'storyframe' }, player),
        h('div', { class: 'actions' }, dlVid, postX, h('a', { class: 'btn ghost', href: 'report.html?handle=' + p.username + '&lang=' + LANG }, h('span', null, '↻ '), h('span', { class: 'lbl' }, t('s_watch_again')), h('span', { class: 'lbl-sm', 'data-short': t('s_replay') }, t('s_replay'))))),
      h('div', { class: 'sharecol' },
        h('div', { class: 'sharecap' }, h('div', { class: 'eyebrow' }, '// share'), h('h2', null, t('yourcard'))),
        h('div', { class: 'cardscale' }, cardEl(r)),
        h('div', { class: 'actions' }, dlBtn, copy))),
    secHead(t('stats'), t('statsp')),
    h('div', { class: 'tiles' }, r.key_stats.map((s) => h('div', { class: 'tile' }, h('div', { class: 'l' }, loc(s.label)), h('div', { class: 'v' }, fmtStat(s)), s.sub ? h('div', { class: 's' }, loc(s.sub)) : null))),
    secHead(t('circle'), t('circlep')),
    h('div', { class: 'circlezone' }, circleEl(r.interaction_circle.rings, p.avatar_url), h('div', { class: 'legend' }, circleLegend)),
    secHead(t('best')), tabBar, postsBox,
    h('div', { class: 'cols', style: 'margin-top:56px' },
      h('div', { class: 'panel' }, h('div', { class: 'eyebrow' }, '// ' + t('contacts_d')), h('h3', { style: 'margin-top:6px' }, t('contacts')), r.top_contacts.map((c, i) => personRow(c, i, c.interactions, t('inter'), c.mentioned_you_back ? `← ${c.mentioned_you_back}` : ''))),
      h('div', { class: 'panel' }, h('div', { class: 'eyebrow' }, '// ' + t('engagers_d')), h('h3', { style: 'margin-top:6px' }, t('engagers')), r.top_engagers.map((c, i) => personRow(c, i, c.mentions_of_you, t('mentions'), c.followers != null ? fmtNum(c.followers) + ' followers' : '')))),
    secHead(t('comments'), t('commentsp')),
    h('div', { class: 'grid2' }, r.best_comments.map((c) => h('div', { class: 'cm' },
      h('div', { class: 'au' }, h('img', { src: avatarSrc(c.author.avatar_url), alt: '', loading: 'lazy' }), h('div', null, h('b', null, nm(c.author.name)), h('div', { class: 'mono', style: 'font-size:12px;color:var(--muted)' }, '@' + c.author.username))),
      h('div', { class: 'q' }, cleanText(c.text).text.replace(/^(@\w+\s+)+/, '') || '…'),
      h('div', { class: 'mt' }, `${fmtNum(c.metrics.likes)} ${t('likes')} · ${fmtNum(c.metrics.views)} ${t('views')} · `, h('a', { href: c.url, target: '_blank', rel: 'noopener' }, t('link') + ' ↗'))))),
    r.monthly ? h('div', null, secHead(t('monthly'), t('monthlyp')), h('div', { class: 'panel' }, monthBars(r.monthly))) : null,
    secHead(t('activity'), t('activityp')),
    h('div', { class: 'cols' },
      h('div', { class: 'panel' }, h('h3', null, t('hours')), barChart(r.activity.by_hour, (i) => String(i.hour).padStart(2, '0') + ':00', ['00', '06', '12', '18', '23'])),
      h('div', { class: 'panel' }, h('h3', null, t('days')), barChart(r.activity.by_day, (i) => i.date, r.activity.by_day.map((d) => fmtDate(d.date)), 'd'))),
    secHead(t('analysis')),
    h('div', { class: 'analysis' }, h('div', { class: 'sum' }, loc(a.summary)),
      h('div', { class: 'panel' }, h('h3', null, t('works')), list(a.what_works, '#5ee0ff')),
      h('div', { class: 'panel' }, h('h3', null, t('try')), list(a.what_to_try, '#9b6bff')),
      h('div', { class: 'panel', style: 'grid-column:1/-1' }, h('h3', null, t('caveats')), list(a.caveats, '#8d9bc9'))),
    h('div', { class: 'notes' }, h('div', { class: 'eyebrow', style: 'margin-bottom:6px' }, t('notes')), r.data_notes.map((n) => h('div', null, loc(n)))),
    h('footer', { class: 'foot' }, h('span', null, t('foot')), h('span', { class: 'mono' }, creditEl(true))));
}
function loading(app) {
  const bin = h('div', { class: 'bin' }); const steps = t('steps'); let i = 0;
  const tick = () => { bin.textContent = '> ' + steps[i % steps.length] + '…'; i++; };
  tick(); window.__tick = setInterval(tick, 2200);
  app.append(h('div', { class: 'center' }, h('div', { class: 'loader' }, h('h2', null, `@${handle}`), h('div', { class: 'bin' }, t('loading')), bin, h('div', { class: 'bar' }, h('i')))));
}
function errorView(app) {
  app.append(h('div', { class: 'center' }, h('div', { class: 'errbox' }, h('h2', null, t('errTitle')), h('p', null, loc(ERR)), h('div', { class: 'actions', style: 'justify-content:center' }, h('a', { class: 'btn', href: './' }, t('back')), h('a', { class: 'btn ghost', href: 'report.html?handle=DBug0o' }, t('trySample'))))));
}
async function load() {
  render();
  const res = await loadReport(handle); clearInterval(window.__tick);
  if (res.error) { STATE = 'error'; ERR = res.error.message; ERR_CODE = res.error.code || null; } else { REPORT = res.report; STATE = 'ready'; }
  render();
  if (STATE === 'ready') {
    scaleShareCards();
    if (!window.__xwCardScale) { window.__xwCardScale = true; addEventListener('resize', scaleShareCards); }
    if (typeof xwPrepareReportPlayer === 'function') xwPrepareReportPlayer(REPORT.profile.username);
    if (!location.hash && !window.__xwDidTop) { window.__xwDidTop = true; scrollTo(0, 0); }
  }
  if (params.get('shot')) document.body.dataset.ready = '1';
}
load();
