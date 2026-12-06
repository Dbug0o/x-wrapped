// Shared: i18n (EN / Québec FR), tiny DOM helper, formatters, binary rain background.
const UI = {
  en: {
    tagline: 'Your 2026 on X, as a story.', title_a: 'Your 2026', title_b: 'on X, wrapped.',
    lead: 'Type any X handle. We read the public posts and replies of the year and play it back as a story: your numbers, best moment, closest people, your circle, and an honest read of what works. Then grab your card.',
    placeholder: 'username', go: 'Get the Wrapped', hint: 'Public data only. Nothing is posted for you, ever.',
    sample: 'See a sample report', invalid: 'Enter a handle: 1 to 15 letters, digits or underscores.',
    f1t: 'Best posts', f1d: 'Top posts by likes, views and replies.',
    f2t: 'Closest people', f2d: 'Who you talk to, and who talks to you the most.',
    f3t: 'Best comments', f3d: 'The replies that got the most love.',
    f4t: 'Interaction circle', f4d: 'Avatars in rings: your inner circle at the center.',
    f5t: 'Key stats', f5d: 'Likes, views, engagement and more, from real numbers.',
    f6t: 'Honest analysis', f6d: 'A short, kind read of what works, and what to try.',
    how: 'How it works', h1t: 'Enter a handle', h1d: 'Yours or anyone\'s. Public accounts only.', h2t: 'Our bot reads the public data', h2d: 'Posts, replies and mentions through the X API.', h3t: 'Download and share', h3d: 'Watch your year as a story, then download the video and a PNG card to share.',
    inside: 'What is inside',
    foot: 'Independent project. Not affiliated with X Corp.', made: 'Made with Grok Bot',
    loading: 'Reading the public data', steps: ['Looking up the profile', 'Reading recent posts', 'Reading mentions and replies', 'Ranking the best posts', 'Drawing your circle', 'Writing the analysis'],
    back: 'Try another handle', errTitle: 'We could not build this one', trySample: 'See the sample report',
    demo_hint: 'This public demo plays the sample report for @DBug0o. Other handles will see how to get the full version.',
    demo_title: 'This is a public demo',
    demo_lead: (who) => (who ? '@' + who + " isn't in this demo. " : '') + 'You can try the sample Wrapped for @DBug0o — a 3-day window of public posts, with the story, the card and the stats.',
    demo_need: 'The full version, for any handle, needs hosting with an X API key and a Grok API key.',
    demo_repo: 'See the code on GitHub',
    window: 'Based on', posts_w: 'posts', mentions_w: 'mentions', from: 'from', to: 'to', utc: 'dates in UTC',
    yourcard: 'Your card', cardp: 'A clean 1080 x 1350 PNG for sharing. We never post anything for you.', dl: 'Download card as PNG', dling: 'Rendering…',
    dl_video: 'Download video', dl_video_short: 'Video', dl_recording: 'Recording…',
    dl_video_fail: 'This browser cannot record the story video. Try Safari or Chrome, then download again.',
    dl_video_webm: 'Your browser saved a WebM file. X needs an MP4, so try Safari or Chrome to get a file you can post.',
    share_x: 'Post on X', share_x_short: 'Post',
    share_text: (y) => 'my ' + y + ' on X, made with X Wrapped',
    share_attach: 'Your video was downloaded. Attach it to the post that just opened.',
    share_ready: 'Video is ready. Tap to post on X.',
    s_watch_again: 'Watch again',
    story_player: 'Your story', scroll_hint: 'Scroll', story_playerp: 'Watch it again, download the video, or post it on X.', copy: 'Copy link', copied: 'Copied',
    stats: 'Key stats', statsp: 'Computed from the public numbers the API returns.',
    circle: 'Interaction circle', circlep: 'Closest in the middle. Based on replies and mentions in both directions.',
    lg_both: 'Two-way', lg_both_d: 'You and them reach out about equally', lg_out: 'You reach out', lg_out_d: 'You talk to them more than they talk to you', lg_in: 'They reach out', lg_in_d: 'They talk to you more than you talk to them',
    best: 'Best posts', by_likes: 'By likes', by_views: 'By views', by_replies: 'By replies',
    contacts: 'Your top contacts', contacts_d: 'Replies and mentions from you', engagers: 'Your top engagers', engagers_d: 'Replies and mentions to you',
    inter: 'interactions', mentions: 'mentions', comments: 'Best comments', commentsp: 'Replies received, ranked by likes.',
    activity: 'Rhythm', activityp: 'Posts per hour of the day and per day.', hours: 'By hour (UTC)', days: 'By day',
    analysis: 'Honest analysis', works: 'What works', try: 'What to try', caveats: 'Good to know', notes: 'About the data',
    likes: 'likes', views: 'views', replies: 'replies', reposts: 'reposts', link: 'Open', media: 'media / link',
    k_original: 'original', k_reply: 'reply', k_quote: 'quote', x_in: 'your top engager', x_out: 'your top contact',
    card_posts: 'Posts', card_likes: 'Likes', card_views: 'Views', card_eng: 'Engagement', card_lab_l: 'Top engager', card_lab_r: 'Top contact', card_circle: 'Interaction circle',
  },
  fr: {
    tagline: 'Ton 2026 sur X, en histoire.', title_a: 'Ton 2026', title_b: 'sur X, en wrapped.',
    lead: 'Entre n\'importe quel compte X. On lit les posts et réponses publics de l\'année et on te les raconte en histoire : tes chiffres, ton grand moment, tes proches, ton cercle, et un regard honnête sur ce qui marche. Puis prends ta carte.',
    placeholder: 'identifiant', go: 'Voir mon Wrapped', hint: 'Données publiques seulement. Rien n\'est publié à ta place, jamais.',
    sample: 'Voir un rapport d\'exemple', invalid: 'Entre un identifiant : 1 à 15 lettres, chiffres ou tirets bas.',
    f1t: 'Meilleurs posts', f1d: 'Les posts du top par j\'aime, vues et réponses.',
    f2t: 'Tes proches', f2d: 'À qui tu parles, et qui te parle le plus.',
    f3t: 'Meilleurs commentaires', f3d: 'Les réponses qui ont reçu le plus d\'amour.',
    f4t: 'Cercle d\'interactions', f4d: 'Des avatars en anneaux : ton cercle intime au centre.',
    f5t: 'Stats clés', f5d: 'J\'aime, vues, engagement et plus, avec de vrais chiffres.',
    f6t: 'Analyse honnête', f6d: 'Un court regard bienveillant sur ce qui marche et quoi essayer.',
    how: 'Comment ça marche', h1t: 'Entre un identifiant', h1d: 'Le tien ou celui d\'un autre. Comptes publics seulement.', h2t: 'Notre bot lit les données publiques', h2d: 'Posts, réponses et mentions via l\'API de X.', h3t: 'Télécharge et partage', h3d: 'Regarde ton année en histoire, puis télécharge la vidéo et une carte PNG à partager.',
    inside: 'Ce qu\'il y a dedans',
    foot: 'Projet indépendant. Non affilié à X Corp.', made: 'Fait avec Grok Bot',
    loading: 'Lecture des données publiques', steps: ['Recherche du profil', 'Lecture des posts récents', 'Lecture des mentions et réponses', 'Classement des meilleurs posts', 'Dessin de ton cercle', 'Rédaction de l\'analyse'],
    back: 'Essayer un autre compte', errTitle: 'On n\'a pas pu bâtir celui-là', trySample: 'Voir le rapport d\'exemple',
    demo_hint: 'Cette démo publique joue le rapport d\'exemple de @DBug0o. Pour les autres comptes, tu verras comment obtenir la version complète.',
    demo_title: 'C\'est une démo publique',
    demo_lead: (who) => (who ? '@' + who + " n\'est pas dans cette démo. " : '') + 'Tu peux essayer le Wrapped d\'exemple de @DBug0o — une fenêtre de 3 jours de posts publics, avec l\'histoire, la carte et les statistiques.',
    demo_need: 'La version complète, pour n\'importe quel handle, doit être hébergée avec une clé API X et une clé API Grok.',
    demo_repo: 'Voir le code sur GitHub',
    window: 'Basé sur', posts_w: 'posts', mentions_w: 'mentions', from: 'du', to: 'au', utc: 'dates en UTC',
    yourcard: 'Ta carte', cardp: 'Une image PNG 1080 x 1350 à partager. On ne publie jamais rien à ta place.', dl: 'Télécharger la carte en PNG', dling: 'Création…',
    dl_video: 'Télécharger la vidéo', dl_video_short: 'Vidéo', dl_recording: 'Création…',
    dl_video_fail: 'Ce navigateur ne peut pas enregistrer la vidéo. Essaie Safari ou Chrome, puis relance le téléchargement.',
    dl_video_webm: 'Ton navigateur a enregistré un fichier WebM. X demande un MP4 : essaie Safari ou Chrome pour obtenir un fichier à publier.',
    share_x: 'Publier sur X', share_x_short: 'Publier',
    share_text: (y) => 'mon ' + y + ' sur X, fait avec X Wrapped',
    share_attach: 'Ta vidéo a été téléchargée. Ajoute-la à la publication qui vient de s\'ouvrir.',
    share_ready: 'Ta vidéo est prête. Touche pour publier sur X.',
    s_watch_again: 'Revoir',
    story_player: 'Ton histoire', scroll_hint: 'Défiler', story_playerp: 'Revois-la, télécharge la vidéo, ou publie-la sur X.', copy: 'Copier le lien', copied: 'Copié',
    stats: 'Stats clés', statsp: 'Calculées avec les chiffres publics que l\'API retourne.',
    circle: 'Cercle d\'interactions', circlep: 'Les plus proches au centre. Basé sur les réponses et mentions dans les deux sens.',
    lg_both: 'Dans les deux sens', lg_both_d: 'Vous vous écrivez à peu près autant', lg_out: 'Tu vas vers eux', lg_out_d: 'Tu leur parles plus qu\'ils te parlent', lg_in: 'Ils viennent vers toi', lg_in_d: 'Ils te parlent plus que tu leur parles',
    best: 'Meilleurs posts', by_likes: 'Par j\'aime', by_views: 'Par vues', by_replies: 'Par réponses',
    contacts: 'Tes contacts principaux', contacts_d: 'Réponses et mentions de ta part', engagers: 'Tes plus fidèles', engagers_d: 'Réponses et mentions envers toi',
    inter: 'interactions', mentions: 'mentions', comments: 'Meilleurs commentaires', commentsp: 'Réponses reçues, classées par j\'aime.',
    activity: 'Rythme', activityp: 'Posts par heure du jour et par jour.', hours: 'Par heure (UTC)', days: 'Par jour',
    analysis: 'Analyse honnête', works: 'Ce qui marche', try: 'À essayer', caveats: 'Bon à savoir', notes: 'À propos des données',
    likes: 'j\'aime', views: 'vues', replies: 'réponses', reposts: 'reposts', link: 'Ouvrir', media: 'média / lien',
    k_original: 'original', k_reply: 'réponse', k_quote: 'citation', x_in: 'ta plus fidèle', x_out: 'ton contact n° 1',
    card_posts: 'Posts', card_likes: 'J\'aime', card_views: 'Vues', card_eng: 'Engagement', card_lab_l: 'Plus fidèle', card_lab_r: 'Contact n° 1', card_circle: 'Cercle d\'interactions',
  },
};

Object.assign(UI.en, { cov_sample2: 'Sampled year', s_posts_b2: (y) => `posts analyzed across ${y}`, s_posts_c2: 'Read from a sample of days spread over the whole year.', s_sample_hint2: 'Counted on sampled days across the year.', cov_year: 'Full year recap', cov_sample: 'Sample window', back_story: 'Replay the story →', monthly: 'Month by month', monthlyp: 'Posts per month (exact counts).',
  s_intro_k: 'WRAPPED', s_intro_t: (y) => `Your ${y} on X`, s_intro_s: "Let's see what you did.", s_posts_a: 'You posted', s_posts_b: (y, s) => (s ? 'times in this sample window' : `times in ${y}`), s_posts_c: (x) => `That is about ${x} a day. Pure energy.`,
  s_likes_a: 'Your posts got', s_likes_a2: 'Your top posts got', s_likes_b: 'likes', s_views: (v) => `and ${v} views`, s_likes_c: (x) => `About ${x} likes per post.`,
  s_best_k: 'Your top moment', s_month_k: 'Your best month', s_day_k: 'Your busiest day', s_month_b: 'posts', s_streak: (d) => `Longest streak: ${d} days in a row`, s_sample_hint: 'Sample window. The live version shows all 12 months.',
  s_contact_k: 'Your number one person', s_contact_b: (n) => `${n} replies and mentions from you`, s_contact_c: (m) => `and they wrote back ${m} times`,
  s_fans_k: 'Your biggest fans', s_fans_b: 'mentions', s_comment_k: 'Best comment you got', s_orbit_k: 'Your orbit', s_orbit_b: (n) => `${n} people in your closest circles`,
  s_vibe_k: 'Your vibe', s_honest_k: 'The honest part', s_try: 'Try this', s_wrap_k: "That's a wrap", s_replay: 'Replay', s_full: 'See the full report', tap: 'Tap to go on', paused: 'Paused' });
Object.assign(UI.fr, { cov_sample2: 'Année échantillonnée', s_posts_b2: (y) => `posts analysés en ${y}`, s_posts_c2: "Lus sur un échantillon de jours répartis sur toute l'année.", s_sample_hint2: "Compté sur des jours échantillonnés dans l'année.", cov_year: "Bilan de l'année complète", cov_sample: "Fenêtre d'exemple", back_story: "Revoir l'histoire →", monthly: 'Mois par mois', monthlyp: 'Posts par mois (comptes exacts).',
  s_intro_k: 'WRAPPED', s_intro_t: (y) => `Ton ${y} sur X`, s_intro_s: "Voyons ce que t'as fait.", s_posts_a: 'Tu as publié', s_posts_b: (y, s) => (s ? "fois dans cette fenêtre d'exemple" : `fois en ${y}`), s_posts_c: (x) => `Ça fait environ ${x} par jour. De l'énergie pure.`,
  s_likes_a: 'Tes posts ont reçu', s_likes_a2: 'Tes meilleurs posts ont reçu', s_likes_b: "j'aime", s_views: (v) => `et ${v} vues`, s_likes_c: (x) => `Environ ${x} j'aime par post.`,
  s_best_k: 'Ton grand moment', s_month_k: 'Ton meilleur mois', s_day_k: 'Ta journée la plus active', s_month_b: 'posts', s_streak: (d) => `Plus longue série : ${d} jours d'affilée`, s_sample_hint: "Fenêtre d'exemple. La version en ligne montre les 12 mois.",
  s_contact_k: 'Ta personne numéro un', s_contact_b: (n) => `${n} réponses et mentions de ta part`, s_contact_c: (m) => `et elle t'a écrit ${m} fois`,
  s_fans_k: 'Tes plus grands fans', s_fans_b: 'mentions', s_comment_k: 'Meilleur commentaire reçu', s_orbit_k: 'Ton orbite', s_orbit_b: (n) => `${n} personnes dans tes cercles les plus proches`,
  s_vibe_k: 'Ton profil', s_honest_k: 'La partie honnête', s_try: 'À essayer', s_wrap_k: "C'est un wrap", s_replay: 'Rejouer', s_full: 'Voir le rapport complet', tap: 'Touche pour continuer', paused: 'En pause' });
let LANG = localStorage.getItem('xw_lang') || 'en';
const params = new URLSearchParams(location.search);
if (params.get('lang') === 'fr' || params.get('lang') === 'en') LANG = params.get('lang');
const t = (k, ...args) => { const v = UI[LANG][k] ?? UI.en[k] ?? k; return typeof v === 'function' ? v(...args) : v; };
const loc = (o) => (o && (o[LANG] ?? o.en)) || '';
const nf = () => new Intl.NumberFormat(LANG === 'fr' ? 'fr-CA' : 'en-US');
const fmtNum = (n) => nf().format(n);
const fmtStat = (s) => s.format === 'percent' ? new Intl.NumberFormat(LANG === 'fr' ? 'fr-CA' : 'en-US', { maximumFractionDigits: 2 }).format(s.value) + (LANG === 'fr' ? ' %' : '%')
  : s.format === 'decimal' ? new Intl.NumberFormat(LANG === 'fr' ? 'fr-CA' : 'en-US', { maximumFractionDigits: 2 }).format(s.value) : fmtNum(s.value);
const fmtDate = (iso) => new Intl.DateTimeFormat(LANG === 'fr' ? 'fr-CA' : 'en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
const creditEl = (full) => h('a', { class: 'credit', href: 'https://x.com/DBug0o', target: '_blank', rel: 'noopener' }, full ? 'Created by Dominique Boucher (@DBug0o)' : 'Made by @DBug0o');
function xwUrl(rel) {
  if (!rel) return '';
  if (/^(https?:|data:|blob:)/i.test(rel)) return rel;
  return new URL(rel, document.baseURI).href;
}
function xwStatic() { return !!(window.XW && window.XW.static); }
function xwDemoHandle() { return (window.XW && window.XW.demoHandle) || 'DBug0o'; }
function xwIsDemoHandle(h) { return (h || '').replace(/^@/, '').toLowerCase() === xwDemoHandle().toLowerCase(); }
function xwRepo() { return (window.XW && window.XW.repo) || 'https://github.com/Dbug0o/x-wrapped'; }
const avatarSrc = (u) => {
  if (!u) return '';
  if (xwStatic() || !/^https?:/i.test(u)) return xwUrl(u);
  return '/api/avatar?url=' + encodeURIComponent(u);
};
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'style') el.setAttribute('style', v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
function langSwitch(onChange) {
  const w = h('div', { class: 'lang' });
  for (const l of ['en', 'fr']) w.append(h('button', { class: LANG === l ? 'on' : '', onclick: () => { LANG = l; localStorage.setItem('xw_lang', l); document.documentElement.lang = l === 'fr' ? 'fr-CA' : 'en'; onChange(); } }, l.toUpperCase()));
  return w;
}
function mock() {
  const orb = h('div', { class: 'orb' });
  [[150, 60], [96, 70], [48, 80]].forEach(([s]) => orb.append(h('i', { style: `width:${s * 1.5}px;height:${s * 1.5}px` })));
  [[30, 18], [72, 30], [140, 70], [210, 52], [300, 58], [250, 20], [100, 22], [335, 36]].forEach(([deg]) => {
    const a = deg * Math.PI / 180, R = [34, 52, 70][deg % 3];
    orb.append(h('u', { style: `left:calc(50% + ${Math.cos(a) * R * 1.45}px - 13px);top:calc(50% + ${Math.sin(a) * R * 1.0}px - 13px)` }));
  });
  orb.append(h('div', { class: 'ph' }));
  return h('div', { class: 'mock', 'aria-hidden': 'true' },
    h('div', { class: 'row' }, h('div', { class: 'av sk' }), h('div', { style: 'flex:1;display:grid;gap:8px' }, h('div', { class: 'ln sk', style: 'width:70%' }), h('div', { class: 'ln sk', style: 'width:40%' }))),
    h('div', { class: 'tiles' }, ...['POSTS', 'LIKES', 'VIEWS', 'ENGAGEMENT'].map((l) => h('div', { class: 'tile' }, l, h('b', null, '— — —')))),
    orb);
}
function paintDemoOnlyPage(mount, typed, opts) {
  document.body.classList.add('demo-only');
  const who = (typed || '').replace(/^@/, '');
  const redraw = () => paintDemoOnlyPage(mount, typed, opts);
  const nav = h('div', { class: 'nav' }, h('a', { class: 'logo', href: './' }, h('i', null, '✦'), h('span', null, 'X ', h('b', null, 'Wrapped'))), langSwitch(redraw));
  const sampleHref = 'report.html?handle=' + encodeURIComponent(xwDemoHandle()) + '&lang=' + LANG;
  const copy = h('div', null,
    h('div', { class: 'eyebrow' }, '> X WRAPPED'),
    h('h1', { class: 'demo-title' }, t('demo_title')),
    h('p', { class: 'lead' }, t('demo_lead', who)),
    h('p', { class: 'demo-need' }, t('demo_need')),
    h('div', { class: 'actions' },
      h('a', { class: 'btn', href: sampleHref }, t('trySample') + ' →'),
      h('a', { class: 'btn ghost', href: xwRepo(), target: '_blank', rel: 'noopener' }, t('demo_repo'))),
    h('div', { class: 'hint' }, h('a', { href: './', onclick: opts && opts.onBack }, '← ' + t('back'))));
  const foot = h('footer', { class: 'foot' }, h('span', null, t('foot')), h('span', { class: 'mono' }, creditEl(true)));
  mount.replaceChildren(nav, h('section', { class: 'hero' }, copy, mock()), foot);
}
function rain() {
  const c = document.getElementById('rain'); if (!c) return; const g = c.getContext('2d');
  let w, hgt, cols, drops; const fs = 16;
  const size = () => { w = c.width = innerWidth; hgt = c.height = innerHeight; cols = Math.ceil(w / fs); drops = Array.from({ length: cols }, () => Math.random() * -50); };
  size(); addEventListener('resize', size);
  const draw = () => { g.fillStyle = 'rgba(4,5,12,.12)'; g.fillRect(0, 0, w, hgt); g.font = '600 14px JetBrains Mono, monospace';
    for (let i = 0; i < cols; i++) { g.fillStyle = Math.random() > .97 ? '#9fe9ff' : '#2f6bff'; g.fillText(Math.random() > .5 ? '1' : '0', i * fs, drops[i] * fs); if (drops[i] * fs > hgt && Math.random() > .975) drops[i] = 0; drops[i] += .5; } };
  g.fillStyle = '#04050c'; g.fillRect(0, 0, w, hgt);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(draw, 60); else for (let i = 0; i < 40; i++) draw();
}
document.documentElement.lang = LANG === 'fr' ? 'fr-CA' : 'en';
addEventListener('DOMContentLoaded', rain);
