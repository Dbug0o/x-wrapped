// Tiny dependency-light server: static files + /api/report + /api/avatar (same-origin avatar proxy so the PNG export is never blocked by CORS).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');
const { getReport, BotError } = require('./bot_adapter');

const PORT = process.env.PORT || 5173;
const PUB = path.join(__dirname, 'public');
const ajv = new Ajv({ allErrors: false, strict: false });
addFormats(ajv);
const validate = ajv.compile(JSON.parse(fs.readFileSync(path.join(__dirname, 'report_schema.json'), 'utf8')));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const cache = new Map(); // handle -> {t, report}   (24h)
const hits = new Map();  // ip -> [timestamps]

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function limited(ip) {
  const now = Date.now(); const a = (hits.get(ip) || []).filter((t) => now - t < 60000); a.push(now); hits.set(ip, a); return a.length > 12;
}
const PLACEHOLDER = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0b1230"/><circle cx="32" cy="26" r="11" fill="#2a4bb0"/><path d="M10 58c3-14 13-20 22-20s19 6 22 20z" fill="#2a4bb0"/></svg>';

async function avatar(req, res, u) {
  const raw = u.searchParams.get('url') || '';
  let target; try { target = new URL(raw); } catch { return send(res, 400, PLACEHOLDER, 'image/svg+xml'); }
  if (target.hostname !== 'pbs.twimg.com') return send(res, 400, PLACEHOLDER, 'image/svg+xml');
  const key = crypto.createHash('sha1').update(target.href).digest('hex');
  const file = path.join(__dirname, 'cache', key + '.img');
  try {
    if (!fs.existsSync(file)) {
      const r = await fetch(target.href, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error('bad');
      fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    }
    res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400' });
    fs.createReadStream(file).pipe(res);
  } catch { send(res, 200, PLACEHOLDER, 'image/svg+xml'); }
}

async function report(req, res, u) {
  const handle = (u.searchParams.get('handle') || '').replace(/^@/, '');
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return send(res, 400, { error: { code: 'invalid_handle', message: { en: 'That does not look like an X handle. Use 1 to 15 letters, digits or underscores.', fr: "Ça ne ressemble pas à un compte X. Utilise 1 à 15 lettres, chiffres ou tirets bas." } } });
  if (limited(req.socket.remoteAddress)) return send(res, 429, { error: { code: 'rate_limited', message: { en: 'Too many requests. Wait a minute.', fr: 'Trop de demandes. Attends une minute.' } } });
  const key = handle.toLowerCase(); const c = cache.get(key);
  if (c && Date.now() - c.t < 864e5) return send(res, 200, c.report);
  try {
    const r = await getReport(handle);
    if (r && r.error) return send(res, 404, r);
    if (!validate(r)) { console.error('schema', validate.errors[0]); return send(res, 502, { error: { code: 'upstream_error', message: { en: 'The bot returned a report we could not read. Try again.', fr: "Le bot a retourné un rapport illisible. Réessaie." } } }); }
    cache.set(key, { t: Date.now(), report: r });
    send(res, 200, r);
  } catch (e) {
    if (e instanceof BotError) return send(res, e.status, { error: { code: e.code, message: e.msg } });
    console.error(e); send(res, 500, { error: { code: 'upstream_error', message: { en: 'Something went wrong. Try again.', fr: "Quelque chose s'est mal passé. Réessaie." } } });
  }
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/report') return report(req, res, u);
  if (u.pathname === '/api/avatar') return avatar(req, res, u);
  let p = u.pathname === '/' ? '/index.html' : u.pathname;
  if (p === '/report') p = '/report.html';
  const f = path.normalize(path.join(PUB, p));
  if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, 'Not found', 'text/plain');
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('X Wrapped prototype on http://localhost:' + PORT));
