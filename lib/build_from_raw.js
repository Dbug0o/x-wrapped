// Builds demo/<handle>.json from saved raw X API pages (real data), in "sample" mode.
const fs = require('fs'), path = require('path');
const { buildReport } = require('./compute');
const dir = path.join(__dirname, '..', 'demo');
const load = (f) => { const t = fs.readFileSync(f, 'utf8'); return JSON.parse(t.slice(t.indexOf('{"'), t.lastIndexOf('}') + 1).replace(/\n(max_results was|X reads left)[^\n]*/g, '')); };
function parse(f) { const t = fs.readFileSync(f, 'utf8'); const s = t.indexOf('{"'); let depth = 0, inStr = false, esc = false, i = s; for (; i < t.length; i++) { const c = t[i]; if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; } else if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { depth--; if (depth === 0) break; } } return JSON.parse(t.slice(s, i + 1)); }
const posts = [], incoming = [], users = {};
for (const f of fs.readdirSync(path.join(dir, 'raw')).sort()) {
  const o = parse(path.join(dir, 'raw', f)); const target = f.startsWith('posts') ? posts : f.startsWith('mentions') ? incoming : null; if (!target) continue;
  target.push(...o.data); for (const u of (o.includes && o.includes.users) || []) users[u.id] = u;
}
const profile = parse(path.join(dir, 'profile_raw.json')).data; users[profile.id] = profile;
const report = buildReport({ year: 2026, mode: 'sample', profile, me: profile.id, posts, incoming, users, scope: 'window', counts: null, exclude: /elon|musk/i, now: new Date(), cost_usd: null });
fs.writeFileSync(path.join(dir, profile.username.toLowerCase() + '.json'), JSON.stringify(report, null, 1));
console.log(report.coverage.note.en, report.key_stats.slice(0, 4).map((s) => s.value));
