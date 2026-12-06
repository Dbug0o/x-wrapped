function parseHandle(v) {
  v = (v || '').trim().replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '').split(/[/?#\s]/)[0];
  return /^[A-Za-z0-9_]{1,15}$/.test(v) ? v : null;
}
function mock() {
  const orb = h('div', { class: 'orb' });
  [[150, 60], [96, 70], [48, 80]].forEach(([s]) => orb.append(h('i', { style: `width:${s * 1.5}px;height:${s * 1.5}px` })));
  [[30, 18], [72, 30], [140, 70], [210, 52], [300, 58], [250, 20], [100, 22], [335, 36]].forEach(([deg, r]) => {
    const a = deg * Math.PI / 180, R = [34, 52, 70][deg % 3];
    orb.append(h('u', { style: `left:calc(50% + ${Math.cos(a) * R * 1.45}px - 13px);top:calc(50% + ${Math.sin(a) * R * 1.0}px - 13px)` }));
  });
  orb.append(h('div', { class: 'ph' }));
  return h('div', { class: 'mock', 'aria-hidden': 'true' },
    h('div', { class: 'row' }, h('div', { class: 'av sk' }), h('div', { style: 'flex:1;display:grid;gap:8px' }, h('div', { class: 'ln sk', style: 'width:70%' }), h('div', { class: 'ln sk', style: 'width:40%' }))),
    h('div', { class: 'tiles' }, ...['POSTS', 'LIKES', 'VIEWS', 'ENGAGEMENT'].map((l) => h('div', { class: 'tile' }, l, h('b', null, '— — —')))),
    orb);
}
function render() {
  const app = document.getElementById('app'); app.replaceChildren();
  const input = h('input', { type: 'text', placeholder: t('placeholder'), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'X handle' });
  const err = h('div', { class: 'err', role: 'alert' });
  const go = (e) => { e.preventDefault(); const hd = parseHandle(input.value); if (!hd) { err.textContent = t('invalid'); return; } location.href = 'report.html?handle=' + hd; };
  const feats = [['f1', '01'], ['f2', '02'], ['f3', '03'], ['f4', '04'], ['f5', '05'], ['f6', '06']];
  app.append(
    h('div', { class: 'nav' }, h('a', { class: 'logo', href: './' }, h('i', null, '✦'), h('span', null, 'X ', h('b', null, 'Wrapped'))), langSwitch(render)),
    h('section', { class: 'hero' },
      h('div', null,
        h('div', { class: 'eyebrow' }, '> ' + t('tagline')),
        h('h1', null, t('title_a'), h('br'), h('em', { class: 'glitch', 'data-text': t('title_b') }, t('title_b'))),
        h('p', { class: 'lead' }, t('lead')),
        h('form', { class: 'finder', onsubmit: go }, h('span', null, '@'), input, h('button', { class: 'btn', type: 'submit' }, t('go'), ' →')),
        err,
        h('div', { class: 'hint' }, t('hint'), ' ', h('a', { href: 'report.html?handle=DBug0o' }, t('sample')))),
      mock()),
    h('section', { class: 'sec' }, h('div', { class: 'eyebrow' }, '// ' + t('inside')), h('h2', null, t('inside')),
      h('div', { class: 'grid3' }, feats.map(([k, n]) => h('div', { class: 'feat' }, h('div', { class: 'ic' }, n), h('h3', null, t(k + 't')), h('p', null, t(k + 'd')))))),
    h('section', { class: 'sec' }, h('div', { class: 'eyebrow' }, '// ' + t('how')), h('h2', null, t('how')),
      h('div', { class: 'steps' }, [1, 2, 3].map((n) => h('div', { class: 'step' }, h('h3', null, t('h' + n + 't')), h('p', null, t('h' + n + 'd')))))),
    h('footer', { class: 'foot' }, h('span', null, t('foot')), h('span', { class: 'mono' }, creditEl(true))));
  input.focus({ preventScroll: true });
}
render();
