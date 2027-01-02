// Word lookup for AI agents: GET /api/lookup, /api/books and /api/check, and the same three as MCP tools (worker/mcp.js).
// It runs the page's own lookup on the page's own files.
import { Morph } from '../page/morph.js';
import { MAX_LENGTH, clean, keysOf, textFile, noteFile, entriesOf, volumeOf } from '../page/lookup.js';
import { look, opens } from '../page/lib/placed.js'; import { standing, sources, fusha, borrowed, letters } from '../page/lib/standing.js';
import { termsOf } from '../page/lib/terms.js';
import { cards, sense } from '../page/lib/spoken.js'; import { setup } from './check.js'; import { open } from './check_words.js'; import { bare } from './words.js';
import { BadRequest } from './refuse.js'; import { placeOf, text } from './store.js';
import core from '../page/data/morph/core.json' with { type: 'json' };
import fixes from '../page/data/root_fixes.json' with { type: 'json' };
import index from '../page/data/s/index.json' with { type: 'json' };
import lists from '../page/data/check/worker.json' with { type: 'json' };

export const DEFAULT_CHARS = 800, MAX_CHARS = 50_000;
export { BadRequest };

export const order = index.r.map(r => r[0]), roots = Object.assign(new Map(index.r.map(r => [r[0], r])), { old: index.old || {}, names: new Set(index.names) }), books = index.books, shown = books.filter(b => b.n);
const ANALYSIS = { credit: 'Camel Morph MSA v1.0, New York University Abu Dhabi, with additions and corrections', licence: 'CC BY 4.0', licence_url: 'https://creativecommons.org/licenses/by/4.0/' };
const { page: _, notes: NOTES, ...TEXT } = index.about;  // the page's own wording stays out of the answers
const EDITORS = 'editor_notes are the words of the modern editor of that printed edition, not of the author of the dictionary.';
export const credits = { text: TEXT, analysis: ANALYSIS, ...(NOTES && { editor_notes: EDITORS }) };

const json = env => async f => (await asset(env, f)).json();
export const asset = async (env, path) => { const x = placeOf(path); if (x) return new Response(await text(env, x)); const r = await env.ASSETS.fetch(`https://assets.local/${path}`); if (!r.ok) throw Error(`${path}: ${r.status}`); return r; };
// Set up once in the life of a Worker, before the first word is looked up (index.js).
const morph = new Morph(async () => core, roots, fixes.fix); await morph.init();
let ASSETS; await setup(morph, async n => lists[n] ?? (await asset(ASSETS, 'data/check/' + n)).text(), lists['top.txt'], async w => opens(morph, roots, w, json(ASSETS)), async w => spokenOf(w, json(ASSETS)));
export function lexicon(env) {
  ASSETS = env; morph.load = async n => (await asset(env, 'data/morph/' + n)).json();
  while (morph.b.size > 60) morph.b.delete(morph.b.keys().next().value);   // keeps memory well under the 128 MB limit
  return morph;
}

const bookOf = b => ({ id: b.id, title: b.title, author: b.author, died_ah: b.died, ...(b.ed && { edition: b.ed }) });
export const listBooks = () => ({ books: shown.map(b => ({ ...bookOf(b), entries: b.n })), credits });

// a word that the books give two roots: each root, with the words of the books and where they stand
const said = (a, k) => { const l = a.more?.two?.[k] || []; return { said_by: l.filter(c => c[8] >= 0).map(([b, v, page, , , , , , how, who, text]) => ({ book: books[b].id, ...(volumeOf(books[b], v) && { volume: v }), page, says: how ? 'it comes from this root' : 'it is listed under this root', ...(who && { according_to: who }), text })), books: ids(a.more?.at?.[k] || '0') }; };
// where the root comes from: the books that put the word under it, or no book at all
const ids = h => { const n = parseInt(h, 16) || 0; return books.filter((_, i) => n >> i & 1).map(b => b.id); };
const sourced = a => { const at = a.more?.at, l = at ? ids(at[a.key] || '0') : (a.in || []).map(i => books[i].id); return a.root && !a.asRoot && a.x !== 'guess' ? { root_from: l.length ? { source: 'books', books: l } : { source: a.more?.of ? `the word it is made from, ${a.more.of[0]}` : 'ufm'.includes(a.more?.l || '-') ? 'word pattern' : a.out ? 'modern word list' : 'word pattern' } } : {}; };
function reading(a) {
  if (a.asRoot) return { root: a.root };
  const note = { guess: 'A guess: this form is not in the word lexicon, so the root comes from removing added letters.', deriv: `Formed from the verb ${a.from}; the form itself is not in the lexicon.` }[a.x] || (a.more?.use ? 'The dictionaries use this word in what they say of others, and none of them explains it.' : a.more?.of ? `No dictionary here has this word. It is made by the rules of Arabic from ${a.more.of[0]}.` : a.more?.l === 'c' ? 'No dictionary here has this word. Academies of the Arabic language give it in their lists of terms.' : 'uf'.includes(a.more?.l || '-') ? 'No dictionary here has this word. It is used in other books.' : a.x === 'rule' ? 'A name. No dictionary here has it.' : a.out ? 'Not a word of these books. It comes from a modern word list.' : '');
  return {
    word: a.diac, root: a.root || null, ...(a.roots?.length > 1 && { roots: a.roots.map(k => ({ root: k.replace(/ء/g, 'أ'), ...said(a, k) })) }), ...(a.also && { also_filed_under: a.also }), ...sourced(a), ...(a.lex && { base_word: a.lex }), ...(a.wazn && { pattern: a.wazn }), ...(a.form && { verb_form: a.form }), ...(a.gloss && a.x !== 'deriv' && { english: a.gloss.split(';').join(', ') }),
    ...(a.x !== 'guess' && { type: a.segs.find(s => s.k === 'stem').en || a.type?.[1], features: a.feats.en, pieces: a.segs.map(s => ({ text: s.t, role: s.en })) }), ...(a.out && { in_these_books: false }), ...(note && { note }),
  };
}

// Where a word stands, and who says so. "correct": these books have it and no source here finds fault. Where sources differ, each is given, and none is chosen
const STANDS = { ok: 'correct', wrong: 'called wrong', differ: 'called wrong by one source, accepted by others', usual: 'usually spelled another way, though books have it so', weak: 'weak', better: 'the better of two forms', borrowed: 'borrowed', later: 'coined later', left: 'no longer used', people: "common people's speech", doubt: 'doubted', modern: 'modern: not found in the old books, which does not make it wrong', name: 'a name', place: 'a place', old: 'from other old books', rule: 'made by rule and used in books, in no dictionary here', few: 'made by rule and rare in books, in no dictionary here', new: 'made by rule and seen in modern text, in no dictionary here', may: 'possible by rule, not found', said: 'used by the dictionaries in what they say, with no entry of its own', used: 'used in old books, in no dictionary here', loan: 'a borrowed word used in books, in no dictionary here' };
const SAYS = { wrong: 'wrong', spelling: 'a common misspelling', use: 'often used in the wrong place', better: 'better than the other form', weak: 'weak', rare: 'rare', people: "common people's speech", left: 'no longer used', doubt: 'doubted', borrowed: 'borrowed', 'borrowed?': 'perhaps borrowed', later: 'coined later', 'later?': 'perhaps coined later', own: 'Arabic, not borrowed', rootless: 'has no root in Arabic', unknown: 'its origin is not known', accepted: 'correct' };
async function stands(a, env) {
  const s = await standing(a, json(env)); if (!s) return {}; const more = s.says.length || s.src.length ? await sources(json(env)) : {}, name = b => (typeof b === 'number' ? books[b].title : more[b]?.title || b);
  return { standing: { is: STANDS[s.is] || s.is, ...(s.says.length && { sources_say: s.says.map(x => ({ says: SAYS[x.is] || x.is, ...(x.other && { other_form: x.other }), ...(x.lang && { from_language: x.lang }), ...(x.one && { of_one_meaning_only: true }), by: Array.isArray(x.by) ? x.by.map(name) : name(x.by), ...(x.who && { who: x.who }), ...(x.v && { volume: x.v }), ...(x.p && { page: x.p }) })) }), ...(s.others && { other_books_have_it: s.others.map(name) }), ...(s.src.length && { found_in: s.src.map(x => name(x.split(':')[0])) }) } };
}

// The lists of terms of the Arabic academies that give the word. To be in a list is not to be approved
async function termsIn(a, q, env) { const T = await termsOf(a, q, json(env)); return T ? { academy_lists: { ...(T.how === 'form' && { gives_the_form: T.w }), ...(T.how === 'letters' && { note: 'The lists print these letters without the vowel marks that would tell which word they mean.' }), lists: T.lists.map(l => ({ by: l.body, list: l.title, ...(l.year && { year: l.year }) })) } } : {}; }

// The fusha word of a borrowed or spoken word, as sources that can be named give it. of_the_spoken_word: the letters are also a spoken word, and the fusha word is that one's
const GIVES = { top: 'the fusha word', same: 'the same word, as fusha has it', also: 'the word is fusha too, and as a spoken word it means this', means: 'a spoken dictionary explains it so' };
async function fushaOf(a, q, env) {
  const guess = a.x === 'guess', S = guess ? null : await standing(a, json(env)), own = borrowed(a, S, guess), talk = !own && ((a.in || []).length < 3 || letters(a.listed || a.lex || '') !== letters(q)); if (!own && !talk) return {}; const F = await fusha(q, a, json(env), talk); if (!F) return {};
  const more = await sources(json(env)), by = l => l.map(k => more[k]?.title || k); return { fusha: { ...(F.say.length ? { words: F.say.map(x => ({ word: x.t, is: GIVES[x.is], by: by(x.by) })), licence: 'CC BY-SA 4.0' } : { words: [], note: F.none === 'none' ? 'Borrowed. No source here gives a fusha word for it.' : 'No source here names its fusha word.', ...(F.uses.length && { used_as_it_is_by: by(F.uses) }) }), ...(F.talk && { of_the_spoken_word: true }) } };
}

// The same letters as a word of today's spoken Arabic: what it means there, where it is said, and the lists that say so. Each list has its own licence
let info; async function spokenOf(q, get) {
  info ??= await get('data/said/ammiya.json').catch(() => null); if (!info) return null; const l = await cards(info, q, get).catch(() => []); if (!l.length) return null; const s = sense(l, q), by = [...new Set([...s.en.slice(0, 12), ...s.ar.slice(0, 6)].flatMap(x => x.by))]; if (!s.en.length && !s.ar.length) return null;
  return { ...(s.en.length && { english: s.en.slice(0, 12).map(x => x.t), ...(s.en.length > 12 && { more_english: s.en.length - 12 }) }), ...(s.ar.length && { arabic: s.ar.slice(0, 6).map(x => x.t), ...(s.ar.length > 6 && { more_arabic: s.ar.length - 6 }) }), said_in: s.at.map(p => info.places[p]?.[1] || p), by: by.map(b => info.sources[b]?.name || b), licences: '/data/said/ammiya-licences.txt' };
}

export async function lookup(env, { q, reading: at = 0, book, chars = DEFAULT_CHARS }) {
  if (typeof q !== 'string' || !(q = clean(q))) throw new BadRequest('Give a word or a root in q, such as q=استقاموا or q=س ق ي.');
  if (q.length > MAX_LENGTH) throw new BadRequest(`q is longer than ${MAX_LENGTH} characters. Send one word at a time.`);
  if (!/[\u0621-\u064a]/.test(q)) throw new BadRequest('q has no Arabic letters. This dictionary looks up Arabic words and roots.');
  at = Number(at); chars = Number(chars);
  if (!Number.isInteger(at) || at < 0) throw new BadRequest('reading is a whole number from 0, a place in the readings list.');
  if (!Number.isInteger(chars) || chars < 1 || chars > MAX_CHARS) throw new BadRequest(`chars is a whole number from 1 to ${MAX_CHARS}.`);
  const want = book ? String(book).split(',').map(s => s.trim()) : null, unknown = want?.filter(id => !shown.some(b => b.id === id));
  if (unknown?.length) throw new BadRequest(`Unknown book: ${unknown.join(', ')}. The ids are ${shown.map(b => b.id).join(', ')}.`);

  const { list, sure, hint } = await look(lexicon(env), roots, q, json(env), at);
  if (list.length && at >= list.length) throw new BadRequest(`This word has ${list.length} readings, so reading goes from 0 to ${list.length - 1}.`);
  const a = list[at], entries = [];
  for (const key of a ? keysOf(a) : []) {
    const place = roots.get(key); if (!place) continue;
    const read = async file => entriesOf(await (await asset(env, file(place[1]))).text(), key), [texts, notes] = await Promise.all([read(textFile), NOTES ? read(noteFile).catch(() => []) : []]), seen = {};
    for (const [, b, heading, v, page, inferred, paragraphs] of texts) {
      const bk = books[b], nth = seen[b] = (seen[b] ?? -1) + 1; if (want && !want.includes(bk.id)) continue;
      const all = paragraphs.join('\n'), vol = volumeOf(bk, v), text = cut(all, chars), end = all.length > chars ? text.length - 2 : text.length;
      const editors = notes.find(n => n[1] === b && n[2] === nth)?.[3].map(([p, i, label, text]) => ({ label, at: paragraphs.slice(0, p).reduce((n, s) => n + s.length + 1, i), text })).filter(n => n.at <= end);
      entries.push({ book: bookOf(bk), heading, ...(vol && { volume: vol }), page, ...(inferred && { root_inferred: true }), text, ...(all.length > chars && { truncated: true, full_length: all.length }), ...(editors?.length && { editor_notes: editors }) });
    }
  }
  const spoken = a?.asRoot || / /.test(q) ? null : await spokenOf(q, json(env));
  // the letters can be read, but they are far likelier a slip for another word, as the word check says too: التمم can be of ت م م, and is التيمم. A word that five books or more explain is no slip
  const doubtful = a && !hint && !a.asRoot && !list[0].slip && !list[0].full && !/ /.test(q) && !spoken && !list.some(x => x.in?.length > 4 && bare(x.lex || '') === bare(q)), said = doubtful ? await open(env).then(t => t.check(bare(q))).catch(() => null) : null, meant = !said || said.spoken ? null : said.likelier ? [said.likelier] : (said.slip || said.answer === 'mistake') && said.nearest?.length ? said.nearest : null;
  return { query: q, ...(/ /.test(q) && a && !a.asRoot && { read: q.split(' ')[0], not_read: q.split(' ').slice(1).join(' ') }), reading: a ? at : null, ...(list[0]?.slip || list[0]?.long ? { perhaps_meant: [list[0].full] } : list[0]?.full && { short_for: list[0].full }), ...(hint && (hint.kind === 'two' ? { two_words: hint.words } : { perhaps_meant: hint.words })), ...(meant && { perhaps_meant: meant }), ...(!sure && list.length && { exact: false, note: 'No list or analysis here has this word with these vowel marks. The readings are the nearest words.' }), readings: await Promise.all(list.map(async (x, i) => ({ ...reading(x), ...(i === at && !x.asRoot && { ...(x.x !== 'guess' && await stands(x, env)), ...await termsIn(x, q, env), ...await fushaOf(x, q, env) }) }))), ...(spoken && { as_a_spoken_word: spoken }), entries, credits };
}
function cut(s, n) {                                // at a space, never between a letter and its vowel mark
  if (s.length <= n) return s; const t = s.slice(0, n), sp = t.lastIndexOf(' ');
  return (sp > n / 2 ? t.slice(0, sp) : t.replace(/.[\u064b-\u065f\u0670]*$/, '')) + ' …';
}
