// The address and the title of a word or a root, the same on the page, in the Worker that answers a direct visit, and in the site maps.
// A root is written with spaces between its letters (ك ت ب). Its address is /جذر/كتب, and a word's is /كلمة/كتاب. Two words side by side are written فقير | مسكين, and their address is /قارن/فقير/مسكين
export const isPair = w => / \| /.test(w), isRoot = w => /^\S( \S)+$/.test(w), MARKS = /[\u064b-\u065f\u0670]/g;
export const slug = key => key.replace(/ء/g, 'أ');                       // a root as people write it: أخذ, سأل, قرأ
export const pathOf = w => !w ? '/' : isPair(w) ? '/قارن/' + w.split(' | ').join('/') : isRoot(w) ? '/جذر/' + slug(w.replace(/ /g, '')) : '/كلمة/' + w.replace(/ /g, '_');
export function wordAt(path) {
  let p; try { p = decodeURIComponent(path).normalize('NFC'); } catch { return ''; } const two = /^\/قارن\/([^/\s]{2,40})\/([^/\s]{2,40})\/?$/.exec(p); if (two) return two[1] + ' | ' + two[2]; const m = /^\/(جذر|كلمة)\/([^/]{1,80})\/?$/.exec(p); if (!m) return '';
  return m[1] === 'جذر' ? [...m[2].replace(MARKS, '').replace(/[ _-]/g, '')].join(' ') : m[2].replace(/_/g, ' ').trim();
}
// The speech of the old tribes and regions: /لغات is the list of them, and /لغات/تميم is one (worker/tribes.js)
export const tribePath = n => '/لغات' + (n ? '/' + n.replace(/ /g, '_') : '');
export const tribeAt = path => { let p; try { p = decodeURIComponent(path).normalize('NFC'); } catch { return null; } const m = /^\/لغات(?:\/([^/]{0,40}))?\/?$/.exec(p); return m ? (m[1] || '').replace(/_/g, ' ').trim() : null; };
export const titleOf = w => !w ? 'جذور: معجم عربي على الجذور' : isPair(w) ? `الفرق بين ${w.replace(' | ', ' و')} في المعاجم العربية | جذور` : isRoot(w) ? `معنى ${slug(w.replace(/ /g, ''))} في المعاجم العربية: الجذر ${slug(w)} وكلماته` : `معنى ${w} في المعاجم العربية | جذور`;
// One spelling for words that are said the same: أَنْجَى and أَنْجى, نَجَا and نَجا. What is written only by habit is left out, and so is the last vowel
export const sounds = w => w.normalize('NFC').replace(/([\u064e-\u0650])\u0651/g, '\u0651$1').replace(/\u064e(?=[اىةٰ])/g, '').replace(/\u064f(?=و(?![\u064b-\u0650]))/g, '').replace(/\u0650(?=ي(?![\u064b-\u0650]))/g, '').replace(/\u0652/g, '').replace(/[\u064b-\u0650]+$/, '').replace(/^[اٱ][\u064e-\u0650]/, 'ا')
  .replace(/^ا(?:تت|ئت|ءت|يت|وت)(?=[\u064b-\u0650])/, 'ات\u0651').replace(/\u0651([\u064e-\u0650])/g, '$1\u0651').replace(/ى$/, 'ا');   // اتْتَخَذ and ائْتَخَذ are اتَّخَذ. The same rule stands in build/word_roots.py
