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
// A word in a text is one of the two when its letters are, and its harakat where the two differ by harakat alone. tight: nothing less than the harakat will do
const finder = (A, B) => { const tight = letters(A.w, B.w).same || which(bare(A.w), bare(B.w)) > 0, forms = o => [o.w, ...(o.also || [])], hit = (o, t) => forms(o).reduce((s, w) => Math.max(s, matches(w, t)), 0), least = tight ? 2 : 1, memo = new Map(); return t => { if (!memo.has(t)) { const a = hit(A, t), b = hit(B, t); memo.set(t, a >= least && a > b ? 1 : b >= least && b > a ? 2 : 0); } return memo.get(t); }; };
// A, B: { w: the word as the books write it, also: its plural, its masdar }. rows: [{ t: a whole passage, ... }]. Answers those that hold both, the most telling first: { ...row, tells, spots: [[from, to, 1 or 2], ...] }
export function together(A, B, rows) {
  const is = finder(A, B), out = [], seen = new Set();
  for (const r of rows) {
    const spots = []; for (const m of r.t.matchAll(TOKEN)) { if (m[0].length < 2) continue; const k = is(m[0]); if (k) spots.push([m.index, m.index + m[0].length, k]); } if (!spots.some(s => s[2] === 1) || !spots.some(s => s[2] === 2)) continue;
    let near = 1e9; for (const s of spots) for (const z of spots) if (s[2] === 1 && z[2] === 2) near = Math.min(near, Math.abs(s[0] - z[0])); const flat = ` ${bare(r.t).replace(/[^\u0621-\u064a]+/g, ' ')} `, id = flat.replace(/ /g, '').slice(0, 90); if (seen.has(id)) continue; seen.add(id);
    const tells = TELLS.test(flat) ? 3 : WEIGHS.test(flat) && near < 90 ? 2 : 1, score = tells * 10 + (near < 30 ? 4 : near < 70 ? 2 : 0) + Math.min(4, spots.length) + Math.min(3, (r.books || []).length) - Math.min(8, r.t.length / 260) - (near > 220 ? 12 : 0) - (tells === 1 && !ALIKE.test(flat) ? 3 : 0); out.push({ ...r, tells, near, spots, score });
  }
  return out.filter(x => x.near <= 260 || x.tells > 2).sort((a, b) => b.score - a.score);
}
// The part of a long passage that speaks of the two, from the start of a sentence to the end of one: [from, to]. A short passage is given whole
export function heart(t, spots, room = 260) {
  if (t.length <= room * 1.25) return [0, t.length]; const ends = [...t.matchAll(/[.؛:!؟]\s|،\s|\n/g)].map(m => [m.index + m[0].length, /[.؛!؟\n]/.test(m[0]) ? 0 : 1]); let best = null;
  for (const s of spots) for (const z of spots) if (s[2] !== z[2] && s[0] < z[0] && (!best || z[1] - s[0] < best[1] - best[0])) best = [s[0], z[1]]; if (!best) return [0, t.length]; let [a, b] = best;
  const before = ends.filter(e => e[0] <= a), after = ends.filter(e => e[0] >= b), from = [...before.filter(e => !e[1] && a - e[0] < 170).map(e => e[0]), ...(a < 170 ? [0] : [])].at(-1) ?? before.at(-1)?.[0] ?? 0, more = after.filter(e => e[0] - from <= room), to = more.filter(e => !e[1]).at(-1) || more.at(-1) || after[0]; return [from, to ? to[0] : t.length];
}
// The rows of a root that explain this very word. none: the books do not say which word they mean there
export function own(word, verb, family, rows) { const as = sorter({ word, verb }, family), of = k => rows.filter(r => r.h && as(r.h, r.t).is === k), yes = of('yes'); return yes.length ? yes : of('open'); }
