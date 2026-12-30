// To hear whether Silma's Abdulaziz, the voice that was picked, cuts words that end or begin in hard ways, before he reads on the site. Each word is asked for as it is and with a full stop after it, and each sound is measured as the site does (worker/heard.js).
// It puts nothing on the site. Each sound is in the log in lines of base64; build/voice_trial_listen.mjs makes a file of them. It stops at 320 characters, inside the free ones. Run by .github/workflows/voice-trial-silma.yml. It never prints the key.
// The first trial, ten voices on eight words, was of 30 December 2026 (commit 53b5320). Change this line to run it again: trial 2
import { wordText } from '../page/voice-text.js'; import { MAKERS, sound } from '../worker/voice-makers.js'; import { measure, wrong, cut } from '../worker/heard.js';
const V = { model: 'silma-tts-v2-msa', voice: 'abdulaziz' }, MOST = 320;
// it was cut once on the first; then words that end in م ث ف ه and in a doubled letter, and words that begin with one
const WORDS = ['كُتِبَ', 'قَلَم', 'كَرِيم', 'حَدِيث', 'كَهْف', 'خَرِيف', 'وَجْه', 'مِيَاه', 'حُبّ', 'عَدُوّ', 'رَدّ', 'الصَّبْر', 'الثَّلْج', 'الدِّين'].map(w => wordText(w));
const key = process.env.SILMA_API_KEY, at = process.env.VOICE_AT || MAKERS.silma.at, wait = ms => new Promise(f => setTimeout(f, ms)); if (!key) { console.log('::error::SILMA_API_KEY does not reach this repository.'); process.exit(1); }
let letters = 0, made = 0, asked = 0, stop = ''; const bad = [];
async function one(text, n, take) {
  if (stop) return; if (letters + [...text].length > MOST) { stop = 'the limit of this test'; return; } const id = `abdulaziz-msa-${n}`; let status = 0, no = '', x = null, raw = 0; asked++;
  for (let go = 0; go < 3; go++) { try { const r = await MAKERS.silma.make(V, text, key, (p, init) => fetch(at + p, { ...init, signal: AbortSignal.timeout(30e3) }), take); status = r.status; if (!r.ok) { no = (await r.text()).replaceAll(key, '…').slice(0, 300); if (status === 429 || status >= 500) { await wait(4000 * (go + 1)); continue; } } else { const b = new Uint8Array(await r.arrayBuffer()); raw = b.length; x = sound(b, r.headers.get('content-type') || ''); if (!x) no = `an answer of ${b.length} bytes that holds no word`; } } catch (e) { no = e.name; } break; }
  if (x) { made++; letters += [...text].length; const w = wrong(x.audio, text), c = cut(x.audio, text); if (w || c) bad.push(`${text} ${[w, c].filter(Boolean).join(' and ')}`); const s = Buffer.from(x.audio).toString('base64'), parts = Math.ceil(s.length / 16000); for (let i = 0; i < parts; i++) console.log(`SOUND ${id} ${i + 1}/${parts} ${s.slice(i * 16000, (i + 1) * 16000)}`); console.log('made  ', id, text, `${x.seconds.toFixed(2)} s, ${raw - x.audio.length} bytes of quiet taken off;`, JSON.stringify(measure(x.audio)), w || c ? 'MEASURED WRONG: ' + [w, c].filter(Boolean).join(' and ') : ''); }
  else { console.log('failed', id, text, `HTTP ${status} ${no}`); if ([401, 402, 403].includes(status)) stop = `HTTP ${status} ${no}`; } await wait(250);
}
for (let n = 0; n < WORDS.length; n++) { await one(WORDS[n], n + 1, 0); await one(WORDS[n] + '.', n + 21, 1); }
console.log(`ANSWER: ${made} of ${asked} made, ${letters} characters given. ${stop ? 'Stopped: ' + stop + '. ' : ''}Measured wrong: ${bad.join(', ') || 'none'}`); process.exit(made ? 0 : 1);
