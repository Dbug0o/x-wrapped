// Fetches a FULL-YEAR dataset for a handle from the X API v2 (pay-per-use), under a hard cost cap.
// Needs X_BEARER_TOKEN (app-only). Pricing used (docs.x.com): post read $0.005, user read $0.010 per resource, counts/all $0.010 per request.
// Strategy (cheap first, exact where it matters):
//   1. user lookup                       -> id, profile                                 (~$0.01)
//   2. counts/all, day granularity       -> EXACT posts per day/month, replies, incoming  (~$0.01 per request)
//   3. own posts:     read ALL year posts if affordable, else the top posts per month (sort_order=relevancy)
//   4. incoming:      read ALL if affordable, else the top replies/mentions per month (relevancy)
// Note: the user timeline endpoint stops at 3,200 posts and mentions at 800, so a full year needs search/all (used here).
const PRICE = { post: 0.005, user: 0.010, counts: 0.010 };
const WORST = PRICE.post + PRICE.user; // $0.015 per post if each one brings a new (billed) user object
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MS_DAY = 864e5;

class Budget {
  constructor(max) { this.max = max; this.spent = 0; this.log = []; }
  add(usd, what) { this.spent += usd; this.log.push([what, +usd.toFixed(4)]); }
  left() { return this.max - this.spent; }
  can(usd) { return this.spent + usd <= this.max + 1e-9; }
}

function client({ bearer, base = 'https://api.x.com/2', fetchImpl = fetch, searchDelayMs = 1100, budget }) {
  let lastSearch = 0;
  async function get(path, params, { isSearch = false } = {}) {
    if (isSearch) { const w = lastSearch + searchDelayMs - Date.now(); if (w > 0) await sleep(w); lastSearch = Date.now(); }
    const url = new URL(base + path);
    for (const [k, v] of Object.entries(params || {})) if (v != null) url.searchParams.set(k, Array.isArray(v) ? v.join(',') : v);
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetchImpl(url, { headers: { authorization: 'Bearer ' + bearer } });
      if (res.status === 429) { const reset = +res.headers.get('x-rate-limit-reset') * 1000; await sleep(Math.min(Math.max(reset - Date.now(), 1000), 20000)); continue; }
      if (!res.ok) { const e = new Error('X API ' + res.status + ' ' + path); e.status = res.status; throw e; }
      return res.json();
    }
    const e = new Error('X API rate limited'); e.status = 429; throw e;
  }
  return { get };
}

const POST_FIELDS = ['created_at', 'public_metrics', 'entities', 'referenced_tweets', 'in_reply_to_user_id', 'conversation_id', 'lang', 'text', 'author_id'];
const EXPANSIONS = ['author_id', 'in_reply_to_user_id', 'entities.mentions.username'];
const USER_FIELDS = ['username', 'name', 'profile_image_url', 'public_metrics', 'verified'];

async function fetchYear(handle, o) {
  const now = o.now || new Date(Date.now() - 20000);
  const year = o.year || now.getUTCFullYear();
  const start = new Date(Date.UTC(year, 0, 1));
  const budget = new Budget(o.maxUsd ?? +(process.env.XWRAPPED_MAX_USD || 3));
  const api = client({ ...o, budget });
  const notes = []; const users = {}; const addUsers = (inc) => { for (const u of (inc && inc.users) || []) users[u.id] = u; };
  const iso = (d) => d.toISOString().replace(/\.\d+Z$/, 'Z');

  // 1. profile
  const pj = await api.get(`/users/by/username/${handle}`, { 'user.fields': ['created_at', 'description', 'profile_image_url', 'public_metrics', 'verified', 'location', 'name'] });
  if (!pj.data) { const e = new Error('not_found'); e.code = 'not_found'; throw e; }
  const profile = pj.data; if (profile.protected) { const e = new Error('protected'); e.code = 'protected'; throw e; }
  budget.add(PRICE.user, 'user lookup'); users[profile.id] = profile; const me = profile.id;

  // 2. exact counts
  async function counts(query) {
    const daily = new Map(); let token = null, pages = 0;
    do {
      if (!budget.can(PRICE.counts) || pages++ > 40) { notes.push({ en: 'A count query stopped early because of the cost cap.', fr: 'Un compte s\'est arrêté plus tôt à cause du plafond de coût.' }); return null; }
      const j = await api.get('/tweets/counts/all', { query, granularity: 'day', start_time: iso(start), end_time: iso(now), next_token: token }, { isSearch: true });
      budget.add(PRICE.counts, 'counts ' + query);
      for (const b of j.data || []) daily.set(b.start.slice(0, 10), (daily.get(b.start.slice(0, 10)) || 0) + b.tweet_count);
      token = j.meta && j.meta.next_token;
    } while (token);
    return [...daily.entries()].sort().map(([date, posts]) => ({ date, posts }));
  }
  const dailyOwn = await counts(`from:${handle} -is:retweet`);
  let counts_ = null;
  const monthly = (daily) => { const m = Array(12).fill(0); for (const d of daily || []) m[+d.date.slice(5, 7) - 1] += d.posts; return m; };
  const total = (daily) => (daily || []).reduce((a, d) => a + d.posts, 0);
  if (dailyOwn) {
    counts_ = { total: total(dailyOwn), replies: null, incoming: null, daily: dailyOwn, monthlyPosts: monthly(dailyOwn), monthlyIncoming: null };
    const dr = await counts(`from:${handle} is:reply -is:retweet`); if (dr) counts_.replies = total(dr);
    const di = await counts(`to:${handle} -from:${handle}`); if (di) { counts_.incoming = total(di); counts_.monthlyIncoming = monthly(di); }
  }

  // 3/4. posts: all if affordable, else top per month
  const R = budget.left();
  const ownTotal = counts_ ? counts_.total : null, inTotal = counts_ && counts_.incoming != null ? counts_.incoming : null;
  const readAllOwn = ownTotal != null && ownTotal * WORST <= R * 0.45;
  const readAllIn = inTotal != null && inTotal * WORST <= R * 0.55;

  function buckets(unitCost, share) {
    for (const n of [12, 4, 2, 1]) if (n * 10 * unitCost <= share || n === 1) {
      const per = Math.max(10, Math.min(100, Math.floor(share / n / unitCost)));
      const size = 12 / n; const out = [];
      for (let i = 0; i < n; i++) { const s = new Date(Date.UTC(year, i * size, 1)), e = new Date(Math.min(Date.UTC(year, (i + 1) * size, 1), now.getTime())); if (s < e) out.push({ s, e, per }); }
      return out;
    }
  }
  async function search(query, { s, e, per, sort, all, cap }) {
    const rows = []; let token = null;
    for (let page = 0; page < 200; page++) {
      const want = all ? 100 : Math.min(100, per - rows.length);
      if (!all && want <= 0) break;
      const est = Math.max(10, want) * WORST; // worst case: every post also returns a new user
      if (!budget.can(est)) { notes.push({ en: 'Reading stopped early because of the cost cap.', fr: 'La lecture s\'est arrêtée plus tôt à cause du plafond de coût.' }); break; }
      const j = await api.get('/tweets/search/all', { query, start_time: iso(s), end_time: iso(e), max_results: Math.max(10, want), sort_order: sort, 'tweet.fields': POST_FIELDS, expansions: EXPANSIONS, 'user.fields': USER_FIELDS, next_token: token }, { isSearch: true });
      const d = j.data || []; rows.push(...d); addUsers(j.includes);
      budget.add(d.length * PRICE.post + ((j.includes && j.includes.users) || []).length * PRICE.user, 'search ' + query.slice(0, 24));
      token = j.meta && j.meta.next_token; if (!token || !d.length) break;
      if (cap && rows.length >= cap) break;
    }
    return rows;
  }
  let posts = [], incoming = [], scope = 'all';
  const ownQ = `from:${handle} -is:retweet`, inQ = `to:${handle} -from:${handle}`;
  if (readAllOwn) posts = await search(ownQ, { s: start, e: now, all: true, sort: 'recency' });
  else if (ownTotal === null && budget.left() < 0.05) notes.push({ en: 'Not enough budget to read posts.', fr: 'Pas assez de budget pour lire les posts.' });
  else {
    scope = 'top_sample';
    const L = budget.left(); const bs = buckets(WORST, L * 0.45);
    for (const b of bs) posts.push(...await search(ownQ, { ...b, sort: 'relevancy' }));
    notes.push({ en: `Likes, views and best posts come from the ${posts.length} most relevant posts of ${year} (top ${bs[0].per} per ${12 / bs.length === 1 ? 'month' : (12 / bs.length) + ' months'}).`, fr: `Les j'aime, vues et meilleurs posts viennent des ${posts.length} posts les plus pertinents de ${year} (top ${bs[0].per} par ${12 / bs.length === 1 ? 'mois' : (12 / bs.length) + ' mois'}).` });
  }
  if (readAllIn) incoming = await search(inQ, { s: start, e: now, all: true, sort: 'recency' });
  else {
    const L = budget.left(); const bs = buckets(WORST, L * 0.9);
    for (const b of bs) if (budget.left() > 10 * WORST) incoming.push(...await search(inQ, { ...b, sort: 'relevancy' }));
    notes.push({ en: `Best comments and top engagers come from the ${incoming.length} most relevant replies and mentions of ${year}, not from all of them.`, fr: `Les meilleurs commentaires et les plus fidèles viennent des ${incoming.length} réponses et mentions les plus pertinentes de ${year}, pas de toutes.` });
  }
  const seen = new Set(); posts = posts.filter((p) => !seen.has(p.id) && seen.add(p.id)); const seen2 = new Set(); incoming = incoming.filter((p) => !seen2.has(p.id) && seen2.add(p.id));
  return { year, mode: 'year', profile, me, posts, incoming, users, scope, counts: counts_, cost_usd: +budget.spent.toFixed(2), notes, now, budget_log: budget.log };
}
module.exports = { fetchYear, PRICE };
