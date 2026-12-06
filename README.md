# X Wrapped (prototype v1)

## Credit

Created by **Dominique Boucher ([@DBug0o](https://x.com/DBug0o))**. The code is MIT-licensed **with an attribution requirement** (see `LICENSE`): if you use, host or modify it, you must keep the visible credit "Created by Dominique Boucher (@DBug0o)" linked to https://x.com/DBug0o in the page footer, and the short "Made by @DBug0o" on every story screen and on every shared card/image. The credit can be discreet, but it must stay.

Enter any X handle, get "Your 2026 on X": a full-screen story (Spotify-Wrapped style, auto-advance, tap/click/arrows) ending in a shareable PNG card, plus a detailed full report. Dark cosmic look, electric blue, binary and glitch touches. EN / Québec FR.

- `bot_prompt.md`: full system prompt for the specialized Grok Bot (tools, ranking, honest analysis, JSON-only output).
- `report_schema.json`: the JSON the bot returns and the page renders (draft-07, bilingual strings).
- `public/`: landing (`index.html`), the story (`report.html`, `js/story.js`, `css/story.css`), the detailed report (`full.html`), shared card + circle code (`js/shared.js`), PNG export with html-to-image (vendored).
- `lib/compute.js`: report math (real numbers only). `lib/xapi.js`: cost-capped full-year fetch. `lib/build_from_raw.js`: builds the fixture. `test_year.js`: offline test with a mock X API.
- `server.js` + `bot_adapter.js`: static server, `/api/report?handle=` (validates against the schema, 24 h cache, rate limit), `/api/avatar` (same-origin avatar proxy so PNG export works).
- `demo/`: test fixture built from real public data (`raw/` API pages, `node lib/build_from_raw.js`, `dbug0o.json`), labelled as a sample window. It is only a fixture; other handles answer "bot not connected" until the bot is wired.
- `shoot.js`, `shoot_story.js`, `record_story.js`: render the preview screenshots and the story video into `/workspace/x-wrapped-preview/`.
- `GO_LIVE.md`: costs, hosting, go-live checklist.

Run: `npm install && node server.js` then open http://localhost:5173 . Sample story: `/report.html?handle=DBug0o` (add `&dur=3500` to play faster, `&slide=N&pause=1` to jump to a slide). Full report: `/full.html?handle=DBug0o`. Add `&lang=fr` for French.

## Public demo (GitHub Pages)

A static demo can be published at **https://dbug0o.github.io/x-wrapped/**. It uses only the public sample fixture (`demo/dbug0o.json`, a 3-day window). Type `@DBug0o` or open the sample report to play the full story, card and stats. Any other handle sees a short message: the full version, for any account, needs hosting with an X API key and a Grok API key.

Build locally with `npm run pages` (output in `site/`, not committed). To go live, after this is on `main`:

1. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. The workflow `.github/workflows/pages.yml` builds `site/` and deploys it. It also runs on each later push to `main`.
