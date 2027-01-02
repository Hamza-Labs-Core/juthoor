# From the sources to the data

`relations/` runs at every build, as a step of `build/site.sh`, so that a new book, a new entry or a better rule reaches the page by itself. `spoken/` and `words/` made their folders of the data once, on 29 December 2026: they need sources that are not in the data, and are here so that the work can be followed and repeated. All need the books' text (see [docs/DATA.md](../docs/DATA.md)) and are not part of the tests.

| Folder | Makes | Starts from |
|---|---|---|
| `relations/` | `relations/`: each meaning, example, synonym, dialect form and the rest once, with every place it stands. Its shape is in `FORMAT.md` | the entries, the Quran text, the Quranic Arabic Corpus |
| `spoken/` | `spoken/`: today's spoken words by country, with sources. What each source asks for is in `LICENCES.md` | the lists named there, and `sources/` of the data |
| `words/` | `check/`: the word lists for checking a spelling | the entries and `spoken/` |
| `manuscripts/` | `manuscripts/`: the page of each handwritten copy on which a root stands ([docs/MANUSCRIPTS.md](../docs/MANUSCRIPTS.md)) | the list of the manuscripts, and the lists of roots and pages |

`relations/`: `run.sh TEXT QURAN OUT` runs it whole, in about six minutes on four cores, and holds the order of its steps. It works in a folder of its own and stops at the first step that fails. No book is known by its number, only by its id. `qpack` made the Quran's folder of the data (`relations/quran/`) from the Quranic Arabic Corpus and is not run again. `whole` comes after them all, and `build/site.sh` runs it: it puts the short passages back into whole ones, and `python3 tests/check_whole.py RELATIONS TEXT` checks its result letter for letter against the books.

`spoken/`: one reader per source writes `raw/*.jsonl`, `link.mjs` ties the words to roots, `classic.py` looks for them in the books, `build.py` and `formal.py` write the data. `--open-only` leaves out the sources that forbid commercial use, `--without=name` leaves out one.

`words/`: `words.py TEXT OUT`, `spoken.py SPOKEN OUT --all`, then `sounds.mjs` and `top.mjs`.
