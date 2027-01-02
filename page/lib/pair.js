// Two words side by side: which two were asked for, how their letters differ, and what the books say of the two together. No drawing here, and no list of pairs: every answer is worked out from the words and from the books' own passages.
import { which, matches, spelled, open, sorter } from './which.js';
import { nameOf } from './parts.js';
const MARK = /[\u064b-\u065f\u0670]/g, bare = s => s.replace(MARK, ''), AR = '[\\u0621-\\u064a\\u064b-\\u0652\\u0670\\u0671]', WORD = `(${AR}{2,30})`;

/* ---- which two ---- */
// "فقير و مسكين", "الفرق بين فقير ومسكين", "قارن بين ...", "فقير / مسكين". A و that touches the second word is taken for "and" only where the sentence has said that two words come
const LEAD = /^(?:ما )?(?:(?:ال)?فرق(?: ما)? بين|قارن(?: بين)?|مقارنة(?: بين)?)(?: كلمت[يى] | كلمة | )/, BAR = ' | ';
export function askedFor(q) {
  q = q.normalize('NFC').trim().replace(/[؟?«»"]/g, '').replace(/\s+/g, ' '); const lead = LEAD.test(q), rest = q.replace(LEAD, ''), m = new RegExp(`^${WORD}(?: و | أو | ?[|/×،,-] ?|${lead ? ' و(?:بين )?' : ' و '})${WORD}$`).exec(rest); if (!m) return '';
  return pairOf(join(m[1], m[2])) ? join(m[1], m[2]) : '';
}
export const join = (a, b) => a + BAR + b;
export const pairOf = q => { const l = (q || '').split(BAR); return l.length === 2 && l.every(w => bare(w).length > 1 && !/\s/.test(w)) ? l : null; };

/* ---- their letters ---- */
// The letters of the two in one row: the same letter stands over itself, and one that only one of them has stands over nothing. A shadda is a letter of its own, so it counts as a difference of letters, and a haraka as a difference of harakat
const SIT = { '\u064e': 'مفتوحة', '\u064f': 'مضمومة', '\u0650': 'مكسورة', '\u0652': 'ساكنة' };
export function letters(a, b) {
  const x = spelled(a), y = spelled(b), n = x.length, m = y.length, D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i && j ? 0 : i + j)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (x[i - 1].c === y[j - 1].c ? 0 : 1));
  const row = []; for (let i = n, j = m; i || j;) { if (i && j && D[i][j] === D[i - 1][j - 1] + (x[i - 1].c === y[j - 1].c ? 0 : 1)) row.unshift([--i, --j]); else if (i && D[i][j] === D[i - 1][j] + 1) row.unshift([--i, -1]); else row.unshift([-1, --j]); }
  // the last harakah changes with the sentence, and an alif that joins has none of its own
  const at = row.map(([i, j], k) => { const p = x[i], q = y[j], last = k === row.length - 1; if (!p || !q || p.c !== q.c || (p.h && q.h && p.h !== q.h)) return { i, j, is: 'letter' }; if ((i || j) && p.d !== q.d) return { i, j, is: 'shadda' }; if (!last && !(p.free && !i) && p.v && q.v && p.v !== q.v) return { i, j, is: 'haraka' }; return { i, j, is: '' }; });
  const far = at.filter(p => p.is === 'letter').length, off = at.filter(p => p.is), long = Math.min(n, m);
  // close: words that a reader can take for each other. The same letters, or all but one
  return { at, off, close: off.length > 0 && (far === 0 || (far === 1 && long > 2) || (far === 1 && n === m && x.concat(y).some(p => p.d))), same: far === 0 && !off.some(p => p.is === 'shadda') };
}
// What is said under each of the two: «الغين مضمومة» against «الغين مكسورة», «بالقاف» against «بالخاء». Only what differs
export function apart(a, b, L = letters(a, b)) {
  const glyph = w => [...w.normalize('NFC').matchAll(/([\u0621-\u063a\u0641-\u064a\u0671])[\u064b-\u0652\u0670]*/g)].map(m => m[1]), ga = glyph(a), gb = glyph(b), x = spelled(a), y = spelled(b);
  const side = (G, S, k) => L.off.map(p => { const i = k ? p.j : p.i, name = i < 0 ? '' : nameOf(G[i]); if (p.is === 'letter') return i < 0 ? `بلا ${nameOf((k ? ga : gb)[k ? p.i : p.j])}` : `ب${name}`; if (p.is === 'shadda') return `${name} ${S[i].d ? 'مشددة' : SIT[S[i].v] && S[i].v !== '\u0652' ? 'مخففة' : SIT[S[i].v] || 'مخففة'}`; return `${name} ${SIT[S[i].v]}`; });
  return [side(ga, x, 0), side(gb, y, 1)];
}

/* ---- what the books say of the two together ---- */
const TOKEN = /[\u0621-\u063a\u0641-\u0652\u0670\u0671]+/g;
// How a passage that holds both words speaks of them. 3: it says that it tells them apart. 2: it weighs one against the other. 1: it only sets one beside the other, or explains one by the other
const TELLS = /(?:^|[^\u0621-\u064a])(?:[وف]?(?:ال)?فرق(?:وا|ت|ان)?(?: (?:ما|فيما))? بين|[وف]?يفرق(?:ون)? بين|[وف]?الفصل بين|ليسا? (?:هما )?(?:سواء|بمعنى))/, WEIGHS = / [وف]?(?:أخص|أعم|أبلغ|أفصح|أشد|أكثر|أقل|أسوأ|أحسن|أجود|أوسع|أضعف|أقوى|أكبر|أصغر|أدنى|أرق|أخف|أطول|أقصر|دون|فوق|بخلاف|خلاف|ضد|نقيض|وليس|وليست|إنما|فإذا|فأما|وأما|أما|غير) /;
const ALIKE = / (?:بمعنى|لغتان|لغة في|سواء|واحد|مثل|كلاهما|مترادف\S*) /;
// A word in a text is one of the two when its letters are, and its harakat where the two differ by harakat alone. tight: nothing less than the harakat will do. A hamza that a book writes inside a word is a letter of it: مألك is not مالك
const finder = (A, B) => { const tight = letters(A.w, B.w).same || which(bare(A.w), bare(B.w)) > 0, forms = o => [o.w, ...(o.also || [])], hamza = t => /[أإؤئء]/.test(bare(t).replace(/^[وفبلك]{0,2}(?:ال)?[أإ]/, '')), hit = (o, t) => forms(o).reduce((s, w) => (hamza(t) && !hamza(w) ? s : Math.max(s, matches(w, t))), 0), least = tight ? 2 : 1, memo = new Map(); return t => { if (!memo.has(t)) { const a = hit(A, t), b = hit(B, t); memo.set(t, a >= least && a > b ? 1 : b >= least && b > a ? 2 : 0); } return memo.get(t); }; };
// where a sentence ends, and where one only pauses: [place, 1 for a pause]
const stops = t => [[0, 0], ...[...t.matchAll(/[.؛؟!]["»)\]]*\s+|\n+|[:،]\s+/g)].map(m => [m.index + m[0].length, /^[:،]/.test(m[0]) ? 1 : 0]), [t.length, 0]], flat = s => ` ${bare(s).replace(/[^\u0621-\u064a]+/g, ' ')} `;
// "the difference between the two comes later": it says where, and not what
const POINTS = / (?:[وق]?[سق]?يأتي|سيأتي|وسيأتي|تقدم|سبق|ذكرنا|ذكرناه|مذكور|ذكر) /;
// One word explained by the other and by what sets it apart, "الخشية: خوف يشوبه تعظيم": it tells the two apart as well as a comparison does. "الريب: الشك." only says that they are one, and so does "الفؤاد: القلب لتفؤده", which gives the reason of a name
const explained = (t, within, b) => within.some((s, i) => { const z = within[i + 1]; return z && z[2] !== s[2] && /^[\s)(»"]*:[\s)(«"]*$/.test(t.slice(s[1], z[0])) && /^ (?!و|ل|(?:في|أي|قال|يقال|عن|ج) )[\u0621-\u064a]/.test(bare(t.slice(z[1], b))); });
// The part of a passage that speaks of the two, whole sentences where there are any: { a, b, tells, score }
function heart(t, spots, room = 290) {
  const S = stops(t), pairs = []; spots.forEach((s, i) => { for (const z of spots.slice(i + 1)) if (z[2] !== s[2]) { pairs.push([s[0], z[1]]); break; } }); let best = null;
  for (const [x, y] of pairs.slice(0, 24)) for (const [a, p] of S.filter(e => e[0] <= x && x - e[0] < 190)) for (const [b, q] of S.filter(e => e[0] >= y && e[0] - a <= room)) {
    const f = flat(t.slice(a, b)), within = spots.filter(s => s[0] >= a && s[1] <= b), n = [1, 2].map(k => within.filter(s => s[2] === k).length), plain = explained(t, within, b), tells = TELLS.test(f) ? 3 : plain || WEIGHS.test(f) ? 2 : 1, empty = POINTS.test(f) && Math.min(...n) < 2;
    const score = (empty ? 0 : tells) * 12 + Math.min(3, Math.min(...n)) * 3 + (plain ? 3 : 0) - (b - a) / 42 - (p + q) * 1.6 - (/:\s*$/.test(t.slice(a, b)) ? 4 : 0) - (tells < 2 && !ALIKE.test(f) ? 3 : 0) - (/^\s*[وف]?(?:هو|هي|هما|ذلك|لذلك|هذا|أنه|أنها) /.test(f) ? 3 : 0); if (!best || score > best.score) best = { a, b, tells: empty ? 1 : tells, score };
  }
  return best;
}
// A, B: { w: the word as the books write it, also: its plural }. rows: [{ t: a whole passage, books }]. Answers those that hold both, the most telling first, each with the part to show first: { ...row, tells, spots: [[from, to, 1 or 2], ...], a, b }
export function together(A, B, rows) {
  const is = finder(A, B), out = [], seen = new Set();
  for (const r of rows) {
    const spots = []; for (const m of r.t.matchAll(TOKEN)) { if (m[0].length < 2) continue; const k = is(m[0]); if (k) spots.push([m.index, m.index + m[0].length, k]); } if (!spots.some(s => s[2] === 1) || !spots.some(s => s[2] === 2)) continue;
    const h = heart(r.t, spots); if (!h) continue; const id = flat(r.t.slice(h.a, h.b)).replace(/ /g, '').slice(0, 70); if (seen.has(id)) continue; seen.add(id); out.push({ ...r, ...h, spots, score: h.score + Math.min(3, (r.books || []).length) });
  }
  return out.sort((a, b) => b.score - a.score);
}
// The beginning of what a passage says of one word: [from, to], whole sentences as far as there is room
export function opening(t, at, room = 150) { const S = stops(t), from = at < 70 ? 0 : S.filter(e => e[0] <= at).at(-1)[0], l = S.filter(e => e[0] > Math.max(from, at) && e[0] - from <= room), to = l.filter(e => !e[1] && e[0] - from > 24).at(-1) || l.at(-1) || S.find(e => e[0] > Math.max(from, at)) || [t.length]; return [from, to[0]]; }
// Two words that came without harakat can each be read in several ways: the reading that the books set beside the other is meant. قضم and خضم are قَضْم and خَضْم, for so they stand together in the books.
// A word that a book prints bare settles nothing where it can be read in two ways: خوف is خَوْف and خُوف. Nor does a line of poetry, which holds both words without explaining either.
// a, b: the readings, each as its word, '' for one that is not to be taken. rows: the passages of the roots. Answers the places of the two readings, and where the books do not say, the first of each; then whether the books said it
export function meant(a, b, rows) {
  const n = a.map(() => b.map(() => 0)), memo = new Map(), sure = (l, t, k) => { const id = k + t; if (!memo.has(id)) { const fit = l.map(w => (w ? matches(w, t) : 0)), yes = fit.flatMap((f, i) => (f === 2 ? [i] : [])); memo.set(id, fit.some((f, i) => f && l[i] !== l[yes[0]] && !same(l[i], l[yes[0]])) ? [] : yes); } return memo.get(id); }, same = (v, w) => !!v && !!w && which(v, w) === 2;
  for (const r of rows) {
    const x = new Map(), y = new Map(), put = (m, i, at) => (m.get(i) || m.set(i, []).get(i)).push(at); for (const m of r.t.replace(/⟦[^⟧]*⟧/g, v => ' '.repeat(v.length)).matchAll(TOKEN)) { if (m[0].length < 3 || m[0].length > 24) continue; const at = [m.index, m.index + m[0].length]; for (const i of sure(a, m[0], 0)) put(x, i, at); for (const j of sure(b, m[0], 1)) put(y, j, at); }
    // only a passage that tells the two apart says which readings belong together: two words also meet by chance, in a long entry
    for (const [i, l] of x) for (const [j, k] of y) if (a[i] !== b[j]) { const h = heart(r.t, [...l.map(s => [...s, 1]), ...k.map(s => [...s, 2])].sort((p, q) => p[0] - q[0])); if (h?.tells > 1) n[i][j] += 1 / (1 + r.t.length / 900); }
  }
  let best = [a, b].map(l => Math.max(0, l.findIndex(Boolean))); n.forEach((l, i) => l.forEach((v, j) => { if (v > n[best[0]][best[1]] * 1.5 + .2) best = [i, j]; })); return [...best, n[best[0]][best[1]] > 0];
}
// The rows of a root that explain this very word. none: the books do not say which word they mean there
export function own(word, verb, family, rows) { const as = sorter({ word, verb }, family), of = k => rows.filter(r => r.h && as(r.h, r.t).is === k), yes = of('yes'); return yes.length ? yes : of('open'); }
