# Rebuilding the data

Every importer writes the same neutral blocks. `split.py` turns blocks into entries, and `page_data.py` turns entries into the files the page loads. `build/site.sh` makes what the site serves from them, by the settings in `site.json`.

The Shamela importer also writes `blocks/<book>.notes.json`: the editors' notes that were tied to a number, and the counts. In the blocks, two private characters after a number (`PIN` in `build/ar.py`) mark its place. `split.py` takes them out and records the places, and the text comes out the same as without them.

```
source -> importers/*.py -> blocks/ -> build/split.py -> entries/ -> build/page_data.py -> .data/text/ -> build/site.sh -> page/data/
```

`dump/`, `blocks/`, `entries/`, `lexicon/` and `.data/` are ignored by git.

```
python3 importers/shamela4.py dump SHAMELA blocks ayn=1682 tahdhib=7031 ...     # ids and numbers are in build/books.json
python3 build/split.py blocks entries
python3 build/page_data.py entries .data/text
python3 tests/check_entries.py entries
python3 tests/check_verbatim.py entries dump 0
node tests/run_cases.mjs
```

A book that goes by words (`"rule": "word"` in `build/books.json`) needs no more than the first line: its `blocks/ID.jsonl`, from the first chapter on, is `by-word/ID.jsonl` in the private data, and `build/by_word.py` does the rest at every build ([DATA.md](DATA.md)).

`split.py` also writes `entries/roots.txt`. Copy it to `data/roots.txt` when the text changes.

The word lexicon is separate and rarely changes:

```
python3 build/morph_export.py camel_morph_msa_v1.0.db lexicon
python3 build/morph_split.py lexicon page/data/morph
python3 build/pack_core.py page/data/morph/core.json core.json && mv core.json page/data/morph/core.json     # smaller, the same rules
python3 build/family.py lexicon .data/family
```

The folders `spoken/` and `check/` of the data come from [pipelines/](../pipelines/README.md), and `build/site.sh` makes `relations/` itself. `python3 build/parchment.py page` paints the sheet that an opened book lies on, and `python3 build/leaf.py page` what the examples are written on and with.

## Shamela 4

Book text sits in a Lucene search index, not in the book files.

| Path in the Shamela folder | Holds |
|---|---|
| `database/store/page` | page text (`body`) and editors' footnotes (`foot`), keyed `book-page` |
| `database/store/title` | heading text |
| `database/book/NNN/ID.db` | SQLite: page numbers and the heading tree. NNN is the last three digits of the book number |

The index covers the whole library and can be very large, so pull out the chosen books on the computer that has Shamela. `ShamelaDump.class` does this with the Java and Lucene that come with Shamela, and only reads. It is compiled from `ShamelaDump.java` beside it, because Shamela ships no compiler. In a command window, from `importers`:

```
"SHAMELA\app\...\jre\2\bin\java" -cp "SHAMELA\app\lucene\2\*;." ShamelaDump "SHAMELA\database\store" dump 1682 7031 23235 21710 9252 9757 23636 21568 23691 23193 1687 12145 7283 7030
```

Things the code handles because the real files need it:

- Shamela sometimes puts a heading's tag on the wrong word, inside the entry before, so the heading's own line is looked up.
- لسان العرب marks only its chapters, so its roots come from the paragraph openings and the book's order.
- Numbers of notes are written `«٣»` in العين، المفردات، النهاية and لسان العرب, and `(٣)` in الصحاح and المصباح. The importer picks the style that fits the book's notes. Notes open their line with `(٣)`, or `(٣).` in لسان العرب.
- Numbers restart on each page, so a number is tied only to a note on its own page. A number without a note, a note without a number, and a number printed twice over one note are left out and counted.
- In الصحاح, a page whose notes open with `=` goes on with the last note of the page before.
- When Shamela cut the line just before a number, the number goes back to the end of the line above.
- The printer's sheet numbers at the foot of some pages, `(٢٠ - صحاح)`, are not notes and are dropped.

## Other importers

- `openiti.py` reads OpenITI text files. The first version was built with it. The splitting rules have changed since for Shamela's text, so check the results again if you go back to it.
- `shamela_bok.py` reads older `.bok` files (Microsoft Access, Windows-1256) with mdbtools. It has never been tried on a real `.bok` file.
