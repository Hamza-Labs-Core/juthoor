// The letter before ة has a fatha, or is a long alif, in every word. Where a text or an address has another mark there, the mark stands on the wrong letter: القاموس is printed with الذُّرِيِّةُ for الذُّرِّيَّةُ. Or the word is a verb,
// whose ت before a pronoun was once read as ة: رَضَّيْة is رَضَّيْتُ. The list of the books is made by the same rule (settle, in pipelines/words/extract.py); this leads such a spelling to the word of the list that it is.
import { sounds } from './names.js'; import { which } from './which.js'; import { verbEnd } from './letters.js';
const MARK = '[\\u064b-\\u0652\\u0670]', ODD = new RegExp(`[\\u0621-\\u064a](?=${MARK}*[\\u064b-\\u064d\\u064f\\u0650\\u0652])${MARK}+ة(${MARK}*)$`), BEFORE = new RegExp(`^(?:[وف]${MARK}*)?(?:[بك]${MARK}*)?(?:[اٱ]${MARK}*ل|ل${MARK}*ل)${MARK}*`);
export const odd = w => ODD.test(w.normalize('NFC'));
const cut = w => [...w.normalize('NFC').matchAll(/([\u0621-\u064a\u0671])([\u064b-\u0652\u0670]*)/g)].map(m => ({ c: m[1], d: m[2].includes('\u0651'), v: m[2].replace('\u0651', '') })), LONG = 'اوىي', A = '\u064e', O = '\u0652', put = l => l.map(x => x.c + (x.d ? '\u0651' : '') + x.v).join('').normalize('NFC');
// the word with the fatha in its place. The mark that stood there goes, and so does one that a و or a ي after its own vowel was given
function settled(l) {
  const n = l.length, x = l[n - 2], y = l[n - 3], z = l[n - 4], own = { و: '\u064f', ي: '\u0650' }[y?.c]; l = l.map(q => ({ ...q }));
  if (z && own && !y.d && (y.v === A || y.v === own) && z.v === own) l[n - 3].v = ''; else if (y && x.v === O && !y.v && !LONG.includes(y.c)) l[n - 3].v = O; l[n - 2].v = A; return l;
}
const apart = (a, b) => a.slice(0, -1).reduce((n, x, i) => n + (x.v && b[i].v && x.v !== b[i].v ? 1 : 0) + (x.d !== b[i].d ? 1 : 0), 0) + (a.slice(0, -3).some((x, i) => x.v && b[i].v && x.v !== b[i].v && x.v !== O && b[i].v !== O) ? 9 : 0);
const many = r => { let n = 0; for (let b = parseInt(r[2], 16); b; b = Math.floor(b / 2)) n += b % 2; return n; };
// the past verb of رَضَّيْتُ, from the list: رَضَّى. ي and و at its end are ى and ا there, and باجَجْتُ is of باجّ
async function past(l, rows) {
  l = l.map(x => ({ ...x })); const z = l.at(-1), y = l.at(-2); z.v = ''; if (z.c === 'ي' || z.c === 'و') z.c = z.c === 'ي' ? 'ى' : 'ا'; else if (y?.c === z.c && !y.d) { l.splice(-2, 1); z.d = true; }
  const w = put(l), all = (await rows(w)).filter(r => /[vw]$/.test(r[2]) && parseInt(r[2], 16)), its = all.find(r => sounds(r[0]) === sounds(w)) || all.find(r => which(w, r[0]) > 0); return its ? verbEnd(its[0]) : '';
}
// q: a spelling. rows: w => the words of the list with its letters; verb: w => the past verb that this form is of, or nothing. Gives the spelling to open in its place
export async function mend(q, rows, verb) {
  const w = q.normalize('NFC').trim(), end = w.match(ODD)?.[1]; if (end === undefined || / /.test(w)) return q;
  for (const before of new Set(['', w.match(BEFORE)?.[0] || ''])) {
    const l = cut(w.slice(before.length)), sun = before && l[0]?.d; if (l.length < 3) continue; if (sun) l[0].d = false; const back = s => { if (!before) return s; const t = cut(s); if (sun) t[0].d = true; return before + put(t) + end; };
    const own = (await rows(put(l))).filter(r => parseInt(r[2], 16) && /ة$/.test(r[0]) && !odd(r[0])), s = settled(l), it = own.find(r => sounds(r[0]) === sounds(put(s))); if (it) return back(it[0]);
    if (!before && l.at(-2).v === O) { const v = await past(l.slice(0, -1), rows) || await verb(put(l.slice(0, -1)) + 'ت\u064f'); if (v) return v; }
    const near = own.map(r => ({ r, n: apart(l, cut(r[0])) < apart(s, cut(r[0])) ? apart(l, cut(r[0])) : apart(s, cut(r[0])) })).sort((a, b) => a.n - b.n || many(b.r) - many(a.r))[0]; if (near && near.n <= (own.length === 1 && l.length > 4 ? 3 : 2)) return back(near.r[0]);
  }
  return put(settled(cut(w))) + end;
}
