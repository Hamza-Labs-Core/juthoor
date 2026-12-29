// Compare every spoken word with the standard-Arabic lexicon the site already ships (morph.js).
// usage: node link.mjs PAGE_DIR RAW_DIR OUT.jsonl     PAGE_DIR is the site's page folder
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [PAGE, RAW, OUT] = process.argv.slice(2).map(p => path.resolve(p));
const { Morph, dediac, rootKey } = await import(pathToFileURL(PAGE + '/morph.js'));
const roots = new Set(fs.readFileSync(process.argv[5], 'utf8').split('\n').filter(Boolean));
const morph = new Morph(async n => JSON.parse(fs.readFileSync(`${PAGE}/data/morph/${n}`, 'utf8')), roots, JSON.parse(fs.readFileSync(PAGE + '/data/root_fixes.json', 'utf8')));
const STOP = new Set('a an the to of in on at for with from by as is are be been being it its or and not no sb sth so someone something somebody oneself one s o th etc e g i he she they that this which who what used use very make made do does get become have has had put take go up out off down into over about'.split(' '));
export const words = s => new Set((s || '').toLowerCase().replace(/[^a-z' ]/g, ' ').split(/ +/).map(w => w.replace(/'s?$/, '')).filter(w => w.length > 1 && !STOP.has(w)).map(w => w.length > 4 ? w.replace(/(?:ies|ied)$/, 'y').replace(/(?:ing|ed|es|s|er|ly)$/, '').replace(/(.)\1$/, '$1').replace(/e$/, '') : w.replace(/s$/, '')));
const PK = { noun: ['noun', 'noun_quant', 'noun_num', 'adj', 'noun_prop'], verb: ['verb', 'verb_pseudo'], adj: ['adj', 'adj_comp', 'noun', 'adj_num'], num: ['noun_num', 'adj_num', 'noun'] };
const hz = s => dediac(s).replace(/[أإآٱ]/g, 'ا').replace(/ى$/, 'ي').replace(/ة$/, 'ه');
const memo = new Map();
async function known(w) { if (!memo.has(w)) memo.set(w, (async () => { const seen = new Map(); for (const a of await morph.known(w)) { const k = a.lex + a.root + a.pos + a.gloss; if (!seen.has(k)) seen.set(k, a); } return [...seen.values()]; })().catch(() => [])); return memo.get(w); }
const out = fs.createWriteStream(OUT); let n = 0;
for (const f of fs.readdirSync(RAW).filter(f => f.endsWith('.jsonl')).sort()) for (const line of fs.readFileSync(`${RAW}/${f}`, 'utf8').split('\n')) {
  if (!line) continue; const r = JSON.parse(line); n++;
  if (r.pos !== 'phrase' && !r.w.includes(' ')) {
    const mine = words(r.m.map(m => m.en || '').join(' ')), w = dediac(r.w).replace(/[گڭݣ]/g, 'ق');
    const hits = (await known(w)).filter(a => hz(a.lex) === hz(w) || hz(a.diac) === hz(w));
    if (hits.length) r.fk = 1;                                            // the spelling is also a standard word
    const same = hits.map(a => ({ a, s: [...words(a.gloss)].filter(x => mine.has(x)).length })).filter(x => x.s && (!PK[r.pos] || PK[r.pos].includes(x.a.pos))).sort((x, y) => y.s - x.s || y.a.lp - x.a.lp);
    if (same.length) { r.fs = 1; const k = [...new Set(same.map(x => rootKey(x.a.root || '')).filter(k => k && roots.has(k)))]; if (k.length === 1) r.mr = k[0]; }   // same meaning too
  }
  if (r.root) { const k = rootKey(r.root); if (k) { r.rk = k; r.in = roots.has(k) ? 1 : 0; } }
  out.write(JSON.stringify(r) + '\n');
}
out.end(); console.log(n, 'records');
