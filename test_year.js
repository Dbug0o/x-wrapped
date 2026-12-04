// Offline test of the year pipeline with a mock X API (no network, no key, synthetic data used ONLY to test logic).
const http = require('http');
const { fetchYear } = require('./lib/xapi');
const { buildReport } = require('./lib/compute');
const Ajv = require('ajv'); const addFormats = require('ajv-formats'); const fs = require('fs');
const ajv = new Ajv({ strict: false }); addFormats(ajv); const validate = ajv.compile(JSON.parse(fs.readFileSync(__dirname + '/report_schema.json', 'utf8')));
function mock(totalPostsPerDay) {
  const U = (i) => ({ id: 'u' + i, username: 'friend' + i, name: 'Friend ' + i, profile_image_url: 'https://pbs.twimg.com/profile_images/1/x_normal.jpg', public_metrics: { followers_count: 100 + i } });
  const mk = (id, author, d, extra = {}) => ({ id: String(id), text: 'post ' + id + (id % 3 ? '' : ' https://t.co/x'), created_at: d.toISOString(), author_id: author, public_metrics: { like_count: id % 17, impression_count: (id % 17) * 40, reply_count: id % 3, retweet_count: id % 2, quote_count: 0, bookmark_count: 0 }, ...extra });
  let calls = []; let n = 1;
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); calls.push(u.pathname); res.setHeader('content-type', 'application/json');
    if (u.pathname.startsWith('/2/users/by/username')) return res.end(JSON.stringify({ data: { id: 'me', username: 'tester', name: 'Tester', profile_image_url: 'https://pbs.twimg.com/profile_images/9/me_normal.jpg', created_at: '2020-01-01T00:00:00.000Z', public_metrics: { followers_count: 10, following_count: 5, tweet_count: 999, like_count: 50, media_count: 3 } } }));
    if (u.pathname.endsWith('/counts/all')) { const q = u.searchParams.get('query'); const per = q.startsWith('to:') ? 2 : q.includes('is:reply') ? Math.floor(totalPostsPerDay / 2) : totalPostsPerDay; const data = []; for (let d = new Date(Date.UTC(2026, 0, 1)); d < new Date(Date.UTC(2026, 10, 1)); d = new Date(+d + 864e5)) if (d.getUTCDate() % 4) data.push({ start: d.toISOString(), end: d.toISOString(), tweet_count: per }); return res.end(JSON.stringify({ data, meta: {} })); }
    if (u.pathname.endsWith('/search/all')) {
      const q = u.searchParams.get('query'); const s = new Date(u.searchParams.get('start_time')); const e = new Date(u.searchParams.get('end_time')); const max = +u.searchParams.get('max_results'); const incoming = q.startsWith('to:');
      const data = []; for (let i = 0; i < Math.min(max, 40); i++) { const d = new Date(+s + ((+e - +s) * (i + 1)) / 42); data.push(incoming ? mk(n++, 'u' + (i % 7), d, { in_reply_to_user_id: 'me', referenced_tweets: [{ type: 'replied_to', id: '1' }] }) : mk(n++, 'me', d, i % 2 ? { in_reply_to_user_id: 'u' + (i % 5), referenced_tweets: [{ type: 'replied_to', id: '1' }], entities: { mentions: [{ id: 'u' + (i % 5), username: 'friend' + (i % 5) }] } } : {})); }
      return res.end(JSON.stringify({ data, includes: { users: [0, 1, 2, 3, 4, 5, 6].map(U) }, meta: { result_count: data.length } }));
    }
    res.statusCode = 404; res.end('{}');
  });
  return new Promise((r) => srv.listen(0, () => r({ srv, base: 'http://localhost:' + srv.address().port + '/2', calls })));
}
(async () => {
  for (const [label, perDay, maxUsd] of [['small account', 1, 3], ['heavy account', 100, 3], ['tiny cap', 100, 0.5]]) {
    const { srv, base, calls } = await mock(perDay);
    const ds = await fetchYear('tester', { bearer: 'x', base, maxUsd, searchDelayMs: 0, now: new Date(Date.UTC(2026, 9, 31, 12)) });
    const r = buildReport(ds);
    const ok = validate(r);
    console.log(label, '| cost $' + ds.cost_usd, '(cap ' + maxUsd + ')', '| scope', ds.scope, '| posts read', ds.posts.length, '| incoming', ds.incoming.length, '| calls', calls.length, '| schema', ok ? 'OK' : JSON.stringify(validate.errors[0]), '| best month', JSON.stringify(r.best_month), '| streak', r.streak && r.streak.days);
    if (ds.cost_usd > maxUsd + 0.01) { console.log('COST CAP VIOLATED'); process.exitCode = 1; }
    if (process.argv.includes('--write') && label === 'heavy account') { r.profile.username = 'layouttest'; r.coverage.note = { en: 'SYNTHETIC LAYOUT TEST: numbers are not real', fr: 'TEST DE MISE EN PAGE SYNTHÉTIQUE : chiffres non réels' }; fs.writeFileSync(__dirname + '/demo/layouttest.json', JSON.stringify(r)); }
    srv.close();
  }
})();
