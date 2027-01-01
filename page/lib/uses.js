// The sentences in which the books use a word that none of them explains (build/uses.mjs), by the letters of the word.
import { letters } from './placed.js'; import { sounds } from './names.js'; import { which } from './which.js'; import { get } from './dictionary.js';
export const USES = 64;
export const useFile = w => { let h = 0; for (const x of letters(w)) h = (h * 31 + x.codePointAt()) >>> 0; return `data/said/u-${String(h % USES).padStart(3, '0')}.json`; };
// { n: in how many places, at: [{ k, r: [book, volume, page, entry, paragraph, from, to], t, w, tells }] }, or null
export async function uses(word) {
  const l = (await get(useFile(word)))[letters(word)] || [], it = l.find(x => x[0] === word) || l.find(x => sounds(x[0]) === sounds(word)) || (l.length < 2 ? l.find(x => which(word, x[0]) > 0) : null); if (!it) return null;
  return { n: it[1], at: it[2].map(([k, b, vol, page, n, j, f, t, s, w, tells, pg]) => ({ k, vol: pg?.[0] ?? vol, page: pg?.[1] ?? page, r: [b, vol, page, n, j, f, t], t: s, w, tells: !!tells })) };
}
