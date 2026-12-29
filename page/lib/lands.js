// The spoken words of each country: whose voice reads one, what that voice is given, and a speaker's own recording of it. The page and build/voice_lands.mjs use this one file, so the site is only asked for what it knows.
import { landsOf } from '../voice-text.js'; import { heard } from './word.js'; import { key } from './said.js'; import { get } from './dictionary.js';
// which(places) -> the country whose voice reads it, or ''. With vowels as the source gives them; else from its sound as said in that country; else as it is written
export async function ofCard(c, which) {
  const land = which(c.at); if (!land) return {}; if (c.v?.[0]) return { land, text: c.v[0] };
  const s = (c.say || []).find(x => landsOf(x[1]).includes(land)); return { land, text: s && !c.w.includes(' ') && (await heard(s[0], c.w))?.t || c.w };
}
export const idOf = c => `${c.w}|${c.v?.[0] || ''}`, shelfOf = k => [...k].reduce((a, x) => a + x.codePointAt(), 0) % 16;
export async function recordingOf(c) { const k = key(c.w), id = idOf(c); return ((await get(`data/voice/r-${shelfOf(k)}.json`))[k] || []).find(r => r[5] === id); }
