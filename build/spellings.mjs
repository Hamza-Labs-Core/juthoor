// Written words that the page cannot read by itself, each with the word of the lists that it is a form of: وكواسجهم is of كَواسِج. Two words run together are given apart, and a likely slip with the word that was meant.
// usage: spellings.mjs CHECK_DIR WORDS.tsv PART PARTS OUT.tsv       needs a finished page/data. Run the parts side by side, then: sort OUT* | xz -9 > texts/all-words/spellings.tsv.xz
// CHECK_DIR   the small files of the grown list (check.tar.gz): spelling, group, how common from 0 to 5, words as "joined letters+id", note. WORDS.tsv: id, word, layer, standing. Neither is in the repository, and no count of theirs is copied
// out: spelling, w a form of a word | t two words | s a slip, the words
import fs from 'node:fs'; import path from 'node:path';
const [DIR, WORDS, P, N, OUT] = process.argv.slice(2), page = path.join(import.meta.dirname, '../page'), cache = new Map();
const rd = u => { if (!cache.has(u)) { const s = fs.readFileSync(path.join(page, u), 'utf8'); cache.set(u, u.endsWith('.txt') ? s : JSON.parse(s)); } return cache.get(u); }, get = async u => rd(u);
const { Morph } = await import('../page/morph.js'), { look, fileOf, letters } = await import('../page/lib/placed.js');
const R = new Map(), was = rd('data/s/old.json'); R.old = was.old || {}; R.names = new Set(was.names); rd('data/s/roots.txt').split('\n').forEach((l, n) => l.split(' ').forEach(k => R.set(k, [k, n]))); const M = new Morph(async n => rd('data/morph/' + n), R, rd('data/root_fixes.json').fix); await M.init();
const word = new Map(fs.readFileSync(WORDS, 'utf8').split('\n').filter(Boolean).map(l => { const [i, w, layer, far] = l.split('\t'); return [i, [w, layer, far]]; })), LAYER = { book: 0, 'book, brought back': 1, 'more old books': 1, 'modern list': 2, 'seen in the library': 2, modern: 2 }, FAR = { 'made by rule, used in books': 2, 'made by rule, rare in books': 3, 'made by rule, used in modern text': 3, 'made by rule, rare in modern text': 4, 'made by rule, not proven': 5, 'made by rule, not seen': 6 };
const rank = id => { const [w, l, far] = word.get(id), row = (rd(fileOf(w))[letters(w)] || []).find(r => r[0] === w); return (FAR[far] ?? LAYER[l] ?? 4) - (row && parseInt(row[2], 16) ? 1 : 0); };
const out = []; let n = 0; for (const f of fs.readdirSync(DIR).filter((_, i) => i % N === +P)) for (const line of fs.readFileSync(path.join(DIR, f), 'utf8').split('\n')) {
  const [w, g, , ids, note] = line.split('\t'); if (!w || !(ids && +g < 17) && !(note && (g === '9' || g === '17')) || w.length > 30) continue; n++;
  const { list } = await look(M, R, w, get), a = list[0]; if (a && !/^(guess|obj2?)$/.test(a.x)) continue;
  if (note) { out.push([w, g === '9' ? 't' : 's', note.replaceAll('+', ' ')].join('\t')); continue; }
  const l = ids.split(' ').map(x => { const [p, id] = x.includes('+') ? x.split('+') : ['', x]; return word.has(id) ? [p, word.get(id)[0], rank(id)] : null; }).filter(Boolean).sort((x, y) => x[2] - y[2]), seen = new Set(); if (l.length) out.push([w, 'w', ...l.filter(([, x]) => !seen.has(x) && seen.add(x)).slice(0, 2).map(([p, x]) => (p ? p + '+' : '') + x)].join('\t'));
}
fs.writeFileSync(OUT, out.join('\n') + '\n'); console.log(P, n, 'asked', out.length, 'not read by the page');
