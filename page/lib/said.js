// What the books say about a root, each thing once, and today's spoken words. Small files, found by the first root of each. Shapes: build/said.mjs and the two threads' FORMAT.
import { get } from './dictionary.js';
const DIR = 'data/said/', pad = (n, w = 4) => String(n).padStart(w, '0'); let man, spoken;
const less = (a, b) => { const x = [...a], y = [...b]; for (let i = 0; i < x.length && i < y.length; i++) if (x[i] !== y[i]) return x[i].codePointAt() - y[i].codePointAt(); return x.length - y.length; };
const find = (firsts, k, cmp) => { let a = 0, b = firsts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (cmp(firsts[m], k) <= 0) a = m; else b = m - 1; } return a; };
const root = kind => async k => { man ??= await get(DIR + 'manifest.json'); return (await get(`${DIR}${kind}-${pad(find(man[kind], k, (a, b) => a < b ? -1 : a > b ? 1 : 0))}.json`))[k]; };
export const meanings = root('m'), places = root('p'), examples = root('x'), relations = root('r'), dialects = root('d'), more = root('s'), quran = root('q');
export const verse = async (s, v) => (await get(`${DIR}v-${pad(s, 3)}.json`))[v - 1];
export const spokenInfo = async () => spoken ??= await get(DIR + 'ammiya.json');
const card = async (d, k) => { const m = await spokenInfo(); return less(k, m[d][0]) < 0 ? undefined : (await get(`${DIR}a${d}-${pad(find(m[d], k, less), 3)}.json`))[k]; };
export const spokenRoot = k => card('r', k).then(l => l || []);
const MAP = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ة: 'ه', ؤ: 'و', ئ: 'ي', ء: '', گ: 'ك', ڭ: 'ك', ݣ: 'ك', ڴ: 'ك', ک: 'ك', ڨ: 'ق', ڤ: 'ف', چ: 'ج', ژ: 'ج', پ: 'ب', ی: 'ي', ە: 'ه', ہ: 'ه' };
const key = s => [...s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u2066-\u2069\ufeff]/g, '')].map(c => c in MAP ? MAP[c] : c).join('').replace(/[^ا-ي ]/g, '').replace(/(.)\1\1+/g, '$1').replace(/ +/g, ' ').trim();   // the same as in juthoor-ammiya
// A word in any spoken spelling: its cards, and the root they stand under when there is one
export async function spokenWord(w) { const k = key(w), out = []; if (k.length < 2) return out; for (const [at, n] of await card('i', k) || []) { const l = at[0] === '~' ? await card('w', at.slice(1)) : await card('r', at); if (l?.[n]) out.push({ ...l[n], under: at[0] === '~' ? '' : at }); } return out; }

// How each country says a formal word, and the other word it uses for it. From sources and speakers, never by rule.
export const formal = async w => { const k = key(w); return k ? await card('f', k) || [] : []; };
