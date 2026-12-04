const nm = (s) => (s || '').normalize('NFKC');
const handle = (params.get('handle') || '').replace(/^@/, '');
const DIR = { both: 'var(--cyan)', out: '#3b82ff', in: '#9b6bff' };
const DIRHEX = { both: '#5ee0ff', out: '#3b82ff', in: '#9b6bff' };
let REPORT = null, STATE = 'loading', ERR = null;

// ---------- components ----------
function circleEl(rings, centerUrl, o = {}) {
  const diam = o.diam || [44, 72, 96], size = o.size || [11.5, 9, 7.2];
  const el = h('div', { class: 'circle' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100');
  const items = [];
  rings.forEach((ring, ri) => {
    el.append(h('div', { class: 'ring', style: `width:${diam[ri]}%;height:${diam[ri]}%` }));
    const n = ring.members.length, off = -90 + ri * 28;
    ring.members.forEach((m, i) => {
      const a = (off + (360 / n) * i) * Math.PI / 180, r = diam[ri] / 2;
      const x = 50 + r * Math.cos(a), y = 50 + r * Math.sin(a);
      if (o.lines !== false) { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('x1', 50); l.setAttribute('y1', 50); l.setAttribute('x2', x); l.setAttribute('y2', y); l.setAttribute('stroke', DIRHEX[m.direction]); l.setAttribute('stroke-opacity', '.22'); l.setAttribute('stroke-width', '.25'); svg.append(l); }
      items.push(h('img', { class: 'm', src: avatarSrc(m.avatar_url), alt: '@' + m.username, title: `@${m.username} · ${m.you_to_them ?? 0} → / ← ${m.them_to_you ?? 0}`, style: `left:${x}%;top:${y}%;width:${size[ri]}%;aspect-ratio:1;--c:${DIR[m.direction]}` }));
    });
  });
  el.append(svg, ...items, h('img', { class: 'ctr', src: avatarSrc(centerUrl), alt: '' }));
  return el;
}
const stat = (id, i) => (REPORT.key_stats.find((s) => s.id === id) || REPORT.key_stats[i]);
function cardEl() {
  const r = REPORT, p = r.profile, eng = r.top_engagers[0], con = r.top_contacts[0];
  const mini = r.interaction_circle.rings.slice(0, 2);
  const bits = Array.from({ length: 6 }, (_, i) => Array.from({ length: 44 }, (_, j) => ((i * 7 + j * 13 + p.username.length * 5) % 3 ? '1' : '0')).join(''));
  const tile = (s, label) => h('div', null, h('small', null, label), h('b', null, s ? fmtStat(s) : '—'));
  return h('div', { class: 'card', id: 'card' },
    h('div', { class: 'bin' }, bits.map((b) => h('div', null, b))),
    h('div', { class: 'top' }, h('b', null, 'X WRAPPED'), h('span', null, `${fmtDate(r.window.posts.from)} → ${fmtDate(r.window.posts.to)}`)),
    h('div', { class: 'id' }, h('img', { src: avatarSrc(p.avatar_url), alt: '' }), h('div', null, h('b', null, nm(p.name)), h('span', null, '@' + p.username))),
    h('div', { class: 'pers' }, h('small', null, '// ' + (LANG === 'fr' ? 'ton profil' : 'your vibe')), h('div', null, loc(r.persona.title))),
    h('div', { class: 'tl' }, tile(stat('posts', 0), t('card_posts')), tile(stat('likes', 1), t('card_likes')), tile(stat('views', 2), t('card_views')), tile(stat('engagement', 3), t('card_eng'))),
    h('div', { class: 'mini' },
      eng ? h('div', { class: 'lab l' }, t('card_lab_l'), h('b', null, '@' + eng.username)) : null,
      con ? h('div', { class: 'lab r' }, t('card_lab_r'), h('b', null, '@' + con.username)) : null,
      circleEl(mini, p.avatar_url, { diam: [44, 82], size: [17, 12.5], lines: false })),
    h('div', { class: 'foot2' }, h('span', null, t('card_circle').toUpperCase()), h('span', null, 'x-wrapped · ' + t('made').toLowerCase())));
}
function secHead(title, sub, eyebrow) {
  return h('div', { class: 'sechead' }, h('div', null, h('div', { class: 'eyebrow' }, '// ' + (eyebrow || title)), h('h2', null, title)), sub ? h('p', null, sub) : null);
}
function personRow(p, i, count, countLabel, extra) {
  return h('div', { class: 'person' }, h('span', { class: 'rk' }, String(i + 1).padStart(2, '0')), h('img', { src: avatarSrc(p.avatar_url), alt: '', loading: 'lazy' }),
    h('div', { class: 'n' }, h('b', null, nm(p.name)), h('span', null, '@' + p.username + (extra ? ' · ' + extra : ''))), h('div', { class: 'c' }, fmtNum(count), h('small', null, countLabel)));
}
function cleanText(s) { const had = /https:\/\/t\.co\/\S+/.test(s); return { text: s.replace(/\s*https:\/\/t\.co\/\S+/g, '').trim(), had }; }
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

// ---------- page ----------
function render() {
  const app = document.getElementById('app'); app.replaceChildren();
  app.append(h('div', { class: 'nav' }, h('a', { class: 'logo', href: './' }, h('i', null, '✦'), h('span', null, 'X ', h('b', null, 'Wrapped'))), langSwitch(render)));
  if (STATE === 'loading') return loading(app);
  if (STATE === 'error') return errorView(app);
  const r = REPORT, p = r.profile; document.title = `@${p.username} · X Wrapped`;
  const tabs = { by_likes: t('by_likes'), by_views: t('by_views'), by_replies: t('by_replies') };
  const postsBox = h('div'); let tab = 'by_likes';
  const tabBar = h('div', { class: 'tabs' });
  const drawPosts = () => { postsBox.replaceChildren(...r.best_posts[tab].map((x, i) => postEl(x, i))); tabBar.replaceChildren(...Object.entries(tabs).map(([k, v]) => h('button', { class: k === tab ? 'on' : '', onclick: () => { tab = k; drawPosts(); } }, v))); };
  drawPosts();
  const dlBtn = h('button', { class: 'btn', onclick: download }, '⬇ ', t('dl'));
  async function download() {
    dlBtn.disabled = true; dlBtn.lastChild.textContent = t('dling');
    try {
      await document.fonts.ready;
      const url = await htmlToImage.toPng(document.getElementById('card'), { pixelRatio: 2, width: 540, height: 675, cacheBust: false, style: { transform: 'none', margin: '0' } });
      const a = h('a', { href: url, download: `x-wrapped-${p.username}.png` }); document.body.append(a); a.click(); a.remove();
    } catch (e) { console.error(e); alert('PNG export failed: ' + e.message); }
    dlBtn.disabled = false; dlBtn.lastChild.textContent = t('dl');
  }
  const copy = h('button', { class: 'btn ghost', onclick: () => { navigator.clipboard?.writeText(location.href); copy.textContent = t('copied'); setTimeout(() => (copy.textContent = t('copy')), 1400); } }, t('copy'));
  const w = r.window;
  const circleLegend = ['both', 'out', 'in'].map((d) => h('div', { class: 'it', style: `--c:${DIR[d]}` }, h('span', { class: 'dot' }), h('div', null, h('b', null, t('lg_' + d)), h('span', null, t('lg_' + d + '_d')))));
  const a = r.analysis;
  const list = (items, c) => h('ul', { style: `--c:${c}` }, items.map((x) => h('li', null, loc(x))));
  app.append(
    h('div', { class: 'rhead' }, h('img', { class: 'pic', src: avatarSrc(p.avatar_url), alt: '' }),
      h('div', { class: 'grow' }, h('h1', null, nm(p.name)), h('div', { class: 'meta' }, `@${p.username} · ${fmtNum(p.followers)} followers`),
        h('div', { class: 'meta' }, `${t('window')} ${fmtNum(w.posts.count)} ${t('posts_w')} + ${fmtNum(w.mentions.count)} ${t('mentions_w')} · ${fmtDate(w.posts.from)} ${t('to')} ${fmtDate(w.posts.to)} · ${t('utc')}`)),
      h('a', { class: 'btn ghost', href: './' }, t('back'))),
    h('div', { class: 'persona' }, h('div', { class: 'eyebrow' }, '// ' + (LANG === 'fr' ? 'ton profil' : 'your vibe')), h('div', { class: 't' }, loc(r.persona.title)), h('div', { class: 'tag' }, loc(r.persona.tagline))),
    h('section', { class: 'cardzone' },
      h('div', { class: 'cardscale' }, cardEl()),
      h('div', { class: 'cardside' }, h('div', { class: 'eyebrow' }, '// share'), h('h2', null, t('yourcard')), h('p', null, t('cardp')), h('div', { class: 'actions' }, dlBtn, copy))),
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
    h('footer', { class: 'foot' }, h('span', null, t('foot')), h('span', { class: 'mono' }, t('made'))));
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
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) { STATE = 'error'; ERR = { en: 'That does not look like an X handle.', fr: 'Ça ne ressemble pas à un compte X.' }; return render(); }
  try {
    const res = await fetch('/api/report?handle=' + encodeURIComponent(handle)); const j = await res.json();
    clearInterval(window.__tick);
    if (j.error) { STATE = 'error'; ERR = j.error.message; } else { REPORT = j; STATE = 'ready'; }
  } catch (e) { clearInterval(window.__tick); STATE = 'error'; ERR = { en: 'Could not reach the server.', fr: 'Impossible de joindre le serveur.' }; }
  render();
  if (params.get('shot')) document.body.dataset.ready = '1';
}
load();
