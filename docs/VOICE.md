# The site's own voice

A word is asked for. If its sound is kept, it plays. If not, the company makes it once and it is kept for everyone after. The formal words are read by one voice, and the words of each country by a voice of that country. **Nobody is asked to have a voice on their device** (the owner, 1 January 2027: "whats the point of APIs if we need local"). Only when the site can give no sound does an Arabic voice that the device already has say the word, without a word about it. Where there is none either, the page says «لا صوت لهذه الكلمة الآن».

**The formal words are Silma's** on the owner's $10 plan, and the countries' words Hamsa's on the free credit it gives once. Nothing beyond these was agreed, and the sums below keep to them.

**Before Silma the voice was Idrees**, picked on 29 December 2026 by Juthoor's owner, who heard the voices on Hamsa's page for formal Arabic. Adnan was ruled out: he doesn't read the harakat. Don't go back to him, and listen for this first in any other voice.

## Switches, in `site.json` under `voice`

| Setting | |
|---|---|
| `on` | `false` takes every made sound off the site at the next publish. A browser that already has a sound may play it for one more day |
| `maker`, `model`, `voice`, `version` | who speaks. `hamsa` + `realtime` + `Salem` or `Tamim`, or `hamsa` + `jobs` + a voice's ID or name for the others. A name (`Idrees`) is looked up once in Hamsa's list of voices, only among those of formal Arabic. If it fits none or more than one, nothing is made: put the ID there instead. A new voice makes its own sounds; the old ones stay kept, so going back costs nothing |
| `total_sounds` | how many new sounds may ever be made, all months together, what failed included. The free credit is given once, so this never starts again. Raise it only when there is new credit |
| `month_sounds` | how many new sounds may be made in a month. Other forms of a word (فَأَسْقَيْنَاكُمُوهُ) get at most half |
| `ahead_sounds` | how many of the words made ahead of time, in a month. 0 is none |
| `megabytes` | when the store is this full, nothing new is made |
| `say` | a word it says wrong, and what to give it instead: `{"ضَيْثَم": "ضَيْثَمْ"}`. With `#1` to `#9` after it, the same word again in another take: `{"كَرِيم": "كَرِيم#1"}`. Only that word is made again |
| `leave` | words that this voice does not read |

The key is the secret `HAMSA_API_KEY` in GitHub. The workflow hands it to Cloudflare at each publish. It needs two scopes at Hamsa, both on TTS: Create, and View to look the voice up. Create on Realtime is needed only for Salem and Tamim.

## Silma, the voice

On 30 December 2026 Juthoor's owner asked for Silma in place of Hamsa, picked Abdulaziz by ear, and took the $10 plan that day. The key is the secret `SILMA_API_KEY`. Its terms give the free characters for evaluation only (8.7), so without a paid plan he may not read here. The switch is this block in `site.json`. Set `renews` to the day on which the plan began:

```json
"voice": {"on": true, "maker": "silma", "model": "silma-tts-v2-msa", "voice": "abdulaziz", "version": 1, "at_once": 2, "renews": 30, "month_characters": 95000, "month_sounds": 12000, "total_sounds": 1000000, "ahead_sounds": 0, "megabytes": 900, "say": {}, "leave": [],
  "before": {"maker": "hamsa", "model": "jobs", "voice": "Idrees", "version": 1, "say": {"مِرْبَع": "مِرْبَع."}},
  "lands": { … as it is … }}
```

- **How the sounds change over:** word by word. The first time a word is asked for after the switch, Silma makes it and it is kept. Idrees's sounds are not deleted. Where Silma can't make a word (its limit is reached, it is down, or it said the word wrong three times), the one kept of Idrees plays, and only then is there none. Putting the old block back brings him back at no cost.
- **Its price is by the character**, harakat included as far as its page tells: 5,000 once for free, then $10 a month for 100,000 or $50 a month for 1,000,000 (read 30 December 2026). Plans renew by themselves and are not paid back, and what goes over a plan is charged (terms 8.3).
- **`month_characters`** therefore stops it by itself before the plan is used up. Every asking counts, also one that failed. `renews` is the day of the month on which the plan began, so that its month and ours are the same. `total_characters` is the same for a credit that is given once. Each company is counted apart (`silma/word` in `?state`).
- **`at_once`**: the free plan lets one sound be made at a time, the $10 and $50 plans two. The others wait in line.
- **The store is the nearer limit:** a word is about 40 KB as it comes and as much again at one loudness, so 900 MB hold about 11,000 words, a month of the $10 plan. When it is full, no new word is made, and the words kept go on playing. For more, the sounds have to be kept as MP3 or in R2.
- **All the words once:** the 120,684 words and 10,024 syllables of the first list are 928,000 characters, one month at $50. The 332,571 real words of the newer list would be about 2.4 million. Count about a tenth more for words said wrong and asked for again.
- **What it cuts:** Silma sometimes ends a file before the word is over. In the first trial the م of الضَّيْثَم was swallowed in nine voices of ten, and كُتِب stopped in Abdulaziz's last vowel. The files came so from Silma: only quiet was taken off here. `cut` in `heard.js` finds such a sound, and the word is asked for again like one with a wrong haraka.
- **Countries:** Silma has only a Saudi model, `silma-tts-v2-ksa`, which reads some of the countries' words (below).
- The same seed gives the same sound, so each take has another seed. **What stands after the word** (`ends` in `voice-makers.js`): a comma, then for a word that came back wrong Silma's own pause, `<break time="500ms"/>`, then a comma again. On 26 hard words the comma let one be cut (مُؤْمِن) and the pause two (كُتِب, كَرِيم), never the same ones. The pause isn't read aloud and isn't charged for (`x-billed-characters`), and its quiet is taken off like any other (30 December 2026, trial 6). Comma and pause together give the comma's sound, for one letter more.
- **Its pace on the $10 plan:** two sounds a second and 2,000 a day, as its answers say. `gap` in `voice-makers.js` keeps to the first. What Silma says it charged (`x-billed-characters`) is what is counted against `month_characters`.

## Loudness

Hamsa's sounds come quiet, about -21 to -24 LUFS, and one word more than another. The database keeps each as it came, and beside it a copy at one loudness, -14 LUFS with no peak over -1 dB (`page/lib/loud.js`). The copy is made on the first play, from the kept sound, so Hamsa is not asked again. `/api/voice?w=WORD&level` says how loud a kept word came and how loud it plays. To change the loudness, change `TARGET`: each copy is then made again.

A speaker's own recording is brought to the same loudness in the reader's browser (`page/even.js`), and plays as it is when the browser can't. The recitation of the Quran is played as Quran Foundation sends it, and is never touched.

## Is it said right?

Idrees slips now and then. On 30 December 2026 a reader heard مِرْبَع wrong. The text sent was right, with every mark; the first vowel of the kept sound measured as u (مُرْبَع). The same text asked again came back right. Of 39 words tried as they are written, 3 or 4 had another first vowel or something said after the word. Other ways to write the word (a last sukun, a tanwin, a full stop, a kashida) slip too, so no spelling cures it. 11,587 words that three books or more have share their letters with a commoner word.

So each sound is measured before it is kept (`worker/heard.js`, about 3 ms): the first haraka, by the two lowest tones of the mouth, and the length. One that is clearly wrong is asked for again, three takes in all, each counted in `total_sounds`. If all three are wrong the word is left without a sound, for good. Sounds kept earlier are measured when they are next played. A doubtful sound passes, and the other harakat are not checked: those need an ear. `/api/voice?w=WORD&level` says what was found. A sound brought in with PUT is not judged. A hole in the middle is asked for again too, in every voice (`torn`): بَامْيَة came back from Silma's Saudi voice with a sixth of a second of nothing after its first syllable (2 January 2027). Only a word with no stop or breath letter after its first can be judged so, for a ت or a doubled ض is quiet by nature.

## A country's own words

On since 1 January 2027, when the owner heard two Egyptian words and said they sound Egyptian. The same evening they heard Syria, Palestine, Iraq and Morocco: "most seem like fusha". Four things were behind it, and all four are changed. The fourth: when a country's voice sent an empty sound, the formal voice read the word at once (below).

- **We gave the voices formal spelling.** A card holds one word for all its countries, and the first vowels on it were given to whichever voice read it. قهوة went to Damascus as قَهْوَة, though its source says ʔahwe. 4,069 of Palestine's words, 175 of Syria's and 214 of Egypt's were given with a ق, ث or ذ. Hamsa's own guide says to spell a word as it should be said, with harakat. Now the sound that the source gives for that country is written out: أَهْوِة (`textOf` in `page/lib/lands.js`). Where it gives none, the word goes without harakat, as people write it.
- **Another voice read for countries that have none.** Morocco's two samples were Silma's formal and Saudi voices, and Palestine's one sample (گرسون) the Saudi. Now nobody reads for Morocco, Tunisia, Algeria, Libya, Sudan, Yemen, Chad and Mauritania but their own recorded speakers, and a word without a recording has no play button. The page says so.
- **گ was written ق for Iraq,** so گاع went out as قَاع, and in the Levant such a word went to the Saudi voice. Now the country's own voice is given گ. For Iraq it changed little: its voice says قَاع with a g as well, by what was measured.

The dialect itself does reach Hamsa: on its jobs route there is no setting for it, the voice decides, and each is looked up in that country's list.

**What trial 4 measured** (1 January 2027, 25 sounds of 31 asked, 0.43 credits; lengths, voicing and formants, by no ear):
- گ, as the letter, gave a g in all five sounds that had it: گاع twice and گَلُب by Iraq's voice, گَهْوَة by the Emirates', گَرْسون by Palestine's. So these words need no Saudi voice. Syria, Lebanon and Jordan were not tried.
- قَلْب, in its formal spelling, was given a g by Iraq's voice too: a country's voice does part of the work by itself. قَهْوَة at the Emirates was not, and گَهْوَة was.
- أَهْوِة in Damascus starts with a voice at once, with no ق before it, and ends on an e.
- Everyday spelling without harakat was no better, and قهوة was cut at its end in the Emirates.
- Five came back as a sound with nothing in it: two of three from Hamsa's Saudi voice, two of three from Lebanon's, one from Syria's other voice. The site used to give such a word to the formal voice at once. Now the country's own voice is asked again, twice at most.
- Hamsa's looser way (`casual`) is shut to this key (HTTP 403, it lacks `realtime:create`).

Under عامية and النطق a word is read by the first of these that can:

1. **a speaker's own recording**, where there is one, with the speaker's name beside it (2,392 words, most of Palestine and Morocco);
2. **the country's own voice** at Hamsa: Egypt, Palestine, Jordan, Syria, Lebanon, Iraq, the Emirates, Bahrain, Qatar, Kuwait, Oman;
3. **Silma's Saudi voice** (`spare`): first for Saudi Arabia, and after Hamsa for the Emirates, Bahrain, Qatar, Kuwait and Oman.

**Who reads what, and why.** Silma has formal Arabic and the Saudi of Najd, and no other dialect (its model page, read 1 January 2027), so Egypt and the rest stay with Hamsa. Saudi words go to Silma, whose plan renews each month, so that Hamsa's one-time credit is left for the countries that have nobody else. Most of our Saudi words are of the Hijaz and the voice is of Najd.

| Setting, under `voice.lands` | |
|---|---|
| `on` | `false`, or `voice.on` false, takes all these sounds off at the next publish |
| `voices` | the country and the name of its voice, or its ID. Take a line out and that country is silent, or Silma's Saudi voice reads it if it is in `spare.for`. Hamsa names two for each: egy Mariam, Samir; pls Amjad, Layan; jor Lana, Jasem; syr Dalal, Mais; leb Carla, Majd; irq Lyali, Fatma; ksa Hiba, Fahd; uae Salma, Dima; bah Mazen, Ruba; qat Deema, Faisal; kuw Mai, Hatem; oma Aisha, Jaber. A name is looked up among the voices of that country alone |
| `total_sounds` | how many of the countries' sounds Hamsa may ever make |
| `credit_sounds` | how many sounds of any kind Hamsa may ever have been asked for, Idrees's included. This is what keeps to the free credit: 1,500 at 0.027 credits are 41 of the 50, and the trials, which the site does not count, took about 3 |
| `model` | `jobs`, 2 credits a minute, with the same two scopes that the key needs for Idrees. `realtime` is 3 and needs Create on Realtime |
| `say`, `leave` | as above, for one country and its own voice: `{"egy": {"أَوِي": "أَوِيّ"}}`, `{"egy": ["أَوِي"]}`. What is left out is silent, or Saudi in the Gulf |
| `spare` | `on`; the Saudi voice (`maker`, `model`, `voice`); `for`, the countries it reads; and `month_characters`, how much of the month's characters all the spare reading may take, so that the formal words keep the rest. 30,000 are about 3,000 words |

- **Several countries on one word:** the first one named that has a voice of its own, else none. Where the source names only a region, a voice of that region reads it (`REGION` in `page/voice-text.js`), and the page still shows the region.
- **Kept apart:** the country is part of the name a sound is kept under, so شال in Egypt and in Palestine are two sounds.
- **The page's own estimate** of how a country without a source says a word has no sound: it is worked out by rule and nobody's speech.
- **What may be asked for:** only the words and short phrases of the spoken data, about 46,000 with their countries (`build/voice_lands.mjs`). Words marked rude have no play button, and the phrases that stand in the Quran are never read. `/api/voice?c=egy&w=WORD`. The keeper's calls take `c` too, and `&spare` for the sound of the other voice.
- **If a country is refused** (403, or its voice not found), that country alone rests for a day. If a company's key or credit is refused, that company alone rests, and the other goes on.
- **How often one word is asked for:** three takes in all when what comes back is wrong, cut or torn, and the word is then left without a sound. One that comes back empty is asked for three times, again after ten minutes and after an hour, and then once a month. So a word that its voice can't read never uses up the credit.
- **Spelling:** a country's own voice is given the word as its people say it (above), not always what the page shows. The g of Cairo (گ) is given as ج to Egypt's own voice and as گ to every other. A letter that the source writes twice is given with a shadda, as people write it: بَگَّال, not بَگْگَال.

**May the free key use them?** Yes. Tried on 29 December 2026 with nine words of Egypt, Palestine and the Emirates (`build/voice_trial_lands.mjs`): all twelve voices were found and eight words were made, for 0.017 credits each. For جَمَل in Egypt's voice Hamsa answered with an empty sound and charged next to nothing. Hamsa's pricing page still gives "Dialectal voices" to Pro and Business only, so this may change. No test can tell whether a voice really speaks the dialect: that has to be heard. The words of these tests don't pass through the site's count, and neither do the 93 of Idrees's trials (`build/voice_trial.mjs`): `credit_sounds` leaves room for them.

**What all of them cost once,** worked out from what Idrees's ten words cost for each letter: about 1,160 credits. The eight words of the test were cheaper, and give about 900. By country: Palestine and the southern Levant 670, Emirates 200, Egypt 135, Syria 65, Saudi Arabia 45, Iraq 30, Lebanon and Oman 4 each. One month of Pro has 5,000. Its price is $85 a month billed yearly; the page says that yearly saves 15%, so one month alone should be about $100. A real voice may be slower or quicker. They take about 1 GB, more than `megabytes` allows with the formal words.

## What is refused

Anything that is not one word: no verse, no sentence. (A country's short phrases are let through only from the fixed list above.) Any word Juthoor doesn't know with those vowels. A new word asked for from outside the site. More than 12 new words a minute for one reader. A failed word is left alone for ten minutes, then an hour, then a day; the company is left alone after three failures in a row, or when the key or the credit is refused.

## Where the sounds are

In the site's own database, a Durable Object named `Voices`. D1 holds 500 MB on the free plan, too little for all the words. R2 is the usual place for files and is cheaper when there are many, but it has to be switched on with a payment method. A short word is about 25 KB, so the 900 MB hold about 35,000 words. All 113,926 would be about 3 GB: that needs Cloudflare's paid plan, or R2 in place of `keep` and `sound` in `worker/voice.js`.

## With the site's own key

```
GET    /api/voice?state          what is kept, made and spent
DELETE /api/voice?w=WORD         drops one bad sound; it is made again when asked for
DELETE /api/voice?all=yes        drops every sound, also while the voice is off
PUT    /api/voice?w=WORD         brings in a sound made elsewhere
node build/voice_ahead.mjs .data/voice-words.txt --sounds 1000      makes the most useful ones ahead
```

## What Hamsa costs (read 29 December 2026)

**Measured on 29 December 2026** with `build/voice_trial.mjs`, ten words of Idrees: 0.018 to 0.041 credits each, 0.026 on average, which is 2 credits a minute of sound with no rounding, as Hamsa's answers state it. Its Billing page was not seen. If every sound were rounded up to a second they would be 0.04 on average. The free credit is 50, so `total_sounds` 1000 uses 26 to 40 of it.

Realtime is 3 credits a minute, jobs 2. Another company's measurements say each call is rounded up to a whole second: 0.28 s cost 0.05 credits. Hamsa's own pages don't say how a short sound is rounded. So a word costs 0.05 credits, or 0.10 when it is longer than a second. `GET ?state` gives the seconds, to compare with Hamsa's Billing.

| | Credits |
|---|---|
| Free, once | 50: 500 to 1,000 words |
| Creator, $12.75 a month billed yearly | 500 a month: 5,000 to 10,000 words |
| All 113,926 words | 5,700 to 11,400: Pro ($85 a month billed yearly, 5,000 credits) and $10 for each 300 more, or one month of Business (20,000 credits) |

At 75 a minute all the words take about 25 hours.

## Not checked

**Idrees through the API.** Hamsa's documents say that its list of voices holds every voice a key can use, its whole library included, and that `jobs` takes any of them by ID. The page where Idrees was heard says that it uses the same model as the API. But no document names Idrees or gives his ID, and `realtime` has only Salem and Tamim for formal Arabic, so he can only be asked for through `jobs`. With the key the list was read: it has one Idrees with the language `ar`, and ten words of his were made without an error. Hear a few with harakat (عِلْم, عَلَم, عَلَّم) beside the page.

The tests use a stand-in. Whether it says each vowel right has to be heard. The first real call may answer in a form its documents don't show; `sound()` in `worker/voice-makers.js` takes a wave, bare samples or MP3 and refuses the rest.
