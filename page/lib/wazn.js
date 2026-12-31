// The وزن of a word that only the books have, or the Quran, and not the word analysis: worked out from the letters of its root and the harakat that are written in it. قُمَّل of ق م ل is فُعَّل.
// Nothing is guessed: every letter before the last must have its harakah, every letter of the root must stand in the word, as itself or as a known rule leaves it, and the outcome must be a pattern that other words of the books have too (WAZNS, below). Otherwise there is no answer.
const A = '\u064e', U = '\u064f', I = '\u0650', D = '\u0651', O = '\u0652', plain = c => ('أإؤئ'.includes(c) ? 'ء' : c);
// the patterns, the most used first. They are counted over the books' own words at every build (build/wazn.mjs), and no one types them
import { WAZNS } from './wazn_list.js';
let known; const all = () => known ??= new Map(WAZNS.split(' ').map((w, i) => [w.normalize('NFC'), i]));
// each letter with its shadda and its harakah. A letter with none before ا, و or ي that has none has the one that goes with it
function read(word) {
  const L = [...word.normalize('NFC').replace(/آ/g, `أ${A}ا`).replace(/ٱ[\u064e-\u0650]?/g, 'ا').replace(/^ا[\u064e-\u0650]/, 'ا').replace(/\u064e?\u0670/g, `${A}ا`).matchAll(/([\u0621-\u063a\u0641-\u064a])([\u064b-\u0652]*)/g)].map(m => ({ c: m[1], d: m[2].includes(D), v: /[\u064e-\u0650\u0652]/.exec(m[2])?.[0] || '' }));
  if (L[0]) L[0].d = false; L.forEach((l, i) => { const n = L[i + 1]; if (!l.v && n && !n.v && !n.d && (i || (l.c !== 'ا' && !(n.c === 'و' && 'متين'.includes(l.c))))) l.v = { ا: A, ى: A, و: U, ي: I }[n.c] || ''; if (!l.v && n?.c === 'ة') l.v = A; });
  const open = L.filter((l, i) => i && i < L.length - 1 && !l.v && !long(l, L[i - 1])); if (open.length === 1 && open[0].c === 'ن') open[0].v = O;      // the Quran leaves the sukun of a hidden ن out: مُنذِر
  return L;
}
const long = (l, b) => !l.d && (!l.v || l.v === O) && b && { ا: A, ى: A, و: U, ي: I }[l.c] === b.v;
// A plural in ات or ون has the وزن of its word, with its ending
export function waznOf(word, root, verb = false, raw = null) {
  const own = find(word, root, verb, raw); if (own || !word) return own; const b = word.replace(/[\u064b-\u0652\u0670]/g, '');
  const many = !verb && /^(.*[^\u064b-\u0652])\u064e?ات$/.exec(word.normalize('NFC')); if (many && b.length > 5) { const w = find(many[1], root, false, raw); if (w && !w.endsWith('ة')) return w + A + 'ات'; }
  const all = !verb && /^(.*[^\u064b-\u0652])[\u064f\u0650]?(و|ي)(ن?)ا?$/.exec(word.normalize('NFC')); if (all && b.length > 4 && (all[3] || all[2] === 'و')) { const w = find(all[1], root, false, raw); if (w) return all[3] ? w + (all[2] === 'و' ? U : I) + all[2] + 'ن' : w; } return '';
}
// what no Arabic pattern is: a sukun at the start, two of them together, an ا with no fatha before it or with a harakah of its own, a ة with no fatha before it, a hamza that is neither first nor last nor after an ا (اِطْمَأَنَّ aside), an ending that is a case or a pronoun
const S = `[${A}${U}${I}]`, H = '[\u064b-\u0652]', BAD = new RegExp(['^ل', `^.${D}?${O}`, `${O}.${D}?${O}`, `${O}.${S}?${D}`, `^[فمتين]${S}ف(?:[${U}${I}]ع${O}|${A}ع${O}ل$)`, `[^${A}${D}]ا(?!$)`, `[^${A}]${D}[اة]`, `ا${H}`, `[^${A}${D}ا]ة`, `[أؤئ](?!${S}ل${D}?${H}?${D}?ة?$)`, `${A}ا[وي]?${O}`, `${U}و${O}?$`, `[${A}${U}${I}].${I}ي${O}?$`, 'ى.', `${A}ا.${D}?${O}`].join('|'));
export const possible = w => !BAD.test(w.replace(/^آ/, 'أَا').replace(/^[اأإ][\u064e-\u0652]/, 'فَ').replace(/ائ/g, 'او').replace(/(ا.)\u0650ي$/, '$1'));
const DOUBLE = { v: { 'اِفْتَ': 'اِفْتَعَل', 'تَفَا': 'تَفَاعَل', 'فَا': 'فَاعَل', 'اِنْفَ': 'اِنْفَعَل' }, n: { 'فَا': 'فَاعِل', 'مَفَا': 'مَفَاعِل', 'تَفَا': 'تَفَاعُل', 'فَوَا': 'فَوَاعِل' } };
const PASSIVE = 'فُعِل فُعِّل أُفْعِل فُعْلِل'.split(' ').map(w => w.normalize('NFC'));
// every pattern that the letters and the harakat allow
export function outcomes(word, root, verb, four = false) {
  const [x, y, y2] = root; if (!four && y && y === y2 && [...root].length === 3 && new RegExp(`${x}[اوي]?${y}[اوي]?${x}[اوي]?${y}`).test((word || '').replace(/[\u064b-\u0652\u0670]/g, ''))) { const o = outcomes(word, x + y + x + y, verb); return 'اوي'.includes(x) ? [...new Set([...o, ...outcomes(word, root, verb, true)])] : o; }      // زَغْزَغَ, which the books put under زغغ, has a root of four and is فَعْلَلَ
  const R = [...root].map(plain), L = read(word || ''), z = L.length - 1, n = R.length; if (n < 3 || n > 5 || z < 1) return [];
  for (let i = 0; i < z; i++) if (!L[i].v && !long(L[i], L[i - 1]) && !(i === 0 && L[i].c === 'ا')) return [];
  const out = [], weak = c => c === 'و' || c === 'ي', end = (i, v) => (i === z ? '' : v), put = (l, i, c) => c + (l.d ? D : '') + (i === z ? '' : long(l, L[i - 1]) ? (c === l.c ? '' : O) : i ? l.v : l.v || I);
  // i: a letter of the word. k: a letter of the root. s: the pattern so far
  const walk = (i, k, s) => {
    if (i > z) { if (k === n) out.push(s); return; } const l = L[i], b = L[i - 1], c = plain(l.c), first = b && plain(b.c) === R[0], head = s.slice(0, -1);
    const near = k > 0 && n === 3 && k < n && c !== R[k] && (weak(c) && weak(R[k]) && !(k === 1 && long(l, b)) || k === 2 && weak(c) && R[k] === 'ء' || k === 1 && c === 'و' && R[k] === 'ء' && long(l, b));      // شَجْوَاء of شجي: the books and the root lists write the last letter now with و, now with ي
    if (k < n && (c === R[k] || near)) {
      // بَلِيّ is فَعِيل, and أُبُوَّة is فُعُولَة
      if (k === 2 && n === 3 && l.d && weak(c) && b.v === (c === 'و' ? U : I) && !(i === z && s === 'فَاعِ')) walk(i + 1, k + 1, (/^مَفْعِ$/.test(s) ? s.slice(0, -1) + U + 'و' : s + c) + 'ل' + end(i, l.v)); else walk(i + 1, k + 1, s + put(l, i, 'فعللل'[k]));
      // two letters of the root in one: مَدّ is فَعْل, مَحَبَّة is مَفْعَلَة and أَلَبّ is أَفْعَل
      if (l.d && k === 1 && n === 3 && R[2] === R[1] && first) walk(i + 1, 3, i > 1 ? (s.at(-3) === O ? s + 'ع' + A + 'ل' + end(i, l.v) : `${head}${O}ع${b.v}ل${end(i, l.v)}`) : verb ? `ف${A}ع${A}ل${end(i, l.v)}` : `ف${b.v}ع${O}ل${end(i, l.v)}`);
    }
    if (l.d && k === 1 && n === 3 && c === R[1] && R[2] === R[1] && !first) { const w = DOUBLE[verb ? 'v' : 'n'][s]; if (w) walk(i + 1, 3, w + end(i, l.v)); }      // حَادّ is فَاعِل, and اِمْتَدَّ is اِفْتَعَلَ
    if (n === 3 && weak(R[k] || '') && i > 1 && !l.d) {
      if (k === 2 && i === z - 1 && l.c === 'ا' && L[z].c === 'ة' && b.v === A) walk(i + 1, 3, s + 'ل' + A);                 // وَصَاة is فَعَلَة
      if (k === 2 && i === z && (l.c === 'ا' || l.c === 'ى') && b.v === A) walk(i + 1, 3, s + 'ل');                  // مَأْتَى is مَفْعَل
      if ((k === 2 || k === 1 && l.v === I) && c === 'ء' && b.c === 'ا') walk(i + 1, k + 1, s + put(l, i, 'فعل'[k]));     // بِنَاء is فِعَال, and بَائِع is فَاعِل
      if (k === 1 && l.c === 'ا' && first && b.v === A && i < z) { const t = head, f = s.at(-3) === O ? A : O; if (/^إ|^اِسْتِ/.test(s)) { if (L[z].c === 'ة') walk(i + 1, 2, `${t}${f}ع${A}ا`); } else if (f === O || !/^مُ/.test(s)) walk(i + 1, 2, `${t}${f}ع${A}`); }      // مَآل is مَفْعَل, and إِبَاحَة is إِفْعَالَة
    }
    if (k === 1 && n === 3 && weak(R[1]) && first && long(l, b) && i < z) {
      if (l.c === 'ي' && /^مُ(?:سْتَ)?فِ$/.test(s)) walk(i + 1, 2, `${head}${O}ع${I}`);                                                                       // مُقِيم is مُفْعِل
      if (l.c === 'و' && s === 'مَفُ') walk(i + 1, 2, `${head}${O}ع${U}${L[z].c === 'ة' ? '' : 'و'}`);                                                       // مَصُون is مَفْعُول, and مَعُونَة is مَفْعُلَة
    }
    if (k === 1 && n === 3 && R[1] === R[2] && l.d && c === R[1] && s === 'مُفَا' && L[z].c === 'ة' && i === z - 1) walk(i + 1, 3, 'مُفَاعَلَ');                      // مُشَادَّة is مُفَاعَلَة
    if (k === 0 && n === 3 && verb && R[0] === 'و' && i === 1 && /^[يتنأ]َ$/.test(s) && c === R[1] && l.v === I) walk(i + 1, 2, `${s}ف${O}ع${I}`);         // يَعِد is يَفْعِل
    if (k === 1 && n === 3 && weak(R[1]) && l.c === 'ا' && i === 1 && first && !verb) walk(i + 1, 2, `ف${A}ع${A}`);                                             // بَاب is فَعَل
    // اِتَّخَذَ of ءخذ and اِطَّرَدَ of طرد are اِفْتَعَلَ: the ت went into the letter beside it
    if (k === 0 && n === 3 && l.d && l.v && /^(?:ا|مُ)/.test(s) && i === 1 && (c === 'ت' && 'ءوي'.includes(R[0]) || c === R[0] && 'طدظتث'.includes(c))) walk(i + 1, 1, `${s}ف${O}ت${l.v}`);
    if (k === 0 && l.c === 'ي' && b?.v === I && long(l, b) && (weak(R[0]) || R[0] === 'ء' && s === 'إ' + I)) walk(i + 1, 1, `${s}ف${O}`);                                 // إِيدَاع is إِفْعَال
    if (l.c === 'ي' && k === n - 1 && i === z - 1 && R[k] === 'ء' && L[z].c === 'ء' && long(l, b) && s.endsWith('اعِ')) return walk(i + 1, k, s);      // خَاسِيء, as some print خَاسِئ
    const add = /[ءأإؤئاتسلمنهويىة]/.test(l.c);
    if (k > 1 && c === R[k - 1] && c !== R[k - 2] && !weak(c) && !(c === 'ن' && k === n && long(b, L[i - 2]))) walk(i + 1, k, s + put(l, i, 'فعللل'[k - 1])); else if (k === 1 && c === R[0] && c !== 'ت') return;
    if (add && !(k > 0 && k < n && c === R[k] && !weak(c) && !(c === 'ت' && k === 1))) walk(i + 1, k, s + put(l, i, l.c));      // سَمَامِير of س م ر is فَعَاعِيل
  };
  walk(0, 0, ''); return [...new Set(out.map(w => w.normalize('NFC').replace(/ا$/, 'ى').replace(/ل\u0652ل/g, 'ل\u0651').normalize('NFC').replace(/^(مُ(?:سْتَ)?ف)\u0650ع\u0652/, '$1\u0652ع\u0650')).map(w => (L[z].c === 'ي' ? w.replace(/^(تَفَاع|تَفَع)\u0650(\u0651?ل)$/, '$1\u064f$2') : w)).filter(possible))];
}
// the place of a pattern in the list. One that a known pattern makes with a ة, or with the يّ of what belongs to a thing, is as good as known: مُقَنَّعِيَّة
const rank = w => { const M = all(), at = M.get(w); if (at !== undefined) return at; const b = w.replace(new RegExp(`${A}(${D}?)ة$`), '$1').replace(new RegExp(`${I}ي${D}$`), ''); return b !== w ? 1e4 + (M.get(b) ?? M.get(b + A + 'ة') ?? 1e5) : 1e5; };
function find(word, root, verb, raw) {
  const o = outcomes(word, root, verb), l = o.filter(w => rank(w) < 1e5 || (verb && PASSIVE.includes(w))).sort((a, b) => rank(a) - rank(b)); if (raw) raw.push(...o);
  return /^آ/.test(word) && l[0] === 'فَاعَل' ? (verb ? '' : 'أَفْعَل') : l[0] || '';
}
