# The site's own voice

A word is asked for. If its sound is kept, it plays. If not, Hamsa makes it once and it is kept for everyone after. When there is no sound, the reader's own device speaks, as before.

**It is off.** `voice.on` in `site.json` is `false`, and there is no key yet.

**The voice is Idrees**, picked on 29 December 2026 by Juthoor's owner, who heard the voices on Hamsa's page for formal Arabic. Adnan was ruled out: he doesn't read the harakat. Don't go back to him, and listen for this first in any other voice.

## Switches, in `site.json` under `voice`

| Setting | |
|---|---|
| `on` | `false` takes every made sound off the site at the next publish, and the device speaks. A browser that already has a sound may play it for one more day |
| `maker`, `model`, `voice`, `version` | who speaks. `hamsa` + `realtime` + `Salem` or `Tamim`, or `hamsa` + `jobs` + a voice's ID or name for the others. A name (`Idrees`) is looked up once in Hamsa's list of voices, only among those of formal Arabic. If it fits none or more than one, nothing is made: put the ID there instead. A new voice makes its own sounds; the old ones stay kept, so going back costs nothing |
| `month_sounds` | how many new sounds may be made in a month. Other forms of a word (فَأَسْقَيْنَاكُمُوهُ) get at most half |
| `ahead_sounds` | how many of the words made ahead of time, in a month. 0 is none |
| `megabytes` | when the store is this full, nothing new is made |
| `say` | a word it says wrong, and what to give it instead: `{"ضَيْثَم": "ضَيْثَمْ"}` |
| `leave` | words left to the device |

The key is the secret `HAMSA_API_KEY` in GitHub. The workflow hands it to Cloudflare at each publish. It needs two scopes at Hamsa, both on TTS: Create, and View to look the voice up. Create on Realtime is needed only for Salem and Tamim.

## What is refused

Anything that is not one word: no verse, no sentence. Any word Juthoor doesn't know with those vowels. A new word asked for from outside the site. More than 12 new words a minute for one reader. A failed word is left alone for ten minutes, then an hour, then a day; the company is left alone after three failures in a row, or when the key or the credit is refused.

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

Realtime is 3 credits a minute, jobs 2. Another company's measurements say each call is rounded up to a whole second: 0.28 s cost 0.05 credits. Hamsa's own pages don't say how a short sound is rounded. So a word costs 0.05 credits, or 0.10 when it is longer than a second. `GET ?state` gives the seconds, to compare with Hamsa's Billing.

| | Credits |
|---|---|
| Free, once | 50: 500 to 1,000 words |
| Creator, $12.75 a month billed yearly | 500 a month: 5,000 to 10,000 words |
| All 113,926 words | 5,700 to 11,400: Pro ($85 a month billed yearly, 5,000 credits) and $10 for each 300 more, or one month of Business (20,000 credits) |

At 75 a minute all the words take about 25 hours.

## Not checked

**Idrees through the API.** Hamsa's documents say that its list of voices holds every voice a key can use, its whole library included, and that `jobs` takes any of them by ID. The page where Idrees was heard says that it uses the same model as the API. But no document names Idrees or gives his ID, and `realtime` has only Salem and Tamim for formal Arabic, so he can only be asked for through `jobs`. With the key, before switching on: see that the list has one Idrees with the language `ar`, and hear a few words of his with harakat (عِلْم, عَلَم, عَلَّم) beside the page.

No real sound was made: the tests use a stand-in. Whether it says each vowel right has to be heard. The first real call may answer in a form its documents don't show; `sound()` in `worker/voice-makers.js` takes a wave, bare samples or MP3 and refuses the rest.
