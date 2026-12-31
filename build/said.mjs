// What the books say, cut for the page. usage: node --max-old-space-size=6000 said.mjs RELATIONS SPOKEN OUT [ids of hidden books, with commas]
// m  the meanings of a root, whole passages, a row each: [word, text, the books by number in base 16, how many books add something, [examples], under which row, other words it explains]. ⟦ ⟧ in a text: words quoted as an example
// p  their places in the books, what each book adds, and whom it quotes: loaded when a reader asks for one of these
// x r d s  examples, relations, dialects and the rest, whole roots        q  where the root stands in the Quran: a word, its places [sura, verse, [words], [their forms]], the forms as written        v  the Quran by sura        a  spoken Arabic, as its thread left it
import fs from 'node:fs'; import path from 'node:path'; import { spanOf } from './spots.mjs'; import { which } from '../page/lib/which.js';
const [, , REL, AM, OUT, HIDE = ''] = process.argv, J = f => JSON.parse(fs.readFileSync(f, 'utf8')), S = JSON.stringify, man = J(REL + '/manifest.json');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const all = f => { const o = {}; for (const n of fs.readdirSync(`${REL}/${f}`).sort()) for (const [k, v] of Object.entries(J(`${REL}/${f}/${n}`))) { const r = k.split('#')[0]; if (!o[r]) o[r] = v; else if (Array.isArray(v)) o[r].push(...v); else o[r].m.push(...v.m); } return o; };
const bare = s => s.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, ''), L = s => bare(s).replace(/[^\u0621-\u063a\u0641-\u064a]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي');
const first = { }, write = (fam, o, cap) => { let cur = {}, z = 0, n = 0; first[fam] = []; const flush = () => { if (!z) return; fs.writeFileSync(`${OUT}/${fam}-${String(n).padStart(4, '0')}.json`, S(cur)); first[fam].push(Object.keys(cur)[0]); n++; cur = {}; z = 0; }; for (const k of Object.keys(o).sort()) { const s = Buffer.byteLength(S(o[k])); if (z && z + s > cap) flush(); cur[k] = o[k]; z += s; } flush(); console.log(fam, n, 'files'); };
// A hidden book: what was quoted from it goes, and where it only agreed with another book its place goes. Meanings keep their numbers, with nothing in the gap.
const H = new Set(HIDE.split(',').filter(Boolean).map(id => { const n = man.books.indexOf(id); if (n < 0) throw Error('no such book: ' + id); return n; })), SECT = ['r', 'd', 's'];
function without(x) {                                   // one thing said, with its places r and the lists that point into them. null when its words are the hidden book's
  if (!x?.r?.length) return x; if (H.has(x.r[0][0])) return null; const at = new Map(); x.r.forEach((p, i) => { if (!H.has(p[0])) at.set(i, at.size); }); if (at.size === x.r.length) return x; const y = { ...x, r: x.r.filter(p => !H.has(p[0])) };
  for (const k of ['a', 'y']) if (Array.isArray(y[k])) { y[k] = y[k].filter(e => at.has(e[0])).map(e => [at.get(e[0]), ...e.slice(1)]); if (!y[k].length) delete y[k]; }
  if (Array.isArray(y.v)) { y.v = y.v.flatMap(([n, w]) => { const l = [].concat(n).filter(i => at.has(i)).map(i => at.get(i)); return l.length ? [[Array.isArray(n) ? l : l[0], w]] : []; }); if (!y.v.length) delete y.v; }
  if (x.k === 'p' && Array.isArray(y.by)) { y.by = y.by.flatMap(([n, l]) => { const k = l.filter(i => at.has(i)).map(i => at.get(i)); return k.length ? [[n, k]] : []; }); if (!y.by.length) delete y.by; }
  return y;
}
const M = all('m'), X = all('x'), O = Object.fromEntries(SECT.map(f => [f, all(f)])); if (H.size) {
  const num = {}; for (const [k, l] of Object.entries(X)) { const to = num[k] = new Map(), out = []; l.forEach((x, i) => { const y = without(x); if (!y) return; if (y.e) { y.e = y.e.map(without).filter(Boolean); if (!y.e.length) delete y.e; } to.set(i, out.length); out.push(y); }); if (out.length) X[k] = out; else delete X[k]; }
  for (const f of SECT) for (const v of Object.values(O[f])) for (const k of Object.keys(v)) if (Array.isArray(v[k])) { v[k] = v[k].map(without).filter(Boolean); if (!v[k].length) delete v[k]; }
  for (const [k, v] of Object.entries(M)) { v.m = v.m.map(m => { const y = without(m); if (y?.x) { y.x = y.x.map(i => num[k]?.get(i)).filter(i => i >= 0); if (!y.x.length) delete y.x; } return y; }); const has = {}; if (v.has.quran) has.quran = v.has.quran; for (const x of X[k] || []) has[x.k] = (has[x.k] || 0) + 1; for (const f of SECT) for (const [s, l] of Object.entries(O[f][k] || {})) if (Array.isArray(l)) has[s] = l.length; v.has = has; for (const x of X[k] || []) if (x.g) { x.g = x.g.filter(i => v.m[i]); if (!x.g.length) delete x.g; } }
}
// With each place the word as it is written there, so that a reader's exact word is found without opening the suras
function withForms(o) {
  const S = {}, word = (s, v, w) => (S[s] ??= J(`${REL}/quran/text/${String(s).padStart(3, '0')}.json`))[v - 1].split(' ')[w - 1];
  for (const l of Object.values(o)) for (const row of l) { const forms = []; for (const p of row[1]) p[3] = p[2].map(w => { const f = word(p[0], p[1], w); let i = forms.indexOf(f); if (i < 0) i = forms.push(f) - 1; return i; }); row[2] = forms; } return o;
}
const count = { rows: 0, only: 0, link: 0, same: 0 }, lite = {}, places = {};
// the coarse words are counted apart, and never in the number on the tab
const spoken = {}; for (const f of fs.readdirSync(AM + '/data/r')) for (const [k, l] of Object.entries(J(`${AM}/data/r/${f}`))) { const c = l.filter(x => x.c).length, ph = l.filter(x => !x.c && x.pos === 'phrase').length, same = l.filter(x => !x.c && x.pos !== 'phrase' && x.fs === 2).length; spoken[k] = [l.length - c - ph - same, same, ph, c]; }
// A short wording that stands whole inside a longer one about the same word is put under it: nothing is lost, and the reader meets it once.
const STOP = new Set('و في من علي الي عن هو هي وهو وهي اي ما ان الذي التي كل ذلك قال وقال يقال ويقال او ا'.split(' ')), plain = s => bare(s).replace(/[⟦⟧]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/[^\u0621-\u064a ]/g, ' '), strip = w => w.replace(/^[وف]?ال/, '').replace(/^ال/, ''), words = s => plain(s).split(/ +/).map(strip).filter(w => w.length > 1 && !STOP.has(w));
// The harakat inside a word make another word: القَحْف never goes under القِحْف. Where one of the two has none, the letters are enough
const head = w => w.trim().split(' ')[0].normalize('NFC').replace(/^[وف]?[\u064b-\u0650]?[اٱ][\u064b-\u0652]?ل\u0652?(?=[\u0621-\u064a])/, ''), one = (a, b) => !a || !b || which(head(a), head(b)) > 0 || which(head(b), head(a)) > 0;
function fold(rows) {
  const by = new Map(); rows.forEach((r, i) => { if (!r || !r[0]) return; const h = strip(plain(r[0]).trim()); (by.get(h) ?? by.set(h, []).get(h)).push([r, i]); });
  const twin = new Map(); rows.forEach((r, i) => { if (!r) return; const k = L(r[1]).replace(/^(وقال|قال|ويقال|يقال|وقيل|قيل|و)/, ''); const at = k.length > 3 ? twin.get(k)?.find(j => one(r[0], rows[j][0])) : undefined; if (at !== undefined) { r[5] = at; count.twin = (count.twin || 0) + 1; } else (twin.get(k) ?? twin.set(k, []).get(k)).push(i); });   // the same letters, with other vowels or none
  for (const [h, l] of by) { if (l.length < 2) continue; const T = l.map(([r]) => { const w = words(r[1]); return { w: ` ${w.join(' ')} `, g: w.slice(w.indexOf(h) + 1).filter(x => x !== h) }; });
    l.forEach(([r], b) => { if (r[5] >= 0) return; const g = T[b].g; if (!g.length || g.length > 12 || g.join('').length < 3 || g.every(x => x.includes(h) || h.includes(x))) return; const s = ` ${g.join(' ')} `, a = T.findIndex((t, a) => a !== b && l[a][0][5] !== l[b][1] && one(l[b][0][0], l[a][0][0]) && t.w.length < 400 && t.w.includes(s) && (t.w.length > T[b].w.length || (t.w.length === T[b].w.length && a < b))); if (a >= 0) r[5] = l[a][1]; });
 }
  rows.forEach((r, i) => { if (!r || r[5] < 0) return; let k = r[5]; const was = new Set([i]); while (rows[k][5] >= 0 && !was.has(k)) { was.add(k); k = rows[k][5]; } r[5] = rows[k][5] >= 0 || k === i || !one(r[0], rows[k][0]) ? -1 : k; if (r[5] >= 0) count.fold = (count.fold || 0) + 1; });
}
for (const [k, v] of Object.entries(M)) {
  const ex = X[k] || [], at = new Map(), gone = new Set(), g2 = new Set(); ex.forEach((x, i) => x.r.forEach(p => { const q = [p[0], p[3], p[4]].join(); (at.get(q) ?? at.set(q, []).get(q)).push([p[5], p[6], i, p.length > 7]); }));
  lite[k] = v.m.map((m, i) => {
    if (!m) { gone.add(i); return 0; }
    count.rows++; const r = m.r[0], cut = []; let t = m.t; for (const [j, c] of m.o || [[r[4], 0]]) { const f = j === r[4] ? r[5] : 0; for (const [a, b, n, on] of at.get([r[0], r[3], j].join()) || []) if (!on && a >= f && b - a > 20) cut.push([c + a - f, c + b - f, n]); }
    if (cut.length) { let last = 1e9; const all = L(m.t).length; let left = all; for (const [a, b] of cut.sort((x, y) => y[0] - x[0] || x[1] - y[1])) { if (b > last || b > all) continue; const s = spanOf(m.t, a, b); if (!s) continue; last = a; left -= b - a; t = t.slice(0, s[0]) + '⟦' + t.slice(s[0], s[1]) + '⟧' + t.slice(s[1]); count.link++; }
      if (left < 26 && !m.h) { count.only++; gone.add(i); return 0; } }   // nothing but "the poet said" is left: it stands among the examples
    return [m.h, t, [...new Set(m.r.map(p => p[0]))].map(b => b.toString(16)).join(''), (m.a || []).length + (m.y || []).length, m.x?.length ? m.x : 0, -1, m.k ? m.k.join(' ') : 0]; });
  fold(lite[k]); lite[k] = lite[k].map(r => { if (r) { if (!r[6]) { r.pop(); if (r[5] < 0) { r.pop(); if (!r[4]) { r.pop(); if (!r[3]) r.pop(); } } } } return r; });
  places[k] = v.m.map(m => m ? [m.r, m.a || 0, m.y || 0] : 0); const has = { ...v.has }; if (spoken[k]) has.am = spoken[k];
  for (const x of ex) { if (x.g) { x.g = x.g.filter(i => !gone.has(i)); if (!x.g.length) delete x.g; } if (x.v && x.k !== 'q') { const own = L([].concat(x.t).join(' ')), had = new Set([own]); x.v = x.v.filter(([, w]) => { const l = L([].concat(w).join(' ')); if (had.has(l)) { count.same++; return false; } had.add(l); return true; }); if (!x.v.length) delete x.v; } }
  lite[k] = { has, n: lite[k].filter(r => r && !(r[5] >= 0)).length, m: lite[k] };
}
// One word that two books print with different letters (texts/spellings.json): where each stands, so the page shows both. tw: [row, word, book, row, word, book]. A pair with a hidden book is left out
for (const [k, a, ab, b, bb] of J(new URL('../texts/spellings.json', import.meta.url)).pairs) {
  const A = man.books.indexOf(ab), B = man.books.indexOf(bb), m = lite[k]?.m; if (A < 0 || B < 0) throw Error('no such book: ' + ab + ' ' + bb); if (!m || H.has(A) || H.has(B)) continue;
  const up = i => { while (m[i]?.[5] >= 0) i = m[i][5]; return i; }, row = (w, b) => up(m.findIndex(r => r && r[2].includes(b.toString(16)) && RegExp('(?<![\u0621-\u064a])[وف]?' + bare(w) + '(?![\u0621-\u064a])').test(bare(r[1])))), i = row(a, A), j = row(b, B);
  if (j < 0) { console.log('spelling not found:', b, 'under', k); process.exitCode = 1; continue; } (lite[k].tw ??= []).push([i < 0 ? j : i, a, A, j, b, B]); count.spellings = (count.spellings || 0) + 1;
}
for (const k in spoken) if (!lite[k]) lite[k] = { has: { am: spoken[k] }, n: 0, m: [] };
write('p', places, 60e3); write('x', X, 60e3); // one word tied to the same other word twice is one line, with the places of both
for (const f of SECT) { const L_ = O[f]; for (const v of Object.values(L_)) for (const k of ['synonym', 'opposite', 'form']) if (v[k]) { const had = new Map(); v[k] = v[k].filter(x => { const id = [L(x.w || ''), L(x.to || ''), x.tr, x.f].join(); const o = had.get(id); if (!o) { had.set(id, x); return true; } o.r.push(...x.r.filter(p => !o.r.some(q => q.join() === p.join()))); count.tied = (count.tied || 0) + 1; return false; }); } for (const [r, v] of Object.entries(L_)) for (const k of ['synonym', 'opposite', 'form']) if (v[k] && lite[r]) lite[r].has[k] = v[k].length; write(f, L_, f === 'd' ? 40e3 : 60e3); } write('q', withForms(all('quran/roots')), 90e3); write('m', lite, 40e3);
for (const f of fs.readdirSync(REL + '/quran/text')) fs.copyFileSync(`${REL}/quran/text/${f}`, `${OUT}/v-${f}`); fs.copyFileSync(REL + '/quran/NOTICE.txt', OUT + '/quran-notice.txt');
for (const d of ['r', 'i', 'w', 'f', 'v']) { for (const f of fs.readdirSync(`${AM}/data/${d}`)) fs.copyFileSync(`${AM}/data/${d}/${f}`, `${OUT}/a${d}-${f}`); } fs.copyFileSync(AM + '/data/manifest.json', OUT + '/ammiya.json'); fs.copyFileSync(AM + '/LICENCES.md', OUT + '/ammiya-licences.txt');
fs.writeFileSync(OUT + '/manifest.json', S(first)); console.log(count, fs.readdirSync(OUT).length, 'files');
