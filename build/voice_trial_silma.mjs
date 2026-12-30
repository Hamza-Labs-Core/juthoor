// Silma's Abdulaziz, the voice that was picked, on thirty words that end or begin in hard ways, asked for just as the site asks (worker/voice.js): up to three takes, each measured (worker/heard.js), and the last one is what the site would keep or refuse.
// It puts nothing on the site. Each sound is in the log in lines of base64; build/voice_trial_listen.mjs makes a file of them. It stops at 700 characters, inside the free ones. Run by .github/workflows/voice-trial-silma.yml. It never prints the key.
// The trials before it: ten voices on eight words (commit 53b5320); a full stop helps nothing (0a3b408); a rest after the word only adds silence, and a slower voice cuts as well (6c719d6); a comma helps, a sukun, another seed and another creativity don't (d3402b9). Change this line to run it again: trial 5
import { wordText } from '../page/voice-text.js'; import { MAKERS, sound } from '../worker/voice-makers.js'; import { measure, wrong, cut } from '../worker/heard.js';
const V = { model: 'silma-tts-v2-msa', voice: 'abdulaziz' }, MOST = 700;
const WORDS = ['كُتِبَ', 'كَرِيم', 'الدِّين', 'قَلَم', 'الضَّيْثَم', 'حَدِيث', 'كَهْف', 'خَرِيف', 'وَجْه', 'مِيَاه', 'حُبّ', 'عَدُوّ', 'رَدّ', 'الصَّبْر', 'الثَّلْج', 'مُؤْمِن', 'سَلَام', 'رَسُول', 'عِلْم', 'عَلَم', 'عَلَّمَ', 'مِرْبَع', 'لَيْث', 'سَيْف', 'مَدْرَسَة', 'شَجَرَة', 'السَّمَاء', 'قُرْآن', 'يَسْتَغْفِرُون', 'فَأَسْقَيْنَاكُمُوهُ'].map(w => wordText(w));
const key = process.env.SILMA_API_KEY, at = process.env.VOICE_AT || MAKERS.silma.at, wait = ms => new Promise(f => setTimeout(f, ms)); if (!key) { console.log('::error::SILMA_API_KEY does not reach this repository.'); process.exit(1); }
let letters = 0, made = 0, asked = 0, again = 0, stop = ''; const bad = [];
async function one(word, n) {
  for (let take = 0; take < 3 && !stop; take++) {
    const text = word + MAKERS.silma.ends[take]; if (letters + [...text].length > MOST) { stop = 'the limit of this test'; return; } const id = `abdulaziz-msa-${n}`; let status = 0, no = '', x = null; asked++;
    for (let go = 0; go < 3; go++) { try { const r = await MAKERS.silma.make(V, text, key, (p, init) => fetch(at + p, { ...init, signal: AbortSignal.timeout(30e3) }), take); status = r.status; if (!r.ok) { no = (await r.text()).replaceAll(key, '…').slice(0, 300); if (status === 429 || status >= 500) { await wait(4000 * (go + 1)); continue; } } else { const b = new Uint8Array(await r.arrayBuffer()); x = sound(b, r.headers.get('content-type') || ''); if (!x) no = `an answer of ${b.length} bytes that holds no word`; } } catch (e) { no = e.name; } break; }
    if (!x) { console.log('failed', id, text, `HTTP ${status} ${no}`); if ([401, 402, 403].includes(status)) stop = `HTTP ${status} ${no}`; return; }
    made++; letters += [...text].length; const w = wrong(x.audio, word) || cut(x.audio, word); console.log('made  ', id, text, `take ${take + 1}, ${x.seconds.toFixed(2)} s;`, JSON.stringify(measure(x.audio)), w && 'MEASURED WRONG: ' + w); await wait(250);
    if (w && take < 2) { again++; continue; } if (w) bad.push(`${word} ${w}`); const s = Buffer.from(x.audio).toString('base64'), parts = Math.ceil(s.length / 16000); for (let i = 0; i < parts; i++) console.log(`SOUND ${id} ${i + 1}/${parts} ${s.slice(i * 16000, (i + 1) * 16000)}`); return;
  }
}
for (let n = 0; n < WORDS.length; n++) await one(WORDS[n], n + 1);
console.log(`ANSWER: ${made} of ${asked} made, ${letters} characters given. ${stop ? 'Stopped: ' + stop + '. ' : ''}${again} asked for again. Still wrong after three takes: ${bad.join(', ') || 'none'}`); process.exit(made ? 0 : 1);
