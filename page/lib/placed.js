// Which root a word stands under: never worked out here, but read from the one list of words and roots (build/word_roots.py), data/w/NNN.json. The page, the Worker's pages, the API and the word check
// all come here, so a word that hangs on a tree always opens under that tree. The analysis of letters is used only for a word that is in no list, and to lead an inflected form to its word.
import { fits, aim } from './kin.js';
import { sounds } from './names.js';
import { readings } from '../lookup.js';
import { which, open as opened } from './which.js';
import { waznOf } from './wazn.js';
import { dress, HARAKA, modern, same as exact } from './exact.js';
import { isTool, rootless } from './small.js';
export const TWIN = { v: 90, n: 91 };          // in place of the number of a reading: the verb, or the noun, of two that are spelled the same
export const SHARDS = 256, MARKS = /[\u064b-\u065f\u0670]/g;
export const letters = w => w.replace(MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/ى$/, 'ا').replace(/ى/g, 'ي').replace(/^ا[ءئويت]ت(?=..)/, 'ات');
export const shardOf = c => { let h = 0; for (const x of c) h = (h * 31 + x.codePointAt()) >>> 0; return h % SHARDS; };
export const fileOf = w => `data/w/${String(shardOf(letters(w))).padStart(3, '0')}.json`;
const none = a => !a || !a.lex || a.asRoot || a.x === 'guess' || a.x === 'obj' || a.x === 'obj2', open = w => w.replace(/[\u064b-\u0650]+$/, ''), shown = k => k.replace(/ء/g, 'أ');
// two words that are spelled the same, one of them a verb: خال the uncle, and خال he thought
const kindOf = y => (y.pos === 'verb' || y.kind === 'v' ? 'v' : 'n');
const part = (x, r) => !r[3]?.pos || (x.pos === 'verb') === (r[3].pos === 'v');
const like = (w, l) => { const s = sounds(w), all = l.filter(r => sounds(r[0]) === s), full = all.filter(r => /[\u064b-\u0652\u0670]/.test(r[0])), same = full.length ? full : all; return same.length ? same : l.filter(r => fits(open(w), r[0]) || fits(open(r[0]), w)); };
// What the books or the Quran use a word as, where the analysis does not have it. The word list says it with one letter: build/word_roots.py
const KIND = { v: ['فعل', 'verb'], n: ['اسم', 'noun'], l: ['اسم', 'noun'], s: ['صفة', 'adjective'] };
// A reading for a word of the list that the analysis does not have, or has under another root. Its وزن is worked out from its root and its harakat
const made = ([word, roots, hex, more], kind) => { const k = kind || (hex.endsWith('w') ? more?.first || '' : hex.at(-1)), of = KIND[k]; return { x: 'book', exact: 1, in: [...parseInt(hex, 16).toString(2)].reverse().flatMap((b, i) => b === '1' ? [i] : []), diac: word, lex: word, gloss: '', pos: '', kind: of ? k === 'v' ? 'v' : 'n' : '', type: of || null, pat: '', wazn: waznOf(word, roots.split(' ')[0], k === 'v'), form: '', segs: [{ k: 'stem', t: word, ar: '' }], feats: { ar: k === 'l' ? ['جمع'] : [], en: k === 'l' ? ['plural'] : [] }, alts: [], marks: true }; };
// row: [word, "root root", books, more]. The reading keeps what the analysis knows of the word, and takes its roots from the list
function under(a, row, kind) {
  const roots = row[1].split(' '), own = a && roots.includes(a.key) ? a.key : '', b = a ? { ...a } : made(row, kind); delete b.also; if (a && !own) Object.assign(b, { wazn: waznOf(a.lex, roots[0], a.pos === 'verb'), pat: '', moved: 1 });
  return Object.assign(b, { key: roots[0], root: a && own === roots[0] ? a.root : shown(roots[0]), roots, more: row[3] || {}, listed: row[0] });
}
// list: the readings of one written word, as aim() left them. load: a file of data/w. at: which reading the reader opened
// again: reads another spelling of the word, when the list knows it by one
export async function place(one, list, load, at = 0, again = null) {
  // 99 and up: a fruit that a book prints without vowels was touched. It is that word and no other with its letters
  if (at >= 99) { const r = ((await load(fileOf(one)))[letters(one)] || []).filter(r => r[0] === one)[at - 99]; if (r) { const w = one.replace(MARKS, ''), x = list.find(x => !none(x) && r[1].split(' ').includes(x.key) && x.diac.replace(MARKS, '') === w && x.lex.replace(MARKS, '') === w); return [under(x || null, r), ...list.filter(y => y !== x)]; } at = 0; }
  const rows = async w => (await load(fileOf(w)))[letters(w)] || [], a = list[0], marked = /[\u064b-\u0652\u0670]/.test(one); if (a?.asRoot && !marked) return list; let hit = marked ? like(one, await rows(one)) : (await rows(one)).filter((r, _, l) => l.some(w => w[3]?.whole && sounds(w[0]) === sounds(r[0])));
  const own = hit.length > 0, tool = !own && !none(a) && rootless(a);      // a particle has no root: its page is the article that explains it
  if (tool) ;
  else if (!own && !none(a) && a.x !== 'book') { const l = like(a.lex, await rows(a.lex)); const its = l.filter(r => part(a, r)); hit = its.filter(r => r[1].split(' ').includes(a.key)); if (!hit.length && its.some(r => r[3]?.pos)) hit = its.filter(r => r[3]?.pos); if (!hit.length) hit = l.filter(r => r[1].split(' ').includes(a.key)); if (!hit.length) hit = l.slice(0, 1); }
  else if (!own && a?.x !== 'book') hit = (await rows(one)).slice(0, 1);                                         // no word of the analysis, and yet it is on a tree: اجرنباء
  if (hit.length) {
    const s = sounds(hit[0][0]), same = own || none(a) ? hit.filter(r => sounds(r[0]) === s) : hit.slice(0, 1), fresh = own && again && hit[0][0] !== one && !list.some(x => !none(x) && sounds(x.lex) === s && sounds(x.diac) === s) ? await again(hit[0][0]) : null, mine = x => !none(x) && x.x !== 'book' && (own || none(a) ? sounds(x.lex) === s && sounds(x.diac) === s : x === a);
    if (fresh) list = fresh;
    // two different words that are spelled the same are two readings, in the order of the list; the same spelling under a root that the list does not give it goes
    const l = same.map(r => { const k = r[1].split(' '); if (r[3]?.whole) return { ...under(null, r), gloss: list.find(x => mine(x) && x.pos !== 'interj')?.gloss || '' };      // لبيك is no particle: it says of itself what the books say, and not what the analysis calls it
      return under(list.find(x => mine(x) && part(x, r) && k.includes(x.key)) || list.find(x => mine(x) && part(x, r)) || (r[3]?.pos ? null : list.find(x => mine(x) && k.includes(x.key)) || list.find(mine)) || null, r); }), keys = new Set(same.flatMap(r => r[1].split(' '))); if (own || none(a)) l.forEach((x, i) => { x.diac = same[i][0].replace(/^ٱ/, 'ا'); if (x.segs.length > 1) x.segs = [{ k: 'stem', t: x.diac, ar: x.segs.find(q => q.k === 'stem')?.ar || '' }]; });
    list = [...l, ...list.filter(x => !(none(x) && !x.asRoot) && !l.some(y => sounds(y.diac) === sounds(x.diac) && (sounds(x.lex || '') === s ? x.pos === y.pos || !keys.has(x.key) || same.some(r => r[3]?.pos) : y.diac === x.diac && keys.has(x.key))))];
  }
  // a verb and a noun that are spelled the same: first the one that the books and the Quran have most (build/first.mjs), unless the reader wrote the ending
  const f = hit[0]?.[3]?.first, x = list[0], kind = kindOf; if (f && x && kind(x) !== f && !/[\u064b-\u0650]\u0651?$/.test(one.normalize('NFC'))) { const i = list.findIndex(y => !none(y) && kind(y) === f && y.key === x.key && sounds(y.lex) === sounds(x.lex) && which(y.diac, y.lex) === 2); if (i > 0) list = [list[i], ...list.filter((_, k) => k !== i)]; else if (i < 0 && kindOf(x) === 'v') list = [under(null, hit[0], 'n'), ...list]; }
  // a word that most of the books explain, before a letter joined to another word: برد is بَرْد, and not بِـ and رَدّ
  let whole = null; if (!marked && !own && !tool && list[0]?.segs?.[0]?.k === 'pre' && !isTool(list[0].pos)) {
    const many = r => parseInt(r[2], 16).toString(2).replace(/0/g, '').length, bare = r => list.find(y => !none(y) && y.segs[0]?.k !== 'pre' && letters(y.diac) === letters(y.lex) && which(y.lex.replace(/^(.)\u0651/, '$1'), r[0]) === 2 && part(y, r)), worth = r => many(r) + (bare(r) ? 3 : 0) + (/[\u064b-\u0652]/.test(r[0]) ? 6 : 0), l = (await rows(one)).filter(r => many(r) >= 8).sort((a, b) => worth(b) - worth(a));
    if (l.length) { whole = under(bare(l[0]) || null, l[0]); list = [whole, ...list.filter(y => none(y) || y.diac !== whole.diac)]; } }
  // an inflected form that the Quran has, and has in one way only: غدقا is غَدَقًا, and not "they two were soaked" (build/first.mjs)
  const said = !marked && !tool && !whole && list[0] && !own ? (await load(fileOf(one)))['?']?.[letters(one)] : ''; if (said) { const same = y => !none(y) && which(y.diac, said) === 2 && which(said, y.diac) === 2, tan = y => /\u064b/.test(y.diac) === /\u064b/.test(said); let i = list.findIndex(y => same(y) && tan(y)); if (i < 0) i = list.findIndex(same);
    if (i > 0) list = [list[i], ...list.filter((_, k) => k !== i)]; else if (i < 0) { const base = said.replace(/\u064bا$/, ''), r = base !== said && (await rows(base)).find(r => which(r[0], base) === 2 && which(base, r[0]) === 2); if (r) { const x = under(null, r); x.diac = said; x.segs = [...x.segs, { k: 'suf', t: '\u064bا', ar: 'تنوين النصب' }]; list = [x, ...list]; } } }
  // Without harakat the letters can be several words of the books. Those that the analysis does not have are offered too, the most explained first: استخذ is also اسْتَخَذَ.
  // A long verb as the books head it comes before the command form of another verb: اِسْتَخْذِ, submit! Everything else keeps its place, كُلُوا before كِلْوا
  if (!marked && list[0] && !list[0].asRoot) { const books = r => parseInt(r[2], 16).toString(2).replace(/0/g, '').length, more = (await rows(one)).filter(r => HARAKA.test(r[0]) && r[0].replace(MARKS, '') === one && !r[3]?.whole && !list.some(y => !none(y) && (which(y.lex || '', r[0]) === 2 || which(y.diac, r[0]) === 2))).sort((x, y) => books(y) - books(x)).filter((r, i, l) => l.findIndex(q => sounds(q[0]) === sounds(r[0])) === i).slice(0, 6), first = list[0], command = !own && !tool && !said && letters(first.lex || '') !== letters(one) && first.segs?.some(g => /أمر/.test(g.ar || ''));
    if (more.length) { const l = more.map(r => under(null, r)), lead = command && more[0][2].endsWith('v') && books(more[0]) > 2 && letters(one).length > 4 ? 1 : 0; list = [...l.slice(0, lead), ...list, ...l.slice(lead)]; } }
  return list;
}
// A word that was written with its harakat is that word and no other with its letters: the reading that has them all comes first, and where the analysis has none, the word as the books or the Quran print it. exact: whether it was found
const close = (one, y) => exact(one, y.diac) || (sounds(y.diac) === sounds(one) ? 2 : 0);      // and اتْتَخَذ is اتَّخَذَ
async function itself(one, list, load, raw, again) {
  if (!HARAKA.test(one)) return list; const told = list[0]?.asRoot ? null : (await load(fileOf(one)))['!']?.[one.normalize('NFC')], fit = list.map(y => none(y) ? 0 : close(one, y)), first = i => [exact(one, list[i].diac) === 3 ? list[i] : dress(list[i], one), ...list.filter((_, k) => k !== i)];
  // the Quran's own word, where its harakat alone would not tell: its root and the word it is a form of (build/first.mjs)
  if (told) { const [root, lex, kind] = told; if (!root) { const y = raw.find(y => isTool(y.pos) && !y.key && exact(one, y.diac)) || raw.find(y => isTool(y.pos) && exact(one, y.diac) > 1) || raw.find(y => isTool(y.pos) && exact(one, y.diac)) || [...list, ...raw].find(y => !none(y) && letters(y.diac) === letters(one)); return y ? [dress(y, one), ...list.filter(x => x !== y && x.diac !== y.diac)] : list; } const own = y => (y.roots || [y.key]).includes(root) && (!kind || (y.pos ? (y.pos === 'verb') === (kind === 'v') : true)), i = [list.findIndex((y, k) => fit[k] > 1 && own(y) && which(y.lex, lex) === 2), list.findIndex(y => !none(y) && own(y) && which(y.lex, lex) === 2 && letters(y.diac) === letters(one)), list.findIndex((y, k) => fit[k] > 1 && own(y))].find(i => i >= 0); if (i !== undefined) return first(i); const r = ((await load(fileOf(lex)))[letters(lex)] || []).filter(r => r[1].split(' ').includes(root) && which(r[0], lex) === 2).sort((a, b) => (b[3]?.pos === kind) - (a[3]?.pos === kind))[0], x = under(null, r || [lex, root, '0', null], kind); if (kind === 'v') x.pos = 'verb'; { const l = (await again(lex)).filter(y => !none(y) && (!kind || kindOf(y) === kind) && which(y.lex, lex) === 2), y = l.find(y => y.key === root) || (kind === 'v' && l[0]); if (y) Object.assign(x, { wazn: y.wazn || x.wazn, form: y.form }); }      // its وزن is that of the word it is a form of
    return [form(x, one), ...list.filter(y => !none(y))]; }
  // a past verb has none of the endings of a noun: رَبِّ is the noun, before a rare form of the verb
  let i = fit.findIndex(n => n > 1); if (i >= 0 && list[i].pos === 'verb' && /[\u064b-\u064d\u0650]\u0651?ا?$/.test(one.normalize('NFC').replace(/([\u064b-\u0650])\u0651/, '$1'))) { const k = list.findIndex((y, k) => fit[k] > 1 && y.pos !== 'verb' && !isTool(y.pos)); if (k >= 0) i = k; } if (i < 0) i = fit.indexOf(1); if (i >= 0) return first(i);
  for (const w of opened(one).sort((a, b) => b.length - a.length)) { if (letters(w).length < 2) continue; const r = ((await load(fileOf(w)))[letters(w)] || []).find(r => HARAKA.test(r[0]) && exact(w, r[0]) > 1); if (r) return [form(under(null, r), one), ...list.filter(y => !none(y))]; }
  return list;
}
// the word as it was written, with what is joined to it apart: and, so, one letter of بكلس and ال before it, a pronoun or an ending after it. What is neither is taken for the word's own
const AFTER = { ا: 'تنوين النصب', ون: 'علامة الجمع', ين: 'علامة الجمع أو المثنى', ان: 'علامة المثنى', ات: 'علامة الجمع' };
function form(x, one) {
  const l = [...one.matchAll(/([^\u064b-\u0652\u0670])([\u064b-\u0652\u0670]*)/g)].map(m => m[0]), n = l.length, stem = x.lex.replace(MARKS, '').length, at = letters(one).indexOf(letters(x.lex)), cut = (a, b) => l.slice(a, b).join(''), bare = s => s.replace(MARKS, ''), b = at < 0 ? '' : bare(cut(0, at)), e = at < 0 ? '' : bare(cut(at + stem)), whole = at < 0 || !/^[وفأ]?[بلكس]?(?:ا?ل)?$/.test(b) || (e && !AFTER[e] && !/^(ه|ها|هم|هن|هما|ك|كم|كن|كما|نا|ي|ني)$/.test(e));
  if (whole) return { ...x, diac: one, segs: [{ k: 'stem', t: one, ar: '' }] }; const segs = [], al = /ا?ل$/.exec(b.length > 1 || b === 'ل' && /^ل\u0652/.test(l[at - 1]) ? b : ''), z = at - (al ? al[0].length : 0);
  for (const c of l.slice(0, z)) segs.push({ k: 'pre', t: c, ar: /^[وف]/.test(c) ? 'حرف عطف' : /^أ/.test(c) ? 'همزة الاستفهام' : /^س/.test(c) ? 'حرف استقبال' : 'حرف جر' }); if (al) segs.push({ k: 'pre', t: cut(z, at), ar: 'أداة تعريف' });
  segs.push({ k: 'stem', t: cut(at, at + stem), ar: '' }); if (e) segs.push({ k: 'suf', t: cut(at + stem), ar: AFTER[e] || 'ضمير متصل' }); return { ...x, diac: one, segs };
}
// What a search means, from the letters to the roots: the one way in for the page, the Worker's pages, the API and the word check. M: the analysis; R: the roots; load: a file by its address; at: which reading the reader opened
// sure: false where the word came with its harakat and no source here has it so. The readings are then only near ones
export async function look(M, R, q, load, at = 0) {
  const twin = { [TWIN.v]: 'v', [TWIN.n]: 'n' }[at]; if (twin) at = 0;
  const read = async w => { const { one, list } = await readings(M, R, w); return { one, list: aim(one, list) }; }, { one, list: raw } = await read(modern(q)); let list = await place(one, raw, load, at, async w => (await read(w)).list), sure = true;
  if (at < 99) { list = await itself(one, list, load, raw, async w => (await read(w)).list); const x = list[at]; sure = !HARAKA.test(one) || !!list[0] && !list[0].asRoot && !none(list[0]) && close(one, list[0]) > 0; if (at > 0 && x && !x.roots && !none(x) && x.x !== 'book') { const l = like(x.lex, (await load(fileOf(x.lex)))[letters(x.lex)] || []), r = l.find(r => part(x, r) && r[1].split(' ').includes(x.key)) || l.find(r => r[1].split(' ').includes(x.key)) || l[0]; if (r) list = list.map((y, i) => i === at ? under(x, r) : y); } }
  // a verb and a noun that are spelled the same, each touched on its own fruit
  if (twin && kindOf(list[0] || {}) !== twin) { const i = list.findIndex(y => !none(y) && kindOf(y) === twin && close(one, y) > 1), r = i < 0 && ((await load(fileOf(one)))[letters(one)] || []).find(r => close(one, { diac: r[0] }) > 1); if (i > 0) list = [list[i], ...list.filter((_, k) => k !== i)]; else if (r) list = [under(null, r, twin), ...list]; }
  // the analysis still gives a word that no list has the root that is none (زلزلت: ز ل ز ل): it stands under the root that the entries went to (build/roots.py)
  const old = R.old || {}; list = list.map(y => !y.roots && y.key && !R.has(y.key) && old[y.key] && R.has(old[y.key]) ? { ...y, key: old[y.key], root: shown(old[y.key]), wazn: waznOf(y.lex, old[y.key], y.pos === 'verb'), pat: '', moved: 1 } : y);
  // the participles that the page itself makes from a verb of the analysis
  list = list.map(y => (y.x === 'deriv' && !y.wazn && y.key ? { ...y, wazn: waznOf(y.lex, y.key) } : y));
  return { one, list, sure };
}
