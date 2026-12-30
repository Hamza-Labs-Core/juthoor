# Verses recited

A round button stands beside each verse: under the word on the board, in the examples tab, and where the root's places in the Quran are listed. A tap plays the verse in a reciter's voice, and each word lights up as he says it. Nothing plays by itself. A word's voice stops the verse and a verse stops the word's voice. A computer's voice never reads a verse: when the recording doesn't come, the page says so.

**It is off** until `recitation.on` is `true` in `site.json`. While it is off nothing on the page changes, and nothing is asked of anyone.

| Setting, under `recitation` | |
|---|---|
| `on` | `false` takes it off at the next publish |
| `source` | `quran.com`: the address and the word times from Quran.com's API, through `worker/recite.js`. Needs the two secrets below. When the API gives no answer, the page goes on as with `open`. `open`: the same recordings from Quran Foundation's servers, and word times kept in this repository. Needs no key |
| `reciter` | a name from `texts/reciters.json`. **`minshawi`, al-Minshawi's murattal, picked by Juthoor's owner on 29 December 2026.** `husary` and `husary-teacher` are ready too |
| `version` | raise it to drop the answers kept from the API |

In both cases the sound goes from Quran Foundation's servers to the reader. It never passes through Juthoor and is never kept here.

## Quran Foundation's terms (read 29 December 2026, last changed 28 December)

The [terms](https://api-docs.quran.foundation/legal/developer-terms/) and the [questions and answers](https://api-docs.quran.foundation/docs/tutorials/faq/) say:

- The API is free, with no fee for a request, a subscription or use. A free site, ads and paid apps are all allowed.
- Recordings may be played straight from their servers, with the API or without it, and the terms hold either way. EveryAyah and QuranicAudio are theirs.
- Credit Quran Foundation and the reciter. The tab and the foot of the page do.
- Never serve their recordings from our own server. An answer of the API may be kept a week at most: here it is a day on the server and a day in the browser.
- None of their content or API data in a public repository, and none passed on to others as data. So `/api/recite` answers only the site's own page, stands in no list of our API, and nothing of theirs is in this repository.
- A public privacy policy and terms of use for whatever uses the API, by their [list of what a policy must hold](https://api-docs.quran.foundation/legal/developer-privacy/). Juthoor's are `page/privacy.html` and `page/terms.html`, at `/privacy` and `/terms`, linked at the foot of the page. The owner approved them on 29 December 2026. When something they describe changes, change them and their date too, in both languages. They must be online while `on` is true.
- Tell them within 24 hours of a break-in or a leaked key, and change keys from time to time.
- The text of the Quran is not changed. The page shows Tanzil's text, as before.
- 300 calls a minute from one address, all users together, and refused calls count. A Worker's outgoing addresses are shared with other sites at Cloudflare, so a refusal can come from someone else's calls. The Worker then stops asking for two minutes or more.
- They may change or end the API, and rights in a recitation belong to its own holders.

The one address of theirs in this repository is the public folder of each recitation, in `texts/reciters.json`. Our API, `/mcp` and `/llms.txt` name no recording and no time.

Using their recordings puts the site under these terms, so switching it on is the owner's decision with either source.

## The word times in this repository

`texts/recitation/*.json.gz` are made from [Quran Word Timings](https://github.com/muslimappuz/quran-word-timings) (CC BY 4.0) by `pipelines/recitation/timings.py`. They were measured by its author on the recordings with a program, not taken from Quran.com.

- **All 6,236 verses fit**, word for word, for all three recitations. The source counts the words of Tanzil's simple text, and in 366 verses that text has one or two words more than the Uthmani text (يا أيها is two words there). Those were matched by their letters. `tests/recite.mjs` checks each verse, and so does `build/recitation.mjs` before each publish.
- No one has listened to them all. Al-Minshawi's were laid beside Quran.com's own for four verses, 84 words: the starts differ by 40 ms in the middle case and by 430 ms or less in nine of ten.
- Where he stops and says a phrase again, both sets can lose him. The open times mark 118 of al-Minshawi's repeats. In about 250 verses one word seems to last over five seconds, which is mostly a repeat they missed. There the light goes out after 5.5 seconds and comes back with the next word. The sound is never affected.
- The page loads one file of forty verses at the first tap, 5 KB at most.

## Quran.com's word times

Compared by hand with the text here on 29 December 2026, through Quran.com's older open address: 78 verses of al-Minshawi's murattal (al-Baqara 1 to 25, Ta-Ha 76 to 100, all of al-Jinn) and 65 of al-Husary's, chosen for the hard cases (يا أيها, إل ياسين, بعدما, يبنؤم, وألو, the first verse of a sura). All fit. The whole Quran was not compared. The workflow "Recitation check" does it when "whole" is ticked: it prints how many of the 6,236 fit and names those that don't. When Quran.com divides a verse into other words than our text does (إل ياسين in 37:130 is one word there and two here), the page asks `/api/recite?v=37:130&words=1` for the number of letters in each of its words and lays its times over our words (`page/lib/breaks.js`). Only the light uses this: the text on the page is always ours and never changes. The counts are kept a day. If that call fails, or the letters don't add up, the verse is recited with no word lit.

Its times mark each word once. Where he goes back and says a phrase again, they leave a gap (ten seconds in al-Baqara 17) or stretch one word (ten seconds in Ta-Ha 87).

**The switch stands at `quran.com`,** since the owner made the app and saved the keys on 29 December 2026. A corrected address or time then comes by itself. `open` plays the same recording without a call to our server, so its first tap is quicker. If Quran Foundation ends the site's access, set `on` to `false`: the open source plays their recordings too.

## The reciters

Quran.com's API offers twelve recitations verse by verse: Abdul Basit (mujawwad and murattal), as-Sudais, ash-Shatri, ar-Rifai, al-Husary (murattal and the teacher's), al-Afasy, al-Minshawi (mujawwad and murattal), ash-Shuraym, at-Tablawi. The open times hold all of these and 86 more.

Seconds a word, over the whole Quran, from the open times: al-Husary's teaching recitation 2.07, al-Husary 1.85, Abdul Basit 1.36, al-Afasy 1.32, al-Minshawi 1.27, as-Sudais 0.94. The mujawwad readings are slower, about 2.5, but melodic, so words are harder to tell apart.

- `minshawi`: plain and measured, 1.27. Quran.com also has his mujawwad, twice as slow and melodic.
- `husary`: the slowest of the plain readings, and he seldom says a phrase twice (62 verses).
- `husary-teacher`: made for learners. He stops and says phrases again in 618 verses, with long silences in some.

To add one: `python3 -I pipelines/recitation/timings.py CLONE FILE_ID .data/relations/quran/text texts/recitation/NAME.json.gz`, and a line in `texts/reciters.json` with his id at Quran.com.

## The key, only for the source `quran.com`

The owner does these, since they open an account and accept terms:

1. Open dev-console.quran.foundation/projects/new, sign in or make an account, and create an app of the kind **Backend/server**, for reading content only. Keep the Client Credentials grant on, or the app gets no content. The form asks for a redirect address: leave the one it gives, it is not used. No user permissions are needed. Accept the Developer Terms.
2. In the app, open **Credentials**, choose **Production**, and copy the Client ID and the Client Secret. The secret is shown once; if it is hidden, rotate it. The pre-live pair holds only the first two suras.
3. Save them as the secrets **`QURAN_CLIENT_ID`** and **`QURAN_CLIENT_SECRET`**, in this repository or in the organization with access for this repository. Done on 29 December 2026, in the repository.
4. Each publish tests the keys at its start and says YES, or NO and which mistake it is. While `on` is `true`, a NO stops that publish. To test them alone, run the workflow "Recitation check". In a few seconds it says YES or NO, and why: it asks for five verses, four of them past the second sura, which only the Production pair can read. Tick "whole" to compare all 6,236. It never prints a key, a pass, an address or a time.

## Not checked

Heard and seen on the site: not yet. Al-Baqara 21 was opened in Chrome for all three recitations, and it plays from their servers; the lengths, 15, 21 and 34 seconds, agree with the times. The button and the lights were tested in a simulated page. After switching it on, look at a verse on the board in the light and the dark, at a phone's width, and listen on an iPhone and an Android phone.
