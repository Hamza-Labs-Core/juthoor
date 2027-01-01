// Plays the site's own voice: one sound file for a word or a syllable, kept by the site (worker/voice.js). When there is none, the caller goes on another way.
// The first word of a kind that the site has no voice for costs one short question; after that it is not asked again.
import { wordText, partText, landText, landsOf, PLACES } from './voice-text.js'; import { evened, HUSH } from './even.js';
const LOUD = 3;                                    // the address changed when the sounds were made louder and then checked, so that a browser does not play an older one it kept
const LATE = 4500, LATER = 10e3, no = new Map(), KEEP = { off: Infinity, unknown: Infinity, left: Infinity }; let off = true, lands = new Set(), au = null, clock = 0, turn = 0;
export const stop = () => { turn++; clearTimeout(clock); if (au) { au.onended = au.onerror = au.onplaying = null; au.pause(); } };
// c: a country, for a word of its own in its own voice. of: the formal word that it was worked out from, where no source has it
const address = (t, k, c, of) => { if (c) { const text = landText(c, t); return text && `/api/voice?c=${c}&w=${encodeURIComponent(text)}${of ? '&of=' + encodeURIComponent(of) : ''}&v=${LOUD}`; } const text = k === 's' ? partText(t) : wordText(t); return text && `/api/voice?${k}=${encodeURIComponent(k === 's' ? t : text)}&v=${LOUD}`; };
const barred = u => (no.get(u) || 0) > Date.now();
// the site says in its first file whether it has a voice of its own (voice.on in site.json). While it has none nothing is asked
// l: the countries whose words it reads, or 'all'
export const allow = (on, l) => { off = !on; lands = new Set(!on || !l ? [] : l === 'all' ? Object.keys(PLACES) : l); };
export const landed = () => lands.size > 0, landFor = at => landsOf(at).find(c => lands.has(c)) || '';
export const can = (list, k = 'w', c = '', of = '') => !off && (!c || lands.has(c)) && !!globalThis.Audio && list.every(t => { const u = address(t, k, c, of); return u && !barred(u); });
// why was there no sound? Asked afterwards, so nobody waits for the answer
async function learn(u) { try { const r = await fetch(u); if (r.ok) return; const { why } = await r.json(); if (why === 'off') off = true; no.set(u, Date.now() + (KEEP[why] || 5 * 60e3)); } catch { no.set(u, Date.now() + 60e3); } }
// each(i): this one is being said now. over(): all said. fail(i): there is no sound for this one, go on from here another way
// from: a speaker's own recording, which is heard first. only: when it fails there is no voice of ours for the word. patient: nothing else can say it, so a new word is given the time to be made
export function play(list, k, { each, over, fail, rest = 170, land = '', from = '', only = false, of = '', patient = false }) {
  stop(); const me = turn; au ??= new Audio();                                            // one player for the whole visit: a phone lets it play again once a tap has started it
  const next = async (i, u = address(list[i], k, land, of)) => {
    if (me !== turn) return; if (i >= list.length) return over?.(); let done = false;
    const lost = () => { if (done || me !== turn) return; done = true; if (u === from && !only && can(list, k, land, of)) return next(i); stop(); fail?.(i); if (u !== from) learn(u); };
    const heard = () => { au.onplaying = () => { clearTimeout(clock); if (me === turn) each?.(i); }; au.onerror = lost; au.onended = () => { if (done || me !== turn) return; done = true; i + 1 < list.length ? setTimeout(() => next(i + 1), rest) : next(i + 1); }; }; heard();
    clearTimeout(clock); clock = setTimeout(lost, patient ? LATER : LATE); let at = u; if (u === from && evened.can) { au.onplaying = au.onended = null; au.src = HUSH; au.play()?.catch?.(() => {}); at = await evened(u); if (me !== turn || done) return; heard(); } au.src = at; au.play()?.catch?.(e => { if (e?.name !== 'AbortError') lost(); });
  };
  from ? next(0, from) : next(0);
}
