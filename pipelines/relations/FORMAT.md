# Juthoor word data: the shape

Version 1, 29 December 2026. One small file per tab. Everything is said once: one item, all its books. The full entries stay where they are and are never changed.

## Files

| Tab | File | Holds |
|---|---|---|
| once | `manifest.json` | book ids in number order, the first root of every file, and each section's tab and title |
| meanings (first) | `m/NNNN.json` | what the root has, then its meanings, each once |
| synonyms and opposites | `r/NNNN.json` | `synonym` `opposite` `contrary` `shade` `form` |
| examples | `x/NNNN.json` | Quran, poetry, hadith |
| dialects | `d/NNNN.json` | `dialect` (a named tribe or region) and `variant` (لغة، with nobody named) |
| more | `s/NNNN.json` | `plural` `verb` `feminine` `diminutive` `figure` `proverb` `origin` `itba` `place` `name` `plant` `animal` `error` `dispute` |
| Quran list | `quran/roots/NNNN.json`, `quran/text/SSS.json` | every place a root occurs, and the text by sura |
| tribe pages | `tribes/index.json`, `tribes/features.json` | the index by tribe, and العنعنة، الكشكشة… with the books' words |

Books and videos are not here. The books tab is the full entries, the videos are another thread's.

`relations.mjs` finds the file (roots are sorted, so it is a binary search over `manifest.files`) and caches it.

```js
import { open, spanOf } from './relations.mjs';
const rel = await open('/relations');           // where the files are served
const first = await rel.root('سقي');             // { has, n, parts?, m: [...] }
rel.tabs(first.has);                             // { meanings, relations, examples, dialects, more }: false = hide it
await rel.said('سقي', 'r');                      // [{ id, title, items: [{ to?, text?, quote, book, books, places, ... }] }]
await rel.examples('سقي');  await rel.dialects('سقي');  await rel.quran('سقي');
```

`said(root, tab)` returns the page's `model.said` shape, with `tab` one of `r`, `d`, `s`.

## `has`: which tabs to show

The first record of a root in `m` starts with its counts. A key that is absent means there is none, so nothing has to be loaded to hide a tab.

```
{ "has": { "q":7, "p":24, "h":11, "quran":24, "synonym":22, "dialect":1, "plural":3 },
  "n": 420,                                 how many meanings the root has
  "parts": { "m": [0, 214], "x": [0, 90] }, only for a long root: the number of the first item in each part
  "m": [ ... ] }
```

`q` `p` `h` count the Quran, poetry and hadith examples. `quran` counts the verses that hold the root anywhere. The other keys are section names.

A long root is cut into parts, `"root"`, `"root#02"`, `"root#03"`, so the first look stays small. 12,316 of 12,558 roots are one part. Item numbers run on across parts.

## A place in a book (used everywhere)

```
[b, v, p, n, j, f, t]    or    [b, v, p, n, j, f, t, j2]
```

`b` book number, `v` volume, `p` page, `n` which of that book's entries under this root (0 first), `j` paragraph of the entry, `f` and `t` first and last+1 **letter**. Letters are U+0621–063A and U+0641–064A only, so a place stays right when vowel marks, note numbers or page marks are added. `spanOf(paragraph, f, t)` gives string positions. `j2` is there when the words run on into a later paragraph: `t` then counts in `j2`.

An example whose place falls inside a meaning's first place is standing in that meaning's text. Take it out of the text there if the page shows examples apart.

## Meanings, `m`

```
{ "h": "السَّقْيُ",     the word being explained ("" when the passage has none)
  "t": "...",          the lead: one book's own words, the clearest and most fully vowelled
  "r": [place, ...],   every passage that says it; the first is the lead's
  "a": [[1, "words that r[1] adds"], [2, "العَتْبُ", "h"]],   what a book adds; "h": that book vowels the word differently
  "y": [[2, "ابن الأعرابي"]],   whom r[2] names as its source
  "x": [4, 9] }        examples that stand under it, by number
```

Meanings most books share come first. Show a few, then "more".

## Examples, `x`: a list

```
{ "k":"q", "s":5, "a":60, "w":[19], "t": the whole verse, "r":[...], "g":[3], "v":[[1,"..."]] }
{ "k":"p", "t":["first half","second half"], "w":[[0,3,9]], "by":[["ذو الرمة",[0,2]]], "r":[...], "g":[...], "v":[[2,["half","half"]]], "e":[...] }
{ "k":"h", "in":"وفي حديث عمر", "t":"...", "w":[[3,9]], "r":[...], "g":[...], "v":[[1,"..."]], "e":[...], "o":1 }
```

- `w` is what to mark: word numbers of the verse (1 first, split at spaces), `[half, from, to]` in poetry, `[from, to]` in hadith. It is absent or empty when the line was quoted for another word.
- `g` numbers of the meanings it stands under. `e` what the books say to explain it: `[{t, r}]`.
- `v` another wording and the place that has it (a place number, or a list of them). In a verse it is a reading (قراءة) the book cites: label it as one.
- `by` the poet and the places that name them. Two names mean the books differ: show both. A one-element `t` is a single half line.
- `bn` `[name, place, "note" or "line", root, other name?]`: the poet, where the entry itself names none. `note` is from the editor's note at that place, `line` is from the same line in another entry, under `root`. A fifth item is the poet a second entry names. `un` is what the book does say when it names nobody: رجل من بني أسد، أنشده ثعلب. `build/poets.py` adds both, and more of `by`. A line with none of the three has a poet the books do not name: say so.
- `o`: 1 when the book has no closing mark after the hadith, so where it ends is worked out.
- The metre is not here: these books almost never name it.

Beside hadith show `HADITH_NOTE`: مذكور للاستشهاد اللغوي كما ورد في المعجم، ولم تُراجع صحته هنا.

## Sections, `r` `d` `s`

`{ "synonym": [item, ...], "opposite": [...] }`. Every item has `t` (the line) and `r` (places, lead first), and often `w` (the word) and `g` (meaning numbers: it holds for that meaning only).

| Section | Also has |
|---|---|
| `synonym` | `to`, `tr` its root when certain, `k`: `said` the book says they are one, `gloss` the book explains the word by this one word |
| `opposite` | `to`, `tr`, `k`: the book's own term, ضد، نقيض or خلاف |
| `contrary` | one word with two opposite meanings. `two` the two meanings when the line is plain, `k` when the book is unsure, `u`:1 when the word was worked out from the line |
| `shade` | `to`: the near word the book tells it apart from |
| `form` | `to`: another form of the same root with the same meaning |
| `dialect` | `by`: `[["تميم","t"],["أهل الحجاز","p"]]`, t tribe, p region; `to` what they call it; `q`: `[sura, verse]` when the book ties it to a verse |
| `variant` | `to`: the form it is a لغة of |
| `plural` `verb` `feminine` `diminutive` | `l`: the forms; for a verb the present, the masdar, and `باب نصر` |
| `proverb` | `to`: the proverb |
| `error` | `to`: the form the book warns against, when it is one word |

`f`:1 means it was said in the other word's entry, so its places are under root `tr`. Keep `opposite` and `contrary` apart on the page: the first is two words, the second is one.

With dialects show `DIALECT_NOTE`: later scholars wrote this down, it is not a direct record. Regions are only the books' words, with no borders.

## The Quran text and its credits

The text is Tanzil's Uthmani text, unchanged. Show `Tanzil Project` with a link to tanzil.net, and never edit, trim or respell it. A verse may be marked, not altered.

The root list (`quran/roots`) comes from the Quranic Arabic Corpus 0.4, GNU GPL. Show its name with a link to corpus.quran.com. It is its own set of files so its licence stays with it. See `quran/NOTICE.txt`.
