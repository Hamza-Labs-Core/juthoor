// GET /api/check?q=word: up to 5 words, separated by spaces. It uses the Worker's own morph (api.js) and the same limit of calls a minute.
import { BadRequest } from './refuse.js';
import { Checker, PLACES } from '../page/check.js'; import { open } from './check_words.js'; import { bare } from './words.js';
export const MAX_WORDS = 5;
let checker, spokenOf, ENV; const table = async w => (await open(ENV)).check(w);
// one spelling, for the page: right, mistake or not known, and the nearest right words
export async function spelling(env, w) { ENV = env; const x = bare(String(w || '').trim()); if (!/^[\u0621-\u064a\u0671\u067e\u0686\u0698\u06a4\u06a8\u06af]{2,40}$/.test(x)) throw new BadRequest('Give one Arabic word in spelling.'); return table(x); }
// top: common words with their weight, for the nearest words. asset(name) -> the text of a file under data/check
export async function setup(morph, asset, top, first, spoken) {
  spokenOf = spoken;
  checker = new Checker(morph, asset); checker.first = first; checker.judge = table; checker.top = new Map(top.split('\n').map(l => { const i = l.indexOf('\t'); return [l.slice(0, i), +l.slice(i + 1) / 100]; })); await checker.init(); return checker;
}
const SAY = { books: 'found in the dictionaries', held: 'stands in the text of the dictionaries', form: 'a correct form of a known word', listed: 'given by academies of the Arabic language in their lists of terms', spoken: 'a spoken word', name: 'a name', borrowed: 'a modern or borrowed word', printed: 'in use in many books', letter: 'a letter', spelling: 'a known word, spelled loosely', unknown: 'not found', noted: "called a mistake in an editor's note or a book of errors, and found nowhere else" };
export async function checkWords(env, q) { ENV = env;
  const words = String(q || '').trim().split(/\s+/).filter(w => /[\u0621-\u064a]/.test(w)); if (!words.length) throw new BadRequest('Give Arabic words in q, such as q=أصتاذ.');
  if (words.length > MAX_WORDS) throw new BadRequest(`At most ${MAX_WORDS} words a call.`);
  const out = []; for (const w of words) { const r = await checker.check(w), s = r.spoken && await spokenOf?.(w);
    out.push({ word: r.word, answer: r.verdict === 'word' ? 'right' : r.verdict === 'mistake' ? 'mistake' : 'not known', verdict: r.verdict, what: SAY[r.grade], ...(r.root && { root: r.root }), ...(r.roots && { roots: r.roots }), ...(r.books && { in_books: r.books }), ...(r.spoken && { spoken_in: (r.spoken.places || []).map(p => PLACES[p]?.[1] || p) }), ...(s?.english && { spoken_meaning: s.english }), ...(s?.arabic && { spoken_meaning_in_arabic: s.arabic }), ...(r.formal && { formal: r.formal }), ...(r.likelier && { likelier: r.likelier }), ...(r.full && { short_for: r.full }), ...(r.slip && { perhaps_a_slip: true }), ...(r.vowels && { vowels: r.vowels === 'fit' ? 'possible' : 'fit no reading of these letters' }), ...(r.write && { write: r.write }), ...(r.split && { two_words: r.split }), ...(r.possible && { possible_by_rule: true }), ...(r.near?.length && { near: r.near }), ...(r.readings && { readings: r.readings.map(({ word, latin, ipa, english, type }) => ({ word, latin, ipa, ...(type && { type }), ...(english && { english }) })), ...(r.readings.more && { more_readings: r.readings.more }) }) }); }
  return { words: out, ...(out.some(w => w.spoken_in) && { spoken_credit: 'Spoken words come from open lists, each with its own licence, some non-commercial: /data/said/ammiya-licences.txt' }), note: 'This checks words, not sentences: a real word in the wrong place passes. A word that is not found is not proven wrong.' };
}
