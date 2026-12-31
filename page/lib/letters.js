// The letters of a word, and the other words that have the same letters. A shadda is a letter that is said twice and not a haraka: غَفَّار is غ ف ف ا ر, another word than غِفَار and غُفَار, whose letters are the same and whose harakat are not.
import { sounds } from './names.js'; import { which } from './which.js';
const DIA = /[\u064b-\u0650\u0652\u0670]/g, nfc = w => w.normalize('NFC');
// what is read twice at the start of a word is only the ل of ال run into it, and is no letter of the word
export const skeleton = w => nfc(w).replace(DIA, '').replace(/^(.)\u0651/, '$1').replace(/(.)\u0651/g, '$1$1').replace(/[أإ]/g, 'أ').replace(/ٱ/g, 'ا');
// without the ending that a sentence gives a noun: غَفَّارٌ is غَفَّار, and رَبُّ is رَبّ
export const plainEnd = w => nfc(w).replace(/([\u064b-\u0650])\u0651$/, '\u0651$1').replace(/[\u064b-\u064d\u064f\u0650]$|\u064e$/, '');
// a past verb as it is said, so that رَبَّ is not taken for رَبّ. A verb that ends in a long vowel has nothing to add
export const verbEnd = w => (/[اىوي]$/.test(w) || /[\u064b-\u0650\u0652]$/.test(nfc(w)) ? nfc(w) : nfc(w + '\u064e'));
const many = r => { let n = 0; for (let b = parseInt(r[2], 16); b; b = Math.floor(b / 2)) n += b % 2; return n; };
// Every word of the books with these very letters, one row of the list to each: [{ t: as it is written on its button, w, at: which of two that sound the same, on: the one that is open }]. The same words in the same order whichever of them is open.
// own: the word that is open; verb: whether it is a verb; rows: the words of the list with its letters, [word, roots, books and kind]; twin: the numbers that ask for the verb or the noun of a spelling
export function sameLetters(own, verb, rows, twin) {
  const me = skeleton(plainEnd(own)), out = []; if (!me) return out;
  for (const r of rows || []) { const n = many(r); if (!n || skeleton(r[0]) !== me) continue; const k = r[2].at(-1); for (const v of k === 'v' ? [true] : k === 'w' ? [false, true] : [false]) { const s = sounds(r[0]) + v, o = out.find(o => o.s === s); if (o) o.n = Math.max(o.n, n); else out.push({ s, n, w: nfc(r[0]), v }); } }
  // a list that left a harakah out, قُريش, has the word that is written in full beside it
  const marks = w => (w.match(/[\u064b-\u0652\u0670]/g) || []).length, short = o => out.find(p => p !== o && p.v === o.v && marks(p.w) > marks(o.w) && which(o.w, p.w) > 0), was = out.find(o => o.s === sounds(own) + verb), up = o => (short(o) ? up(short(o)) : o), full = was && short(was) && up(was); for (const o of out.filter(short)) out.splice(out.indexOf(o), 1);
  out.sort((a, b) => b.n - a.n || (a.s < b.s ? -1 : 1)); const mine = sounds(own) + verb; let on = full || out.find(o => o.s === mine) || out.find(o => o.s === sounds(own) + !verb); if (!on) out.unshift(on = { s: mine, w: plainEnd(own), v: verb });
  return out.map(o => ({ t: o.v ? verbEnd(o.w) : o.w, w: o.w, at: out.some(x => x !== o && sounds(x.w) === sounds(o.w)) ? twin[o.v ? 'v' : 'n'] : 0, on: o === on }));
}
