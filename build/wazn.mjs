// The patterns (أوزان) of the language, counted over the words of the books: page/lib/wazn.js works out from the letters of a word and of its root which patterns it can have, and a pattern stands in the list when the words of FIVE roots or more have it, and two of them at least in two books: a slip of one print makes no pattern.
// usage: node wazn.mjs PAGE_DATA OUT.js        after the word list is written (PAGE_DATA/w), at every build
import fs from 'node:fs'; import path from 'node:path';
import { outcomes } from '../page/lib/wazn.js';
const [data, out] = process.argv.slice(2), FIVE = 5, words = [], two = h => { let n = 0; for (let b = parseInt(h, 16); b; b = Math.floor(b / 2)) n += b % 2; return n > 1; };
const names = new Set();      // a man or a place named in another tongue makes no pattern: إِسْمَاعِيل. The word analysis tells which words are only names
{ const other = new Set(), key = w => w.normalize('NFC').replace(/[\u064b-\u0652\u0670]/g, '').replace(/[أإآٱ]/g, 'ا'); for (const f of fs.readdirSync(path.join(data, 'morph')).filter(f => /^s-/.test(f))) for (const [lex, , , pos] of JSON.parse(fs.readFileSync(path.join(data, 'morph', f), 'utf8')).l) (pos === 'noun_prop' ? names : other).add(key(lex)); for (const w of other) names.delete(w); names.key = key; }
for (const f of fs.readdirSync(path.join(data, 'w')).filter(f => /^\d+\.json$/.test(f)).sort()) for (const [k, l] of Object.entries(JSON.parse(fs.readFileSync(path.join(data, 'w', f), 'utf8')))) {
  if (k === '!' || k === '+' || !Array.isArray(l)) continue;
  for (const r of l) if (!names.has(names.key(r[0]))) for (const root of parseInt(r[2], 16) && !r[3]?.whole ? r[1].split(' ').filter(Boolean) : []) { const o = outcomes(r[0].replace(/ًا$/, ''), root, r[2].endsWith('v')); if (o.length) words.push([root, o, two(r[2])]); }
}
// a word that can have more than one is counted for the one that most words have
let n = new Map(), sure = new Map();
for (let turn = 0; turn < 4; turn++) {
  const roots = new Map(), firm = new Map(); for (const [root, o, t] of words) { const best = turn ? [o.reduce((a, b) => ((n.get(b) || 0) > (n.get(a) || 0) ? b : a))] : o.length === 1 ? o : []; for (const p of best) (roots.get(p) || roots.set(p, new Set()).get(p)).add(root) && t && (firm.get(p) || firm.set(p, new Set()).get(p)).add(root); }
  n = new Map([...roots].map(([p, s]) => [p, s.size])); sure = new Map([...firm].map(([p, s]) => [p, s.size]));
}
const list = [...n].filter(([p, c]) => c >= FIVE && sure.get(p) > 1).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
if (list.length < 300) throw new Error(`only ${list.length} patterns: the word list is not whole`);
fs.writeFileSync(out, `// written by build/wazn.mjs, not by hand: the patterns that the books' words have, the most used first\nexport const WAZNS = '${list.map(l => l[0]).join(' ')}';\n`);
console.log(`patterns: ${list.length} of ${n.size}, over ${words.length} words with a root`);
if (process.env.SHOW) console.log('NOT:', [...n].filter(([p, c]) => c >= FIVE && !(sure.get(p) > 1)).map(l => l.join(' ')).join(' ; ')),  console.log(list.map(l => l.join(' ')).join(' ; '));
