// How far is the word in an example from the word that is read? The examples of the very word stand first, and each other kind under a line of its own, so that none is taken for an example of the word and none is left out.
// 0 the word itself: its letters, its shadda and the harakat inside it, also with و or ف or ال or one letter of بكل before it, and with any ending (كَرِيمًا and الكَرِيم are كَرِيم)
// 1 its letters without harakat, where another word of the root has the same letters. 2 the word in another form: with a pronoun, in the dual or the plural. 3 other words of the root. 4 a line that the books quote in what they say of the root, in which no word of it was found
import { which, open, matches } from './which.js'; import { el, ar, bare } from './dictionary.js';
const END = /(?:[\u064e]?ا[نت]|[\u064b-\u0650]?[وي]\u0652?ن|\u064f?و\u0652?ا)[\u064b-\u0650]*$/, T = /ت([\u064b-\u0650]?)$/, TWO = /(?:[\u064e]?ا|\u064e?ي\u0652?)$/;      // عينا and عيني: two of them before a pronoun (عيناه) or a noun, or عينًا in a book without harakat
export function leveler(a, family = []) {
  const verb = a.pos === 'verb', lex = (a.lex || a.diac).replace(/[\u064b-\u0650]$/, ''), me = [a.diac || lex]; for (const x of open(me[0], false)) if (x !== me[0] && which(lex, x)) me.push(x); const whole = which(lex, me[0]) === 2 || me.length > 1; if (whole) me.push(lex);
  const others = family.map(f => f.word).filter(w => w && which(lex, w) !== 2 && which(w, lex.replace(/[\u064b-\u0650\u0652]/g, '')) > 0), kept = new Map();
  const is = y => which(lex, y) || (T.test(y) && which(lex, y.replace(T, 'ة$1')));
  return s_ => { if (!s_) return 4; let n = kept.get(s_); if (n !== undefined) return n; const w = s_.normalize('NFC').replace(/[\u06d6-\u06ed]/g, '').replace(/\u0650ى$/, '\u0650ي').replace(/آ$/, 'ا'), near = open(w, false); if (!verb) for (const x of [...near]) if (/[\u0621-\u064a]ا$/.test(x) && !family.some(o => o.word && which(o.word, x) > 0) && which(lex, x) < 1) near.push(x.slice(0, -1));      // عينا in a book that leaves the tanwin out
    const s = Math.max(...me.map(m => Math.max(...near.map(x => which(m, x)))));
    if (s === 2) n = 0; else if (s === 1) n = others.some(o => near.some(x => which(o, x) > 0)) ? 1 : 0;
    else n = matches(lex, w) || open(w).some(x => (T.test(x) && which(lex, x.replace(T, 'ة$1'))) || (END.test(x) && (is(x.replace(END, '')) || which(lex, x.replace(END, '') + 'ة')))) ? 2 : !family.some(o => o.word && near.some(x => which(o.word, x) > 0)) && open(w).some(x => TWO.test(x) && is(x.replace(TWO, ''))) ? 2 : 3;
    if (kept.size > 20000) kept.clear(); kept.set(s_, n); return n; };
}
// the lines between the kinds: w is the word that is read
export const KINDS = w => ['', `«${bare(w)}» بلا ضبط في الكتاب`, `«${w}» بصيغة أخرى`, 'كلمات أخرى من الجذر', 'مما تورده الكتب في شرحها'];
const short = a => (a.lex || a.diac).replace(/[\u064b-\u0650]$/, '');
export const between = (n, a, count) => { const h = el('h3', 'between'), t = el('span', '', KINDS(short(a))[n]); if (count > 1) t.append(' ', el('small', '', ar(count))); h.append(t); return h; }, none = a => el('p', 'why none', `لا شاهد هنا فيه «${short(a)}» بلفظها.`);
// one list as its kinds: [[kind, its lines], ...], the nearest first
export const kinds = (l, at) => [0, 1, 2, 3, 4].map(n => [n, l.filter(x => at(x) === n)]).filter(x => x[1].length);
