// What the books say about a root, each thing once, and today's spoken words. Small files, found by the first root of each. Shapes: build/said.mjs and the two threads' FORMAT.
import { get } from './dictionary.js';
import { letters } from './placed.js';
import { modern } from './exact.js';
const DIR = 'data/said/', pad = (n, w = 4) => String(n).padStart(w, '0'); let man, spoken;
const less = (a, b) => { const x = [...a], y = [...b]; for (let i = 0; i < x.length && i < y.length; i++) if (x[i] !== y[i]) return x[i].codePointAt() - y[i].codePointAt(); return x.length - y.length; };
const find = (firsts, k, cmp) => { let a = 0, b = firsts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (cmp(firsts[m], k) <= 0) a = m; else b = m - 1; } return a; };
const one = kind => async k => { man ??= await get(DIR + 'manifest.json'); return (await get(`${DIR}${kind}-${pad(find(man[kind], k, (a, b) => a < b ? -1 : a > b ? 1 : 0))}.json`))[k]; };
const M = one('m'), Xs = one('x');
// A word may stand on two roots, and the books may explain it in the entries of yet another: then what is said of them is read as one list. what: { word, keys: its roots, from: the other roots, of which only the word's own passages count }.
// The numbers of the second list go on from those of the first, and a place in a book that is not under the first root carries its root at the end
const plans = new WeakMap(), sum = h => (h.q || 0) + (h.p || 0) + (h.h || 0), own = (h, w) => h && letters(h.replace(/^[وف]?\u064e?ال/, '').replace(/^(.)([\u064b-\u0650]?)\u0651/, '$1$2').split(' ')[0]) === w;
const plan = async what => { if (!plans.has(what)) plans.set(what, (async () => {
  let at = 0, ex = 0; const out = [], w = letters(what.word || ''); for (const [i, k] of [...what.keys, ...what.from].entries()) {
    const d = await M(k) || { has: {}, n: 0, m: [] }, part = { k, at, ex, has: d.has, m: d.m, tw: d.tw || [], n: d.n }; if (i >= what.keys.length) { const keep = d.m.map(r => r && own(r[0], w)); part.m = d.m.map((r, i) => r && (keep[i] || keep[r[5]]) ? r : 0); if (!part.m.some(Boolean)) continue; part.xs = [...new Set(part.m.flatMap(r => r && r[4] || []))].sort((a, b) => a - b); part.tw = []; part.n = part.m.filter(r => r && !(r[5] >= 0)).length; part.has = {}; if (part.xs.length) { const l = await Xs(k); for (const i of part.xs) part.has[l[i].k] = (part.has[l[i].k] || 0) + 1; } }
    out.push(part); at += d.m.length; ex += part.xs ? part.xs.length : sum(d.has); } return out; })()); return plans.get(what); };
const keyed = (k, r) => r && r.map(p => { const q = p.slice(0, 8); while (q.length < 8) q.push(''); return [...q, k]; }), ox = (p, i) => p.ex + (p.xs ? p.xs.indexOf(i) : i);
const several = { m: async P => { const has = {}, m = []; for (const p of P) { for (const [k, v] of Object.entries(p.has)) has[k] = Array.isArray(v) ? v.map((x, i) => x + (has[k]?.[i] || 0)) : (has[k] || 0) + v; p.m.forEach((r, i) => { m[p.at + i] = r ? r.map((x, n) => n === 4 && x ? x.map(i => ox(p, i)) : n === 5 && x >= 0 ? x + p.at : x) : 0; }); } return { has, n: P.reduce((s, p) => s + p.n, 0), m, tw: P.flatMap(p => p.tw.map(([i, a, b, j, ...c]) => [i + p.at, a, b, j + p.at, ...c])) }; },
  p: async P => { const out = []; for (const p of P) (await one('p')(p.k) || []).forEach((x, i) => { out[p.at + i] = x && p !== P[0] ? [keyed(p.k, x[0]), x[1], x[2]] : x; }); return out; },
  x: async P => { const out = []; for (const p of P) { const l = await Xs(p.k) || []; for (const x of p.xs ? p.xs.map(i => l[i]) : l) out.push(p === P[0] ? x : { ...x, r: keyed(p.k, x.r), ...(x.e && { e: x.e.map(e => ({ ...e, r: keyed(p.k, e.r) })) }), ...(x.g && { g: x.g.filter(i => p.m[i]).map(i => i + p.at) }) }); } return out; },
  q: async P => (await Promise.all(P.filter(p => !p.xs).map(p => one('q')(p.k)))).flatMap(l => l || []) };
const sorts = kind => async P => { const out = {}; for (const p of P) if (!p.xs) for (const [k, l] of Object.entries(await one(kind)(p.k) || {})) if (Array.isArray(l)) (out[k] ??= []).push(...(p === P[0] ? l : l.map(x => ({ ...x, r: keyed(p.k, x.r) })))); return out; }; for (const k of 'rds') several[k] = sorts(k);
const root = kind => async what => typeof what === 'string' ? one(kind)(what) : what.keys.length + what.from.length < 2 ? one(kind)(what.keys[0]) : several[kind](await plan(what));
export const meanings = root('m'), places = root('p'), examples = root('x'), relations = root('r'), dialects = root('d'), more = root('s'), quran = root('q');
export const verse = async (s, v) => (await get(`${DIR}v-${pad(s, 3)}.json`))[v - 1];
// The Quran's spelling in today's letters, to compare it with a word that was typed: ٱلْكِتَٰبُ is الكتاب, ٱلصَّلَوٰةَ is الصلاة
export const today = s => s.normalize('NFC').replace(/[\u0640\u06d6-\u06e4\u06e7-\u06ed\u06e5\u06e6]/g, '').replace(/\u064e?[\u0654\u0655]\u064e?ا/g, 'ءا').replace(/[\u0654\u0655]/g, 'ء').replace(/و\u0670/g, 'ا').replace(/ى\u0670/g, 'ى').replace(/\u0670/g, 'ا').replace(/ٱ/g, 'ا').replace(/ا\u0653|\u0653ا/g, 'آ').replace(/\u0653/g, '');
const FULL = [[/رحمن/, 'رحمان'], [/اله(?!ا)/, 'الاه'], [/^(و|ف)?لكن/, '$1لاكن'], [/ذلك/, 'ذالك'], [/هذ/, 'هاذ'], [/سموت/, 'سماوات'], [/اولئك/, 'اولائك']], ltr = s => s.replace(/[\u064b-\u0652\u0670\u0653]/g, '').replace(/آ/g, 'ءا').replace(/[أإؤئ]/g, 'ء').replace(/ءا(?=.)/g, 'ءا').replace(/ى/g, 'ي').replace(/اا/g, 'ا'), full = s => FULL.reduce((w, [a, b]) => w.replace(a, b), s).replace(/ء/g, 'ا').replace(/اا+/g, 'ا');
export const sameLetters = (typed, form) => full(ltr(typed)) === full(ltr(today(form)));
// without what is joined before it: وبالصلاة is الصلاة and صلاة
const open_ = f => today(f).replace(/^[وف]\u064e(?=...)/, '').replace(/^([بلك][\u064e\u0650]?)?(?:ا|ل)?ل\u0652?(?=.)/, (m, a) => /ل\u0652?$/.test(m) ? '' : m).replace(/^(.)\u0651/, '$1');
// a word of the Quran as a tap on it opens it: قَالُوا۟ is قَالُوا
const as = f => modern(f).replace(/[^\u0621-\u063a\u0641-\u0652\u0670]/g, '');
// Verses that hold the very word a reader opened, with everything joined to it, the vowels too where they can be told: from the text of the Quran and not from a dictionary
export async function exact(k, word, diac, fits, most = 3) {
  const out = []; for (const [, at, forms = []] of await quran(k).catch(() => 0) || []) { const ok = forms.map(f => as(f) === word ? 2 : sameLetters(word, f) ? (!diac || fits(diac, today(f)) ? 2 : 0) : sameLetters(word, open_(f)) && (!diac || fits(diac, today(f))) ? .5 : 0); if (ok.some(Boolean)) for (const [s, a, w, n] of at) { const on = w.filter((_, i) => ok[n[i]]); if (on.length) out.push({ k: 'q', s, a, w: on, sure: Math.max(...n.map(i => ok[i])), r: [], added: 1 }); } }
  if (!out.some(x => x.sure > 1)) for (const [s, a, w] of (await get(DIR + 'alone.json').catch(() => ({})))[word] || []) out.push({ k: 'q', s, a, w, sure: 2, r: [], added: 1 });      // a name, or a word that the Quran's data puts under another root
  const best = Math.max(0, ...out.map(x => x.sure)), pick = async (l, n) => { for (const x of l.slice(0, 12)) x.t = await verse(x.s, x.a); return l.filter(x => x.t).sort((x, y) => (x.t.length > 330) - (y.t.length > 330) || x.t.length - y.t.length).slice(0, n); };
  const l = best < 1 ? [] : await pick(out.filter(x => x.sure === best), most); if (!l.some(x => x.t.length < 330)) l.push(...await pick(out.filter(x => x.sure === .5), 2)); return l;
}
export const spokenInfo = async () => spoken ??= await get(DIR + 'ammiya.json');
const card = async (d, k) => { const m = await spokenInfo(); return less(k, m[d][0]) < 0 ? undefined : (await get(`${DIR}a${d}-${pad(find(m[d], k, less), 3)}.json`))[k]; };
export const spokenRoot = async k => (await Promise.all((k.keys || [k]).map(k => card('r', k)))).flatMap(l => l || []);
const MAP = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ة: 'ه', ؤ: 'و', ئ: 'ي', ء: '', گ: 'ك', ڭ: 'ك', ݣ: 'ك', ڴ: 'ك', ک: 'ك', ڨ: 'ق', ڤ: 'ف', چ: 'ج', ژ: 'ج', پ: 'ب', ی: 'ي', ە: 'ه', ہ: 'ه' };
export const key = s => [...s.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u2066-\u2069\ufeff]/g, '')].map(c => c in MAP ? MAP[c] : c).join('').replace(/[^ا-ي ]/g, '').replace(/(.)\1\1+/g, '$1').replace(/ +/g, ' ').trim();   // the same as in juthoor-ammiya
// A word in any spoken spelling: its cards, and the root they stand under when there is one
export async function spokenWord(w) { const k = key(w), out = []; if (k.length < 2) return out; for (const [at, n] of await card('i', k) || []) { const l = at[0] === '~' ? await card('w', at.slice(1)) : await card('r', at); if (l?.[n]) out.push({ ...l[n], under: at[0] === '~' ? '' : at }); } return out; }

// How each country says a formal word, and the other word it uses for it. From sources and speakers, never by rule.
export const formal = async w => { const k = key(w); return k ? await card('f', k) || [] : []; };
