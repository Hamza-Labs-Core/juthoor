# Juthoor (جذور)

A free Arabic dictionary by root. Arabic is a forest here, and every root is a tree: type any word, joined or plain (فأسقيناكموه), and the page finds its root, draws the tree with the word's family on it, and shows what the classical dictionaries say, word for word, with volume and page.

- **Every meaning once**, with all the books that say it. Verses, poetry and hadith, synonyms and opposites, the old tribes' dialects and today's spoken words each have their own tab.
- **Any word opens**, on the tree and in the books' texts, and back always returns to the same place.
- **It checks spelling**, says a word aloud, and shows how it is said from country to country.
- **AI agents** can use it too: a read-only API and an MCP server, 20 calls a minute, no key. See [page/llms.txt](page/llms.txt).

The site is plain files and one small Cloudflare Worker. No accounts, no database, no ads.

**Address:** juthoor.hamzalabs.dev, once it opens. See [docs/PUBLISHING.md](docs/PUBLISHING.md).

## What you can and can't do with a copy

- **The books' text is not in this repository**, because it isn't ours to give. Without it you can run the word analysis and read the code, but not the full site. [docs/DATA.md](docs/DATA.md) says what the data is, how to make your own, and where the rights stand.
- **The code is free to reuse** under the [MIT licence](LICENSE).
- **That covers the code only.** The word lexicon (CC BY 4.0), the fonts (SIL OFL), the Quran notices and everything the site shows from others keep their own licences: see [CREDITS.md](CREDITS.md). Some of the spoken words may not be used commercially.

If you hold rights in one of the books and want it taken down, open an issue. The site itself will carry a contact address.

## Run it

You need Node 22.19 or later and Python 3.

```
npm ci
node tests/run_cases.mjs      # the word analysis: works on any copy
```

With the data unpacked in `.data/`:

```
build/site.sh                 # makes page/data, about a minute
npm start                     # the page, the API and MCP, as Cloudflare runs them
npm test
```

| Test | What it checks |
|---|---|
| `tests/run_cases.mjs` | 80 words chosen by hand: root, pieces, readings |
| `tests/page_dom.mjs` | the page in a simulated browser, wide and narrow: behaviour, not looks |
| `tests/api.mjs` | the API and MCP answer as the page does |
| `tests/data.mjs` | a hidden book is quoted and named nowhere |
| `tests/manuscripts.mjs` | the handwritten copies: the list, the pages, and that nothing else of the bucket of data can be reached. Most of it runs on any copy |
| `tests/check_whole.py` | every meaning is one unbroken passage of its book |
| `tests/live.mjs` | the site under Cloudflare's local runtime, with the real rate limiter |

`tests/` also has checks for a new import of the books. What was measured is in [docs/ACCURACY.md](docs/ACCURACY.md).

## What is where

| Path | What it holds |
|---|---|
| `site.json` | settings: open or not, rights contact, hidden books, editors' notes, which data |
| `page/index.html`, `main.js`, `tabs.js`, `trail.js`, `touch.js`, `voice.js`, `style.css` | the page: what is shown, the tabs, back and forward, tapping any word, sound |
| `page/versus.js`, `choose.js`, `page/lib/pair.js` | two words side by side: the picture, which word to set beside another, and what the books say of the two together. All by rule, no list of pairs |
| `page/forest.js`, `scene.js`, `grow.js`, `rise.js`, `wood.js` | the drawing: the forest, sky and ground, the shape of a tree, its growth, the bark. All drawn by code |
| `page/lib/` | what the page knows. `dictionary.js` turns a search into one model, `placed.js` says which word of the books' list a spelling is, `kin.js` the word that a word comes from |
| `page/morph.js`, `lookup.js`, `check.js`, `sound.js` | word analysis, what a search means, spelling, pronunciation. Shared with the API |
| `page/manuscripts.js` | the page of a handwritten copy on which the root stands: [docs/MANUSCRIPTS.md](docs/MANUSCRIPTS.md) |
| `page/data/morph/` | the word lexicon, from Camel Morph (9 MB) |
| `worker/` | the API, MCP and the rate limit |
| `build/` | from the data to the site. `site.sh` runs it all |
| `importers/`, `pipelines/` | from the sources to the data |
| `cli/` | the command that sends data to the site's storage: [docs/SEND.md](docs/SEND.md) |
| `docs/` | data and rights, rebuilding, publishing, accuracy |

Two things must stay the same in both languages: `rootKey` in `page/morph.js` and `key` in `build/ar.py`.
