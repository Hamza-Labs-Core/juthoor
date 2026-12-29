# Sources and what they require of the site

Read on 29 December 2026 at the places named. A lawyer has not looked at this.

## In the data

| Source | Covers | Licence, and where it was read | What the site must do |
|---|---|---|---|
| Maknuune | Palestine | CC BY-SA 4.0, the lexicon's own download page | credit, link the licence, share this data alike |
| Gahwa | Emirates | CC BY-SA 4.0, its repository | same |
| Derja.Ninja | Tunisia | CC BY-SA 4.0 for the **text**, its About page (it was non-commercial before May 2025). The **audio is all rights reserved** and is not used | same, and never copy the audio |
| Wiktionary | Egypt, Hejaz, Gulf, Levant, Morocco, Tunisia | CC BY-SA 4.0 | same |
| Darija Lexemes, Wikidata | Morocco; a few words elsewhere | CC0 1.0 | nothing. Credit given anyway. Its words were read from printed dictionaries |
| Wiktionary, "Appendix: Varieties of Arabic Swadesh lists" | about 200 core words each for Riyadh, Emirates, Beirut, Baghdad, Mosul, Sanaa, Dhofar, Khartoum, Chad, Mauritania | CC BY-SA 4.0. Copied by hand on 29 December 2026 from the version of 12 June 2026 | same as Wiktionary. Written down by Wiktionary's editors, not recorded |
| Lingua Libre recordings on Wikimedia Commons | Palestine, Jordan, Morocco, a few from Egypt, Algeria, Iraq | CC BY-SA 4.0 for most, CC0 for the 84 Egyptian ones, CC BY 4.0 for the 10 Iraqi ones. Each recording carries its own | name the speaker and the licence, and link the file's page |
| VICAV: Cairo, Damascus, Tunis, Baghdad | one city each | **They disagree.** Each file says CC BY-NC-SA 3.0. The academy's archive (ARCHE) lists the Cairo and Tunis dictionaries, and the collection with Damascus, as CC BY 4.0. Baghdad is not in the archive | treat as **non-commercial** until the academy (acdh@oeaw.ac.at) says otherwise: credit, no charge, share alike |
| DODa | Morocco | CC BY-NC 4.0, its repository. Only the lists written by people are used, not its machine-made rows | credit, non-commercial |

So: the site has to **stay free**, show the credits, and offer this folder's data under CC BY-SA 4.0. The non-commercial parts keep their own licence.

- `tier` in `data/manifest.json` is `open` or `nc` for each source, and every meaning names its sources (`by`).
- If any paid product will ever use this data, build it with `--open-only`. That drops VICAV and DODa. Baghdad then has almost nothing, and Cairo and Damascus lose most of their words. Counts are in the README.
- One source can be taken out at any time: `--without=derja-ninja`.

Derja.Ninja, Wiktionary and Wikidata were read from qamus-data (github.com/2plus1star/qamus-data, 13 December 2026), which copied them under the same licences. The rest came from the makers' own repositories.

## Left out, and why

| Source | Why |
|---|---|
| Birzeit's corpora: Lisan (Iraq, Yemen, Sudan, Libya), Nabra (Syria), Baladi (Lebanon), Curras (Palestine) | Marked CC BY 4.0, but handed out only by a form that wants a name, a company or university, and a work email. Someone has to ask in their own name |
| MADAR lexicon (25 cities) | No open licence found |
| Mo3jam, Living Arabic, LDC dictionaries | Not open |
| Algerian Darija Dictionary (awras) | Marked CC BY 4.0, but its owner warns of noise and spam, and a sample showed both |
| ArabicDialectHub | First written by language models; three of its five dialects were never checked by a speaker |
| Shawi dictionary and WIBARAB (Vienna) | All rights reserved |
| Hassaniya (DAH) | No licence |
| lahga.fyi | More than half of its forms were first drafted by a language model |
| SHAMS (Levantine sentences) | Built on material with its own terms |
| CAPHI and MADAR word lists | Not open |
| OpenAccent, an Omani set with AI voices | Made by AI, not by speakers |
| atlasia's Darija audio | Behind a sign-up |
| arabic-dialect-atlas | No licence |
| Lingua Libre: most Egyptian, Algerian, Sudanese and North Levantine files | Town names and article titles, not everyday words |
| Lexibank's Ratcliffe list | Open, but only 100 words a dialect in a damaged transcription |
