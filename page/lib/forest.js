// Where every root stands in the forest. Roots keep the order of the alphabet; in each few, the ones with most words stand in front.
export const LETTERS = 'ءبتثجحخدذرزسشصضطظعغفقكلمنهوي', CLEARING = 360;
// How tall a tree stands is told by its words alone, over a wide range: a root with no known word is a seedling, one word a sapling as high as a hand, and the richest a giant fourteen times that.
export const sizeOf = (words, books) => words ? .045 + .055 * Math.min(words, 80) ** .7 + .0082 * Math.max(0, words - 80) : .06 + .02 * (1 - .8 ** books);
// The forest is seen from a little above, as the ground of a word is: it runs back from the cut edge to the hills. VIEW: how high the hills begin over the edge. BACK: how far up that ground the rows behind stand, and how far a tree may stand from its row.
// What is further is smaller, but less than the eye would have it, so that a rich root stands above poor ones wherever it is
export const VIEW = 262, BACK = [0, .33, .62], STRAY = [0, .09, .08], TALL = [450, 360, 285], GIANT = 1.5;
const ROW = [0, 1, 0, 2, 1, 0, 2, 0];                // in each eight, by the number of words: the front has the greatest, a middling one and small ones, so every part of the forest shows them all
// On a phone the small trees stand nearer to the great ones in height, or a stretch of poor roots is bare grass, and the greatest of each row ends under the title. More words are a taller tree there too, and a root with no known word stays a seedling
export const near = (size, words = 1, row = 0) => [.92, .86, .82][row] * (size / GIANT) ** [.47, .42, .36][row] * (words ? 1 : .5);
// The name under a tree of the rows behind is hidden by a crown in front of it, or runs into another name. Both are told in the same measure as x. wide: half the length of a name, which shrinks less than the trees do in a small window
const nameAt = (t, back) => back * VIEW - 15;
const hidden = (front, t, x, back) => { const h = TALL[front.row] * front.size, up = nameAt(t, back) - front.back * VIEW; return up < h * .34 - 9 || up > h + 5 ? Math.max(0, Math.min(12, 3 + h * .03) + t.wide - Math.abs(front.x - x)) : Math.max(0, h * (front.words ? (up > h * .82 ? .36 : .58) * front.girth : .66) + t.wide - Math.abs(front.x - x)); };
const meets = (o, t, x, back) => Math.abs(nameAt(o, o.back) - nameAt(t, back)) < 19 ? Math.max(0, o.wide + t.wide + 5 - Math.abs(o.x - x)) : 0;
// list: [root, words, books] -> { w, items: [{ root, words, row, x, size, girth, lean, back }] }, x from the start of the grove. phone: for a narrow window
export function layout(list, phone = false) {
  const items = []; let x = CLEARING;
  for (let i = 0; i < list.length; i += 8) {
    const six = list.slice(i, i + 8).map(([root, words, books], n) => ({ root, words, n, size: sizeOf(words, books) })), rank = [...six].sort((a, b) => b.size - a.size || a.n - b.n); rank.forEach((t, r) => { t.row = ROW[r]; if (phone) t.size = near(t.size, t.words, t.row); const h = [...t.root].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 9973, 7); t.wide = (t.root.length * (t.row === 2 ? 6 : 6.8) + 3) * (phone ? 1.3 : 1); t.girth = (.84 + .3 * (h % 97) / 97) * (1 - .24 * Math.min(1, Math.max(0, t.size - .45) / .7)); t.lean = ((h % 61) / 61 - .5) * .13; t.back = BACK[t.row] + STRAY[t.row] * ((h % 83) / 41 - 1); });   // trees of one height differ in girth and lean
    const need = t => Math.max(t.root.length > 3 ? 124 : 108, TALL[0] * t.size * .66 * t.girth + 34), front = six.filter(t => !t.row), least = Math.max(front.reduce((s, t) => s + need(t), 0), 96 * six.length * .55), all = front.reduce((s, t) => s + need(t), 0), before = items.slice(-16); let w, best;
    // the first of them stand clear of the names before them
    { let at = 0; const now = front.map((t, k) => { const q = { ...t, x: x + at + need(t) / 2 + (least - all) * (k + .5) / front.length }; at += need(t); return q; }); let gap = 0, min = 1e9; for (let g = 0; g < 130; g += 10) { let n = g * .1; for (const q of now) for (const o of before) if (o.row) n += hidden({ ...q, x: q.x + g }, o, o.x, o.back); if (n < min) { min = n; gap = g; } } x += gap; }
    // those behind stand where the front leaves room for their names, the smallest first, for they are the easiest to hide, and not beside one of their own height. Where there is no room for all, the few get more of the ground
    for (let wider = 0; wider < (phone ? 9 : 3); wider++) {
      const W = least * (1 + wider * .09); let at = 0, lost = 0; const put = [...before], now = front.map((t, k) => { const q = { ...t, x: x + at + need(t) / 2 + (W - all) * (k + .5) / front.length }; at += need(t); return q; }); put.push(...now);
      for (const t of six.filter(t => t.row).sort((a, b) => a.size - b.size)) { let min = 1e9, q; const by = put.filter(o => Math.abs(o.x - x - W / 2) < W / 2 + 420); for (let k = 0; k < 24; k++) for (let v = -2; v < 3; v += 2) { const X = x + W * (k + .5) / 24, back = BACK[t.row] + STRAY[t.row] * v / 2, me = { row: t.row, words: t.words, size: t.size, girth: t.girth, wide: t.wide, x: X, back }, far = Math.abs(X - x - W * (t.n + .5) / six.length) * .05 + Math.abs(back - t.back) * 20; if (far >= min) continue; let bad = 0, close = 0; for (const o of by) { bad += (o.back < back ? hidden(o, t, X, back) : o.row && o.back > back ? hidden(me, o, o.x, o.back) : 0) + (o.row ? meets(o, t, X, back) : 0); const d = Math.abs(o.x - X); close += Math.max(0, 46 - d) * .2 + Math.max(0, 200 - d) * .1 * Math.min(o.size, t.size) / Math.max(o.size, t.size); if (bad * 4 + far >= min) break; }
          const cost = bad * 4 + close + far; if (cost < min) { min = cost; q = { ...t, x: X, back, bad }; } } lost += q.bad; put.push(q); }
      if (!best || lost < best.lost * .7 - 2) best = { lost, W, put: put.slice(before.length) }; if (lost < 4) break;
    }
    w = best.W; for (const q of best.put) { const t = six.find(t => t.root === q.root && t.n === q.n); t.x = q.x; t.back = q.back; } items.push(...six); x += w;
  }
  return { w: x, items };
}
// The ground is painted in pieces, TILE wide. span: the first and the last that a window of width W at p needs, out of a forest of length total. reaches: whether a grove, { x, w }, reaches into the ground between a and b, for a tree at its edge reaches over the edge; k is the size of a tree
export const TILE = 640, span = (p, W, total) => [Math.max(0, Math.floor((p - TILE * .6) / TILE)), Math.min(Math.ceil(total / TILE) - 1, Math.floor((p + W + TILE * .6) / TILE))];
export const reaches = (g, a, b, k) => g.x - TALL[0] * GIANT * k < b && g.x + (g.w + TALL[0] * GIANT) * k > a;
// A piece is painted only when every grove that reaches into it is there. So a window asks for all of those, and for what lies a little further on either side
export const asks = (g, p, W, total, k) => { const [i, j] = span(p, W, total); return g.x < p + W * 2.5 && g.x + g.w * k > p - W * 1.5 || reaches(g, i * TILE, (j + 1) * TILE, k); };
