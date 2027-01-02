// Which lists of terms of the academies of the Arabic language, and of ALECSO, have a word (build/academies.py: data/ac/NNN.json, lists.json). The word, its list, its body and its year: no meaning. Asked for with the word, a few kilobytes. No drawing here.
// A list of terms is not always a decision of the academy, so a word is said to be given by it (أوردها), never approved.
import { letters, shardOf } from './placed.js'; import { sounds } from './names.js';
const bare = w => w.replace(/[\u064b-\u065f\u0670]/g, ''), file = c => `data/ac/${String(shardOf(c)).padStart(3, '0')}.json`;
// a: the reading on the page. one: the word as it was typed. { how: 'word' | 'form' (w: the plural, adverb or present that a list gives) | 'letters' (written there without the harakat that would tell which word it is), w, lists: [{ by, body, title, year }] the newest first } or null
export async function termsOf(a, one, get) {
  const own = a && !a.asRoot && a.x !== 'guess' && a.x !== 'near' ? a.listed || a.lex || '' : ''; if (!own) return null; const verb = a.kind === 'v' || a.pos === 'verb', c = letters(own), z = letters(one || own), read = async c => (await get(file(c)).catch(() => ({})))[c] || [];
  const [mine, typed] = await Promise.all([read(c), z === c ? [] : read(z)]), word = mine.filter(r => /^[hrn]/.test(r[1]) && sounds(r[0]) === sounds(own) && !(verb && /^(h|r)n|^nm?$/.test(r[1]))), fits = r => bare(r[0]) === bare(one || '') || bare(r[0]) === bare(a.diac || '');
  const form = word.length ? [] : [...typed, ...mine].filter(r => /^[pv]/.test(r[1]) && fits(r) && r[2].split('|').some(w => sounds(w) === sounds(own))), same = word.length || form.length ? [] : mine.filter(r => r[1] === 'l' && letters(r[0]) === c), rows = word.length ? word : form.length ? form : same; if (!rows.length) return null;
  const all = await get('data/ac/lists.json').catch(() => null); if (!all) return null; const ids = [...new Set(rows.flatMap(r => r[3]))];
  return { how: word.length ? 'word' : form.length ? 'form' : 'letters', w: rows[0][0], lists: ids.map(i => ({ by: all.lists[i].body, body: all.bodies[all.lists[i].body].ar, title: all.lists[i].title, year: all.lists[i].year || 0 })).sort((x, y) => y.year - x.year || x.by - y.by) };
}
// what comes before the first list: أوردها مجمع اللغة العربية بدمشق في «...». The unified medical dictionary is a list and a body in one
export const termsLead = T => { const { body } = T.lists[0], own = /^المعجم/.test(body), v = /^الألكسو/.test(body) ? 'أوردت' : 'أورد'; return T.how === 'letters' ? `وردت حروفها ${own ? 'في' : `في قائمة ${body}:`} ` : `${v}${T.how === 'form' ? ` «${T.w}» ` : 'ها '}${own ? '' : body + ' في '}`; };
export const termsName = l => (/^المعجم/.test(l.body) ? `«${l.body}»` : `«${l.title}»`);
