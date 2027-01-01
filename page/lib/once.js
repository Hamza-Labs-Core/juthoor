// A verse, a hadith or a line of poetry stands once, with every book that quotes it: also where one book gives only a part of it, spells it another way, or has it under another root of the word.
// The list keeps its length, since the meanings point to places in it: one that stands under another has dup, the place of that one
const letters = s => s.replace(/[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/g, ''), plain = s => letters(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئء]/g, ''), words = s => plain(s).match(/[\u0621-\u064a]+/g) || [], bones = s => words(s).join('').replace(/[اوي]/g, '');
const text = x => [].concat(x.t).join(' ');
// how much of the shorter one stands in the longer one, in the same order
const held = (a, b) => { const [x, y] = a.length <= b.length ? [a, b] : [b, a]; let row = new Uint16Array(y.length + 1); for (const w of x) { let d = 0; for (let j = 1; j <= y.length; j++) { const up = row[j]; row[j] = w === y[j - 1] ? d + 1 : Math.max(up, row[j - 1]); d = up; } } return row[y.length]; };
export function once(all) {
  const main = [], by = new Map(), join = (i, j) => {
    const x = all[i], y = all[j], n = x.r.length, same = text(x) === text(y); y.dup = i; x.near = Math.min(x.near ?? 2, y.near ?? 2);
    const fresh = []; y.r.forEach((p, k) => { const at = x.r.findIndex(q => q[0] === p[0] && q[1] === p[1] && q[2] === p[2]); fresh[k] = at; if (at < 0) { fresh[k] = x.r.length; x.r = [...x.r, p]; } });
    if (x.k === 'q') x.w = [...new Set([...x.w || [], ...y.w || []])].sort((a, b) => a - b); else if (!same && x.r.length > n) x.v = [...x.v || [], [fresh.filter(k => k >= n), y.t]];
    for (const [k, w] of y.v || []) { const to = [].concat(k).map(q => fresh[q]).filter(q => q !== undefined && q >= n); if (to.length) x.v = [...x.v || [], [to, w]]; }
    if (y.e) x.e = [...x.e || [], ...y.e.filter(e => !(x.e || []).some(o => o.t === e.t))]; if (y.g) x.g = [...new Set([...x.g || [], ...y.g])]; if (!x.by && y.by) x.by = y.by.map(([who, at]) => [who, Array.isArray(at) ? at.map(k => fresh[k] ?? k) : at]); if (!x.by && !x.bn && y.bn) x.bn = y.bn; if (y.here) x.here = y.here; if (x.r.length) delete x.added; };
  // the longer one speaks for both, and of two that are as long the one that more books quote
  const order = all.map((x, i) => i).filter(i => all[i]).sort((a, b) => (all[b].k === 'q') - (all[a].k === 'q') || text(all[b]).length - text(all[a]).length || all[b].r.length - all[a].r.length || a - b);
  for (const i of order) {
    const x = all[i]; delete x.dup; let j = -1; if (x.k === 'q') { const k = x.s + ':' + x.a; j = by.get(k) ?? -1; if (j < 0) by.set(k, i); }
    else { const w = x.ws = words(text(x)), halves = x.k === 'p' ? [].concat(x.t).map(bones).filter(h => h.length > 8) : []; for (const h of halves) if (by.has('p' + h)) j = by.get('p' + h);
      if (j < 0) for (const m of main) { const y = all[m]; if (y.k !== x.k) continue; const least = Math.min(w.length, y.ws.length), n = least < 3 ? 0 : held(w, y.ws); if ((least === 2 && w.join() === y.ws.join()) || n >= 3 && n >= least * (least < 5 ? 1 : x.k === 'p' ? .75 : .8)) { j = m; break; } }
      if (j < 0) main.push(i); for (const h of halves) if (!by.has('p' + h)) by.set('p' + h, j < 0 ? i : j); }
    if (j >= 0) join(j, i); }
  for (const x of all) if (x) delete x.ws; return all;
}
