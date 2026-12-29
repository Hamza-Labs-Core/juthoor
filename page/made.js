// Plays the site's own voice: one sound file for a word or a syllable, kept by the site (worker/voice.js). When there is none, the caller goes on with the device's voice.
// The first word of a kind that the site has no voice for costs one short question; after that it is not asked again.
import { wordText, partText } from './voice-text.js';
const LATE = 4500, no = new Map(), KEEP = { off: Infinity, unknown: Infinity, left: Infinity }; let off = true, au = null, clock = 0, turn = 0;
export const stop = () => { turn++; clearTimeout(clock); if (au) { au.onended = au.onerror = au.onplaying = null; au.pause(); } };
const address = (t, k) => { const text = k === 's' ? partText(t) : wordText(t); return text && `/api/voice?${k}=${encodeURIComponent(k === 's' ? t : text)}`; };
const barred = u => (no.get(u) || 0) > Date.now();
// the site says in its first file whether it has a voice of its own (voice.on in site.json). While it has none nothing is asked, and the device speaks at once
export const allow = on => { off = !on; };
export const can = (list, k = 'w') => !off && !!globalThis.Audio && list.every(t => { const u = address(t, k); return u && !barred(u); });
// why was there no sound? Asked after the device has begun to speak, so nobody waits for the answer
async function learn(u) { try { const r = await fetch(u); if (r.ok) return; const { why } = await r.json(); if (why === 'off') off = true; no.set(u, Date.now() + (KEEP[why] || 5 * 60e3)); } catch { no.set(u, Date.now() + 60e3); } }
// each(i): this one is being said now. over(): all said. fail(i): there is no sound for this one, go on from here another way
export function play(list, k, { each, over, fail, rest = 170 }) {
  stop(); const me = turn; au ??= new Audio();                                            // one player for the whole visit: a phone lets it play again once a tap has started it
  const next = i => {
    if (me !== turn) return; if (i >= list.length) return over?.(); const u = address(list[i], k); let done = false;
    const lost = () => { if (done || me !== turn) return; done = true; stop(); fail?.(i); learn(u); };
    au.onplaying = () => { clearTimeout(clock); if (me === turn) each?.(i); }; au.onerror = lost; au.onended = () => { if (done || me !== turn) return; done = true; i + 1 < list.length ? setTimeout(() => next(i + 1), rest) : next(i + 1); };
    clearTimeout(clock); clock = setTimeout(lost, LATE); au.src = u; au.play()?.catch?.(e => { if (e?.name !== 'AbortError') lost(); });
  };
  next(0);
}
