// A place in a book is counted in letters, so vowel marks, note numbers and page marks never move it.
const LETTER = /[\u0621-\u063a\u0641-\u064a]/;
/** String positions [from, to] in a paragraph for letters f to t. Marks after the last letter are kept with it. */
export function spanOf(paragraph, f, t) {
  let n = 0, from = -1, i = 0, code = false;
  for (; i < paragraph.length; i++) {
    if (!LETTER.test(paragraph[i])) continue;
    if (n === f) from = i;
    if (n === t) { let e = i; while (e > 0 && !/[\u0621-\u065f\u0670\u0671]/.test(paragraph[e - 1])) e--; return [from, e]; }
    n++;
  }
  let e = paragraph.length; while (e > 0 && !/[\u0621-\u065f\u0670\u0671]/.test(paragraph[e - 1])) e--;
  return from < 0 ? null : [from, e];
}
