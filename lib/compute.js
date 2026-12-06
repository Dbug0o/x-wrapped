// Deterministic computation: dataset (from the X API or from saved raw pages) -> report JSON (report_schema.json v1.1).
// Real numbers only. Persona + analysis are template-based here; the Grok Bot can replace them (bot_prompt.md, "Mode B").
const M = (p, k) => (p.public_metrics && p.public_metrics[k]) || 0;
const refs = (p) => p.referenced_tweets || p.referenced_posts || [];
const kindOf = (p) => { const t = refs(p).map((r) => r.type); return t.includes('replied_to') ? 'reply' : t.includes('quoted') ? 'quote' : 'original'; };
const avatar = (u) => (u && u.profile_image_url ? u.profile_image_url.replace('_normal', '_400x400') : '');
const sum = (L, k) => L.reduce((a, p) => a + M(p, k), 0);
const avg = (L, k) => (L.length ? sum(L, k) / L.length : 0);
const fix1 = (x) => Number(x.toFixed(1));
const days = (a, b) => (new Date(b) - new Date(a)) / 864e5;
const frFix = (o) => { if (Array.isArray(o)) o.forEach(frFix); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'fr' && typeof v === 'string') o[k] = v.replace(/(\d)\.(\d)/g, '$1,$2'); else frFix(v); } };

/**
 * ds = {
 *  year, mode: 'year'|'sample', profile (X user object), me (id),
 *  posts[] (own posts incl. replies), incoming[] (posts by others that mention/reply to the account), users{id:user},
 *  scope: 'all'|'top_sample'|'window'            // what the likes/views totals cover
 *  counts: null | { total, replies, incoming, daily:[{date,posts}], monthlyPosts:[12], monthlyIncoming:[12]|null }  // exact, from counts/all
 *  cost_usd, notes:[{en,fr}], exclude: RegExp|null, now: Date
 * }
 */
function buildReport(ds) {
  const EX = ds.exclude || null;
  const me = ds.me;
  const users = ds.users || {};
  const bad = new Set(Object.values(users).filter((u) => EX && EX.test(u.username + ' ' + u.name)).map((u) => u.id));
  const okPost = (p) => !(EX && EX.test(p.text)) && !bad.has(p.in_reply_to_user_id) && !((p.entities && p.entities.mentions) || []).some((m) => bad.has(m.id));
  const posts = ds.posts.filter(okPost);
  const incoming = ds.incoming.filter((p) => okPost(p) && !bad.has(p.author_id));
  const person = (id) => { const u = users[id]; return { username: u.username, name: u.name, avatar_url: avatar(u), verified: !!u.verified }; };
  const n = posts.length;
  const orig = posts.filter((p) => kindOf(p) !== 'reply'), rep = posts.filter((p) => kindOf(p) === 'reply');
  const linked = posts.filter((p) => /https:\/\/t\.co\//.test(p.text)), plain = posts.filter((p) => !/https:\/\/t\.co\//.test(p.text));
  const likes = sum(posts, 'like_count'), views = sum(posts, 'impression_count'), reps = sum(posts, 'reply_count'), rts = sum(posts, 'retweet_count'), qs = sum(posts, 'quote_count'), bms = sum(posts, 'bookmark_count');
  const pm = posts.map((p) => p.created_at).sort(), mm = incoming.map((p) => p.created_at).sort();
  const yearMode = ds.mode === 'year';
  const C = ds.counts;

  // contacts out / engagers in
  const out = new Map(), outRep = new Map(), outMen = new Map(), inc = new Map(), incRep = new Map();
  const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const p of posts) {
    const s = new Set(); const r = p.in_reply_to_user_id;
    if (r && r !== me) { bump(outRep, r); s.add(r); }
    for (const m of (p.entities && p.entities.mentions) || []) if (m.id !== me && !s.has(m.id)) { bump(outMen, m.id); s.add(m.id); }
    s.forEach((i) => bump(out, i));
  }
  const incDays = new Map();
  for (const p of incoming) {
    if (p.author_id === me) continue;
    bump(inc, p.author_id); if (p.in_reply_to_user_id === me) bump(incRep, p.author_id);
    const day = (p.created_at || '').slice(0, 10);
    if (day) { if (!incDays.has(p.author_id)) incDays.set(p.author_id, new Set()); incDays.get(p.author_id).add(day); }
  }
  const top = (m, k, pred) => [...m.entries()].filter(([i]) => users[i] && (!pred || pred(i))).sort((a, b) => b[1] - a[1]).slice(0, k);
  const contacts = top(out, 10).map(([i, c]) => ({ ...person(i), interactions: c, replies_to: outRep.get(i) || 0, mentions: outMen.get(i) || 0, mentioned_you_back: inc.get(i) || 0 }));
  // Top fans: only accounts that wrote in on at least two different days, so a one-day pile-on cannot take the ranking.
  const engagers = top(inc, 10, (i) => (incDays.get(i) || new Set()).size >= 2).map(([i, c]) => ({ ...person(i), mentions_of_you: c, direct_replies: incRep.get(i) || 0, followers: (users[i].public_metrics || {}).followers_count ?? null }));
  const score = new Map(); for (const [i, c] of out) score.set(i, (score.get(i) || 0) + c); for (const [i, c] of inc) score.set(i, (score.get(i) || 0) + c);
  const ranked = [...score.entries()].filter(([i]) => users[i] && i !== me).sort((a, b) => b[1] - a[1] || (out.get(b[0]) || 0) - (out.get(a[0]) || 0)).slice(0, 28).map(([i]) => i);
  const dir = (i) => { const a = out.get(i) || 0, b = inc.get(i) || 0; return a && b && Math.min(a, b) / Math.max(a, b) >= 1 / 3 ? 'both' : a > b ? 'out' : 'in'; };
  const mem = (i) => ({ ...person(i), score: score.get(i), you_to_them: out.get(i) || 0, them_to_you: inc.get(i) || 0, direction: dir(i) });
  const rings = [
    { name: { en: 'Inner circle', fr: 'Cercle intime' }, members: ranked.slice(0, 5).map(mem) },
    { name: { en: 'Close ring', fr: 'Cercle proche' }, members: ranked.slice(5, 14).map(mem) },
    { name: { en: 'Outer ring', fr: 'Cercle élargi' }, members: ranked.slice(14, 28).map(mem) },
  ].filter((r) => r.members.length);

  const pitem = (p) => ({ id: p.id, url: p.url || `https://x.com/i/status/${p.id}`, text: (p.text || '').slice(0, 280), created_at: p.created_at, kind: kindOf(p), metrics: { likes: M(p, 'like_count'), views: M(p, 'impression_count'), replies: M(p, 'reply_count'), reposts: M(p, 'retweet_count'), quotes: M(p, 'quote_count'), bookmarks: M(p, 'bookmark_count') } });
  const best = (k) => [...posts].sort((a, b) => M(b, k) - M(a, k) || M(b, 'like_count') - M(a, 'like_count')).slice(0, 5).map(pitem);
  const com = incoming.filter((p) => p.in_reply_to_user_id === me && p.author_id !== me && users[p.author_id])
    .sort((a, b) => M(b, 'like_count') - M(a, 'like_count') || M(b, 'reply_count') - M(a, 'reply_count') || M(b, 'impression_count') - M(a, 'impression_count')).slice(0, 6)
    .map((p) => ({ ...pitem(p), author: person(p.author_id) }));

  // activity (hour + day from the posts we read; exact daily from counts when available)
  const byHour = Array.from({ length: 24 }, (_, h) => ({ hour: h, posts: 0, likes: 0, views: 0 }));
  const dayMap = new Map();
  for (const p of posts) { const h = +p.created_at.slice(11, 13); byHour[h].posts++; byHour[h].likes += M(p, 'like_count'); byHour[h].views += M(p, 'impression_count');
    const d = p.created_at.slice(0, 10); const o = dayMap.get(d) || { date: d, posts: 0, likes: 0, views: 0 }; o.posts++; o.likes += M(p, 'like_count'); o.views += M(p, 'impression_count'); dayMap.set(d, o); }
  const byDay = (yearMode && C ? C.daily.filter((d) => d.posts > 0).map((d) => ({ date: d.date, posts: d.posts, likes: (dayMap.get(d.date) || {}).likes ?? 0, views: (dayMap.get(d.date) || {}).views ?? 0 })) : [...dayMap.values()].sort((a, b) => a.date < b.date ? -1 : 1));
  const busiest = byDay.length ? byDay.reduce((a, b) => (b.posts > a.posts ? b : a)) : null;

  // monthly (year mode)
  let monthly = null, bestMonth = null, streak = null;
  if (yearMode && C && C.monthlyPosts) {
    const likesByM = Array(12).fill(0), viewsByM = Array(12).fill(0);
    for (const p of posts) { const mi = +p.created_at.slice(5, 7) - 1; likesByM[mi] += M(p, 'like_count'); viewsByM[mi] += M(p, 'impression_count'); }
    const exactLikes = ds.scope === 'all';
    monthly = C.monthlyPosts.map((c, i) => ({ month: i + 1, posts: c, likes: exactLikes ? likesByM[i] : null, views: exactLikes ? viewsByM[i] : null, incoming: C.monthlyIncoming ? C.monthlyIncoming[i] : null }));
    const bi = monthly.reduce((b, m, i) => (m.posts > monthly[b].posts ? i : b), 0);
    const bl = exactLikes ? monthly.reduce((b, m, i) => (m.likes > monthly[b].likes ? i : b), 0) : null;
    bestMonth = bl != null && monthly[bl].likes > 0 ? { month: bl + 1, basis: 'likes', posts: monthly[bl].posts, likes: monthly[bl].likes } : { month: bi + 1, basis: 'posts', posts: monthly[bi].posts, likes: null };
    // longest streak from daily counts
    const set = new Set(C.daily.filter((d) => d.posts > 0).map((d) => d.date)); const ds2 = [...set].sort();
    let bestS = null, cur = null;
    for (const d of ds2) { if (cur && days(cur.to, d) === 1) { cur.to = d; cur.days++; } else cur = { from: d, to: d, days: 1 }; if (!bestS || cur.days > bestS.days) bestS = { ...cur }; }
    streak = bestS;
  }

  const top5Share = inc.size ? Math.round(100 * [...inc.values()].sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0) / [...inc.values()].reduce((a, b) => a + b, 0)) : 0;
  const O = { n: orig.length, likes: sum(orig, 'like_count'), al: avg(orig, 'like_count'), av: avg(orig, 'impression_count') };
  const R = { n: rep.length, al: avg(rep, 'like_count'), av: avg(rep, 'impression_count') };
  const L = { n: linked.length, al: avg(linked, 'like_count') }, P = { n: plain.length, al: avg(plain, 'like_count') };
  const totalPosts = yearMode && C ? C.total : n;
  const replyShare = yearMode && C && C.replies != null ? Math.round(100 * C.replies / Math.max(1, C.total)) : Math.round(100 * R.n / Math.max(1, n));
  const spanDays = n ? days(pm[0], pm[pm.length - 1]) : 0;
  const year = ds.year;
  const e0 = engagers[0];
  const engRate = views ? Number((100 * (likes + reps + rts + qs) / views).toFixed(2)) : null;

  // persona
  const persona = replyShare >= 70
    ? { title: { en: 'Heart of the Conversation', fr: 'Au cœur des conversations' }, tagline: { en: `${replyShare}% of your posts are replies. You talk with people, not at them.`, fr: `${replyShare} % de tes posts sont des réponses. Tu parles avec les gens, pas juste devant eux.` } }
    : (linked.length / Math.max(1, n) >= 0.5
      ? { title: { en: 'The Visual Storyteller', fr: 'Le conteur d\'images' }, tagline: { en: `${Math.round(100 * linked.length / n)}% of your posts carry a photo, video or link.`, fr: `${Math.round(100 * linked.length / n)} % de tes posts portent une image, une vidéo ou un lien.` } }
      : { title: { en: 'The Broadcaster', fr: 'La voix qui porte' }, tagline: { en: `${100 - replyShare}% of your posts are standalone: you share, others join in.`, fr: `${100 - replyShare} % de tes posts sont des originaux : tu partages, les autres embarquent.` } });

  // analysis (template; replaceable by the bot)
  const wk = [];
  if (L.n >= 5 && P.n >= 5 && P.al > 0) wk.push({ en: `Posts with a photo, video or link average ${L.al.toFixed(1)} likes versus ${P.al.toFixed(1)} for text-only posts (${(L.al / P.al).toFixed(1)}x), over ${L.n} and ${P.n} posts.`, fr: `Les posts avec photo, vidéo ou lien ont en moyenne ${L.al.toFixed(1)} j'aime contre ${P.al.toFixed(1)} pour les posts sans média (${(L.al / P.al).toFixed(1)} x), sur ${L.n} et ${P.n} posts.` });
  if (O.n >= 1 && R.n >= 1 && likes > 0) wk.push({ en: `Your ${O.n} standalone posts brought in ${Math.round(100 * O.likes / likes)}% of the likes we counted while being ${Math.round(100 * O.n / n)}% of the posts: about ${O.al.toFixed(0)} likes each against ${R.al.toFixed(1)} for replies.`, fr: `Tes ${O.n} posts originaux ont rapporté ${Math.round(100 * O.likes / likes)} % des j'aime comptés en ne représentant que ${Math.round(100 * O.n / n)} % des posts : environ ${O.al.toFixed(0)} j'aime chacun contre ${R.al.toFixed(1)} pour une réponse.` });
  if (e0 && contacts[0] && e0.username === contacts[0].username) wk.push({ en: `You answer back. @${e0.username} is both your top engager (${e0.mentions_of_you} mentions) and your top contact: the loop keeps people coming back.`, fr: `Tu réponds toujours. @${e0.username} est à la fois ta plus fidèle (${e0.mentions_of_you} mentions) et ton contact numéro un : cette boucle fait revenir les gens.` });
  while (wk.length < 2) wk.push({ en: `Your most-liked post got ${best('like_count')[0] ? best('like_count')[0].metrics.likes : 0} likes: that is the kind of post to repeat.`, fr: `Ton post le plus aimé a reçu ${best('like_count')[0] ? best('like_count')[0].metrics.likes : 0} j'aime : c'est le genre de post à répéter.` });
  const tt = [];
  if (O.n && R.n && n > O.n) tt.push({ en: `Share more standalone posts. Only ${O.n} of ${n} posts we read are standalone, yet they average about ${O.av.toFixed(0)} views against ${R.av.toFixed(0)} for replies.`, fr: `Publie plus de posts originaux. Seulement ${O.n} des ${n} posts lus le sont, et ils ont en moyenne environ ${O.av.toFixed(0)} vues contre ${R.av.toFixed(0)} pour une réponse.` });
  tt.push({ en: 'Add a photo or a short video to more of your posts. Media is where likes tend to come from.', fr: 'Ajoute une image ou une courte vidéo à plus de tes posts. C\'est souvent là que viennent les j\'aime.' });
  tt.push({ en: 'Widen the circle: keep your regulars, and answer one or two new accounts a day.', fr: 'Élargis le cercle : garde tes habitués, et réponds à un ou deux nouveaux comptes par jour.' });
  const sampleDays = Math.round(spanDays * 10) / 10;
  const analysis = {
    summary: { en: `In ${yearMode ? year : `the last ${n} posts we read`}, ${replyShare}% of your posts were replies, to ${out.size} different people${yearMode ? ' in the sample' : ''}. ${inc.size} accounts wrote to you, and your top 5 engagers make up ${top5Share}% of what comes in. Your circle is warm and loyal${top5Share >= 20 ? ', but concentrated' : ' and wide'}.`,
      fr: `${yearMode ? `En ${year}` : `Dans les ${n} derniers posts lus`}, ${replyShare} % de tes posts étaient des réponses, à ${out.size} personnes différentes${yearMode ? ' dans l\'échantillon' : ''}. ${inc.size} comptes t'ont écrit, et tes 5 plus fidèles représentent ${top5Share} % de ce qui entre. Ton cercle est chaleureux et fidèle${top5Share >= 20 ? ', mais concentré' : ' et large'}.` },
    what_works: wk.slice(0, 4), what_to_try: tt.slice(0, 4),
    caveats: [yearMode
      ? { en: `Totals of posts and the month-by-month rhythm are exact counts for ${year}. Likes, views, best posts, people and comments come from ${ds.scope === 'all' ? 'every post' : 'the top posts and a sample of replies'} we read, so treat them as hints, not rules.`, fr: `Les totaux de posts et le rythme mois par mois sont des comptes exacts pour ${year}. Les j'aime, vues, meilleurs posts, personnes et commentaires viennent ${ds.scope === 'all' ? 'de tous les posts' : 'des meilleurs posts et d\'un échantillon de réponses'} lus : prends-les comme des pistes, pas des règles.` }
      : { en: `Sample window, not the full year: ${n} posts over about ${sampleDays} days. Read the trends as hints, not as rules.`, fr: `Fenêtre d'exemple, pas l'année complète : ${n} posts sur environ ${sampleDays} jours. Prends ces tendances comme des pistes, pas comme des règles.` }],
  };
  const T = (id, en, fr, value, sub, format = 'int') => ({ id, label: { en, fr }, value, format, ...(sub ? { sub } : {}) });
  const scopeLabel = ds.scope === 'all' ? [['Likes received', 'J\'aime reçus'], ['Views', 'Vues']] : ds.scope === 'top_sample' ? [['Likes on top posts', 'J\'aime sur tes meilleurs posts'], ['Views on top posts', 'Vues sur tes meilleurs posts']] : [['Likes received (sample)', 'J\'aime reçus (échantillon)'], ['Views (sample)', 'Vues (échantillon)']];
  const key = [];
  key.push(T('posts', yearMode ? `Posts in ${year}` : 'Posts analyzed', yearMode ? `Posts en ${year}` : 'Posts analysés', totalPosts, yearMode ? { en: 'exact count, Jan 1 to today', fr: 'compte exact, du 1er janvier à aujourd\'hui' } : { en: `${sampleDays} days`, fr: `${sampleDays} jours` }));
  key.push(T('likes', scopeLabel[0][0], scopeLabel[0][1], likes, { en: `${(likes / Math.max(1, n)).toFixed(1)} per post read`, fr: `${(likes / Math.max(1, n)).toFixed(1)} par post lu` }));
  key.push(T('views', scopeLabel[1][0], scopeLabel[1][1], views, { en: `${Math.round(views / Math.max(1, n))} per post read`, fr: `${Math.round(views / Math.max(1, n))} par post lu` }));
  if (engRate != null) key.push(T('engagement', 'Engagement rate', 'Taux d\'engagement', engRate, { en: 'likes + replies + reposts + quotes ÷ views', fr: 'j\'aime + réponses + reposts + citations ÷ vues' }, 'percent'));
  key.push(T('replies', 'Replies received', 'Réponses reçues', reps), T('reposts', 'Reposts', 'Republications', rts), T('bookmarks', 'Bookmarks', 'Signets', bms));
  key.push(T('reply_share', 'Replies share', 'Part de réponses', replyShare, yearMode && C && C.replies != null ? { en: `${C.replies} of ${C.total} posts`, fr: `${C.replies} de ${C.total} posts` } : { en: `${R.n} of ${n} posts`, fr: `${R.n} de ${n} posts` }, 'percent'));
  key.push(T('people_talked', 'People you talked to', 'Personnes à qui tu parles', out.size), T('people_incoming', 'People who wrote to you', 'Personnes qui t\'ont écrit', inc.size, { en: `${incoming.length} posts read`, fr: `${incoming.length} posts lus` }));
  if (yearMode && C && C.incoming != null) key.push(T('incoming_total', `Replies and mentions in ${year}`, `Réponses et mentions en ${year}`, C.incoming, { en: 'exact count', fr: 'compte exact' }));

  const pr = ds.profile, pmx = pr.public_metrics || {};
  const notes = [
    yearMode ? { en: `Year recap for ${year}, January 1 to ${ds.now.toISOString().slice(0, 10)} (UTC). Posts per month and per day are exact counts from the X API.`, fr: `Bilan de l'année ${year}, du 1er janvier au ${ds.now.toISOString().slice(0, 10)} (UTC). Les posts par mois et par jour sont des comptes exacts de l'API de X.` }
      : { en: 'Computed from the most recent posts and mentions the public X API returns. Sample window shown on the report.', fr: 'Calculé à partir des posts et mentions récents que l\'API publique de X retourne. La fenêtre d\'exemple est indiquée sur le rapport.' },
    { en: 'Not available from public data, so left out: profile visits, follower growth over time, impressions on other people\'s posts, who liked your posts, and private metrics.', fr: 'Non disponible dans les données publiques, donc omis : visites du profil, croissance des abonnés, vues sur les posts des autres, qui a aimé tes posts, et les mesures privées.' },
    { en: 'People and best comments come from replies and @mentions only, not from likes or DMs.', fr: 'Les personnes et meilleurs commentaires viennent uniquement des réponses et des @mentions, pas des j\'aime ni des messages privés.' },
    { en: 'Top fans are accounts that wrote to you on at least two different days, so a single busy day does not decide the ranking.', fr: 'Tes plus fidèles sont les comptes qui t\'ont écrit au moins deux jours différents, pour qu\'une seule journée chargée ne décide pas du classement.' },
    ...(ds.notes || []),
  ];
  const coverage = yearMode
    ? { mode: 'year', year, from: `${year}-01-01T00:00:00.000Z`, to: ds.now.toISOString(), likes_scope: ds.scope, posts_read: n, incoming_read: incoming.length, cost_usd: ds.cost_usd ?? null,
        note: { en: `Full ${year} recap${ds.scope === 'all' ? '' : ' (top posts sampled)'}`, fr: `Bilan complet ${year}${ds.scope === 'all' ? '' : ' (meilleurs posts échantillonnés)'}` } }
    : { mode: 'sample', year, from: pm[0], to: pm[pm.length - 1], likes_scope: 'window', posts_read: n, incoming_read: incoming.length, cost_usd: ds.cost_usd ?? null,
        note: { en: `SAMPLE WINDOW: ${n} posts over ${sampleDays} days, not the full year. The live version reads the whole of ${year}.`, fr: `FENÊTRE D'EXEMPLE : ${n} posts sur ${sampleDays} jours, pas l'année complète. La version en ligne lit toute l'année ${year}.` } };
  const report = {
    schema_version: '1.1', generated_at: ds.now.toISOString(), timezone: 'UTC', year, coverage,
    profile: { id: pr.id, username: pr.username, name: pr.name, avatar_url: avatar(pr), bio: pr.description ?? null, location: pr.location ?? null, joined: pr.created_at, verified: !!pr.verified, followers: pmx.followers_count, following: pmx.following_count, posts_total: pmx.tweet_count, likes_given_total: pmx.like_count, media_total: pmx.media_count },
    window: { posts: { count: n, from: pm[0], to: pm[pm.length - 1] }, mentions: { count: incoming.length, from: mm[0] || pm[0], to: mm[mm.length - 1] || pm[pm.length - 1] } },
    key_stats: key, persona,
    best_posts: { by_likes: best('like_count'), by_views: best('impression_count'), by_replies: best('reply_count') },
    top_contacts: contacts, top_engagers: engagers, best_comments: com,
    interaction_circle: { center: { username: pr.username, avatar_url: avatar(pr) }, rings },
    activity: { by_hour: byHour, by_day: byDay, ...(busiest ? { busiest_day: { date: busiest.date, posts: busiest.posts } } : {}) },
    ...(monthly ? { monthly, best_month: bestMonth } : {}), ...(streak ? { streak } : {}),
    analysis, data_notes: notes,
  };
  frFix(report);
  return report;
}
module.exports = { buildReport, kindOf };
