# The site's own store

Git holds the code. Data lives in the site's Cloudflare account, where only the site's Worker and its publishing run can read it. The books' text and the words are on their way there from the draft release (docs/DATA.md). What is there now:

| Where | What |
|---|---|
| R2, bucket `juthoor`, `words/` | the table of the word check (`worker/check_words.js`), one file of 14 MB, read once and kept for as long as a Worker lives |

**The bucket has no public address**, and `build/store/send.mjs` stops if it is ever given one. A file is named by its content, so it never changes: a new table is a new file, and `spellings` in `site.json` says which one the site asks for. Going back to an earlier version of the site brings its table back too, as long as that file is kept.

## A new table
1. Send it: `node build/store/send.mjs words.bin=words/THE_FIRST_16_OF_ITS_SHA256.bin`, with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
2. Put its name and SHA-256 in `site.json`, together with the code that goes with it, and push. The publishing run takes it from the store for its tests, and stops if it isn't there or isn't that file.

`build/store/check.mjs` and `used.mjs` say whether the key works and how much room there is. The logs are public, so these scripts print no word, no id and no key.
