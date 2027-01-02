// What is really said for a word, and the name its sound is kept under. The page, the Worker and the build all use this one file, so one sound is never made twice.
// At a stop the last short vowel or tanwin is not said
export const atRest = w => w.replace(/[\u064b\u064c\u064d\u064e\u064f\u0650]+$/, '').replace(/\u064b(?=[اى]$)/, '\u064e');
// A lone letter with a short vowel is often read as the name of the letter, so its vowel is cut short with a hamza, as a speaker stops it: تَ is given as تَأْ, إِ as إِئْ
const STOP = { '\u064e': 'أ\u0652', '\u064f': 'ؤ\u0652', '\u0650': 'ئ\u0652' };
export const alone = t => /^[\u0621-\u064a]\u0651?[\u064e\u064f\u0650]$/.test(t) ? t + (/^[أء]\u064e/.test(t) ? 'ء\u0652' : STOP[t.at(-1)]) : t;

const LETTER = /[\u0621-\u063a\u0641-\u064a\u0671]/, MARK = /[\u064b-\u0652\u0670]/, SHADDA = '\u0651', SUKUN = '\u0652', A = '\u064e', U = '\u064f', I = '\u0650';
export const MOST = 24;                           // letters. The longest words of the books have fewer, and a verse has more
// One spelling for one sound: عالَم and عَالَم, عَلْم and عَلم come out the same, with every mark written. '' when it is not one Arabic word.
export function full(word) {
  const s = String(word ?? '').normalize('NFC').replace(/\u0640/g, '').trim(), L = [];
  for (const c of s) { if (LETTER.test(c)) L.push([c, '']); else if (MARK.test(c) && L.length) L.at(-1)[1] += c; else return ''; }       // a space, a digit or another script: not one word
  if (!L.length || L.length > MOST) return '';
  const has = i => L[i]?.[1], n = L.length, art = ['ا', 'ٱ'].includes(L[0][0]) && L[1]?.[0] === 'ل' && has(2)?.includes(SHADDA) && !/[\u064e-\u0651]/.test(has(1)) ? 1 : -1;        // the ل of الشَّمس is silent
  return L.map(([c, m], i) => {
    const own = m.includes(SUKUN) && (!L[i + 2] || /[اىةوي]/.test(L[i + 2][0]) && !L[i + 2][1].includes(SHADDA)); m = m.replaceAll(SUKUN, ''); const next = L[i + 1], bare = next && !next[1].replaceAll(SUKUN, ''), last = i === n - 1, hard = i > 0 && /[وي]/.test(c) && has(i - 1).includes(SUKUN);      // تَرْوي: the و after a sukun is no vowel
    if (!/[\u064b-\u0650\u0670]/.test(m) && next) {
      if ((/[اى]/.test(next[0]) && bare || next[0] === 'ة') && !/[اىآ]/.test(c)) m += A; else if (i === 0 && c === 'إ') m += I;
      else if (own) ;                                                       // نَحْو and سَعْي: the source wrote the sukun
      else if (next[0] === 'و' && bare && !has(i + 1).includes(SUKUN) && i > 0 && (hard || !/[اىآويأ]/.test(c))) m += U; else if (next[0] === 'ي' && bare && !has(i + 1).includes(SUKUN) && i > 0 && (hard || !/[اىآويأ]/.test(c))) m += I;
    }
    if (!m && i > 0 && !last && i !== art && !/[اىآ]/.test(c) && !(c === 'و' && has(i - 1).includes(U) || c === 'و' && !vowel(L[i - 1][1])) && !(c === 'ي' && has(i - 1).includes(I) || c === 'ي' && !vowel(L[i - 1][1]))) m = SUKUN;
    return c + m;
  }).join('').normalize('NFC');
}
const vowel = m => /[\u064e-\u0650]/.test(m);
export const wordText = w => { const t = full(w); return t && full(atRest(t)); };
// A syllable as the page cuts it: a letter with its vowel and at most two letters after it
export const partText = s => { const t = String(s ?? '').normalize('NFC'); if (!/^(?:[\u0621-\u063a\u0641-\u064a]\u0652?[\u064b-\u0651]{0,2}){1,2}(?:[\u0621-\u063a\u0641-\u064a][\u0651\u0652]{0,2}){0,2}$/.test(t)) return ''; const l = t.replace(/[^\u0621-\u064a]/g, '').length; return l > 4 ? '' : alone(t); };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const digest = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
// A new voice, a new version or a corrected spelling gives a new name, so an old sound is never taken for a new one
export const nameOf = (v, text) => digest([v.maker, v.model, v.voice, v.version, text, ...(v.land ? [v.land] : [])].join('\n'));

// A country's own words, read in that country's voice. A code for each country, and ours in the spoken data (EG-cairo stands under EG). Hamsa has voices for these, under the same codes
export const LANDS = { egy: 'EG', pls: 'PS', jor: 'JO', syr: 'SY', leb: 'LB', irq: 'IQ', ksa: 'SA', uae: 'AE', bah: 'BH', qat: 'QA', kuw: 'KW', oma: 'OM' };
// and none for these. Another voice of the site reads their words (spare in site.json)
const OTHERS = { mor: 'MA', alg: 'DZ', tun: 'TN', lib: 'LY', sud: 'SD', yem: 'YE', cha: 'TD', mau: 'MR' }; export const PLACES = { ...LANDS, ...OTHERS };
// the accents of the page's own estimate (sound.js), each as one country
export const GUESS = { egypt: 'egy', levant: 'pls', gulf: 'uae', iraq: 'irq', hijaz: 'ksa', yemen: 'yem', sudan: 'sud', libya: 'lib', morocco: 'mor' };
// Where a source names only a region, a voice from that region reads it. The page still shows the region, never a country
const CODE = Object.fromEntries(Object.entries(PLACES).map(([c, p]) => [p, c])), REGION = { LEV: 'pls', 'LEV-S': 'pls', 'LEV-N': 'syr', GULF: 'uae', BEDAWI: 'ksa' };
// every country of these places, the first named first, and those that have a voice of their own before the others
export const landsOf = at => { const l = at.map(p => CODE[p.split('-')[0]]).filter(Boolean), own = l.filter(c => Object.hasOwn(LANDS, c)); return [...new Set([...(own.length ? own : at.map(p => REGION[p]).filter(Boolean)), ...l])]; };
// A spoken word or a short phrase as it is asked for. گ stays: how it is written depends on the voice (ownText, spareText). '' when it is no such thing
export function landText(c, t) {
  if (!Object.hasOwn(PLACES, c)) return ''; let s = String(t ?? '').normalize('NFC').replace(/[\u0640\u200b-\u200f]/g, '').replace(/ٱ/g, 'ا').replace(/\s+/g, ' ').trim();
  s = s.replace(/ڨ/g, 'گ').replace(/چ/g, 'تش').replace(/پ/g, 'ب').replace(/ڤ/g, 'ف').replace(/\u0652(?= |$)/g, '');
  // a hamza written alone, as the page writes a sound it was given in Latin letters, sits on the letter that the usual spelling gives it: بَءَى as بَأَى
  s = s.replace(/([\u064e-\u0650])\u0651/g, '\u0651$1').replace(/([\u0621-\u064a])(\u0651?)([\u064e-\u0650]?)(\u0652?)ء(\u0651?)([\u064e-\u0650]?)(?=([\u0621-\u064a])?)/g, (all, p, d, v, o, d2, w, n) => { if (!n && !v) return all; const b = v + (n ? w : ''), seat = b.includes('\u0650') ? 'ئ' : b.includes('\u064f') ? 'ؤ' : b.includes('\u064e') && !(/[اوي]/.test(p) && !v) && !(n === 'ا' && w) ? 'أ' : ''; return seat ? p + d + v + o + seat + d2 + w : all; }).normalize('NFC');
  return /^[\u0621-\u063a\u0641-\u064aگ][\u0621-\u063a\u0641-\u0652\u0670گ ]*$/.test(s) && s.length <= 48 && s.replace(/[\u064b-\u0652\u0670 ]/g, '').length > 1 ? s : '';
}
// What a country's own voice is given. The g of Cairo is written ج there. Everywhere else گ stays: Hamsa's voices of Iraq, the Emirates and Palestine say it as a g, by what was measured of five sounds (trial 4, docs/VOICE.md)
export const ownText = (c, t) => !/گ/.test(t) || c !== 'egy' ? t : t.replace(/گ/g, 'ج');
// The spare voices. The formal one says every letter as it is written. It has no g, and a Saudi voice says ق so: g = true asks for that one. Egypt's ج is that g too. Where the word has a real ق beside it, the formal voice reads it after all
export const spareText = (c, t) => { const s = c === 'egy' ? t.replace(/ج/g, 'گ') : t; return !/گ/.test(s) ? { t } : /ق/.test(s) ? { t: t.replace(/گ/g, c === 'egy' ? 'ج' : 'ق') } : { t: s.replace(/گ/g, 'ق'), g: true }; };
