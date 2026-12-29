// Where every root stands in the forest. Roots keep the order of the alphabet; in each few, the ones with most words stand in front.
export const LETTERS = 'ءبتثجحخدذرزسشصضطظعغفقكلمنهوي', CLEARING = 360;
// words: how many words of the root are known; books: how many times the dictionaries open it. A root with no known word is a sapling.
export const sizeOf = (words, books) => words ? .4 + .6 * Math.sqrt(Math.min(words, 40) / 40) : .17 + .12 * Math.min(books, 14) / 14;
export const TALL = [450, 330, 235];
export function layout(list) {                       // list: [root, words, books] -> { w, items: [{ root, words, row, x, size }] }, x from the start of the grove
  const items = []; let x = CLEARING;
  for (let i = 0; i < list.length; i += 8) {
    const six = list.slice(i, i + 8).map(([root, words, books], n) => ({ root, words, n, size: sizeOf(words, books) })), rank = [...six].sort((a, b) => b.size - a.size || a.n - b.n); rank.forEach((t, r) => { t.row = r < 2 ? 0 : r < 5 ? 1 : 2; });
    const rows = [0, 1, 2].map(r => six.filter(t => t.row === r)), need = (l, r) => l.reduce((s, t) => s + Math.max([112, 88, 74][r], TALL[r] * t.size * [.74, .56, .5][r]), 0), w = Math.max(need(rows[0], 0), need(rows[1], 1), need(rows[2], 2));
    rows.forEach((l, r) => { const all = need(l, r), room = w / Math.max(1, l.length); let at = 0; l.forEach((t, k) => { const own = need([t], r); t.x = x + (r ? (k + [0, .32, .8][r]) * room : at + own / 2 + (w - all) * (k + .5) / l.length) + ((t.root.codePointAt(1) || 0) % 7 - 3) * (r ? 4 : 1.5); at += own; }); }); items.push(...six); x += w;
  }
  return { w: x, items };
}
