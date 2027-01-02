# The site's own store

Git holds the code. The books' text and the words are data, and live in the site's Cloudflare account, where only the site's Worker and its publishing run can read them. What was sent for other uses lies apart, in the bucket `juthoor-data` ([SEND.md](SEND.md)).

| Where | What |
|---|---|
| R2, bucket `juthoor`, `packs/` | the text that readers see: entries, editors' notes, meanings, examples. Every piece is gzipped by itself and stands in a pack with its like |
| R2, `words/` | the table of the word check (`worker/check_words.js`), one file of 14 MB, read once and kept for as long as a Worker lives |
| R2, `source/` | the files that the site and the databases are made from (`site.json`, `data`) |
| R2, `source/words-….db.xz` | what `juthoor-words` holds, as a file, so that the next version can tell what changed. `source/words.json` names it, and the one before, which stays until the words change again |
| R2, bucket `juthoor-data`, `manuscripts/` | the page pictures of the handwritten copies, one file a page. The Worker gives those that its list names, and nothing else of that bucket ([MANUSCRIPTS.md](MANUSCRIPTS.md)) |
| D1, `juthoor-words` | sources, roots, entries, words, and a row for each book that puts a word under a root: volume, page, and which entry. `entry.piece` names the piece in R2 that holds its text. No text of a book |
| D1, `juthoor-spellings` | every spelling of the owner's library, with its counts and readings |

`packs/` and `words/` have a second copy in the bucket `juthoor-us`. The first bucket is in eastern Europe, the second in North America, and the Worker asks the nearer one, and the other if that fails. From the American east coast the near copy answers in about 0.1 s, the far one in 0.3 s. How large a pack is makes no difference.

**The buckets have no public address**, and `build/store/send.mjs` stops if one is ever given.

## How a page gets its text
A page asks for `/data/s/e-012.json` as it always did. That is no file of the site any more, so the question comes to the Worker, which finds the piece in `worker/store.json` and reads just that stretch of its pack. The place near the reader keeps it. A piece's ETag is its content, so a browser that has it is not sent it again.

No page waits for D1. It is where the words are kept, looked up and corrected.

## Versions, and going back
A pack, and a table, is named by what is in it and never changes. Each published version carries its own list of packs, so old and new never mix. Going back to an earlier version of the Worker brings its text back too: `build/store/keep.mjs` keeps the packs of the last two sets of text, and deletes older ones after each publish.

Before a version's packs are sent, `build/store/room.mjs` adds up all files of the site and the new packs. When that would pass two GB, which is what was agreed to, the publishing stops and nothing is sent. The pictures of the manuscripts were agreed to apart from that and are counted apart. A change in every book adds the whole text again, about 730 MB in both buckets, and two such versions one after the other don't fit. So the kinds named in `FINE` in `build/store/pack.py` stand in packs of a few MB that are cut by their content: a change sends the packs it touches and no more. A kind is sent whole once when it joins that list, so it joins in a version that changes it anyway, and not all of them at once.

## Taking a book down
Add it to `hidden_books` in `site.json` and publish. Then run `node build/store/keep.mjs --only-this`, which deletes every older pack at once. The book's rows leave `juthoor-words` with the publish.

## A new table for the word check
1. Send it: `node build/store/send.mjs words.bin=words/THE_FIRST_16_OF_ITS_SHA256.bin`.
2. Put its name and SHA-256 in `site.json`, together with the code that goes with it, and push.

## The scripts, in `build/store/`
- `pack.py PAGE OUT` packs the pieces after `build/site.sh`; `tests/store.mjs` compares each with the file it came from; `send.mjs --packs OUT` sends what is not there yet; `pack.py --take PAGE` takes the pieces out of the files that are published. Few and large files on purpose: writing is what R2 counts.
- `words.py` makes the database of words from the site's own list (`KEEP=word-roots.db build/site.sh`) and the big list. `tests/words_db.py` checks every place in it against the text. `spellings.py` makes the other one from its columns.
- `refresh.mjs PAGE_DATA word-roots.db` runs after each publish. When a word, a root or an entry has changed, it makes the database again, lets `delta.py` find the rows that differ, writes those alone, and compares every table. A word, a root and an entry keep their number. More than a million rows at once stop it, because D1 counts what is written.
- `load.mjs FILE.db NAME` copies a database to D1 and compares every table. It fills an empty database only.
- `check.mjs` and `used.mjs` say whether the key works and how much room there is.

They need `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The logs are public, so none of them prints a word, an id or a key.
