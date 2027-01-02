# The data

This repository holds the code, the word lexicon and nothing of the books. Git keeps everything ever committed, so book text in it would be public for good.

## Where it is

In the site's own **private store** on Cloudflare, under `source/`, as the files named in `site.json` under `data` ([STORE.md](STORE.md)). Until the end of 2026 it was in a draft release of this repository.

| Folder in the file | Holds | Made by |
|---|---|---|
| `text/` | the 14 books that go by roots, entry by entry, and their editors' notes | `importers/`, `build/split.py`, `build/page_data.py` |
| `by-word/` | a book that goes by words and not by roots, paragraph by paragraph as it is printed: المنجد في اللغة | `importers/shamela4.py` |
| `family/` | the words of each root | `build/family.py` |
| `relations/quran/` | the Quran's text and every place of each root in it. The rest of the folder (meanings, examples, synonyms, dialects) is made again at every build and is not read | `pipelines/relations/` |
| `spoken/` | today's spoken words | `pipelines/spoken/` |
| `check/` | word lists for checking a spelling | `pipelines/words/` |
| `english/` | the free sources of the translations, word by word: English (`sources`), which word is made from which (`links`), the other languages (`pairs`, `heads`) | `pipelines/english/extract.py`, `links.py`, `langs.py` |
| `sources/` | small hand-made inputs of `pipelines/spoken/` | |
| `manuscripts/` | the handwritten copies of the books, and the page of each on which a root stands. Roots and numbers, no text: [MANUSCRIPTS.md](MANUSCRIPTS.md) | `pipelines/manuscripts/pack.py` |

With `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set:

```
build/get_data.sh     # into .data/, ignored by git
build/site.sh         # what the site serves, by site.json. About 12 minutes on four cores
```

To change the data, or to add to it: pack the folders again under the next number, and send the file with the command of [SEND.md](SEND.md), from any computer that is signed in to the site's Cloudflare account:

```
node cli/juthoor.mjs send juthoor-added-2.tar.xz
```

It reads the file through, puts it in the store under `source/`, and prints its checksum. Last, put the name and the checksum in `site.json`, and a line in `build/store/source.sha256`. A name that is taken is never used again: what is in the store under `source/juthoor-` is locked. No file goes through the draft release any more.

## What the site serves, under `page/data/`

| Folder | Holds |
|---|---|
| `morph/`, `root_fixes.json` | the word lexicon. The only part in git |
| `s/` | `index.json` for the API, `page.json` and `roots.txt` for the page, `h-` the words and first lines of some roots, `e-` their entries whole, `n-` the editors' notes on them |
| `said/` | what the tabs show, by kind: see the first lines of `build/said.mjs` |
| `w/` | the one list of words and roots, cut by the letters of the word: each word, its root or roots, the books behind it, and what the books say when they give it more than one. `page/lib/placed.js` reads it |
| `found/` | words that stand in the books and that the lexicon lacks, each with the root of its article, and the other roots where two books or more have it |
| `en/`, `enl/`, `tr/` | the translations of a root's words: English, each meaning with its source, Lane's entries whole, and twenty-one other languages. Loaded only when a reader opens «الترجمة». A word has only what a source says of that word itself: where it has nothing, its row names the word it belongs to, by a source or by its pattern, and the page links there without giving that word's meanings. Made by `pipelines/english/run.sh` from `.data/english` |
| `ms/` | the handwritten copies, and the page of each on which a root stands ([MANUSCRIPTS.md](MANUSCRIPTS.md)) |
| `forest/` | the first page |
| `check/` | word lists for the search box and `/api/check` |

An entry in `e-NNN.json` is one line:

```
[root, book number, heading as printed, volume, page, 1 if the root was inferred, [paragraphs]]
```

A page turn inside a paragraph is written `⟦volume:page⟧`. A line of notes in `n-NNN.json` is:

```
[root, book number, place of the entry, [[paragraph, place in it, number as printed, note], ...]]
```

- **Place of the entry:** its place among the entries of that root and book, from 0.
- **Paragraph and place in it:** where the number belongs, as a JavaScript string index into that paragraph. `[0, 0]` can also mean that the number stands on the heading.

## The roots of the entries
The source files name an entry by its heading, and a heading is not always a root: it can be a whole word (ريهقان), a misprint, or missing, so that a chapter stands under the root before it. `texts/roots.tsv` says for each such entry, or part of one, which root the books give it and why. It came from an audit of all 12,558 roots and leaves 11,857, and 63 words without a root, like names of places. `build/roots.py` applies it while the site is built and stops if a letter is lost.
- A root that is gone keeps its address: `old` in `s/index.json` says which root it leads to.
- `added.jsonl` in the private data holds the 4,609 entries that the first cut of the books had lost: 2,665 of العين, تهذيب, القاموس and المجمل, found by the audit of the roots, and 1,944 passages of all the books, found later by `build/recover.py` (chapters on words of four letters and more, on small words, and entries whose chapter the first cut did not understand). Without that file the site is built without them. New lines go at the end, so that the places that the other files name stay as they are.
- `build/recover.py` compares what the import read of each book with what stands on the site, and gives each passage that stands nowhere to the root printed over it, to the root under which the other books have its word, or, when it goes on from the passage before it, to that one's. What it can give no root it lists. Prefaces, closing essays and lists of letters stay out.
- `build/gaps.mjs` keeps a gap from passing unseen: `build/gaps.json` says, in numbers alone, how many letters the site has of each volume and which printed pages it has nothing of. The build's tests fail when another page is missing or a volume has lost letters. After an import that adds to the books, run it with `write` and read what it prints before you keep the list.
- The places in `texts/roots.tsv` count the entries as `importers` cut them today. If the books are cut again, make the table again.

## A book that goes by words
المنجد في اللغة of كراع النمل goes by the parts of the body, animals, birds, arms, the sky, and then by the first letter of the word as it is written. It prints no roots, so `build/by_word.py` finds them at every build, by rule and from no list:

- **The root of a word** is the one under which the other books have that very word, harakat and shadda included. Where they have it under several, what they say of it there is set beside what this book says: ضاع, it was lost, goes under ضيع, and ضاع, it spread (of musk), under ضوع.
- **A word that no other book has** takes the root that its letters allow and that the words around it share.
- A paragraph that goes on to a word of another root opens an entry there. Every entry says that its root was inferred, nothing is dropped, and the count of letters must agree.
- It takes its place among the books by the year its author died, so the numbers of the books after it move on by one. `texts/roots.tsv` and `build/run_on.json` count the books without it, and every step after `by_word.py` reads the numbers from `index.json`.
- Shamela has most verse numbers of this book back to front (٦١ for ١٦). One is turned round only where the verse of that number has the quoted words. The words themselves are never touched.
- `SHOW=file python3 build/by_word.py TEXT BOOKS_DIR` writes what each paragraph was given, to be read by eye. Of about 940 places, a handful are open to doubt, like الضَّعَة (a plant) under وضع and not ضعو.

To add another book of this kind: its line in `build/books.json` with `"rule": "word"`, and its blocks as `by-word/ID.jsonl` in the private data. Without the file, the site is built without the book.

## Where a word stands
`texts/all-words/` comes from the grown list of words, a private database, by `build/all_words.py`: words, labels, and the book, volume and page of each, with no passage. `build/word_roots.py` brings its words into the one list (`more.l` says from where: b these books, o other old books, p a place, w modern, n a modern name, x a form that a source calls wrong, s spoken), and `build/standing.py` writes what the sources say to `data/st/`. `page/lib/standing.js` reads that for the page and the API.

`texts/all-words/fusha.tsv.xz` is the fusha word of borrowed and spoken words, taken by `build/fusha.py` from a private database that holds no passage of a book; `fusha-sources.json` names its sources. `build/standing.py` writes it to `data/fu/`, which a page reads only for a word that is not an ordinary word of the books. Three kinds stay out: what the sources leave unsure, a word whose letters are only the same, and what a book corrects, which stands in `labels.tsv` with its book.

- A word shows what a source says, with its name and place. Where one calls it wrong and others have it, the page says that they differ and shows both. It never picks one.
- A word found only in a modern source is called modern, never wrong.
- A form that is called wrong leads to the form that the source gives in its place.
- A word that only a list or another old book has comes after every word that one of the site's books explains.
- A spoken word stays in its own part, and leads to its word in the books where a dictionary of spoken Arabic says so.
- Labels were gathered by rule. In small samples read by hand about 1 label in 15 and 1 brought-back word in 12 were wrong. Under each there is a link to report it.
- Words that no dictionary here has are in `texts/all-words/rule.tsv.xz`: made by the rules of Arabic from a word of the list (r), used in other books (u), borrowed (f), names (m). Those that books use hang on the trees. The rest are written to `data/r/` by `build/rule.py`, are asked for only when nothing else knows the word, hang on no tree, and say what they are made from and how far they were found. One that was not found says so, and is never called right or wrong.
- `texts/all-words/spellings.tsv.xz` (by `build/spellings.mjs`) has the written forms that the analysis cannot take apart, each with its word, two words run together, and likely slips: `data/f/`. It has no counts and no text of a book.
- In samples read by eye about 1 in 20 of the made words that are said to be used was wrong, 1 in 12 of the names, and 1 in 25 of the slips.
- `texts/all-words/academies.tsv.xz` and `academies.json` have the one-word terms that ALECSO and the academies of the Arabic language published in lists, each with its lists, their bodies and their years: no meaning, no foreign term. `build/academies.py` writes them to `data/ac/` and puts the words that nothing else here has in `data/r/` with the layer c. They have no root from a source and hang on no tree. The page says that a list gives the word (أوردها), never that an academy approved it, and the word check counts them as right (`build/held.mjs`).
- A spelling that an academy gives and no dictionary explains is marked in `data/w/` by `build/usual.mjs`, so that أتمتة opens on itself and not on أَتَمَّتْهُ. A form that people do use stays first.
- To take the academies' words out, delete the two files and build. To take out one body or one list, name it by its place in `academies.json`, counted from 0, in `site.json`: `"academies": { "without_bodies": [2] }` or `{ "without_lists": [17] }`. A word that stands in another list too stays, with that one. In 200 new words read by eye 3 or 4 looked wrong.
- To take a label or a word out for good, add it to `NOT` in `build/all_words.py`.
## The word check

The MCP tool `check_words` (up to 2,000 words a call), `/api/check` and the page give one answer, from `worker/words.js`. The rule:

1. **Right**: the word stands anywhere in the dictionaries here (articles, headings, notes), or in the table of printed spellings below. So does one that is made of such a word with و ف ال ب ل ك س before it or a pronoun after it. How rare it is changes nothing.
2. **Mistake**: an editor's note, or a book of errors, calls the word one, and nobody has it anywhere else: no dictionary, no other copy of the same book, no other book that was counted. There are fewer than a hundred of these.
3. **Not known**: all other words. That is no proof of a mistake. `slip` says that it looks like a slip of the first of its nearest words.

A right word can be a slip all the same: كزب is in five dictionaries, and most who write it mean كذب. When a far commoner word is one usual slip away (ض for ظ, ز for ذ, ث for س, a hamza on the wrong seat or left out, ه for ة), it is named in `likelier`. It never changes the answer. `page/lib/slips.js` has a few everyday ones (هاذا, هذا) and is only used for that. A word that only spoken lists write so (مريظ) is not known, with `spoken: true`.

`held.bin` (3 MB) says what the dictionaries have. `build/held.mjs` makes it with the site at each build, from the books' text, the notes and the labels of the books of errors, so a new book or a new note changes the answers by itself. It holds hashes: no words and no text. What a note blames is found by how it is worded: the quoted word right beside تصحيف, تحريف, خطأ and the like. A note that blames in other words is not seen, and then its word is right if a book prints it.

`words.bin` (14 MB) is the table of printed spellings. It lies in the site's own store (docs/STORE.md), under the name that `spellings` in `site.json` gives. For each spelling that dictionaries, lists or more than 7,300 counted books have, it holds a hash, how common it is and what is known of it: no words and no text. It does not say which books are copies of the same one. The rule does not need that, since any other copy that has the word makes it right.

The Worker reads both tables once for as long as it lives. The page asks it (`/api/check?spelling=`). When it can't, the page's own lists answer alone and call nothing a mistake.

## Words and roots

A word is stored once, and the link between a word and a root is a row of its own, one word to many roots. `build/word_roots.py` makes that table (`words`, `roots`, `word_roots`) while the site is built, and cuts the trees' lists and `w/` from it. Each row of `word_roots` has the book, the volume, the page, the place in the entry, and how the book is behind it:

| `how` | Meaning |
|---|---|
| `states` | the book says that the word comes from this root. Its words are kept in `quote`, and `who` names whoever it quotes |
| `places` | the book says that the word is listed under this root |
| `explains`, `has` | the word stands in an entry of this root |
| `list` | no book: the modern word list |

**No list of words decides how many roots a word has.** Each root under which a book has the word is one of its roots, the root of most books first, and the page draws a tree for each. A new book or a new entry brings its trees by itself. Three rules on the text keep false roots out (`gloss`, `fits` and `tells` in `build/word_roots.py`):

- An entry that only uses the word to explain another of its words does not count: السِّيد: الأَسَد is no root for أسد.
- The books talk with some words everywhere: رَوَى, أصل, شيء, معنى. A word that stands in the text of one root in a hundred or more gets a second root only where a book tells of the word itself there: it gives its imperfect or its verbal noun (قال يقيل قيلولة), its plural or its meaning, or spells it out. ورَوى المنذري in ر أ ي is no root for رَوَى (`talk` and `tells`). The words are counted at every build, and no list names them.
- The letters of the word have to come from the root: its strong letters in their order, with only letters that Arabic adds, and a weak letter or a hamza may stand for another (رَأْي under ر و ي). Where a weak letter does not show in its place (أَجْل under ج ل ي), half of the books that have the word are needed. What fails this stays in `more.from`: the entry is read for meanings, and the page speaks of no second root.

A noun and a verb that are spelled the same and have different roots are two words (مَلَك the angel, مَلَكَ he owned). Two nouns that are spelled the same are one word with a tree for each root: no rule can tell them from one noun that the books file twice. Where no more than two books have a word, the root of today's word list counts as one book.

- `texts/rootless.json`: the particles, which have no root and hang on no tree, and the words that look like them and that the books explain by a root, such as لبيك on ل ب ب. Under `moved` it names the few words that stood under a wrong root (ماء is of م و ه).
- `texts/two-roots.json`: the words that the books give two roots or more, with the places where they say so. It holds places and names and none of the books' words.
  - It brings the quotes that the signs and the tab of roots show, and tells أصلها منه from مذكورة فيه. A word that is not there has its trees all the same. A word that is made from a two-root word carries both roots too (مُتَّخَذ from اتّخذ).

The table quotes the books, so it stays out of git like the rest of the data. A word is never looked up any other way: the trees, the page, the search, the address, the API and the word check all go through `look()` in `page/lib/placed.js`. The analysis of letters is used for a word that is in no list, and to lead an inflected form to its word. `tests/placed.mjs` touches one fruit in twelve and expects each to open under its own tree.

## Settings that change it

| In `site.json` | What it does |
|---|---|
| `"hidden_books": ["taj"]` | the book leaves the page, the API and every data file: its entries and notes, what was quoted from it, and its name beside what other books say too |
| `"notes": {"show": false}` | no editors' notes anywhere |
| `"notes": {"hidden_books": ["lisan"]}` | those books keep their text and lose their notes |
| `"manuscripts": {"leave": ["bologna-3019"]}` | that manuscript leaves the page, and its pictures can't be reached any more |
| `"contact"` | the address for rights holders, shown on the page |

`tests/data.mjs` hides two books and checks that nothing quotes or names them. The ids are in `build/books.json`.

## Rights in the books

This is a reading of public facts, not legal advice.

- **The words** are by authors who died centuries ago and are out of copyright. A modern edition's vowel marks, corrections and notes may be protected, and those rights stay with their holders.
- **Nobody has approved the site**, and Shamela grants no reuse. The site says so, names every edition and gives rights holders a contact.
- **If a rights holder asks:** add the book to `hidden_books`, or its notes to `notes.hidden_books`, and push. Earlier versions kept by Cloudflare can be deleted in its dashboard.
- **If the site ever charges or runs ads:** get advice first. Some of the spoken sources forbid it as well.

## The books

Numbers are Shamela's own book numbers. Editions are as Shamela lists them, and the page shows them.

| Book | Id | Author | Number | Edition |
|---|---|---|---|---|
| كتاب العين | `ayn` | الخليل بن أحمد الفراهيدي (d. 170 AH) | 1682 | مهدي المخزومي وإبراهيم السامرائي، دار ومكتبة الهلال |
| المنجد في اللغة | `munajjad` | كراع النمل (d. 310 AH) | 36950 | أحمد مختار عمر وضاحي عبد الباقي، عالم الكتب، الطبعة الثانية |
| تهذيب اللغة | `tahdhib` | أبو منصور الأزهري (d. 370 AH) | 7031 | محمد عوض مرعب، دار إحياء التراث العربي |
| الصحاح | `sihah` | الجوهري (d. 393 AH) | 23235 | أحمد عبد الغفور عطار، دار العلم للملايين |
| مقاييس اللغة | `maqayis` | ابن فارس (d. 395 AH) | 21710 | عبد السلام محمد هارون، دار الفكر |
| مجمل اللغة | `mujmal` | ابن فارس (d. 395 AH) | 9252 | زهير عبد المحسن سلطان، مؤسسة الرسالة |
| المحكم والمحيط الأعظم | `muhkam` | ابن سيده (d. 458 AH) | 9757 | عبد الحميد هنداوي، دار الكتب العلمية |
| المفردات في غريب القرآن | `mufradat` | الراغب الأصفهاني (d. 502 AH) | 23636 | صفوان عدنان الداودي، دار القلم |
| أساس البلاغة | `asas` | الزمخشري (d. 538 AH) | 21568 | محمد باسل عيون السود، دار الكتب العلمية |
| النهاية في غريب الحديث والأثر | `nihaya` | ابن الأثير (d. 606 AH) | 23691 | طاهر الزاوي ومحمود الطناحي، المكتبة العلمية |
| مختار الصحاح | `mukhtar` | زين الدين الرازي (d. 666 AH) | 23193 | يوسف الشيخ محمد، المكتبة العصرية والدار النموذجية |
| لسان العرب | `lisan` | ابن منظور (d. 711 AH) | 1687 | دار صادر، الطبعة الثالثة |
| المصباح المنير | `misbah` | الفيومي (d. 770 AH) | 12145 | المكتبة العلمية، بيروت |
| القاموس المحيط | `qamus` | الفيروزآبادي (d. 817 AH) | 7283 | مكتب تحقيق التراث، مؤسسة الرسالة |
| تاج العروس | `taj` | مرتضى الزبيدي (d. 1205 AH) | 7030 | جماعة من المختصين، وزارة الإرشاد والأنباء والمجلس الوطني للثقافة والفنون والآداب، الكويت |

جمهرة اللغة is left out: it groups every order of the same letters under one heading, so it needs its own splitter.

## Which word a passage is about

The letters of a word are not enough to know it: رَبّ and رُبّ are two words. `page/lib/which.js` holds the one rule that the page, its meanings, its examples and the pages that the Worker writes all use. The harakat inside a word and its shadda decide, and the harakah of its ending does not. A verb and a noun that are spelled the same stand apart. Where a book prints no harakat, the passage itself may say which word it means ("بالضم", or the word with its harakat further on); where it doesn't, the page shows the passage under a line that says so. `build/first.mjs` marks which of the two a spelling opens with, by the books that explain each and the places of each in the Quran.

**A shadda is a letter, not a haraka** (`page/lib/letters.js`). غَفَّار has two ف, so it is another word than غِفَار and غُفَار, which differ in harakat alone. The page of a word names every word of the books with the same letters, the doubled ones counted twice: the same words in the same order whichever of them is open. Letters typed without any mark can be all of them, so there the ones with a doubled letter stand apart at the end. Every comparison of two words keeps to this, at the last letter too: a print that gives that letter a vowel and no shadda has another word. `tests/letters.mjs` checks it over every pair of the list.

**The letter before ة has a fatha, or is a long alif.** That holds for every word, so where a text has another mark there, the mark stands on the wrong letter: القاموس has الذُّرِيِّةُ in our text and الذُّرِّيَّةُ in its printed edition. `settle` in `pipelines/words/extract.py` sets it right for the reading alone, never in the text that is shown. A word that only such a slip made joins the nearest word with the same root and letters, and stays apart where a vowel further from the end is another one (صِغْوَة, صَغْوَة). A ت after a sukun, or with one, is a verb's and not a ة: رَضَّيْتُهُ, صَوَّحَتْهُ. `page/lib/ta.js` reads an address or a tapped word by the same rule, so that an old spelling opens the word it is of. Run the pipeline with `SHOW_SLIPS=file` to read what was joined.

Two vowellings that a book prints side by side are two words, also where the second stands nowhere else (فَجْوَة, فُجْوَة). A word that a book calls مُثَلَّثة counts for the other two vowels of its first letter, where its root has those words. An example that holds another word with the same letters is not shown over the ground: it belongs to that word, and the tab of examples has it among the other words of the root. One whose print lacks the marks that would tell is named with «بلا ضبط تام».

**A word that no book explains, though the books use it** (`build/uses.mjs`), shows the sentences they use it in, each with its book, volume and page and a button that opens it there. The build looks in every entry of every book for each word of the list that has no meaning under its own roots. It knows the word by its letters and by the harakat that are printed; where the print has too few to tell it from another word of the list, the place is left out. When a sentence says what the word is (the word stands at its head, and then «قرية», «اسم جبل», «: دخان الفضة»), it is shown first, as the word's meaning. When the books print the letters with other harakat only, the page says so.

**A word that the books call a tribe or a people** (`build/peoples.mjs`) has their words for it before its meanings, with the book named and the way to the whole passage. The build finds them by how the books say it (قبيلة، حي من، بطن من، رهط، بنو), and never from a list of names. Where a book prints the name without harakat and it can be more than one word, nothing is said of any. The word stays the noun that it is.

**The speech of each tribe and region** (`build/tribes.mjs`) has a page, `/لغات/تميم`, and `/لغات` lists them all. They are gathered at every build from the lines that stand under the roots as لغات القبائل والأقاليم (`pipelines/relations/dia.py`), so nobody types a tribe or a line. One people has one name: what stands as both بنو ضبة and ضبة is one page, and a name that is seen once or twice and is a letter away from one seen twenty times as often is a slip of the print. A habit of speech that has a name of its own (العنعنة، الكشكشة) is known by its shape, two letters twice, and by the tribe that stands after it.

**A meaning that is given to several words in a row** (والغَفَّارُ والغافِرُ: من صفاتِ الله) stays with all of them (`names()` in `pipelines/relations/whole.py`): a piece that only names its word goes on into the one that says what it means.

A word that only the books or the Quran have gets its وزن from `page/lib/wazn.js`: its root and its harakat are laid over each other, and the outcome counts only when it is a pattern of the books: `build/wazn.mjs` counts the patterns of the words that they explain and writes `page/lib/wazn_list.js`, those of five roots or more with two of them in two books. On the 43,000 forms of the word analysis it gives an answer for 96 in 100, and the same one in nearly all of them; the rest differ mostly because the analysis writes every plain verb as فَعَل. What it is, a noun, a plural, an adjective or a verb, is the letter after the books in its row of `data/w` (`n`, `l`, `s`, `v`, and `w` for a verb and a noun): the way the books themselves use it, or the Quranic Arabic Corpus for a word of the Quran. Where nothing gives it, the page says neither. A verb and a noun that are spelled the same each hang on the tree when four books or more have the one that the analysis lacks, or more books than have the other. A noun has to show itself as one: `build/word_roots.py` counts the books that print it with ال, with tanwin, or with a damma or a kasra at its end. One that never does, like رَجَّع or أَكْرَب, is the verb, and its books are added to it.

**No verse of the Quran stands as anything else.** Books print a verse, or «وقوله: ...» before a comment on one, in the same way as a line of poetry, a hadith or a proverb. `build/scripture.py` holds each of these lines against the whole text of the Quran at every build, without harakat and whichever way it is spelled, also a part of a verse, several verses or one cut in two halves. There is no list of verses found by hand. A line that is all Quran becomes a verse in its own place (the dictionaries) or leaves the poetry and the proverbs (the other books). What a book says of a verse or its readings in words of its own («وقول ابن عامر: واتبعتهم ذرياتهم ... ألحقنا بهم ذرياتهم أنه جمع الموضعين») is no poetry either: no half of a line has nine words. A poet, or a hadith, that takes words of a verse into words of his own stays. Where nearly all of a line is a verse and the rule can't tell, it is left out and noted for a look: the build's log says how many of each, and the book, volume and page of each unclear one, never its text. `LOOKED=FILE build/site.sh` writes the lines themselves to a file on your own computer. `tests/scripture.mjs` then asks the same of every line in the files that are about to go out, and that each verse on the page is the Quran's text letter for letter. If one line fails, or the text of the Quran is not there, the run stops before anything is stored or published, and the site stays as it was.

A word of the Quran opens with a verse that holds that very word, and nothing about another word takes its place, also where the window is too short for the verse: then the stand is left out, and the verse is in its tab. A few hundred words have no list of verses under their own root (names, and words like تلك): `build/quran.mjs` writes theirs into `data/said/alone.json`. `tests/word_first.mjs` opens every third spelling of the Quran and checks both.

Lines of poetry are cleaned in two steps. `build/mend.py` takes away what الصحاح says after a line and its `*` (69 lines). `build/poets.py` gives a poet the first letter that was read as the ل of "by" (قيط is لقيط), and spells a name that was kept in plain letters as the books write it (الايادي is الإيادي).

**The list made from the books decides every word** (`page/lib/placed.js`, `look()`). It is asked first by a tap, an address, a search, a tree, the API and the word check, and it says which word a spelling is, its root or roots, its harakat and its وزن. The analysis of letters is a helper: it takes off what is joined to an inflected form (وسيكتبونها), so that the bare word can be looked up in the list. It never puts a word, a root or a وزن of its own over one that the books have. A word that no book has keeps what the analysis knows of it, comes after the books' words, and its page and the API say that it is not from these books (`out`).

A word that comes with its harakat opens on exactly itself: the harakat inside it and its shadda decide, and only its ending can differ (`page/lib/exact.js`). `build/quran.mjs` writes down which word each of the Quran's 18,197 spellings is, from the Quranic Arabic Corpus and settled by the list, under the key `!` in the file of its letters, and `q` in the row of a word: how often the Quran has it. About 40 spellings still open as something else, nearly all of them the letters that open suras.

**Every page says where its root comes from** (`source()` in `page/main.js`, `root_from` in the API). The books that put the word under the root are named under the root itself. A root that only the modern word list gives, or only the وزن of the word, says so. When some books put the word under another root, it has a tree for each, with its books on the sign (`at` in `data/w`). A word that the books give several roots opens on the one under which most of them have it: the list keeps the roots in that order, so the line about the word, the API and the nearest tree always name the same one. A sign beside a tree names the books that say the word comes from that root, or else those that have it in that article, or else (`sister`) those that have other words of the same roots there.

**A root page is not left with an empty tree** (`build/word_roots.py`, `here`). When most books put the words of an article under another root, they hang on this tree as well, and the line under the root names the books that have them here and the root that the others give. The word of an article that no rule could read is in `texts/fruit.json`, read by hand. A particle, and a root that the books call unused, has no tree and says why.

**A word that a book has is not called modern.** The words that the rule left out as doubtful are compared with the modern list: one that stands in a book with the same harakat, under the same root, has that book again. `tests/source.mjs` checks these.

**A tap opens the word itself** (`touched()` in the same file). A search for وَالْقُمَّلَ takes the word as typed and explains its parts. A tap on it in a verse, a hadith, a line of poetry or a book opens قُمَّل: what is joined before and after the word is left behind, and so is the vowel of its ending. The word comes from the list, so letters of its own are never cut (وَلَد, بَيْت, لَبَّيْك), and a verb opens as its past (فَأَرْسَلْنَا opens أَرْسَلَ). The place that the reader came from stays with it, so the verse is still first and its word still lit. Where the list can't tell, the word opens as it is written. `tests/tap.mjs` checks this on words, on a share of the Quran's spellings and with a finger on a page.

A spelling typed without harakat offers every word it can be (`worth()` in `page/lib/placed.js`). First come the particles, then the words that stand in the list as they were typed, then forms of a word. Among those, the word that more books explain and that the Quran has more often comes first. A letter joined before it, a pronoun after it, a command or a passive put a reading further down. Of 190 everyday words that this changed, read by hand, about three opened better for each that opened worse, and of 130 words of the Quran about fifteen.
