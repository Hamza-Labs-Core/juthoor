// The MCP tool check_words: words in; for each one right or not, and the nearest right words. Nothing else: no meanings, no text of the books, no roots.
import { Words, bare } from './words.js';
import { BadRequest } from './refuse.js';
import { whole } from './store.js'; import site from '../site.json' with { type: 'json' };
export const MAX = 2000, LOOK = 12;            // words in one call; how many words that are not right get their nearest words in one call (the slow part, kept inside 10 ms)
const WORD = /[\u0621-\u064a\u0671\u067e\u0686\u0698\u06a4\u06a8\u06af]+/g;
export const TOOL = { name: 'check_words', title: 'Check the spelling of Arabic words', annotations: { readOnlyHint: true, openWorldHint: false },
  description: `Says whether Arabic words are spelled right. Send up to ${MAX} words in one call, a whole lesson for example. A word is right when it stands anywhere in the dictionaries, in the lists of terms of the Arabic academies, or in the books that Juthoor counted, however rare it is. The answer lists only the words that are not right: "mistake" when a note of an editor, or a book of errors, calls the word one and nobody has it anywhere else, and "not known" when Juthoor finds it nowhere, which is no proof that it is wrong. Each comes with up to 3 nearest right words; slip: true says that it looks like a slip of the first of them. All other words are right. Some of these are named again: likelier gives, for a rare word that is a slip away from a far commoner one, that other word (كزب: كذب), so look at them too when you hunt for typing slips; spoken has those that are right only in spoken Arabic (هقول), and formal their formal spelling where it is one letter away (كداب: كذاب). A word not known with spoken: true is how some lists of spoken Arabic write it (مريظ). At most ${LOOK} words get their nearest ones in one call; any left over are in ask_again: send those in the next call. It looks at spelling only: vowel marks are ignored, and a right word in the wrong place passes.`,
  inputSchema: { type: 'object', required: ['words'], additionalProperties: false, properties: { words: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: MAX, description: 'The words. Each one once is enough.' } } } };

let table = null;                              // read once, then kept for as long as the Worker lives
const read = async env => { if (env.STORE) return whole(env, site.data.spellings.store); const r = await env.ASSETS.fetch('https://assets.local/data/words.bin'); if (!r.ok) throw new Error('words.bin ' + r.status); return r.arrayBuffer(); };      // from the site's store. The tests in Node read it as a file
const held = env => env.ASSETS.fetch('https://assets.local/data/held.bin').then(r => { if (!r.ok) throw new Error('held.bin ' + r.status); return r.arrayBuffer(); });      // what the dictionaries have: made with the site, so a new book is in it at once
export const open = env => table ||= Promise.all([read(env), held(env)]).then(([b, h]) => new Words(b, h)).catch(e => { table = null; throw e; });

export async function checkWords(env, words, q) {
  if (words === undefined && typeof q === 'string') words = q.split(/\s+/).filter(Boolean);      // as it was asked before: one string in q. It gets the same answer as a list
  if (!Array.isArray(words) || !words.length || words.length > MAX || words.some(w => typeof w !== 'string')) throw new BadRequest(`words must be a list of 1 to ${MAX} Arabic words.`);
  const W = await open(env), seen = new Set(), not_right = [], ask_again = []; const spoken = [], formal = {}, likelier = {}; let right = 0, looked = 0;
  for (const s of words) for (const w of bare(s).match(WORD) || []) {
    if (w.length < 2 || seen.has(w)) continue; if (seen.size >= MAX) throw new BadRequest(`Send at most ${MAX} words in one call.`); seen.add(w);
    let r = W.check(w, false); if (!r) { if (looked === LOOK) { ask_again.push(w); continue; } looked++; r = W.check(w); }
    if (r.answer === 'right') { right++; if (r.spoken) spoken.push(w); if (r.nearest) formal[w] = r.nearest[0]; if (r.likelier) likelier[w] = r.likelier; } else not_right.push({ word: w, ...r });
  }
  if (!seen.size) throw new BadRequest('There is no Arabic word in it.');
  return { checked: seen.size - ask_again.length, right, ...(spoken.length && { spoken }), ...(Object.keys(formal).length && { formal }), ...(Object.keys(likelier).length && { likelier }), not_right, ...(ask_again.length && { ask_again }) };
}
