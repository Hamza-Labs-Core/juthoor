// What a search means, shared by the page and the agent API so both give the same answer.
import { dediac, rootKey } from './morph.js';

export const MAX_LENGTH = 60;                       // letters in one query
export const clean = q => q.trim().replace(/\s+/g, ' ');

// "س ق ي" is a root. Anything else is a word, and only the first word of a phrase is read.
export async function readings(morph, roots, q) {
  const parts = q.split(/[ .\-]/); let isRoot = parts.length > 1 && parts.every(c => dediac(c).length === 1), one = isRoot ? parts.join('') : q.split(' ')[0], key = rootKey(one);
  // An address that led to a root that was none (ريهقون) leads to the root that its entries went to, and a name that Arabic gives no root (راهنامج) is a word.
  // roots.old: { root that is gone: its root }, roots.names: the words with no root. Both come from build/roots.py
  const flat = one.replace(/[أإآؤئ]/g, 'ء'); if (isRoot && !roots.has(key) && !roots.names?.has(flat) && roots.old?.[key]) { key = roots.old[key]; one = key.replace(/ء/g, 'أ'); } const as = [flat, key].find(k => roots.names?.has(k)); if (isRoot && as) { const w = as.replace(/ء/g, 'أ'); return { one: w, list: [{ root: '', key: '', name: as, x: 'book', exact: 1, in: [], diac: w, lex: w, gloss: '', pos: '', pat: '', wazn: '', form: '', segs: [{ k: 'stem', t: w, ar: '' }], feats: { ar: [], en: [] }, alts: [], marks: false }] }; }
  const list = isRoot ? [] : (await morph.analyze(one)).list;
  const root = { asRoot: 1, root: one, key, diac: one, segs: [], alts: [], feats: { ar: [], en: [] } };
  if (isRoot || (!list.length && roots.has(key) && !roots.names?.has(key))) list.push(root);
  // The letters are also a root of the books that none of the readings has: تنج is a root of its own, and not only "you escape" without its last letter.
  // It stands last here, and aim() in lib/kin.js brings it forward when the other readings are rare forms.
  else if (roots.has(key) && !roots.names?.has(key) && one === dediac(one) && list[0].x !== 'guess' && !list.some(a => a.key === key || (a.also && rootKey(a.also) === key))) list.push({ ...root, late: 1 });
  return { one, list };
}

// The roots to open for a reading: its own, and a second one when the books also file the word there.
export const keysOf = a => a.name ? [a.name] : a.roots || [a.key, a.also && rootKey(a.also)].filter(Boolean);

export const textFile = n => `data/s/e-${String(n).padStart(3, '0')}.json`;
// The modern editors' notes on the entries of that file. It exists only when index.json says about.notes: true. One line for each entry that has notes:
// [root, book, place of the entry among those of that root and book, [[paragraph, place in it, number, text], ...]]. entriesOf reads it too.
export const noteFile = n => `data/s/n-${String(n).padStart(3, '0')}.json`;

// Entries of one root from a text file, without parsing the rest of it (one entry a line, a root's entries together).
export function entriesOf(file, key) {
  const out = [], start = `\n[${JSON.stringify(key)},`; let i = file.indexOf(start);
  while (i >= 0 && file.startsWith(start, i)) { let end = file.indexOf('\n', i + 1); if (end < 0) end = file.length; out.push(JSON.parse(file.slice(i + 1, end).replace(/,\s*$/, ''))); i = end; }
  return out;
}

const ONE_VOLUME = new Set(['qamus', 'mufradat', 'mukhtar', 'mujmal']);
export const volumeOf = (book, v) => ONE_VOLUME.has(book.id) ? 0 : v;   // the source numbers these as volume 1
export const LETTERS = /[\u0621-\u064a]/g, PAGE_MARK = /⟦(\d+):(\d+)⟧/g;
