// A meaning is told once, with every book that tells it. Here the passages of one word are put together by what they say: each group is one meaning, its first passage the clearest wording of it, and the rest are the other books' own texts, which the page opens when a reader asks for them.
// Nothing is left out: a passage that says no meaning of its own (where the word comes from, a verse, a dispute) is in the last list
import { bare } from './dictionary.js'; import { lineOf, core, bears, POINTS, ABOUT } from './gist.js';
const flat = s => bare(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي'), MARK = /[\u064b-\u0650\u0652]/;
// first: { i, from, end }, the line that the page opens the word with: it has its place among the meanings, also where its passage is headed by another word («كريم» under «الكرم»)
// rows: [head, text, books, ...]. ids: the passages of the word. key: the root. same(a, b): do two words of two lines mean the same? weight(x): how much a word tells
export function senses(rows, ids, { key = '', verb = false, same = (a, b) => a === b, weight = () => 1, first = null } = {}) {
  const told = [], rest = []; for (const i of ids) {
    const [h, t, books] = rows[i], at = h ? t.indexOf(h) : -1, skip = h?.match(/^[وف]\u064e?(?=ال)/)?.[0].length || 0, on = at + (h || '').length, of = t.slice(on, on + 40).match(/^[^:.؛،()⟦⟧]{1,26}(?=:)|^[^:.؛()⟦⟧]{1,20}(?=:)/);
    // «وذرية الرجل: ولده»: what stands before the colon is whose it is, or how it is read
    const plain = at >= 0 && lineOf(t, at + skip, on, key), l = plain || (at >= 0 && of && lineOf(t, at + skip, on + of[0].length, key)), c = l && [...core(plain ? l.t : h + ' ' + t.slice(on + of[0].length + 1, l.end))];
    // a short passage that is nothing but «a: b» is told, also where b is of the same root («استخذ أرضا: اتخذها»)
    if (!l || !c.length || !bears(l.t, key, verb) && !(bare(t).length < 60 && /:/.test(l.t)) || POINTS.test(flat(l.t)) || ABOUT.test(flat(l.t)) || (!plain || !/:/.test(l.t)) && /^(?:[وف]?[بكل](?:ال)|[وف]?لل)/.test(flat(l.t)) && !/^(?:[وف]?[بكل](?:ال)|[وف]?لل)/.test(flat(key)) || /(?:قال|قوله|قول|كقوله)\s+(?:الله|تعالي|عز|سبحانه)|[﴿\[]/.test(flat(l.t))) { rest.push(i); continue; }
    const n = bare(t).length; told.push({ i, from: at + skip, end: l.end, t: l.t, c, w: c.reduce((s, x) => s + weight(x), 0), books: books.length, s: l.s + Math.min(books.length, 4) * 3 + (MARK.test(t.slice(at, at + 60)) ? 6 : 0) + (at < 4 ? 8 : 0) - (n > 400 ? 8 : n > 160 ? 4 : 0) });
  }
  const like = (a, b) => { let n = 0; const [x, y] = a.w <= b.w ? [a, b] : [b, a]; for (const p of x.c) { let m = 0; for (const q of y.c) m = Math.max(m, p === q ? 1 : same(p, q) ? .8 : 0); n += m * weight(p); } return n / (x.w || 1); };
  told.sort((a, b) => b.s - a.s); const out = []; for (const p of told) { let best = null, n = .49; for (const g of out) { const v = Math.max(...g.map((q, k) => like(p, q) - (k ? .15 : 0))); if (v > n) { n = v; best = g; } } if (best) best.push(p); else out.push([p]); }
  if (first && rows[first.i] && !POINTS.test(flat(rows[first.i][1].slice(first.from, first.end))) && !told.some(p => p.i === first.i)) { const t = rows[first.i][1].slice(first.from, first.end), c = [...core(t)], p = { ...first, t, c, w: c.reduce((s, x) => s + weight(x), 0), books: 0, s: 0 }, near = out.map(g => [Math.max(...g.map(q => like(p, q))), g]).sort((a, b) => b[0] - a[0])[0]; if (rest.includes(first.i)) rest.splice(rest.indexOf(first.i), 1); if (near?.[0] > .49) near[1].push(p); else out.push([p]); }
  // a passage without a line of its own goes with the meaning that it opens on all the same
  const left = rest.filter(i => { const [h, t] = rows[i], at = h ? t.indexOf(h) : -1; if (at < 0 || at > 60) return true; const c = core(t.slice(at, at + 200)); const g = out.find(g => g[0].c.filter(x => c.has(x)).reduce((s, x) => s + weight(x), 0) >= g[0].w * .8 && g[0].c.length); if (!g) return true; g.push({ i, from: at, end: at + h.length, t: h, c: [], w: 0, s: 0 }); return false; });
  const many = g => new Set(g.flatMap(p => [...rows[p.i][2]])).size; const says = g => /:/.test(g[0].t) ? 1.5 : 0; out.sort((a, b) => many(b) + says(b) - many(a) - says(a) || b[0].s - a[0].s); return { told: out, rest: left };
}
