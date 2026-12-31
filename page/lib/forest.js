// Where every root stands in the forest. Roots keep the order of the alphabet; in each few, the ones with most words stand in front.
export const LETTERS = 'ءبتثجحخدذرزسشصضطظعغفقكلمنهوي', CLEARING = 360;
// How tall a tree stands is told by its words alone, over a wide range: a root with no known word is a seedling, one word a sapling as high as a hand, and the richest a giant fourteen times that.
export const sizeOf = (words, books) => words ? .045 + .055 * Math.min(words, 80) ** .7 + .0082 * Math.max(0, words - 80) : .06 + .02 * Math.min(books, 14) / 14;
// The forest is seen from a little above, as the ground of a word is: it runs back from the cut edge to the hills. VIEW: how high the hills begin over the edge. BACK: how far up that ground the rows behind stand, and how far a tree may stand from its row.
// What is further is smaller, but less than the eye would have it, so that a rich root stands above poor ones wherever it is
export const VIEW = 262, BACK = [0, .33, .62], STRAY = [0, .09, .08], TALL = [450, 360, 285], GIANT = 1.45;
const ROW = [0, 1, 0, 2, 1, 0, 2, 0];                // in each eight, by the number of words: the front has the greatest, a middling one and small ones, so every part of the forest shows them all
// How far to the side a tree must stand of one in front of it, for its foot and the name under it to be seen: clear of the crown where the name is as high as the crown, and of the trunk else
const hides = (front, t) => { const h = TALL[front.row] * front.size, low = front.back * VIEW, name = t.back * VIEW - 14; return t.row === front.row ? 62 : name > low + h * .36 - 14 && name < low + h + 8 ? h * .4 * front.girth + 26 : 34; };
export function layout(list) {                       // list: [root, words, books] -> { w, items: [{ root, words, row, x, size, girth, lean, back }] }, x from the start of the grove
  const items = []; let x = CLEARING;
  for (let i = 0; i < list.length; i += 8) {
    const six = list.slice(i, i + 8).map(([root, words, books], n) => ({ root, words, n, size: sizeOf(words, books) })), rank = [...six].sort((a, b) => b.size - a.size || a.n - b.n); rank.forEach((t, r) => { t.row = ROW[r]; const h = [...t.root].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 9973, 7); t.girth = (.84 + .3 * (h % 97) / 97) * (1 - .24 * Math.min(1, Math.max(0, t.size - .45) / .7)); t.lean = ((h % 61) / 61 - .5) * .13; t.back = BACK[t.row] + STRAY[t.row] * ((h % 83) / 41 - 1); });   // trees of one height differ in girth and lean
    const need = t => Math.max(t.root.length > 3 ? 124 : 108, TALL[0] * t.size * .66 * t.girth + 34), front = six.filter(t => !t.row), w = Math.max(front.reduce((s, t) => s + need(t), 0), 96 * six.length * .55); let at = 0; const all = front.reduce((s, t) => s + need(t), 0);
    front.forEach((t, k) => { t.x = x + at + need(t) / 2 + (w - all) * (k + .5) / front.length; at += need(t); });
    // those behind stand where the front leaves room, the smallest first, for they are the easiest to hide
    const put = [...front], back = six.filter(t => t.row).sort((a, b) => a.size - b.size); for (const t of back) { let best = -1e9; for (let k = 0; k < 24; k++) { const X = x + w * (k + .5) / 24, free = Math.min(...put.map(q => Math.abs(q.x - X) - (q.back < t.back ? hides(q, t) : hides(t, q)))), v = Math.min(free, 90) - Math.abs(X - x - w * (t.n + .5) / six.length) * .12; if (v > best) { best = v; t.x = X; } } put.push(t); }
    items.push(...six); x += w;
  }
  return { w: x, items };
}
