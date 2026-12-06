#!/usr/bin/env node
// Build a fully static GitHub Pages demo into site/.
// Uses only the public fixture demo/dbug0o.json (and its public avatars).
// Never copies tokens, .env, cache into the output, or anything from personal data dirs.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'site');
const PUB = path.join(ROOT, 'public');
const FIXTURE = path.join(ROOT, 'demo', 'dbug0o.json');
const PLACEHOLDER = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0b1230"/><circle cx="32" cy="26" r="11" fill="#2a4bb0"/><path d="M10 58c3-14 13-20 22-20s19 6 22 20z" fill="#2a4bb0"/></svg>');

const FORBIDDEN_NAME = new Set(['.env', '_test_download.mp4']);
const SECRET_RE = /X_BEARER|XWRAPPED_BOT_TOKEN|BEGIN (RSA |OPENSSH )?PRIVATE KEY|sk-live-|xai-[A-Za-z0-9]{20,}/i;

function mkdirp(p) { fs.mkdirSync(p, { recursive: true }); }
function copyDir(src, dest) {
  mkdirp(dest);
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (FORBIDDEN_NAME.has(ent.name) || ent.name.startsWith('.')) continue;
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function collectAvatarUrls(obj, out = new Set()) {
  if (!obj || typeof obj !== 'object') return out;
  if (Array.isArray(obj)) { obj.forEach((x) => collectAvatarUrls(x, out)); return out; }
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'avatar_url' && typeof v === 'string' && v) out.add(v);
    else collectAvatarUrls(v, out);
  }
  return out;
}
function rewriteAvatars(obj, map) {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) return obj.forEach((x) => rewriteAvatars(x, map));
  for (const k of Object.keys(obj)) {
    if (k === 'avatar_url' && typeof obj[k] === 'string' && map.has(obj[k])) obj[k] = map.get(obj[k]);
    else rewriteAvatars(obj[k], map);
  }
}

async function vendorAvatar(url, destDir, usedNames) {
  const sha = crypto.createHash('sha1').update(url).digest('hex');
  let name;
  try {
    name = path.basename(new URL(url).pathname).replace(/[^\w.-]/g, '') || (sha + '.jpg');
  } catch {
    name = sha + '.jpg';
  }
  if (usedNames.has(name)) {
    const ext = path.extname(name) || '.jpg';
    name = path.basename(name, ext) + '-' + sha.slice(0, 8) + ext;
  }
  usedNames.add(name);

  const cacheFile = path.join(ROOT, 'cache', sha + '.img');
  let buf = null;
  if (fs.existsSync(cacheFile)) buf = fs.readFileSync(cacheFile);
  else {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'x-wrapped-pages-build' } });
      if (r.ok) buf = Buffer.from(await r.arrayBuffer());
      else console.warn('avatar HTTP', r.status, url);
    } catch (e) {
      console.warn('avatar fetch failed:', e.message, url);
    }
  }
  if (!buf) {
    name = name.replace(/\.(jpe?g|png|webp)$/i, '') + '.svg';
    buf = PLACEHOLDER;
    console.warn('using placeholder for', url);
  }
  fs.writeFileSync(path.join(destDir, name), buf);
  return 'data/avatars/' + name;
}

function scanSecrets(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) { scanSecrets(p, acc); continue; }
    if (FORBIDDEN_NAME.has(ent.name)) acc.push('forbidden file ' + p);
    if (!/\.(html|js|mjs|css|json|md|svg|txt|yml|yaml)$/i.test(ent.name)) continue;
    const text = fs.readFileSync(p, 'utf8');
    if (SECRET_RE.test(text)) acc.push('secret-like pattern in ' + path.relative(ROOT, p));
    if (text.includes('x-wrapped-data') || text.includes('/workspace/x-wrapped-data')) acc.push('personal data path in ' + path.relative(ROOT, p));
  }
  return acc;
}

async function main() {
  if (!fs.existsSync(FIXTURE)) throw new Error('missing public fixture ' + FIXTURE);
  const report = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
  const uname = report && report.profile && report.profile.username;
  if (!uname || uname.toLowerCase() !== 'dbug0o') throw new Error('fixture username is not DBug0o');

  fs.rmSync(OUT, { recursive: true, force: true });
  copyDir(PUB, OUT);

  const config = "window.XW = { static: true, demoHandle: 'DBug0o', demoData: 'data/dbug0o.json', repo: 'https://github.com/Dbug0o/x-wrapped' };\n";
  fs.writeFileSync(path.join(OUT, 'js', 'xw-config.js'), config);
  for (const name of ['index.html', 'report.html', 'full.html']) {
    const f = path.join(OUT, name);
    let html = fs.readFileSync(f, 'utf8');
    if (!html.includes('xw-config.js')) {
      html = html.replace('<script src="js/app.js"></script>', '<script src="js/xw-config.js"></script>\n<script src="js/app.js"></script>');
      if (!html.includes('xw-config.js')) throw new Error('could not inject xw-config.js into ' + name);
      fs.writeFileSync(f, html);
    }
  }

  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  fs.writeFileSync(path.join(OUT, '404.html'), '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./"><link rel="canonical" href="./"><title>X Wrapped</title><p><a href="./">X Wrapped</a></p>\n');

  const avatarDir = path.join(OUT, 'data', 'avatars');
  mkdirp(avatarDir);
  const urls = [...collectAvatarUrls(report)];
  const map = new Map();
  const usedNames = new Set();
  for (const url of urls) map.set(url, await vendorAvatar(url, avatarDir, usedNames));
  rewriteAvatars(report, map);
  const dumped = JSON.stringify(report);
  if (/pbs\.twimg\.com|https?:\/\/[^"]*profile_images/.test(dumped)) {
    throw new Error('rewritten fixture still has remote avatar URLs');
  }
  fs.writeFileSync(path.join(OUT, 'data', 'dbug0o.json'), dumped);

  // Safety: site/ must not contain server secrets, personal year data, or raw API dumps.
  const banned = [
    path.join(OUT, '.env'),
    path.join(OUT, 'demo', 'raw'),
    path.join(OUT, 'dbug0o_2026'),
  ];
  for (const b of banned) {
    if (fs.existsSync(b)) throw new Error('refusing to ship ' + b);
  }
  const hits = scanSecrets(OUT);
  if (hits.length) throw new Error('safety scan failed:\n' + hits.join('\n'));

  console.log('Built static demo in', path.relative(ROOT, OUT) + '/', 'avatars:', map.size);
}

main().catch((e) => { console.error(e); process.exit(1); });
