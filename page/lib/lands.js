// The spoken words of each country: whose voice reads one, what that voice is given, and a speaker's own recording of it. The page and build/voice_lands.mjs use this one file, so the site is only asked for what it knows.
import { landsOf, LANDS } from '../voice-text.js'; import { heard } from './word.js'; import { key } from './said.js'; import { get } from './dictionary.js';
// What is in brackets changes from town to town (maknuune: قلب is (q)alb). A voice must say one of them, and it is the one of the cities: قَلْب as أَلْب, أَثَر as أَسَر
const CITY = { q: 'ʔ', θ: 's', ð: 'z', 'ðˤ': 'zˤ' }, city = (land, ipa) => /^(pls|jor|syr|leb)$/.test(land) ? ipa.replace(/\((q|θ|ðˤ|ð)\)/g, (_, x) => CITY[x]) : ipa;
// Letters that the spelling keeps and the country says otherwise, for a word whose whole sound can't be written from the source: each is changed only where the source's sound leaves no doubt which one it is
const SAYS = { ق: [['q', ''], ['ɡ', 'گ', /گ/g], ['ʔ', 'ء', /[ءأإؤئآ]/g]], ث: [['θ', ''], ['s', 'س', /س/g], ['t', 'ت', /ت/g]], ذ: [['ð', ''], ['z', 'ز', /ز/g], ['d', 'د', /د/g]] };
function swapped(w, ipa) { for (const [l, to] of Object.entries(SAYS)) { const n = w.split(l).length - 1; if (!n) continue; for (const [s, x, own] of to) { const k = ipa.match(new RegExp(s + '(?!ˤ)ː?', 'g'))?.length || 0; const rest = k - (own ? (w.match(own) || []).length : 0), bare = s === 'ʔ' ? (w.match(/(^| )[اٱ]/g) || []).length : 0; if (k && (rest === n || rest - bare === n)) { if (x) w = w.replaceAll(l, x); break; } } } return w.replace(/(^| )ء(?=\u0650)/g, '$1إ').replace(/(^| )ء/g, '$1أ'); }
// A country's word as its people say it, for a voice. The books' spelling keeps ق and ث where Damascus says ʔ and t, and a voice that is given them with harakat reads them as formal Arabic. So the sound that the source gives for that country is written out: قَهْوَة in Damascus as أَهْوِة. In a phrase, and after ال, the words run into each other, and only the letters are changed
// v: the source's vowels, if they are that country's own. ipa: how it sounds there
export async function textOf(land, w, v, ipa) {
  if (!Object.hasOwn(LANDS, land)) return v || (ipa && !w.includes(' ') && (await heard(ipa, w))?.t) || w;        // a country with no voice of its own: the word as it stands on the page
  if (!ipa) return v || w; const s = city(land, ipa), one = s.trim(), sure = !/[\s‿]/.test(one) && !/\s/.test(w.trim()) && !/^[اٱ]ل/.test(w) && !/[əɪʊɐ\u0300-\u036f]/.test(one.normalize('NFD').replace(/\u0361/g, ''));
  const t = sure && (await heard(one, w))?.t; return t ? /ة[\u064b-\u0652]*$/.test(w) ? t.replace(/ه$/, 'ة') : t : swapped(v || w, s);
}
// which(places) -> the country whose voice reads it, or ''. A card often holds several countries' ways of a word, and then its vowels are not known to be this one's: it is given as people write it, and the country's voice reads it in its own way
export async function ofCard(c, which) {
  const land = which(c.at); if (!land) return {}; const at = c.at.find(p => landsOf([p]).includes(land)) || c.at[0], s = (c.say || []).find(x => landsOf(x[1]).includes(land)), one = c.at.every(p => landsOf([p])[0] === land);
  return { land, at, text: await textOf(land, c.w, one || !Object.hasOwn(LANDS, land) ? c.v?.[0] : '', s?.[0]) };
}
export const idOf = c => `${c.w}|${c.v?.[0] || ''}`, shelfOf = k => [...k].reduce((a, x) => a + x.codePointAt(), 0) % 16;
export async function recordingOf(c) { const k = key(c.w), id = idOf(c); return ((await get(`data/voice/r-${shelfOf(k)}.json`))[k] || []).find(r => r[5] === id); }
