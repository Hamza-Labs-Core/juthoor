# Credits

Names and licences of everything here that others made. The page shows the credits its sources ask for, under "عن الموقع والنصوص", "مصادر القرآن والعامية" and "الكتب والطبعات". Keep them there.

## In this repository

| What | From | Licence |
|---|---|---|
| Word lexicon, `page/data/morph/` | [Camel Morph](https://github.com/CAMeL-Lab/camel_morph) MSA v1.0, New York University Abu Dhabi | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed here: the English meanings of a word stand in the order of their use (`build/english_order.py`, with the help of [wordfreq](https://github.com/rspeer/wordfreq)), and الشباب is a word of its own |
| Lookup method in `page/morph.js` | follows [camel_tools](https://github.com/CAMeL-Lab/camel_tools) | MIT |
| Fonts, `page/fonts/` | Noto Naskh Arabic, Rakkas, Readex Pro | SIL Open Font License 1.1, texts beside the fonts |
| When each word of a verse is recited, `texts/recitation/` | [Quran Word Timings](https://github.com/muslimappuz/quran-word-timings) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: three recitations only, packed smaller, and moved to the word breaks of the Uthmani text |
| Words and labels, `texts/all-words/` | the old books named with each, Camel Morph (CC BY 4.0), words made by rule with the help of [libqutrub](https://github.com/linuxscout/libqutrub), [Wiktionary](https://www.wiktionary.org) through [qamus-data](https://github.com/2plus1star/qamus-data), the misspellings of إملاء, the word list of يسمو (CC0) | `wiktionary.tsv`, `misspelled.tsv` and what the site makes of them: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changed: words and labels only, joined with those of the books |
| Words of the Arabic academies, `texts/all-words/academies.tsv.xz` and `academies.json` | the lists of terms of ALECSO, of the academies and councils of the Arabic language named in `academies.json`, and المعجم الطبي الموحد, gathered by [arabterm](https://github.com/forzagreen/arabterm), which gives its collection under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | That licence is the collector's. Nothing found shows that the academies themselves agreed, so only the word, its list, its body and its year are here, and a list or a body comes out with one line: see [docs/DATA.md](docs/DATA.md). Changed: words alone, no meanings and no foreign terms, tied to the words of the other lists |
| The fusha word of borrowed and spoken words, `texts/all-words/fusha.tsv.xz` | [Wiktionary](https://www.wiktionary.org) (CC BY-SA 4.0) through [qamus-data](https://github.com/2plus1star/qamus-data) and the translation tables in [@langle/en-ar](https://www.npmjs.com/package/@langle/en-ar), without the rows an AI wrote; [Arabic WordNet](https://github.com/omwn/omw-data) (CC BY-SA 3.0; the English is Princeton WordNet's); [Maknuune](https://github.com/CAMeL-Lab/maknuune_lexicon) (CC BY-SA 4.0); [Iraqi Words](https://github.com/ameer20042005/iraqi_words_finetuning), Ameer Wisam Abdulsattar (CC BY 4.0); [iraqitext](https://github.com/Jonathan-arch-hub/iraqitext), [DarijaDZ](https://github.com/MusAutomation/darijadz-skill) and [Lahja](https://github.com/BenjisCollector/lahja) (MIT); Wikidata, Arabic Wikipedia's titles through [wikidict-wordlist](https://github.com/open-dict-data/wikidict-wordlist) and [يسمو](https://github.com/noureddin/ysmu) (CC0); the Gulf list gahwa | the table as a whole: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changed: matched word by word by machine, with each source named beside its word. About 2 or 3 in 100 are wrong |
| `pipelines/relations/QURAN_NOTICE.txt` | the notices of the two Quran sources below, word for word | |

**Changes to the lexicon**, which CC BY asks us to state: converted to JSON and packed smaller, names collected from Wikipedia and guessed entries left out, the verb أَرَى added, and some roots corrected in `page/data/root_fixes.json`.

## On the site, not in this repository

| What | From | Terms |
|---|---|---|
| Text of the dictionaries and their editors' notes | al-Maktaba al-Shamela 4. Each edition is named in `build/books.json` | No licence. See [docs/DATA.md](docs/DATA.md) |
| Quran text | [Tanzil Project](https://tanzil.net), Uthmani | CC BY 3.0, unchanged copies only |
| Recitation of the verses, when it is on | [Quran Foundation](https://quran.foundation), and the reciter named beside it | Their [developer terms](https://api-docs.quran.foundation/legal/developer-terms/). Played from their servers, never kept here. See [docs/RECITATION.md](docs/RECITATION.md) |
| Where each root stands in the Quran | [Quranic Arabic Corpus](https://corpus.quran.com) 0.4, Kais Dukes | GNU GPL. Kept as files of its own, with its notice at `/data/said/quran-notice.txt` |
| Spoken words | Maknuune, Gahwa, Derja.Ninja, Wiktionary, Wikidata, VICAV, DODa, and speakers on Lingua Libre | CC BY-SA, CC BY-NC, CC BY-NC-SA, CC0. Each is listed in [pipelines/spoken/LICENCES.md](pipelines/spoken/LICENCES.md), served at `/data/said/ammiya-licences.txt` |

Some spoken sources forbid commercial use, so **the site has to stay free and without ads** while it shows them. The combined spoken data is offered under CC BY-SA 4.0, except those parts, which keep their own licence.

The code in this repository is Hamza Labs's, under the [MIT licence](LICENSE). That licence does not cover anything in the two tables above.
