// Which word is a printed word? Its letters and the harakat inside it say so. The harakah of its ending does not, for it changes with the sentence: رَبّ and رُبّ are two words, and رَبُّ and رَبِّ are one.
// A shadda belongs to the word, at its end too. A book that prints no harakat, or too few of them, leaves the question open, and then the page says so.
const plain = c => /[إأآٱ]/.test(c) ? 'ا' : c === 'ى' ? 'ي' : c;
// each letter: c, as it is compared; d, doubled; v, its vowel or sukun, also where an alif after it says it; free: a joining alif, whose vowel is not the word's
const TAN = { '\u064b': '\u064e', '\u064c': '\u064f', '\u064d': '\u0650' };
export const spelled = s => { const l = [...s.normalize('NFC').matchAll(/([\u0621-\u063a\u0641-\u064a\u0671])([\u064b-\u0652\u0670]*)/g)].map(m => ({ c: plain(m[1]), d: m[2].includes('\u0651'), v: m[2].match(/[\u064e-\u0650\u0652]/)?.[0] || TAN[m[2].match(/[\u064b-\u064d]/)?.[0]] || (m[2].includes('\u0670') ? '\u064e' : ''), bare: !m[2], free: /[اٱ]/.test(m[1]), h: m[1] === 'إ' ? 2 : m[1] === 'أ' ? 1 : m[1] === 'آ' ? 3 : 0, y: m[1] === 'ى' })); l.forEach((x, i) => { if (!x.v && l[i + 1]?.c === 'ا' && l[i + 1].bare) x.v = '\u064e'; }); l.marked = l.some(x => !x.bare); return l; };
const cached = new Map(), of = s => { if (typeof s !== 'string') return s; let x = cached.get(s); if (!x) { if (cached.size > 4000) cached.clear(); cached.set(s, x = spelled(s)); } return x; };
// h: a hamza above its alif is no hamza below it: أَقسام is not إِقسام
// 2: the same word. 1: it may be. 0: another word
export function which(word, seen) {
  const a = of(word), b = of(seen), z = a.length - 1; if (z < 0 || b.length - 1 !== z) return 0; let sure = 2;
  for (let i = 0; i <= z; i++) {
    const x = a[i], y = b[i]; if (x.c !== y.c || (x.h && y.h && x.h !== y.h)) return 0; if (!i && (x.free || y.free)) continue;
    // a و or a ي after its own vowel, with nothing on it, is long and not doubled (نِيم is not نِيَّم); and an ى after a fatha is an alif (القُوَى is not قُوَيّ)
    if (i && x.d && !y.d && !y.v && (i < z ? b[i - 1].v && b[i - 1].v === { و: '\u064f', ي: '\u0650' }[y.c] : y.y && b[i - 1].v === '\u064e')) return 0;
    if (i && x.d !== y.d) { if (y.d ? i < z || a.marked : i < z ? y.v : y.v && y.v !== '\u0652') return 0; sure = 1; }
    if (i === z) break; if (x.v && y.v && x.v !== y.v) return 0;
    if (!y.v && x.v && x.v !== '\u0652' && !('اوي'.includes(a[i + 1].c) && a[i + 1].bare && b[i + 1].bare)) sure = 1;
    if (!x.v && y.v && y.v !== '\u0652' && !('اوي'.includes(a[i + 1].c) && a[i + 1].bare)) sure = 1;
  }
  return sure;
}
// What is joined to a word in a book: و and ف and ال and one letter of بكل before it, and a pronoun after it, or the alif that only carries its tanwin (كَرِيمًا is كَرِيم), which no word with ال has: القَمَلِيّ is a word of its own, and not "my قَمَل". Every way to read it without them
const BEFORE = /^[وف]\u064e?(?=[\u0621-\u064a\u0671])/, HERE = /^(?:[بلك][\u064e\u0650]?)?[اٱ]?ل\u0652?(?=[\u0621-\u064a\u0671])/, ONE = /^[بلك][\u064e\u0650]?(?=[\u0621-\u064a\u0671])/, AFTER = /(?:[هك](?:[\u064b-\u0652]*[مان][\u064b-\u0652]*ا?)?|ن\u064e?ا|ي(?![\u064b-\u0652]*\u0651)|ت(?:[\u064b-\u0652]*[ما])?)[\u064b-\u0652]*$/;
// after: also without what follows it
export function open(seen, after = true) {
  const w = seen.normalize('NFC').replace(/^[^\u0621-\u0671]+|[^\u0621-\u0671]+$/g, ''), out = new Set([w]), the = new Set(); for (const x of [...out]) if (BEFORE.test(x)) out.add(x.replace(BEFORE, '')); for (const x of [...out]) { if (HERE.test(x)) { const y = x.replace(HERE, ''); if (!out.has(y)) { out.add(y); the.add(y); } } if (ONE.test(x)) { const y = x.replace(ONE, ''); out.add(y); the.delete(y); } } if (after) for (const x of [...out]) if (!the.has(x) && AFTER.test(x)) out.add(x.replace(AFTER, '')); for (const x of [...out]) if (/\u064b\u0651?ا$|\u0651\u064bا$|ا\u064b$/.test(x)) out.add(x.replace(/ا\u064b?$/, '')); return [...out];
}
export const matches = (word, seen) => open(seen).reduce((s, x) => Math.max(s, which(word, x)), 0);
// Which of a root's words does a passage explain? word: { word, verb }, family: the words of its root, [{ word, kind: 'v' | other, common, en, sure }]. The answer for a heading and its text:
// { is: 'yes' | 'twin' | 'open' | 'no', with: the other words it may be }. twin: a verb and a noun that are spelled the same, رَبّ and رَبَّ, and the passage is about the other one. open: the book does not say which
const VOWEL = { ضم: '\u064f', ضمت: '\u064f', فتح: '\u064e', كسر: '\u0650' }, tokens = t => t.match(/[\u0621-\u063a\u0641-\u0652\u0670\u0671]+/g) || [];
const passive = w => { const l = of(w); return l[0]?.v === '\u064f' && (l.length === 2 || l.at(-2).v === '\u0650'); }, bareOf = w => of(w).map(x => x.c).join('');
export function kindOf(head, text, word) {
  const h = head.trim().split(' ')[0], z = bareOf(word); if (/^[وف]?\u064e?[اٱ]ل/.test(h) && !/^ال/.test(z)) return 'n'; const core = open(h).find(x => bareOf(x) === z); if (core === undefined) return '';
  if (h.endsWith(core)) { const e = core.match(/([\u064b-\u0650])\u0651?$/)?.[1]; if (e === '\u064e') return 'v'; if (e) return 'n'; } else if (/ت[\u064b-\u0652]*$/.test(h) && !/ت$/.test(z)) return 'v';
  const near = tokens(text.slice(0, 200).split(/[.،؛]/)[0]).slice(1, 6), root = z.replace(/^[اأ]/, '').replace(/ا/g, ''); if (/^فلانا?$/.test(bareOf(near[0] || '')) || near.some(t => { const b = bareOf(t); return /^ي/.test(b) && b.slice(1).replace(/ا/g, '').replace(/(ه|ها|هم|ون|ان)$/, '') === root; })) return 'v'; return '';
}
export function sorter(me, family) {
  const mine = { ...me, w: me.word, verb: !!me.verb }, z = bareOf(me.word), others = family.filter(f => bareOf(f.word) === z).map(f => ({ w: f.word, verb: f.kind === 'v', weak: f.kind === 'v' && passive(f.word) })), all = [mine]; mine.weak = mine.verb && passive(me.word);
  for (const o of others) if (!all.some(a => a.verb === o.verb && which(a.w, o.w) === 2 && which(o.w, a.w) === 2)) all.push(o); const one = all.length < 2, memo = new Map();
  const run = (head, text) => {
    const h = head.trim().split(' ')[0], got = all.map(a => [a, matches(a.w, h)]).filter(x => x[1]); if (!got.some(([a]) => a === mine)) return { is: 'no', with: [] };
    let l = got.some(x => x[1] === 2) ? got.filter(x => x[1] === 2) : got; let sure = true; const kind = kindOf(h, text, me.word), same = kind && l.filter(([a]) => a.verb === (kind === 'v') && !a.weak); if (kind && same.length) l = same;
    const narrow = f => { const n = l.filter(f); if (n.length) l = n; };
    if (l.length > 1) {      // the harakat of the same word further on in the passage; or in words, "بالضم"
      for (const t of tokens(text.slice(0, 160)).slice(1)) { if (t.length < z.length || !bareOf(t).includes(z) || (/^[وف]\u064e?(?!ال)/.test(t) && bareOf(t) !== z)) continue; const as = kindOf(t, '', me.word); if (kind === 'n' ? as !== 'n' : kind ? as === 'n' : as === 'v') continue; const hit = l.filter(([a]) => matches(a.w, t) === 2); if (hit.length && hit.length < l.length && !l.some(x => !hit.includes(x) && matches(x[0].w, t))) { l = hit; break; } }
      if (l.length > 1) { const m = /^[^.؛]{0,30}?[(\s،](?:و?هو )?(?:بال(ضم|فتح|كسر)|ب(ضمت|فتحت|كسرت)ين|(محركة|بالتحريك|محركا|محركه))/.exec(text.replace(/[\u064b-\u0652\u0670]/g, '').replace(/محركة/g, 'محركة').slice(0, 60)); if (m) { const v = VOWEL[m[1] || m[2]] || '\u064e', two = !m[1], n = l.filter(([a]) => { const s = of(a.w), at = a.verb ? 1 : 0; return s[at]?.v === v && (!two || s[1]?.v === v) && (two || a.verb || s[1]?.v !== v || s.length > 3); }); if (n.length) l = n; else sure = false; } }
      if (sure) narrow(([a]) => !a.weak);
    }
    if (l.some(([a]) => a === mine)) return l.length < 2 ? { is: 'yes', with: [] } : { is: 'open', with: l.map(x => x[0]).filter(a => a !== mine) };
    return which(mine.w, l[0][0].w) === 2 && l.every(([a]) => which(mine.w, a.w) === 2) ? { is: 'twin', with: l.map(x => x[0]) } : { is: 'no', with: [] };
  };
  return (head, text = '') => { if (!head) return { is: 'no', with: [] }; if (one) return { is: matches(me.word, head.trim().split(' ')[0]) ? 'yes' : 'no', with: [] }; const k = head + '|' + text.slice(0, 40); if (!memo.has(k)) memo.set(k, run(head, text)); return memo.get(k); };
}
