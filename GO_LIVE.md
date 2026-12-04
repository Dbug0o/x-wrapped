# Going live: X Wrapped "Your 2026 on X" for anyone (notes only, nothing was signed up or deployed)

## 0. Full-year mode (built, not yet run against the live API)

Set `X_BEARER_TOKEN` (and optionally `XWRAPPED_MAX_USD`, default 3) and `bot_adapter.js` switches from the fixture to `lib/xapi.js`, which reads the whole year (Jan 1 to today, UTC) under a hard cost cap, then `lib/compute.js` builds the report. `node test_year.js` runs it against a mock X API (no key, no cost) and checks the cap and the schema; it has NOT been run against the real API, so expect small field or limit fixes on the first live run.

Why not the timeline endpoint: it stops at the latest 3,200 posts (about one month for a very active account) and mentions stop at 800 (docs.x.com timelines page). A full year therefore uses full-archive search and counts, which are available on pay-per-use.

| Step | Endpoint | Cost | Result |
|---|---|---|---|
| Profile | users/by/username | $0.01 | id, totals |
| Exact counts | tweets/counts/all, day granularity (own posts, replies, incoming) | $0.010 per request | exact posts per day and month, reply share, longest streak, busiest day |
| Own posts | tweets/search/all `from:handle`; ALL if affordable, else top posts per month (relevancy) | $0.005 per post (+ $0.010 per user object) | likes, views, best posts, contacts |
| Incoming | tweets/search/all `to:handle -from:handle`; ALL if affordable, else top per month | same | best comments, top engagers, circle |

Cost cap: every call is checked against a worst-case estimate ($0.015 per post, as if each brings a new billed user) BEFORE it is made, so spend cannot pass `XWRAPPED_MAX_USD` (the mock test confirms it). When the cap is hit the report is still produced and says what it covers (`coverage.likes_scope`, `data_notes`). Typical: a small account is read in full for under $3; a very active account (tens of thousands of posts a year) gets exact counts for under $0.5 plus sampled top posts and people for the rest of the cap. Sources: pricing page https://github.com/xdevplatform/docs/blob/main/x-api/getting-started/pricing.mdx (counts/all $0.010 per request, posts $0.005, users $0.010), search https://github.com/xdevplatform/docs/blob/main/x-api/posts/search/introduction.mdx (full-archive on pay-per-use), counts https://github.com/xdevplatform/docs/blob/main/x-api/posts/counts/introduction.mdx. Full-archive search is limited to 1 request per second, which the client respects, so a report takes about 30 to 60 s: use an async job on hosting with short time limits.

If `XWRAPPED_BOT_URL` is also set, the finished stats are sent to the Grok Bot (Mode B in `bot_prompt.md`) to write the persona and analysis; otherwise template text from `lib/compute.js` is used.


## 1. What a report costs on the X API (pay-per-use)

Official rates (X docs, pricing page, read November 2026): **Posts: Read $0.005 per post returned, User: Read $0.010 per user returned.** Charged per resource returned, not per request. The same resource is billed once per UTC day. Pay-per-use plans are capped at 3 million post reads per month. Prices can change; the Developer Console is final.
- Source: https://github.com/xdevplatform/docs/blob/main/x-api/getting-started/pricing.mdx (official docs repo)
- Cross-checks: https://handlesapi.com/guides/x-api-pricing , https://getanydata.com/answers/x-api-pricing-2026/ , https://opentweet.io/x-api-pricing
- "Owned reads" ($0.001) only apply when the requested id is the account that owns the developer app, so they do not help a public site.

Older estimate for the 125 + 125 sample window used by the fixture (my estimate from those rates, not a quote):

| Part | Resources | Cost |
|---|---|---|
| User lookup | 1 | $0.01 |
| 125 recent posts | 125 | $0.625 |
| 125 recent mentions | 125 | $0.625 |
| **Base total** | | **about $1.26** |
| If expanded users from `includes` are billed too | up to about 110 more | up to about +$1.10 (check on a first real bill) |

Ways to bring it down: 60 posts + 60 mentions is about $0.61; cache each handle for 24 h (already in `server.js`); prefer one bulk call for the missing avatars. At this price, a free public site needs a daily budget cap (set the spend limit in the Developer Console) or a small "credits" gate. A 1,000-report month is roughly $1,260.

Rate limits seen in this session's `x` tools: 30 calls per minute, 1,000 per day, 25 results per call. A report takes about 11 calls (1 + 5 + 5), so about 90 reports per day through the bot's own tools. The real X API returns up to 100 posts per call, so a backend that calls the X API directly (bearer token) needs only about 4 calls per report. Cleanest design for scale: backend fetches the data, the Grok Bot only turns it into the analysis JSON.

## 2. Hosting (free tiers)

The prototype is one small Node file plus static files, so it runs anywhere.
- **Cloudflare Workers/Pages (Free):** 100,000 requests per day, 10 ms CPU per request, 50 subrequests per request. Fine for static pages and a thin proxy; the avatar proxy + caching fit. Source: https://developers.cloudflare.com/workers/platform/limits/
- **Vercel Hobby (Free):** 1M function invocations and 100 GB transfer per month, but **personal, non-commercial use only** and it can pause when over limits. OK for a free hobby site, not if you ever charge. Sources: https://vercel.com/docs/plans/hobby , https://vercel.com/legal/terms
- Others to consider: Netlify or Render free tiers (the Node server runs as is on Render; free services sleep when idle).
- A long report (20 to 60 s) is better served by an async job (POST to start, poll to read) than one long request; the free serverless tiers have short time limits.

## 3. Go-live list

1. Create the "X Wrapped" Grok Bot with `bot_prompt.md` (read-only X tools only, no posting tools). Test with 5 handles of different sizes, including a protected one and a tiny one.
2. Decide how the site reaches it: bot API/webhook, or backend calls X API directly and sends the raw data to the bot. Set `XWRAPPED_BOT_URL` (+ token) in `bot_adapter.js`; the server already validates every answer against `report_schema.json`.
3. Open an X developer account, buy a small credit, set a monthly spend limit. Check one real bill against the estimate above.
4. Add abuse control: per-IP rate limit (basic one exists), a daily global report cap, cache per handle (24 h exists in memory; use KV/Redis when hosted).
5. Pick a name and domain; use your own branding. Avoid "X" in the domain and logo that implies affiliation (the footer already says independent). Check X developer policy for display of user data (avatars, post text) and for storing it.
6. Add a short privacy note: public data only, nothing stored longer than the cache, a way to ask for removal.
7. Add share meta tags (og:image) and a per-handle PNG endpoint if you want link previews; today the PNG is made in the browser.
8. Deploy static files + the two API routes; set the avatar proxy to cache (CDN) so pbs.twimg.com is not hit on every view.
9. Launch with the sample report first, then open handles gradually.
