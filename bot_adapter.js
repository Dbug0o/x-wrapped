// Three modes (first match wins):
//   1. X_BEARER_TOKEN set  -> backend fetches the FULL YEAR (lib/xapi.js, hard cost cap XWRAPPED_MAX_USD, default 3), computes the report (lib/compute.js).
//      If XWRAPPED_BOT_URL is also set, the computed stats are sent to the Grok Bot (Mode B) which returns the persona + analysis text; otherwise template text is used.
//   2. only XWRAPPED_BOT_URL set -> the Grok Bot fetches with its own x tools (Mode A in bot_prompt.md; ~25 results per call, so a sampled year).
//   3. neither -> local fixtures demo/<handle>.json (sample window, labelled as such).
// Where the site talks to the "X Wrapped" Grok Bot.
// Production: set XWRAPPED_BOT_URL (and XWRAPPED_BOT_TOKEN). The adapter POSTs {handle, window_posts, window_mentions}
// to that URL and expects the bot's JSON (report_schema.json) or {error:{code,message}} back.
// You will wire this to however your Grok Bot is exposed (API / webhook / agent run); the contract is only "handle in, JSON out".
// Local dev: serves fixtures from demo/<handle>.json so the whole UI can be tried without any API cost.
const fs = require('fs');
const path = require('path');
const { fetchYear } = require('./lib/xapi');
const { buildReport } = require('./lib/compute');

class BotError extends Error {
  constructor(code, en, fr, status = 400) { super(en); this.code = code; this.msg = { en, fr }; this.status = status; }
}

async function getReport(handle, opts = {}) {
  const url = process.env.XWRAPPED_BOT_URL;
  const headers = { 'content-type': 'application/json', ...(process.env.XWRAPPED_BOT_TOKEN ? { authorization: 'Bearer ' + process.env.XWRAPPED_BOT_TOKEN } : {}) };
  const botCall = async (payload) => {
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload), signal: AbortSignal.timeout(120000) });
    if (!res.ok) throw new BotError('upstream_error', 'The analysis bot did not answer. Try again in a minute.', "Le bot d'analyse n'a pas répondu. Réessaie dans une minute.", 502);
    return res.json();
  };
  if (process.env.X_BEARER_TOKEN) {
    let ds;
    try { ds = await fetchYear(handle, { bearer: process.env.X_BEARER_TOKEN, year: opts.year, maxUsd: opts.maxUsd }); }
    catch (e) {
      if (e.code === 'not_found') throw new BotError('not_found', 'We could not find that account.', "On n'a pas trouvé ce compte.", 404);
      if (e.code === 'protected') throw new BotError('protected', 'This account is private, so there is nothing public to read.', "Ce compte est privé, il n'y a rien de public à lire.", 404);
      if (e.status === 429) throw new BotError('rate_limited', 'X is busy right now. Try again in a minute.', "X est occupé en ce moment. Réessaie dans une minute.", 429);
      throw new BotError('upstream_error', 'Could not read the account from X. Try again.', "Impossible de lire le compte sur X. Réessaie.", 502);
    }
    const report = buildReport(ds);
    if (url) { try { const w = await botCall({ mode: 'write_analysis', handle, stats: report }); if (w && w.persona && w.analysis) { report.persona = w.persona; report.analysis = w.analysis; } } catch (e) { console.error('bot analysis skipped:', e.message); } }
    return report;
  }
  if (url) return botCall({ mode: 'fetch_and_report', handle, year: opts.year || new Date().getFullYear(), window_posts: opts.windowPosts || 125, window_mentions: opts.windowMentions || 125 });
  const f = path.join(__dirname, 'demo', handle.toLowerCase() + '.json');
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  throw new BotError('bot_not_connected', 'The analysis bot is not connected yet in this prototype. Only the sample report works for now.', "Le bot d'analyse n'est pas encore branché dans ce prototype. Seul le rapport d'exemple fonctionne pour l'instant.", 503);
}

module.exports = { getReport, BotError };
