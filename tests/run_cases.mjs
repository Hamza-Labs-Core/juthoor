// Hand-written expectations. Roots are compared as join keys (hamza and final-weak folded).
import fs from 'node:fs'; import { morph } from './node.mjs'; import { rootKey, dediac } from '../page/morph.js';
const was = fs.existsSync(new URL('../page/data/s/old.json', import.meta.url)) ? JSON.parse(fs.readFileSync(new URL('../page/data/s/old.json', import.meta.url), 'utf8')).old : {};      // roots that were none, and where their entries went (texts/roots.tsv)
const { cases } = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const I = new URL('../page/data/s/index.json', import.meta.url), text = fs.existsSync(I), at = new Map(text ? JSON.parse(fs.readFileSync(I, 'utf8')).r.map(r => [r[0], r]) : []);
if (!text) console.log('No dictionary text in page/data/s: checking the word analysis only.');
let ok = 0, first = 0; const rows = [];
for (const [w, cat, want, x] of cases) {
  const r = (await morph.analyze(w)).list, ks = r.map(a => a.key), k = want.map(rootKey), why = [];
  for (let i = 0; i < k.length; i++) if (k[i] ? !ks.includes(k[i]) : !r.some(a => !a.key && !a.x)) why.push('missing ' + (want[i] || 'rootless reading'));
  if (x.lex && !r.some(a => dediac(a.lex) === dediac(x.lex) && k.includes(a.key))) why.push('lemma ' + x.lex);
  if (x.min && r.length < x.min) why.push(`${r.length} readings, wanted ${x.min}`);
  if (x.max && r.length > x.max) why.push(`${r.length} readings, wanted at most ${x.max}`);
  if (x.only && r.some(a => dediac(a.lex) !== x.only)) why.push('other lemmas kept');
  if (x.segs && !r.some(a => a.segs.map(s => dediac(s.t)).join() === x.segs.join())) why.push('segments ' + r[0]?.segs.map(s => dediac(s.t)).join('+'));
  if (text) for (const q of k) if (q && !at.has(was[q] || q)) why.push('no dictionary entry for ' + q);
  const books = k.filter(Boolean).map(q => { let n = 0, m = at.get(q)?.[2] || 0; while (m) { n += m & 1; m >>= 1; } return n; });
  if (!why.length) ok++; if (k.includes(ks[0] || '')) first++;
  rows.push({ word: w, kind: cat, pass: !why.length, why: why.join('; '), first: r[0] ? `${r[0].diac} (${r[0].root || '-'}${r[0].x ? ', ' + r[0].x : ''})` : 'nothing', readings: r.length, books: books.join('/') });
}
console.log(`${ok} of ${cases.length} pass; a wanted root is first in ${first}`);
for (const r of rows) if (!r.pass) console.log('FAIL', r.word, '|', r.kind, '|', r.why, '| first:', r.first);
fs.writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify({ passed: ok, total: cases.length, first, rows }, null, 1));
