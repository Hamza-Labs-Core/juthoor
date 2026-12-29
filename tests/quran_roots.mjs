// Root accuracy against the Quranic Arabic Corpus morphology (GPL; used for measuring only, not shipped).
// usage: node quran_roots.mjs quran-morphology.txt [plain|marked]
import fs from 'node:fs'; import { morph } from './node.mjs'; import { rootKey, dediac } from '../page/morph.js';
const mode = process.argv[3] || 'plain', words = new Map(); let cur = null;
for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) {
  const [loc, t, , f] = l.split('\t'); if (!f) continue; const id = loc.split(':').slice(0, 3).join(':');
  if (cur?.id !== id) { if (cur?.root) add(cur); cur = { id, w: '', root: '', v: false }; }
  cur.w += t; const m = f.match(/ROOT:([^|]+)/); if (m) { cur.root = m[1]; cur.v = /PERF|IMPF|IMPV/.test(f); }
}
if (cur?.root) add(cur);
function add(c) { let w = c.w.replace(/ى\u0670/g, 'ى').replace(/\u0670/g, 'ا'); if (mode === 'plain') w = dediac(w); w = mode === 'plain' ? w.replace(/ٱ/g, 'ا') : c.w; const k = w; const e = words.get(k) || { n: 0, r: new Set(), id: c.id }; e.n++; e.r.add(rootKey(c.root)); words.set(k, e); }
const s = { forms: 0, tokens: 0, top: 0, any: 0, none: 0, topT: 0, anyT: 0, guess: 0, guessOK: 0 }, bad = [], miss = [];
for (const [w, e] of words) {
  const r = (await morph.analyze(w)).list, ks = r.flatMap(x => x.also ? [x.key, rootKey(x.also)] : [x.key]); s.forms++; s.tokens += e.n;
  if (r[0]?.x === 'guess') { s.guess++; if (e.r.has(ks[0])) s.guessOK++; }
  if (!ks.length) { s.none++; miss.push([w, [...e.r].join('/'), e.id]); continue; }
  if (e.r.has(ks[0])) { s.top++; s.topT += e.n; }
  if (ks.some(k => e.r.has(k))) { s.any++; s.anyT += e.n; } else bad.push([w, [...e.r].join('/'), [...new Set(ks)].slice(0, 3).join(','), r[0].x || '', e.id]);
}
const p = (a, b) => (100 * a / b).toFixed(1) + '%';
console.log(mode, JSON.stringify(s)); console.log(`forms: first ${p(s.top, s.forms)}, any ${p(s.any, s.forms)}; running words: first ${p(s.topT, s.tokens)}, any ${p(s.anyT, s.tokens)}`);
if (process.argv[4]) { const st = Math.max(1, Math.floor(bad.length / +process.argv[4])); console.log(bad.filter((_, i) => i % st === 0).map(b => b.join(' ')).join(' ; ')); console.log('NONE', miss.slice(0, 40).map(b => b.join(' ')).join(' ; ')); }
