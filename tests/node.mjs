import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { Morph } from '../page/morph.js';
const here = path.dirname(fileURLToPath(import.meta.url));
export const load = async n => JSON.parse(fs.readFileSync(path.join(here, '../page/data/morph', n), 'utf8'));
export const roots = new Set(fs.readFileSync(process.env.ROOTS || path.join(here, '../data/roots.txt'), 'utf8').split('\n'));
export const morph = new Morph(load, roots, JSON.parse(fs.readFileSync(path.join(here, '../page/data/root_fixes.json'), 'utf8')).fix);
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const w of process.argv.slice(2)) {
  const r = await morph.analyze(w); console.log('\n' + w, r.list.length);
  for (const a of r.list.slice(0, 6)) console.log('  ', a.diac, '| root', a.root, '| lex', a.lex, '|', a.wazn, a.form, '|', a.pos, a.feats.ar.join('، '), '|', a.segs.map(s => s.t + '(' + s.ar + ')').join(' + '), '|', a.gloss, a.x || '', a.score?.toFixed(1), 'alts', a.alts.length);
}
