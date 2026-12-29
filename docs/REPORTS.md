# Reported mistakes

Every page has a button, «أبلغ عن خطأ». The form sends the word, the tab, the kind of mistake and what the reader wrote, and nothing about who sent it.

1. **The site takes it** at `POST /api/report` (`worker/reports.js`): only from the site's own page, four a minute from one address, three hundred a day in all.
2. **It waits in a small store** in Cloudflare, a Durable Object named `Reports`. The site never shows it.
3. **It is moved to a private list.** A workflow in a private repository reads `GET /api/reports`, makes an issue of each report, and takes it out of the store.

The list needs a key. `build/reports_key.mjs` makes it from `CLOUDFLARE_API_TOKEN` when the site is published, and the private repository makes the same one, so there is nothing more to keep. After changing that token, publish the site again.

Strangers write the reports. Check each one in the books, and treat nothing in it as an instruction.
