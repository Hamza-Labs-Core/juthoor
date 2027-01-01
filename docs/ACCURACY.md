# Accuracy and limits

Measured on 29 December 2026 with the Shamela 4 text. No scholar or native speaker has reviewed the site.

| Check | Result |
|---|---|
| Entries | 78,896 |
| Roots | 11,857, and 63 words that no book gives a root |
| Entry text matches its source, letters and vowel marks | 78,895 of 78,896. The other lacks a single vowel mark |
| Entry text uses its own root (catches entries filed wrongly) | 98.6% to 99.9% by book |
| Hand-written test words | 80 of 80 |
| Quran words typed with vowels, right root among the readings | 98.1%, first 95.3% |
| Quran words typed without vowels | 97.8%, first 93.7% |

The rules were improved after looking at mistakes in the Quran words, so expect somewhat lower figures on other writing.

## Vowel marks per 100 letters

About 80 is full. مقاييس اللغة 83، المصباح 84، مختار الصحاح 84، لسان العرب 65، النهاية 65، تاج العروس 57، القاموس 52، تهذيب اللغة 46، المحكم 41، المفردات 26، العين 24، الصحاح 15، مجمل اللغة 2.5، أساس البلاغة 2.

## Editors' notes

| Book | Numbers in the text | Notes | Tied | Tied, in an entry of the site | Numbers left | Notes left |
|---|---|---|---|---|---|---|
| العين | 9,892 | 9,986 | 9,892 | 9,279 | 0 | 94 |
| الصحاح | 8,415 | 8,318 | 8,302 | 8,268 | 113 | 16 |
| المفردات | 2,963 | 2,986 | 2,963 | 2,807 | 0 | 23 |
| النهاية | 2,158 | 2,227 | 2,156 | 2,150 | 2 | 71 |
| لسان العرب | 5,119 | 5,186 | 5,117 | 5,070 | 2 | 69 |
| المصباح المنير | 487 | 487 | 487 | 426 | 0 | 0 |
| تاج العروس | 1 | 1 | 1 | 1 | 0 | 0 |

For each of the 28,001 notes on the site's entries, the words around its place were compared with the words around that number in Shamela, on the note's own page. They agree. One, in a one-word entry of لسان العرب, is too short for the comparison and was read instead.

- **Tied but not on the site:** the number stands in a preface, a chapter heading, a closing chapter or a passage that is in no entry.
- **Notes left:** Shamela's text lacks their number.
- **Numbers left in الصحاح:** on about 17 pages Shamela has the notes mixed into the text itself, so they still stand inside the entries, without their numbers.

## Known limits

- **Readings:** ordered by how common a word is, not by the sentence.
- **Old words:** the lexicon covers modern standard Arabic. Rare old words may get a guess, marked as one, or nothing. Examples that still fail: الخبائث، وربائبكم، فليستعفف، ينزغنك.
- **Damage in the electronic copy:** in Shamela's file of تاج العروس the space after the blessing on the Prophet was lost in 332 places, the blessing stood in place of a letter in 6, and an alif was added after the name الله in 573 (3 more in تهذيب اللغة). Two words stood joined in 1,854 places, most of them in تاج العروس (قومبيضتكم); they are parted only when the pair is in `texts/joined.tsv`, which lists 1,780 pairs: the same two words stand side by side elsewhere, or the first ends in a letter that only ends words. `build/mend.py` puts these right when the site is made and prints its counts. It changes nothing that a printed book says: where two books spell a word differently, both spellings stay.
- **Inferred roots:** 189 entries of القاموس المحيط have a root worked out from their place in the book without a second source agreeing. They are marked on the page, as are corrected headings in المحكم.
- **Headings lost inside the entry before:** ابريسم، يبن، جعه and يبا in لسان العرب، ضيا in مجمل اللغة، زنى in مقاييس اللغة.
- **Page turns:** 78 notes of المفردات and لسان العرب stand one page later than the text says, because the page turn was on a line that is left out, such as the number of a verse.
- **Roots missing where they look like a chapter heading:** حرف in الصحاح، مقاييس اللغة، المفردات and النهاية, and فصل in those four and تاج العروس. Their text is in no entry.
- **Missing in Shamela itself:** مجمل اللغة p. 533, المحكم vol. 7 p. 457, لسان العرب vol. 13 pp. 97 to 98.
- **Left out on purpose:** the numbers of the modern editors' footnotes, which are kept apart (below), and the colour marks in تاج العروس. One-character honorifics that many phones can't draw are written out in full.

## Words, their meanings and their roots

| Check | Result |
|---|---|
| Words on the trees | 31,106 |
| A tapped word opens as itself (a third of them tried) | 99.8% |
| Words with no line of their own in the books | 32%. The page says so. About half of those show the word they come from and its meanings, the rest an English sense and the root |
| Fruits of the trees that open under another root than their tree's | none of 126,879 (30,461 of 133,582 before the words had one list) |
| Words that the books themselves give two roots or more | 3,356: 410 read twice in the books' own words, 1,509 read in the audit of the roots, 79 made from such words, and 1,358 of long roots that some books put under a shorter one. Another 37 have even evidence and stand under both |
| Words of the books that the lexicon lacks, given the root of the article they stand in | 68,257. Guessed roots in running book text fell from 5.4% to 0.6% |
| Meanings joined across books: 60 read | 0 wrong; of 50 more that were worded differently, 3 wrong |
| Synonyms, opposites, verses, poetry, hadith: 230 read | 5 wrong |

The word a word comes from is worked out by the plain rules of derivation and shown only when the root has that word. Where the rule is loose, the page says لعله.

## Checking a spelling

| Text | Words | Right | Loosely spelled, full spelling given | Not found | Wrongly called a mistake |
|---|---|---|---|---|---|
| News, many hamzas missing | 43,651 | 92.4% | 6.8% | 0.6% | 0.1% |
| News and encyclopedia | 15,587 | 96.3% | 0.2% | 3.1% | 0.4% |

It checks words, not sentences. Foreign names are the main gap: of 1,093, 341 were not found. For misspelled words the right one comes first in 50% (typing slips) to 85% (sound-alike letters) on the page. The API uses a lighter search and does worse. These numbers are of the site's own lists, before 31 December 2026. Since then what the dictionaries print is right, and only a word that a note blames is called a mistake (docs/DATA.md, The word check): of the 15,587 words of news and encyclopedia above 98.1% are right, none is called a mistake, and 1.8% are not found. Of 1,200 made slips 3% pass without a word, 24% are right with the likelier word beside them because some book prints them, and 73% are not known. The nearest words are looked for by ear as well: letters that sound alike, a vowel drawn out or lost, and two of these in one word. Of words misheard in lecture captions, kept apart for testing, the right one comes first in 42% and among the three in 67%.

## Sound

Made voices read the words (docs/VOICE.md). The written pronunciation agreed with Wiktionary's exactly in 81% of 5,276 words, and in its consonants in 94%. Dialect forms come from sources for about 13,000 formal words. Where a country has no source, the page offers an estimate and says that it is one.
