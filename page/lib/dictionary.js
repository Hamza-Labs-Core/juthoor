// Everything the designs know: a search becomes one model. No drawing here.
import { sounds } from './names.js';
import { waznOf } from './wazn.js';
import { look, opens, touched, fileOf, TWIN } from './placed.js'; import { fileFor } from './standing.js';
import { same } from './exact.js';
import { Morph, dediac, rootKey } from '../morph.js';
import { articleOf } from './small.js';
import { clean, keysOf, textFile, noteFile, volumeOf } from '../lookup.js';
const cache = new Map(), base = new URL('../', import.meta.url), wait = ms => new Promise(r => setTimeout(r, ms));
// A file that fails or hangs is asked for again, twice, since a busy phone network often drops one. A file that is not there (404) is not
const load = async (u, n = 0) => { let r; try { r = await fetch(new URL(u, base), { signal: AbortSignal.timeout?.(12000 + 8000 * n) }); if (r.ok) return u.endsWith('.txt') ? await r.text() : await r.json(); } catch (e) { r = null; } if (n > 1 || (r && r.status === 404)) throw Error(u); await wait(500 * 3 ** n); return load(u, n + 1); };
const get = u => { if (!cache.has(u)) cache.set(u, load(u).catch(e => { cache.delete(u); throw e; })); return cache.get(u); };
export { get };
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.append(x); return e; };
export const FORM = { I: 'فَعَل', II: 'فَعَّل', III: 'فاعَل', IV: 'أَفْعَل', V: 'تَفَعَّل', VI: 'تَفاعَل', VII: 'اِنْفَعَل', VIII: 'اِفْتَعَل', IX: 'اِفْعَلّ', X: 'اِسْتَفْعَل' };
export const MARK = /[\u064b-\u065f\u0670]/, bare = s => s.replace(/[\u064b-\u065f\u0670]/g, '');
let M, R, books, about, order, full;
export const lexicon = () => M;
const headFile = n => textFile(n).replace('/e-', '/h-');
// The page itself needs the books and the first word. The list of roots and the rules of words come when a word is asked for.
// Each version of the site writes its name into data/s/version.json. A page that stays open while a new version comes out holds lists of the old one, and they lead to the wrong files of the new one: the meanings of nearly every root stand in another file then.
// So each time a word is opened the page looks whether it is still of this version, once a minute at most, and the page is loaded again when it is not (main.js)
const named = () => fetch(new URL('data/s/version.json', base), { cache: 'no-store', signal: AbortSignal.timeout?.(4000) }).then(r => (r.ok ? r.json() : null)).then(j => j?.v || '', () => ''); let born = null, looked = 0, old = false;
export async function outdated(now = false) { if (old) return true; const mine = await born; if (!mine || (!now && Date.now() - looked < 6e4)) return false; looked = Date.now(); const v = await named(); return old = !!v && v !== mine; }
export async function open() { born ??= named(); looked = Date.now(); const p = await get('data/s/page.json'); books = p.books; about = p.about; return p; }
// the bare readings of a spelling, and the readings as the page shows them, for the page's own questions: what is the past of this verb?
export const known = async w => { await ready(); return M.known(w); }, analyze = async w => { await ready(); return (await M.analyze(w)).list; };
// the reading that a word opens with, for the word check
export const first = async w => { await ready(); return opens(M, R, w, get); };
// what a word that was touched in a text opens: the word itself, without the letters that are joined to it
export const itself = async w => { try { await ready(); return await touched(M, R, w, get); } catch { return { q: w, at: 0 }; } };
export const ready = () => full ??= Promise.all([get('data/s/roots.txt'), get('data/root_fixes.json'), get('data/s/old.json')]).then(([t, fx, was]) => { R = new Map(); R.old = was.old || {}; R.names = new Set(was.names); order = []; t.split('\n').forEach((l, n) => l.split(' ').forEach(k => { R.set(k, [k, n]); order.push(k); })); M = new Morph(n => get('data/morph/' + n), R, fx.fix); return M.init(); }).catch(e => { full = null; throw e; });
const WEAK = 'ويء', SEAT = 'اوىيءئؤأإآ';
// Which letters of the word are the root's own. Letters are given with their marks: [{t, r: 0..3 or -1, part: pre|stem|suf}]
export function lettersOf(a) {
  const out = []; for (const s of a.segs) for (const c of s.t) if (MARK.test(c) && out.length) out.at(-1).t += c; else if (!MARK.test(c)) out.push({ t: c, r: -1, part: s.k }); else out.push({ t: c, r: -1, part: s.k });
  const root = [...(a.root || '')], stem = out.map((l, i) => [l, i]).filter(([l]) => l.part === 'stem'); let best = null;
  const walk = (i, from, got, exact) => {
    if (i === root.length) { const score = exact * 10 + got.filter(x => x >= 0).length; if (!best || score > best.score) best = { score, got }; return; }
    for (let k = from; k < stem.length; k++) { const c = stem[k][0].t[0], same = c === root[i] || (c === 'آ' && root[i] === 'أ'); if (same || (WEAK.includes(rootKey('بب' + root[i]).at(-1) || root[i]) && SEAT.includes(c)) || (SEAT.includes(root[i]) && SEAT.includes(c))) walk(i + 1, k + 1, [...got, stem[k][1]], exact + (same ? 1 : 0)); }
    walk(i + 1, from, [...got, -1], exact);
  };
  if (root.length <= 5) walk(0, 0, [], 0);
  best?.got.forEach((k, i) => { if (k >= 0) out[k].r = i; });
  return out;
}
// A word that only the books have gives way to one that is said the same: it would stand on the tree twice and open the same page.
// A verb and a noun that are said the same are two words, غَدَقَ and الغَدَق, and each opens its own page. Whether the books have both is settled once, by how they print them (build/word_roots.py, signs), and none is left out here
const side = w => (w.kind === 'v' ? 'v' : 'n');
const once = l => {
  const known = w => w.en || w.form || w.common, seen = new Map(); for (const w of l) if (known(w)) { const s = sounds(w.word); (seen.get(s) || seen.set(s, []).get(s)).push(w); }
  const out = l.filter(w => { if (known(w)) return true; const s = sounds(w.word), had = seen.get(s) || seen.set(s, []).get(s); if (had.some(o => side(o) === side(w))) return false; had.push(w); return true; });
  for (const w of out) if (!w.nth && MARK.test(w.word) && seen.get(sounds(w.word))?.some(o => side(o) !== side(w))) w.nth = TWIN[side(w)]; return out;
};
export const words = l => once(l.map(([word, kind, form, en, common, sure = 0, books = 0, note = '', nth = 0]) => ({ word, kind, form, en, common, sure, books, note: note || '', nth })));      // sure 3: a book explains it; books: a bit for each of them; note: pl, place, person;
// A word the list does not know but the books have: the root of the article it stands in, the books that have it, and its marks as a book prints them
const flatten = s => bare(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
async function attested(w) {
  const { canon, shardOf, tail, agree } = await import('./found.js'), look = async c => c.length < 3 ? '' : (await get(`data/found/${String(shardOf(c)).padStart(3, '0')}.json`))[c]; let c = canon(w), hit = await look(c); if (!hit && /^[بكل]/.test(c) && c.length > 4) hit = await look(c = c.slice(1)); if (!hit) return [];
  // the roots that books have it under: one word with its roots, or another word where its harakat are others
  const [key, hex, t0 = '', others = ''] = hit.split('|'), words = [{ t: t0, at: { [key]: hex } }]; for (const o of others.split(' ').filter(Boolean)) { const [k, h, t] = o.split(':'), same = words.find(x => !t ? x === words[0] : x !== words[0] && agree(tail(x.t, c), tail(t, c))); if (same) same.at[k] = h; else words.push({ t, at: { [k]: h } }); }
  const asked = tail(w, c), fit = words.filter(x => !x.t || agree(asked, tail(x.t, c)));
  return (fit.length ? fit : words.slice(0, 1)).map(({ t, at }) => {
  const key = Object.keys(at)[0], bits = Object.values(at).map(h => parseInt(h, 16));
  const cut = s => { const n = [...bare(s)].length - c.length; let i = 0, k = 0; for (; i < s.length && k < n; i++) if (!MARK.test(s[i])) k++; while (MARK.test(s[i] || '') && i) i++; return [s.slice(0, i), s.slice(i)]; }, [pre, core] = cut(w), own = (core.match(/[\u064b-\u0652]/g) || []).length >= (bare(core).length - 1) * .6 ? core.normalize('NFC').replace(/[\u064b\u064c\u064d\u064e\u064f\u0650]+$/, '') : flatten(cut(t)[1]) === flatten(core) && t ? cut(t)[1].normalize('NFC').replace(/[\u064b\u064c\u064d\u064e\u064f\u0650]+$/, '') : core;
  const segs = [], b = bare(pre), al = /[اأ]?ل$/.exec(b), said = al ? own : own.replace(/^(.[\u064b-\u0650]?)\u0651/, '$1'); if (b) { const j = al ? b.slice(0, al.index) : b; for (const x of j) segs.push({ k: 'pre', t: x, ar: 'وف'.includes(x) ? 'حرف عطف' : 'حرف جر' }); if (al) segs.push({ k: 'pre', t: al[0], ar: 'أداة تعريف' }); } segs.push({ k: 'stem', t: said, ar: '' });
  const name = R.names.has(key);
  return { root: name ? '' : key.replace(/ء/g, 'أ'), key: name ? '' : key, ...(name && { name: key }), ...(Object.keys(at).length > 1 && !name && { roots: Object.keys(at), more: { at } }), x: 'book', exact: 1, in: books.map((x, i) => bits.some(b => b >> i & 1) ? i : -1).filter(i => i >= 0), diac: segs.map(s => s.t).join(''), lex: own.replace(/^(.[\u064b-\u0650]?)\u0651/, '$1'), gloss: '', pos: '', pat: '', wazn: '', form: '', segs, feats: { ar: [], en: [] }, alts: [], marks: (own.match(/[\u064b-\u0652]/g) || []).length >= (bare(own).length - 1) * .6 };  });
}
// A word with its harakat that neither the analysis nor the list has. It may stand so in a book, in the entries of the roots of the nearest words: then it is a word of that root. Else it is not found, and the near ones are offered
async function printed(one, list) {
  const { meanings } = await import('./said.js'), l = list.filter(a => a.key && a.x !== 'guess'), keys = [...new Set(l.flatMap(a => a.roots || [a.key]))].slice(0, 3), word = (key, more) => ({ root: key.replace(/ء/g, 'أ'), key, diac: one, lex: one.normalize('NFC').replace(/[\u064b-\u0650]+$/, ''), gloss: '', pos: '', pat: '', wazn: '', form: '', segs: [{ k: 'stem', t: one, ar: '' }], feats: { ar: [], en: [] }, alts: [], marks: true, in: [], ...more });
  for (const k of keys) { const has = new Set(); for (const r of (await meanings(k).catch(() => null))?.m || []) if (r && (r[0] + ' ' + r[1]).match(/[\u0621-\u063a\u0641-\u0652\u0670\u0671]+/g)?.some(w => w.length > 2 && same(one, w) > 1)) for (const b of r[2]) has.add(parseInt(b, 16)); if (has.size) return word(k, { x: 'book', exact: 1, in: [...has].sort((a, b) => a - b), wazn: waznOf(one, k) }); }
  return word(keys[0] || '', { x: 'near', to: list[0].diac });
}
export async function search(q, at = 0) {
  q = clean(q); if (q) get(fileOf(q)).catch(() => {}); await ready(); let { one, list, sure } = await look(M, R, q, get, at); if (at >= TWIN.v) at = 0; const first = list[0]; if (first?.x === 'rule' && first.more.of && first.more.far) { const f = (await attested(one).catch(() => [])).find(x => x.key === first.key || x.roots?.includes(first.key)); if (f) list = [{ ...first, in: f.in, more: { ...first.more, far: 1 } }, ...list.slice(1)]; }      // it stands in the books' text, in an article of its own root
  if (!first || first.x === 'guess' || first.x === 'obj' || first.x === 'obj2') { const f = await attested(one).catch(() => []); if (f.length && first?.x !== 'guess' && f.length === 1 && !f[0].roots && first?.key === f[0].key) ; else if (f.length) list = [...f, ...list.filter(x => x.x !== 'guess' && !f.some(y => y.key === x.key || y.roots?.includes(x.key)))]; }
  if (!sure && at < 99 && !['guess', 'obj', 'obj2'].includes(first?.x) && list[0] && !list[0].asRoot) list = [await printed(one, list), ...list];
  const a = list[at], m = { q, one, list, at, a, key: a?.key || '', entries: [], family: [], trees: [], near: [], guess: a?.x === 'guess' || a?.x === 'near' };
  if (!a) return m;
  if (!m.guess && !a.asRoot) get(fileFor(a)).catch(() => {}); for (const k of new Set([...(a.key ? keysOf(a) : []), ...Object.keys(a.more?.from || {})])) { const at = R.get(k); if (at) get(headFile(at[1])).catch(() => {}); }      // what comes next is asked for at once
  m.word = a.asRoot ? a.root : a.diac; m.root = [...(a.root || '')]; m.letters = a.asRoot ? [...a.root].map((t, r) => ({ t, r, part: 'stem' })) : a.x === 'guess' ? [...a.diac].map(t => ({ t, r: m.root.indexOf(t), part: 'stem' })) : lettersOf(a);
  if (!m.key && a.lex && !a.asRoot) { const k = await articleOf(a, get); if (k && R.get(k)) { m.key = k; m.small = true; } }   // no root, and yet the books explain it: under this article
  if (!m.key && a.name) { m.key = a.name; m.small = true; }                       // a foreign word or a name: its article, and no tree
  if (m.trees.length > 1) m.family = once(m.trees.flatMap(t => t.family));
  m.said = { word: a.listed || a.lex || '', keys: m.small || !m.key ? [m.key] : keysOf(a), from: m.small ? [] : Object.keys(a.more?.from || {}) };
  if (!m.key) return m;
  for (const k of m.small ? [m.key] : keysOf(a)) {
    const at = R.get(k), mine = l => { m.trees.push({ key: k, root: k === m.key ? m.root : [...k.replace(/ء/g, 'أ')], family: words(l) }); if (k === m.key) m.family = m.trees.at(-1).family; }; if (!at) { mine((await get('data/s/family.json'))[k] || []); continue; } let has = false;
    const seen = {}; for (const row of await get(headFile(at[1]))) { if (row[0] !== k) continue; if (row[1] === 'words') { has = true; mine(row[2]); if (a.asRoot && row[3]) m.here = row[3]; continue; } const [, b, head, v, page, inferred, start, size, verses, noted = 0] = row, n = seen[b] = (seen[b] ?? -1) + 1; m.entries.push({ key: k, file: at[1], b, n, book: books[b], head, vol: volumeOf(books[b], v), page, inferred, start, size, verses, noted }); }
    if (!has) mine([]);
  }
  for (const k of m.said.from) { const at = R.get(k), want = new Set(a.more.from[k].map(([b, n]) => b + '.' + n)), seen = {}; if (at) for (const row of await get(headFile(at[1]))) if (row[0] === k && row[1] !== 'words') { const [, b, head, v, page, inferred, start, size, verses, noted = 0] = row, n = seen[b] = (seen[b] ?? -1) + 1; if (want.has(b + '.' + n)) m.entries.push({ key: k, file: at[1], b, n, book: books[b], head, vol: volumeOf(books[b], v), page, inferred, start, size, verses, noted }); } }   // the entries of another root that explain this very word
  if (m.small) { const w = flatten(a.lex), own = m.entries.filter(e => flatten(e.head.replace(/[^\u0621-\u0652]/g, '')).replace(/^ال/, '') === w); if (own.length) m.entries = own; m.family = []; m.turns = []; return m; }
  const i = order.indexOf(m.key); m.near = i < 0 ? [] : [...order.slice(Math.max(0, i - 4), i), ...order.slice(i + 1, i + 5)];
  const L = [...m.key]; m.turns = L.length === 3 ? [[1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]].map(p => rootKey(p.map(i => L[i]).join(''))).filter((k, i, s) => k && k !== m.key && R.has(k) && s.indexOf(k) === i) : [];   // the same letters in another order, as al-Khalil arranged his book
  return m;
}
// The whole text of some entries, and the editors' notes on them where there are any. Loaded when a reader opens a book.
export async function fill(entries) {
  await Promise.all([...new Set(entries.filter(e => !e.paras).map(e => e.file))].map(async f => { const mine = entries.filter(e => e.file === f && !e.paras), [rows, notes] = await Promise.all([get(textFile(f)), about.notes && mine.some(e => e.noted) ? get(noteFile(f)).catch(() => []) : []]), seen = {}; for (const [k, b, , , , , paras] of rows) { const id = k + b, n = seen[id] = (seen[id] ?? -1) + 1, e = mine.find(e => e.key === k && e.b === b && e.n === n); if (e) { e.notes = notes.find(x => x[0] === k && x[1] === b && x[2] === n)?.[3] || []; e.paras = paras; } } })); return entries;
}
export const wsp = r => [...r].join(' ');
export const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const cite = e => `${e.vol ? `ج ${ar(e.vol)}، ` : ''}ص ${ar(e.page)}`;

// The word's own forms inside an entry, to mark them.
export function matcher(a) {
  if (!a?.lex) return null; const f = s => dediac(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const c = [...new Set([f(a.lex), f(a.segs.find(s => s.k === 'stem')?.t || '')])].map(s => s.length > 3 ? s.replace(/[ياوه]$/, '') : s).filter(s => s.length > 1); if (!c.length) return null;
  const re = new RegExp(`^[وف]?[بكل]?(ال|ل)?(${c.join('|')})[ياوه]?(ت|تا|ه|ها|هم|هن|ك|كم|نا|ني|ي|ون|ين|ان|ات|وا|ا|ته|تها|تهم)?$`); return w => re.test(f(w));
}
// The opening of an entry may have been cut within the sign of a page's turn: what is left of the sign goes, and a line that held nothing else is not one
export const opening = l => l.reduce((out, p) => { const t = p.replace(/\s*⟦[\d:]*(?= …$|$)/, ''); if (/^ ?…$/.test(t) && out.length) out[out.length - 1] = out.at(-1).replace(/ …$/, '') + ' …'; else if (t) out.push(t); return out; }, []);
const TOKEN = /(⟦\d+:\d+⟧)|([ء-ي\u064b-\u065f\u0670]+)/g;
let noteId = 0;
// An entry's text as elements: page turns, the word marked, lines of poetry in halves, and each editor's note behind its number.
export function draw(entry, a, short = false) {
  const paras = short ? opening(entry.start) : entry.paras, notes_ = short ? [] : entry.notes, limit = Infinity;
  const hit = matcher(a), box = el('div', 'text'); let left = limit;
  paras.forEach((p, pi) => {
    if (left <= 0) return; let end = p.length;
    if (bare(p).length > left) { let n = 0, i = 0; for (; i < p.length && n < left; i++) if (!MARK.test(p[i])) n++; end = p.lastIndexOf(' ', i); if (end < 20) { if (box.lastChild) { box.lastChild.append(' …'); left = 0; return; } end = i; } }
    left -= bare(p).length; const P = el('p'), notes = notes_.filter(n => n[0] === pi && n[1] <= end), dots = p.indexOf(' ... ');
    const put = (to, from, till) => {
      const cuts = notes.filter(n => n[1] > from && n[1] <= till || (n[1] === from && from === 0)); let i = from;
      const run = z => { const s = p.slice(i, z); let last = 0; for (const m of s.matchAll(TOKEN)) { if (m.index > last) to.append(s.slice(last, m.index)); last = m.index + m[0].length; if (m[1]) to.append(el('span', 'turn', `ص ${ar(m[1].match(/:(\d+)/)[1])}`)); else if (hit?.(m[2])) to.append(el('mark', '', m[2])); else to.append(m[2]); } if (last < s.length) to.append(s.slice(last)); i = z; };
      for (const n of cuts) { run(n[1]); to.append(note(n)); } run(till);
    };
    const halves = dots > 0 && p.indexOf(' ... ', dots + 1) < 0 && [bare(p.slice(0, dots)), bare(p.slice(dots + 5))].every(h => h.length > 9 && h.length < 60) && end === p.length;
    if (halves) { P.className = 'verse'; const A = el('span'), B = el('span'); put(A, 0, dots); put(B, dots + 5, p.length); P.append(A, el('i', '', ' ... '), B); } else { put(P, 0, end); if (end < p.length) P.append(' …'); }
    box.append(P);
  });
  return box;
}
function note([, , label, text]) {
  const w = el('span', 'fn'), b = el('button', '', ar(label)), n = el('span', 'fn-text'), id = 'fn' + ++noteId; b.type = 'button'; b.ariaExpanded = 'false'; b.ariaLabel = `حاشية المحقق ${ar(label)}`; b.setAttribute('aria-controls', id); n.id = id; n.hidden = true; n.setAttribute('role', 'note');
  n.append(el('b', '', 'حاشية المحقق'), ' ' + text); b.onclick = () => { n.hidden = !n.hidden; b.ariaExpanded = String(!n.hidden); }; w.append(b, n); return w;
}
