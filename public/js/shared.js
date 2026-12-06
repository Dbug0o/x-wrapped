// Shared by the story (report.html) and the full report (full.html).
const nm = (s) => (s || '').normalize('NFKC');
const DIR = { both: 'var(--cyan)', out: '#3b82ff', in: '#9b6bff' };
const DIRHEX = { both: '#5ee0ff', out: '#3b82ff', in: '#9b6bff' };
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
const statOf = (r, id, i) => (r.key_stats.find((s) => s.id === id) || r.key_stats[i]);
function cardEl(r) {
  const p = r.profile, eng = r.top_engagers[0], con = r.top_contacts[0];
  const mini = r.interaction_circle.rings.slice(0, 2);
  const bits = Array.from({ length: 6 }, (_, i) => Array.from({ length: 44 }, (_, j) => ((i * 7 + j * 13 + p.username.length * 5) % 3 ? '1' : '0')).join(''));
  const wide = r.coverage && r.coverage.mode === 'sample' && (new Date(r.window.posts.to) - new Date(r.window.posts.from)) / 864e5 > 200; // sampled year
  const tile = (s, label) => h('div', null, h('small', null, label + (wide && s && s.id !== 'engagement' ? (LANG === 'fr' ? ' · échantillon' : ' · sample') : '')), h('b', null, s ? fmtStat(s) : '—'));
  return h('div', { class: 'card', id: 'card' },
    h('div', { class: 'bin' }, bits.map((b) => h('div', null, b))),
    h('div', { class: 'top' }, h('b', null, 'X WRAPPED ' + (r.year || '')), h('span', null, (r.coverage && r.coverage.mode === 'year' ? String(r.year) : `${fmtDate(r.window.posts.from)} → ${fmtDate(r.window.posts.to)}`))),
    h('div', { class: 'id' }, h('img', { src: avatarSrc(p.avatar_url), alt: '' }), h('div', null, h('b', null, nm(p.name)), h('span', null, '@' + p.username))),
    h('div', { class: 'pers' }, h('small', null, '// ' + (LANG === 'fr' ? 'ton profil' : 'your vibe')), h('div', null, loc(r.persona.title))),
    h('div', { class: 'tl' }, tile(statOf(r, 'posts', 0), t('card_posts')), tile(statOf(r, 'likes', 1), t('card_likes')), tile(statOf(r, 'views', 2), t('card_views')), tile(statOf(r, 'engagement', 3), t('card_eng'))),
    h('div', { class: 'mini' },
      eng ? h('div', { class: 'lab l' }, t('card_lab_l'), h('b', null, '@' + eng.username)) : null,
      con ? h('div', { class: 'lab r' }, t('card_lab_r'), h('b', null, '@' + con.username)) : null,
      circleEl(mini, p.avatar_url, { diam: [44, 82], size: [17, 12.5], lines: false })),
    h('div', { class: 'foot2' }, h('span', null, t('card_circle').toUpperCase()), h('span', null, 'made by @DBug0o')));
}

function cleanText(s) { const had = /https:\/\/t\.co\/\S+/.test(s); return { text: s.replace(/\s*https:\/\/t\.co\/\S+/g, '').trim(), had }; }
async function loadReport(handle) {
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return { error: { code: 'invalid_handle', message: { en: 'That does not look like an X handle.', fr: 'Ça ne ressemble pas à un compte X.' } } };
  if (xwStatic()) {
    if (xwIsDemoHandle(handle)) {
      try {
        const res = await fetch(xwUrl((window.XW && window.XW.demoData) || 'data/dbug0o.json'));
        if (!res.ok) throw new Error('bad');
        return { report: await res.json() };
      } catch (e) {
        return { error: { code: 'load_failed', message: { en: 'Could not load the sample report.', fr: "Impossible de charger le rapport d'exemple." } } };
      }
    }
    return { error: { code: 'demo_only', message: { en: t('demo_lead', handle), fr: t('demo_lead', handle) } } };
  }
  try { const res = await fetch('/api/report?handle=' + encodeURIComponent(handle)); const j = await res.json(); return j.error ? j : { report: j }; }
  catch (e) { return { error: { message: { en: 'Could not reach the server.', fr: 'Impossible de joindre le serveur.' } } }; }
}
async function downloadCard(btn, username) {
  const label = btn.querySelector('.lbl') || btn; const old = label.textContent; btn.disabled = true; label.textContent = t('dling');
  try { await document.fonts.ready; const url = await htmlToImage.toPng(document.getElementById('card'), { pixelRatio: 2, width: 540, height: 675, style: { transform: 'none', margin: '0' } });
    const a = h('a', { href: url, download: `x-wrapped-${username}.png` }); document.body.append(a); a.click(); a.remove();
  } catch (e) { console.error(e); alert('PNG export failed: ' + e.message); }
  btn.disabled = false; label.textContent = old;
}
