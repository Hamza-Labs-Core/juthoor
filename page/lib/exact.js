// A word that comes with its harakat opens exactly itself: by a tap, an address or a search. This file holds how the Quran's spelling is turned into today's, and when a reading is the word that was written.
const M = '[\u064b-\u0652]', plainHamza = s => s.replace(/آ/g, 'ءَا').replace(/[أإؤئ]/g, 'ء');
export const UTHMANI = /[\u0640\u0653-\u0655\u0670\u0671\u06d6-\u06ed]/, HARAKA = /[\u064b-\u0652\u0670]/;
// the seat of a hamza that the Quran writes on the line or over a stroke: مَسْـُٔولًا is مَسْؤُولًا
function seat(t) {
  return t.replace(/ء/g, (_, i) => {
    const own = t[i + 1] === '\u0651' ? t[i + 2] : t[i + 1], before = t.slice(0, i), p = before.match(/([\u0621-\u064a])([\u064b-\u0652]*)$/), last = i + 1 >= t.length || /^[\u064b-\u0652]+$/.test(t.slice(i + 1)); if (!p || (before.length && /^[وفبلكس][\u064e\u0650]$/.test(before) && t[i + 2] !== undefined)) return own === '\u0650' ? 'إ' : 'أ';
    const v = p[2].match(/[\u064e-\u0650]/)?.[0] || '', long = !v && 'اوي'.includes(p[1]); if (last) return v === '\u0650' ? 'ئ' : v === '\u064f' ? 'ؤ' : v === '\u064e' ? 'أ' : 'ء'; if (own === '\u0650' || v === '\u0650' || (p[1] === 'ي' && !/[\u064b-\u0651]/.test(p[2]))) return 'ئ'; if (own === '\u064f' || v === '\u064f') return 'ؤ'; if (long) return 'ء'; return 'أ'; });
}
// ٱلصَّلَوٰةَ is الصَّلَاةَ, يَٰقَوْمِ is قَوْمِ after يا. A word without the Quran's signs stays as it is
export function modern(w) {
  w = w.normalize('NFC').replace(/(?<=[\u064e\u0651])آ(?=$|[ءأؤئ]|[\u0621-\u064a][\u064b-\u0650]?\u0651)/g, 'ا'); if (!UTHMANI.test(w) && !/(?<!ا)ء\u064eا|ى[\u064b-\u0652]/.test(w)) return w;
  let t = w.replace(/آ/g, 'ا').replace(/ى([\u064b-\u0652]*)[\u0654\u0655]/g, 'ئ$1').replace(/\u0653/g, '');
  t = t.replace(/\u0640?(\u06e7|\u06e6(?=[\u064b-\u0652\u0670]*[\u0621-\u064a]))/g, 'ي').replace(/([ىي]\u0650)\u06e6$/, '$1ي').replace(/\u06e5(?=[\u064b-\u0652]*[\u0621-\u064a])/g, 'و').replace(/\u06e8/g, 'ن')
    .replace(/\u0670?ؤ\u064fا\u06df$/, m => (m[0] === '\u0670' ? 'اءُ' : 'أُ')).replace(/و\u0670ا\u06df?/g, 'ا').replace(/([\u064e]?)و\u0670/g, '$1ا').replace(/(?<=وا?\u064e)ا\u06df$/, '').replace(/ا\u06df(?=[\u0621-\u064a])/g, (m, i, s) => (/م\u0650$/.test(s.slice(0, i)) ? 'ا' : ''))
    .replace(/[\u06d6-\u06ed]/g, '').replace(/\u0640([\u064b-\u0652]*)[\u0654\u0655]([\u064b-\u0652]*)/g, 'ء$1$2').replace(/([\u064b-\u0652]*)[\u0654\u0655]([\u064b-\u0652]*)/g, 'ء$1$2').replace(/\u0640/g, '');
  t = t.replace(/\u064e?\u0670\u0652?(?=ؤ\u064fا$)/, '\u064eا').replace(/اؤ\u064fا$/, 'اءُ').replace(/^((?:[وف]\u064e)?)ي\u064e\u0670(?=[\u0621-\u064a\u0671])/, '$1').replace(/^((?:[وفبلكأ][\u064e\u0650])*)ه\u064e\u0670(?=[ذهؤتن]|ك\u064eذ)/, '$1هَ').replace(/ذ\u064e\u0670(?=ل)/g, 'ذَ').replace(/(?<=إ\u0650)ل\u064e\u0670(?=ه)|(?<=^(?:[وف]\u064e)?)ل\u064e\u0670(?=ك\u0650ن)/g, 'لَ').replace(/(أ\u064fو)ل\u064e\u0670(?=ئ)/, '$1لَ').replace(/ح\u0652م\u064e\u0670/, 'حْمَ');
  t = t.replace(/ى\u0670(?=[\u0621-\u064a])/g, 'ا').replace(/ى\u0670/g, 'ى').replace(/(?<!\u0650|ي[\u064b-\u0652]*)(?:ء\u064e\u0670|ء\u064eا)/g, 'آ').replace(/\u0670/g, 'ا').replace(/ى(?!$)/g, 'ي').replace(/ى$/, (m, i, a) => (/\u064e\u0651?$/.test(a.slice(0, i)) ? 'ى' : 'ي')).replace(/ٱل[\u064e\u0651]{2}ي\u0652/, 'اللَّيْ').replace(/ٱل[\u064e\u0651]{2}ا(?=[ءئت])/, 'اللَّا').replace(/ٱ/g, 'ا');
  t = t.replace(/ل([\u064b-\u0652]*)ا([\u064b-\u0652]*)ء/, (m, a, b, i) => (/^ا$|[اوفب][\u064b-\u0652]*ا$/.test(t.slice(0, i)) && a.length > 1 ? 'لْآ' : m));
  return seat(t.replace(/^([\u0621-\u064a][\u064b-\u0650]?)\u0651/, '$1')).replace(/أ\u064eا/g, 'آ').normalize('NFC');
}
// each letter with what is said of it. s: a vowel or a sukun is written on it
const letters = s => { const t = plainHamza(s.normalize('NFC')).replace(/ٱ/g, 'ا').replace(/([\u064b-\u0650])\u0651/g, '\u0651$1').replace(/وا\u0652?$/, 'و').replace(/\u064e?\u0670/g, '\u064e').replace(/ى/g, (m, i, a) => (i === a.length - 1 && a[i - 1] !== '\u0650' ? 'ا' : 'ي')), l = [...t.matchAll(/([\u0621-\u063a\u0641-\u064a])([\u064b-\u0652]*)/g)].map(m => ({ c: m[1], d: m[2].includes('\u0651'), v: m[2].match(/[\u064b-\u0650\u0652]/)?.[0] || '' })); l.forEach((x, i) => { const y = l[i + 1]; if (y && y.c === 'ا' && !y.v && !x.v) x.v = '\u064e'; }); if (l[0]) l[0].d = false; return l; };
const JOINED = /^(?:ه|ها|هم|هن|هما|ك|كم|كن|كما|نا|ي|ني|هو|همو|كمو)$/, LONG = { ا: '\u064e', و: '\u064f', ي: '\u0650' };
// 3: the word as it was written. 2: the same, but for the harakah of its ending, at its end or before a pronoun: رَبُّنَا and رَبَّنَا. 1: the same as far as the harakat that are written say. 0: another word
// own: the word that is read has nothing joined to it, so the ك of مَلِك is its own and no pronoun
export function same(asked, read, own = false) {
  const a = letters(asked), b = letters(read), z = a.length - 1; if (z < 0 || b.length !== a.length) return 0; let r = 3;
  for (let i = 0; i <= z; i++) {
    const x = a[i], y = b[i], next = a[i + 1]; if (x.c !== y.c) return 0; if (!i && x.c === 'ا') continue; const after = a[i - 1]?.c === 'ل' && i < 4 && i > 1 && /[ال]/.test(a[i - 2].c);      // the letter that ال or لل runs into. A word's own first ل doubles nothing: لَهَّب is not لَهَب
    if (x.d !== y.d) { if (i === z) r = Math.min(r, 1); else if (!after || (x.d && y.v === '\u0652')) { if (x.v || x.d) return 0; r = 1; } }
    if (x.v === y.v) continue; const end = i === z || (i === z - 1 && next.c === 'ا' && (x.v === '\u064b' || y.v === '\u064b')), joined = !own && !end && JOINED.test(a.slice(i + 1).map(q => q.c).join(''));
    if (end || joined) { r = Math.min(r, 2); continue; } const u = x.v || (LONG[next.c] && !next.v && !next.d ? LONG[next.c] : ''), v = y.v || (LONG[next.c] && !b[i + 1].v && !b[i + 1].d ? LONG[next.c] : '');
    if (u === v || (!u && v === '\u0652') || (!v && u === '\u0652')) continue; if (!u || !v) { r = Math.min(r, 1); continue; } return 0;
  }
  return r;
}
// the reading, with the harakat that were written: only its ending can differ
// full: where the one who wrote the word left a harakah or a shadda out, that of the reading stands: دمِيرِيّ is shown and read out as دَمِيرِيّ. Not at its end, which the sentence gives
export function dress(a, asked, full) {
  if (full) { const own = [...a.segs.map(s => s.t).join('').normalize('NFC').matchAll(/([^\u064b-\u0652\u0670])([\u064b-\u0652\u0670]*)/g)], his = [...asked.normalize('NFC').matchAll(/([^\u064b-\u0652\u0670])([\u064b-\u0652\u0670]*)/g)]; if (own.length === his.length) asked = his.map(([l, c, m], i) => i === his.length - 1 || /[\u064b-\u0650\u0652\u0670]/.test(m) || own[i][1] !== c ? l : (c + m + (m ? own[i][2].replace('\u0651', '') : own[i][2])).normalize('NFC')).join(''); }
  const n = s => s.replace(/[\u064b-\u0652\u0670]/g, '').length; if (n(asked) !== n(a.segs.map(s => s.t).join(''))) return a; const l = [...asked.matchAll(/([^\u064b-\u0652\u0670])([\u064b-\u0652\u0670]*)/g)]; let i = 0;
  const segs = a.segs.map(s => { const k = n(s.t), t = l.slice(i, i + k).map(m => m[0]).join(''); i += k; return { ...s, t }; }); return { ...a, segs, diac: segs.map(s => s.t).join('') };
}
