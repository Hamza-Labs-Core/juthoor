# Counting the visits

Cloudflare Web Analytics, chosen by Juthoor's owner on 30 December 2026 and switched on in the dashboard for all of hamzalabs.dev, with its automatic setup ("Enable", Europe included). Cloudflare adds its own script to every page of the domain that goes through it. There is no token and no script of ours.

- It adds nothing to a page whose `Cache-Control` says `no-transform`. So the pages (`page/_headers`, `worker/pages.js`) don't say it. **To stop counting Juthoor alone:** put it back in both, set `visits` in `site.json` to false, and take the count out of the privacy policy. `tests/policy.mjs` holds the three together.
- `visits` in `site.json` also shows the note on the first page that the policy changed (until 28 January 2027).
- A word opened without loading the page again changes the address with `history.pushState`, which the script follows. It reports to `/cdn-cgi/rum` on our own address.
- The site has no content security policy. If it gets one, it needs `https://static.cloudflareinsights.com` in `script-src`.
- What the privacy policy says of it comes from Cloudflare's own pages, read on 30 December 2026: the fields and the dropped internet address (speed/observatory/rum-beacon), the dimensions, the seven days in full, the tenth after that, the six months and the query strings that aren't kept (web-analytics/faq), no cookies and no fingerprint (cloudflare.com/web-analytics).
