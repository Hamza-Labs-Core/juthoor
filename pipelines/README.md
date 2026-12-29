# From the sources to the data

These made the folders of the data that `build/site.sh` starts from. They ran once, on 29 December 2026, and are here so that the work can be followed and repeated. They need the books' text (see [docs/DATA.md](../docs/DATA.md)) and are not part of the tests.

| Folder | Makes | Starts from |
|---|---|---|
| `relations/` | `relations/`: each meaning, example, synonym, dialect form and the rest once, with every place it stands. Its shape is in `FORMAT.md` | the entries, the Quran text, the Quranic Arabic Corpus |
| `spoken/` | `spoken/`: today's spoken words by country, with sources. What each source asks for is in `LICENCES.md` | the lists named there, and `sources/` of the data |
| `words/` | `check/`: the word lists for checking a spelling | the entries and `spoken/` |

`relations/` reads and writes in the folder it is started from, in this order: `prep`, `verse`, `poe`, `pname`, `had`, `qpack`, `qcit`, `qfin`, `qfilt`, `gprep`, `mgrp`, `xbuild`, `opp`, `addad`, `syn`, `ana.sh`, `fin1`, `dia`, `more`, `rbuild`, `kbuild`, `pack`, `tribes`. `ana.sh` needs `ROOTS`, the path of `data/roots.txt`. `whole` comes after them all, and `build/site.sh` runs it: it puts the short passages back into whole ones, and `python3 tests/check_whole.py RELATIONS TEXT` checks its result letter for letter against the books.

`spoken/`: one reader per source writes `raw/*.jsonl`, `link.mjs` ties the words to roots, `classic.py` looks for them in the books, `build.py` and `formal.py` write the data. `--open-only` leaves out the sources that forbid commercial use, `--without=name` leaves out one.

`words/`: `words.py TEXT OUT`, `spoken.py SPOKEN OUT --all`, then `sounds.mjs` and `top.mjs`.
