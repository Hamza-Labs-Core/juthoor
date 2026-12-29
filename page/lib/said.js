// What the books say about a root, each thing once, and today's spoken words. Small files, found by the first root of each. Shapes: build/said.mjs and the two threads' FORMAT.
import { get } from './dictionary.js';
const DIR = 'data/said/', pad = (n, w = 4) => String(n).padStart(w, '0'); let man, spoken;
const less = (a, b) => { const x = [...a], y = [...b]; for (let i = 0; i < x.length && i < y.length; i++) if (x[i] !== y[i]) return x[i].codePointAt() - y[i].codePointAt(); return x.length - y.length; };
const find = (firsts, k, cmp) => { let a = 0, b = firsts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (cmp(firsts[m], k) <= 0) a = m; else b = m - 1; } return a; };
const root = kind => async k => { man ??= await get(DIR + 'manifest.json'); return (await get(`${DIR}${kind}-${pad(find(man[kind], k, (a, b) => a < b ? -1 : a > b ? 1 : 0))}.json`))[k]; };
export const meanings = root('m'), places = root('p'), examples = root('x'), relations = root('r'), dialects = root('d'), more = root('s'), quran = root('q');
export const verse = async (s, v) => (await get(`${DIR}v-${pad(s, 3)}.json`))[v - 1];
// The Quran's spelling in today's letters, to compare it with a word that was typed: ٱلْكِتَٰبُ is الكتاب, ٱلصَّلَوٰةَ is الصلاة
const today = s => s.normalize('NFC').replace(/[\u0640\u06d6-\u06e4\u06e7-\u06ed\u06e5\u06e6]/g, '').replace(/\u064e?[\u0654\u0655]\u064e?ا/g, 'ءا').replace(/[\u0654\u0655]/g, 'ء').replace(/و\u0670/g, 'ا').replace(/ى\u0670/g, 'ى').replace(/\u0670/g, 'ا').replace(/ٱ/g, 'ا').replace(/ا\u0653|\u0653ا/g, 'آ').replace(/\u0653/g, '');
const FULL = [[/رحمن/, 'رحمان'], [/اله(?!ا)/, 'الاه'], [/^(و|ف)?لكن/, '$1لاكن'], [/ذلك/, 'ذالك'], [/هذ/, 'هاذ'], [/سموت/, 'سماوات'], [/اولئك/, 'اولائك']], ltr = s => s.replace(/[\u064b-\u0652\u0670\u0653]/g, '').replace(/آ/g, 'ءا').replace(/[أإؤئ]/g, 'ء').replace(/ءا(?=.)/g, 'ءا').replace(/ى/g, 'ي').replace(/اا/g, 'ا'), full = s => FULL.reduce((w, [a, b]) => w.replace(a, b), s).replace(/ء/g, 'ا').replace(/اا+/g, 'ا');
export const sameLetters = (typed, form) => full(ltr(typed)) === full(ltr(today(form)));
// without what is joined before it: وبالصلاة is الصلاة and صلاة
const open_ = f => today(f).replace(/^[وف]\u064e(?=...)/, '').replace(/^([بلك][\u064e\u0650]?)?(?:ا|ل)?ل\u0652?(?=.)/, (m, a) => /ل\u0652?$/.test(m) ? '' : m).replace(/^(.)\u0651/, '$1');
// Verses that hold the very word a reader opened, with everything joined to it, the vowels too where they can be told: from the text of the Quran and not from a dictionary
export async function exact(k, word, diac, fits, most = 3) {
  const out = []; for (const [, at, forms = []] of await quran(k) || []) { const ok = forms.map(f => sameLetters(word, f) ? (diac && fits(diac, today(f)) ? 2 : 1) : sameLetters(word, open_(f)) ? .5 : 0); if (ok.some(Boolean)) for (const [s, a, w, n] of at) { const on = w.filter((_, i) => ok[n[i]]); if (on.length) out.push({ k: 'q', s, a, w: on, sure: Math.max(...n.map(i => ok[i])), r: [], added: 1 }); } }
  const best = Math.max(0, ...out.map(x => x.sure)), pick = async (l, n) => { for (const x of l.slice(0, 12)) x.t = await verse(x.s, x.a); return l.filter(x => x.t).sort((x, y) => (x.t.length > 330) - (y.t.length > 330) || x.t.length - y.t.length).slice(0, n); };
  const l = best < 1 ? [] : await pick(out.filter(x => x.sure === best), most); if (!l.some(x => x.t.length < 330)) l.push(...await pick(out.filter(x => x.sure === .5), 2)); return l;
}
export const spokenInfo = async () => spoken ??= await get(DIR + 'ammiya.json');
const card = async (d, k) => { const m = await spokenInfo(); return less(k, m[d][0]) < 0 ? undefined : (await get(`${DIR}a${d}-${pad(find(m[d], k, less), 3)}.json`))[k]; };
export const spokenRoot = k => card('r', k).then(l => l || []);
const MAP = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ة: 'ه', ؤ: 'و', ئ: 'ي', ء: '', گ: 'ك', ڭ: 'ك', ݣ: 'ك', ڴ: 'ك', ک: 'ك', ڨ: 'ق', ڤ: 'ف', چ: 'ج', ژ: 'ج', پ: 'ب', ی: 'ي', ە: 'ه', ہ: 'ه' };
export const key = s => [...s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u2066-\u2069\ufeff]/g, '')].map(c => c in MAP ? MAP[c] : c).join('').replace(/[^ا-ي ]/g, '').replace(/(.)\1\1+/g, '$1').replace(/ +/g, ' ').trim();   // the same as in juthoor-ammiya
// A word in any spoken spelling: its cards, and the root they stand under when there is one
export async function spokenWord(w) { const k = key(w), out = []; if (k.length < 2) return out; for (const [at, n] of await card('i', k) || []) { const l = at[0] === '~' ? await card('w', at.slice(1)) : await card('r', at); if (l?.[n]) out.push({ ...l[n], under: at[0] === '~' ? '' : at }); } return out; }

// How each country says a formal word, and the other word it uses for it. From sources and speakers, never by rule.
export const formal = async w => { const k = key(w); return k ? await card('f', k) || [] : []; };
