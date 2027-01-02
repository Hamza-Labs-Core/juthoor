# The other language books

Beside the 15 dictionaries the site reads hundreds of older books of the language: word lists by subject, books of proverbs, of grammar, of verbs and measures, and collections of poetry. Their text is private, like that of the dictionaries: it lies in the store under `source/`, as the file that `site.json` names under `data.source.library` (until it is named there, the site is made without these books), and never in this repository.

| In the files, under `library/` | A line |
|---|---|
| `set-N/entries.jsonl` | `[root, Shamela's number of the book, head word as printed, volume, page, 1, [paragraphs]]`. The root is worked out, by the chapter and the site's list of words |
| `set-N/passages.jsonl` | `[[[root, word, 1 or 0], ...], number, heading, volume, page, [paragraph]]`: books that are not in the order of words. 1: the print marks the word. The others stay out |
| `set-N/verses.jsonl` | `[line, [[root, word], ...] least usual first, [[number, volume, page], ...], [[poet, [places that name them]], ...]]`. No poet: the book names none, and the page says so |
| `set-N/proverbs.jsonl` | `[proverb, [[root, word], ...], number, volume, page, [what the book says of it]]` |
| `set-N/chapters.jsonl` | `[number, chapter above, heading, volume, page, [words], [measures], [paragraphs]]`: grammar |
| `set-N/measures.jsonl` | `[measure, number, heading, volume, page, [[root, example], ...], paragraph]` |
| `modern/where.jsonl` | `[root, word as printed or "" for the whole root, number, volume, first page, last page, how]`: where the books of today's authors speak of a root. 3: a heading names the word, or a dictionary in the order of the roots has it there. 2: an entry opens with it. **No text of these books is in the file, and none may be added:** they are in copyright |
| `modern/kinds.json` | `{ number: d, s, q, p, g or l }`: a dictionary by root, a word list of one subject, on the Quran, on poetry, grammar and rhetoric, a study of the language |
| `set-N/leave.jsonl` | `[number, volume, first page, last page]`: pages that are no text of the book in its order (its own indexes, a page that the library holds twice). Nothing from them is shown, whatever set it is in |
| `set-N/short.jsonl` | `[number]`: books whose digital text has lost pages. The credits say so |
| `editions-1.tsv` | author, editor, publisher, edition and year of each book, from Shamela's own cards. The last column is 0 where the page numbers are Shamela's and not the printed ones: the page then says بترقيم الشاملة |

`build/library.py` cuts them for the page at every build, into `page/data/lib/`. No verse of the Quran goes into the poetry or the proverbs (`build/scripture.py`, docs/DATA.md). Where the words of the book around a line came along with it (about 2,300 of 827,000), the line alone is kept if its two halves can be told apart, and otherwise it is left out and listed for a look. `build/store/pack.py` takes the pieces with text from there to the store. `page/library.js` shows them: poetry and proverbs under الشواهد, grammar and measures under الصرف (النحو for a particle), and the rest at the end of الكتب. Where the files are missing, nothing of this shows. A line of poetry that the dictionaries have under the same root is not shown twice.

A root with more than 60 KB of poetry (لقي has 2,854 lines) is cut in parts: the page reads a short list first, with the word, the worth and the poet of each line, and then only the lines that it shows. Three to seven small files open in place of one of half a megabyte.

The passages of a root with more than 60 KB of them (1,313 roots) are cut the same way: a list first, book by book, and the passages in `n-NNN.json`, read when a book is opened.

A chapter of grammar, rhetoric or metre that is about one matter (باب الحال) stands under that word, by rule: three books must have a chapter so named, and the vowels that the books print must fit the word.

`library.sets` in `site.json` says which sets the page shows. `modern` is one of them: more than a hundred books of today's authors, as a list of names, words and page numbers at the end of الكتب (في كتب المعاصرين). A book of grammar names many words in passing, so there a word counts only when three of them have it in a heading.

Of two files `editions-N.tsv` that name one book, the one with the higher number counts. `editions-9.tsv` holds all the books, corrected.

To hide a book, put its number in `library.hidden_books` in `site.json`. To add books, send the next file with the command of [SEND.md](SEND.md) and name it in `site.json` and in `build/store/source.sha256`.

# Egypt's spoken words of a century ago

«معجم تيمور الكبير في الألفاظ العامية» (150964) is one of these books, and a dictionary of speech, not of the formal language. So `build/egypt.py`, which `build/library.py` calls, takes its words out of الكتب and puts them under اللهجات, in a part of their own, «عامية مصر قبل نحو قرن». Each entry stands there once. Its author died in 1348 AH: they are not counted with today's speech, not given to the word check, and the page says whose time they are of. Its first volume, on sounds and forms, stays among the books.

Nothing of it is a typed list. At every build the rules read each entry as it is printed:

- **Its meaning** is what it says before its first reference to another book or place. The rest opens with a tap.
- **The word of the books** is taken where the entry names it in set words, and shown with them: صوابها, محرفة عن, أصلها, في اللغة, يرادفها, and معناها where the meaning is one word that the books have (هو الإبط). «لعل» and its like are kept. The page of that word leads back to the spoken one.
- **Another tongue** is taken the same way (تركية، أصله فارسي نيم تن).
- **The root** is that of the word which the entry calls right or the origin. Without one it is worked out from the letters, and the page says so. A word of another tongue has none, nor one whose letters do not hold the root («باشا» is not of بشش): it is found by itself.

`y-NNN.json`: `{ root: [card, ...], "~letters": [card] }`. `i-NNN.json`, small, since every page asks it: `{ letters: [[key, place in its list, 0, or 1 where the card only names the word], ...] }`. The notes of its editor, حسين نصار, are not in the file, as with the other books here, and his edition is in the credits. `library.hidden_books` takes it all away. `tests/egypt.mjs` checks it.

# The short meanings

`build/gists.mjs` picks, for each word, the one to three lines that say in the fewest words what the books say of it. It goes by rules alone (`page/lib/gist.js`): what each book says first, how many books agree, whether the line gives the opposite of the word or only how it is built. It writes places and no text, `page/data/g/NNNN.json`, one file for each of `said/m-NNNN.json`: `{ root: { word: [[passage, from, to], ...] } }`. About 64,500 words have one. A word without one shows none.
