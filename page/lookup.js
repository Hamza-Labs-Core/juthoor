// What a search means, shared by the page and the agent API so both give the same answer.
import { dediac, rootKey } from './morph.js';

export const MAX_LENGTH = 60;                       // letters in one query
export const clean = q => q.trim().replace(/\s+/g, ' ');

// "س ق ي" is a root. Anything else is a word, and only the first word of a phrase is read.
export async function readings(morph, roots, q) {
  const parts = q.split(/[ .\-]/), isRoot = parts.length > 1 && parts.every(c => dediac(c).length === 1), one = isRoot ? parts.join('') : q.split(' ')[0];
  const list = isRoot ? [] : (await morph.analyze(one)).list, key = rootKey(one);
  const root = { asRoot: 1, root: one, key, diac: one, segs: [], alts: [], feats: { ar: [], en: [] } };
  if (isRoot || (!list.length && roots.has(key))) list.push(root);
  // The letters are also a root of the books that none of the readings has: تنج is a root of its own, and not only "you escape" without its last letter.
  // It stands last here, and aim() in lib/kin.js brings it forward when the other readings are rare forms.
  else if (roots.has(key) && one === dediac(one) && list[0].x !== 'guess' && !list.some(a => a.key === key || (a.also && rootKey(a.also) === key))) list.push({ ...root, late: 1 });
  return { one, list };
}

// The roots to open for a reading: its own, and a second one when the books also file the word there.
export const keysOf = a => a.roots || [a.key, a.also && rootKey(a.also)].filter(Boolean);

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
