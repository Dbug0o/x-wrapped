let pendingOther = null;
function parseHandle(v) {
  v = (v || '').trim().replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '').split(/[/?#\s]/)[0];
  return /^[A-Za-z0-9_]{1,15}$/.test(v) ? v : null;
}
function render() {
  const app = document.getElementById('app'); app.replaceChildren();
  if (pendingOther && xwStatic()) {
    return paintDemoOnlyPage(app, pendingOther, { onBack: (e) => { e.preventDefault(); pendingOther = null; document.body.classList.remove('demo-only'); render(); } });
  }
  document.body.classList.remove('demo-only');
  const input = h('input', { type: 'text', placeholder: t('placeholder'), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'X handle' });
  const err = h('div', { class: 'err', role: 'alert' });
  const go = (e) => { e.preventDefault(); const hd = parseHandle(input.value); if (!hd) { err.textContent = t('invalid'); return; } if (xwStatic() && !xwIsDemoHandle(hd)) { pendingOther = hd; render(); return; } location.href = 'report.html?handle=' + hd + '&lang=' + LANG; };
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
        h('div', { class: 'hint' }, t('hint'), ' ', h('a', { href: 'report.html?handle=DBug0o&lang=' + LANG }, t('sample')), xwStatic() ? h('div', { class: 'demo-hint' }, t('demo_hint')) : null)),
      mock()),
    h('section', { class: 'sec' }, h('div', { class: 'eyebrow' }, '// ' + t('inside')), h('h2', null, t('inside')),
      h('div', { class: 'grid3' }, feats.map(([k, n]) => h('div', { class: 'feat' }, h('div', { class: 'ic' }, n), h('h3', null, t(k + 't')), h('p', null, t(k + 'd')))))),
    h('section', { class: 'sec' }, h('div', { class: 'eyebrow' }, '// ' + t('how')), h('h2', null, t('how')),
      h('div', { class: 'steps' }, [1, 2, 3].map((n) => h('div', { class: 'step' }, h('h3', null, t('h' + n + 't')), h('p', null, t('h' + n + 'd')))))),
    h('footer', { class: 'foot' }, h('span', null, t('foot')), h('span', { class: 'mono' }, creditEl(true))));
  input.focus({ preventScroll: true });
}
render();
