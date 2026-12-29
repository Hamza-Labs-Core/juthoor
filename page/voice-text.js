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
    m = m.replaceAll(SUKUN, ''); const next = L[i + 1], bare = next && !next[1].replaceAll(SUKUN, ''), last = i === n - 1;
    if (!/[\u064b-\u0650\u0670]/.test(m) && next) {
      if ((/[اى]/.test(next[0]) && bare || next[0] === 'ة') && !/[اىآ]/.test(c)) m += A; else if (i === 0 && c === 'إ') m += I;
      else if (next[0] === 'و' && bare && !has(i + 1).includes(SUKUN) && i > 0 && !/[اىآويأ]/.test(c)) m += U; else if (next[0] === 'ي' && bare && !has(i + 1).includes(SUKUN) && i > 0 && !/[اىآويأ]/.test(c)) m += I;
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
export const nameOf = (v, text) => digest([v.maker, v.model, v.voice, v.version, text].join('\n'));
