// Which word a spelling is, and which root or roots it stands under. The one list of words and roots answers (build/word_roots.py: data/w/NNN.json), made from the books: it is asked first, by a tap, an address, a search, a tree, the API and the word check.
// The word analysis (morph.js) is a helper. It takes off what is joined to an inflected form (وسيكتبونها), so that the bare word can be looked up in the list, and it says how the form is built. It never puts a word, a root, harakat or a وزن of its own over one that the books have.
// A word that no book has keeps what the analysis knows of it, comes after the books' words, and says that it is not from these books (out: 1).
import { readings } from '../lookup.js';
import { sounds } from './names.js';
import { spelled, which } from './which.js';
import { waznOf } from './wazn.js';
import { dress, HARAKA, modern, same } from './exact.js';
import { isTool } from './small.js';
import { slip } from './slips.js'; import { mend, odd } from './ta.js';
export const TWIN = { v: 90, n: 91 };          // in place of the number of a reading: the verb, or the noun, of two that are spelled the same
export const SHARDS = 256, MARKS = /[\u064b-\u065f\u0670]/g;
export const letters = w => w.replace(MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/ى$/, 'ا').replace(/ى/g, 'ي').replace(/^ا[ءئويت]ت(?=..)/, 'ات');
export const shardOf = c => { let h = 0; for (const x of c) h = (h * 31 + x.codePointAt()) >>> 0; return h % SHARDS; };
export const ruleFile = w => `data/r/${String(shardOf(letters(w))).padStart(3, '0')}.json`;
export const spelledFile = w => ruleFile(w).replace('/r/', '/f/');
export const fileOf = w => `data/w/${String(shardOf(letters(w))).padStart(3, '0')}.json`;
const bare = w => w.replace(MARKS, ''), nfc = w => w.normalize('NFC'), shown = k => k.replace(/ء/g, 'أ'), none = a => !a || !a.lex || a.asRoot || a.x === 'guess';
const books = r => { let n = 0; for (let b = parseInt(r[2], 16); b; b = Math.floor(b / 2)) n += b % 2; return n; }, rootsOf = r => r[1].split(' ');
const kindOf = y => (y.pos === 'verb' || y.kind === 'v' ? 'v' : 'n');
// how the word that was written and a word fit: 3 to the letter, 2 but for the ending, 1 as far as the harakat that are written say, 0 not
const close = (one, w, own) => same(one, w, own) || (sounds(w) === sounds(one) ? 2 : 0);
const alike = (a, b) => sounds(a) === sounds(b) || (which(a, b) === 2 && which(b, a) === 2);

/* ---- a row of the list as a reading ---- */
// row: [word, "root root", books in base 16 and one letter for what the books use it as, more]
const KIND = { v: ['فعل', 'verb'], n: ['اسم', 'noun'], l: ['اسم', 'noun'], s: ['صفة', 'adjective'] };
const kindsOf = r => (r[3]?.pos ? [r[3].pos] : r[2].endsWith('w') ? (r[3]?.first === 'v' ? ['v', 'n'] : r[3]?.first === 'n' ? ['n', 'v'] : ['v', 'n']) : [r[2].endsWith('v') ? 'v' : 'n']);
function reading(row, kind, a) {
  const k = row[2].endsWith('w') || kind === 'v' ? kind : row[2].at(-1), keys = rootsOf(row), verb = kind === 'v', own = a && keys.includes(a.key);
  const base = a && (kindOf(a) === 'v') === verb && !(row[3]?.whole) ? { ...a, segs: a.segs.map(s => ({ ...s })) } : { x: 'book', exact: 1, diac: row[0].replace(/^ٱ/, 'ا'), gloss: a && row[3]?.whole ? a.gloss : '', pos: '', kind: verb ? 'v' : 'n', type: KIND[k] || null, pat: '', form: '', segs: [{ k: 'stem', t: row[0].replace(/^ٱ/, 'ا'), ar: '' }], feats: { ar: k === 'l' ? ['جمع'] : [], en: k === 'l' ? ['plural'] : [] }, alts: [], marks: true };
  delete base.also; const stem = a?.segs?.find(s => s.k === 'stem')?.t || '', broken = own && (verb || !alike(stem, row[0])), fits = own && (verb || a.key === keys[0]), wazn = (broken && fits && base.wazn) || waznOf(row[0].replace(/ًا$/, ''), keys[0], verb) || (fits && base.wazn) || '';      // كُتُب is of the وزن فُعُل, and not of that of كِتَاب
  if (row[3]?.common) for (const s of base.segs) if (s.k === 'stem' && s.ar === 'علم') Object.assign(s, { ar: 'اسم', en: 'noun' });
  return Object.assign(base, { lex: alike(base.lex || '', row[0]) ? base.lex : row[0], wazn, pat: own ? base.pat : '', in: [...parseInt(row[2], 16).toString(2)].reverse().flatMap((b, i) => (b === '1' ? [i] : [])), key: keys[0], root: own && a.key === keys[0] ? a.root : shown(keys[0]), roots: keys, more: row[3] || {}, listed: row[0], ...(a && !own && { moved: 1 }), ...(row[3]?.common && { type: KIND.n, pos: 'noun' }), ...(!parseInt(row[2], 16) && { out: 1 }) });
}

// a word of several roots, seen from another of them: كَوْكَب is فَوْعَل of ك ك ب, and فَعْلَل of ك و ك ب. A verb keeps its form
export const seenFrom = (a, key) => (key === a.key ? a : { ...a, key, root: shown(key), wazn: waznOf((a.listed || a.lex).replace(/ًا$/, ''), key, kindOf(a) === 'v') || (kindOf(a) === 'v' ? a.wazn : ''), pat: '' });

/* ---- a word that no dictionary here has ---- */
// Made by the rules of Arabic from a word of the list (متراضية from تراضى), or a name or a borrowed word that is seen elsewhere (build/rule.py: data/r/NNN.json). Asked for only when nothing else knows the word. It hangs on no tree
// row: [word, "root root", r made by rule | u used in old books | f borrowed | m a name | c listed by an academy (build/academies.py), how far it was found (0 to 6: 4 and 5 are only possible, 6 is listed by an academy), the word it is made from, how]
const RULE = { a: 's', af: 's', p: 's', pf: 's', l: 'l' };
export const ruled = ([w, k, l, far, of, how]) => { const ks = k ? k.split(' ') : [], verb = l[1] === 'v', name = l[0] === 'm' || l === 'cm', t = verb ? 'v' : RULE[how?.replace('*', '')] || 'n'; return { x: 'rule', exact: 1, diac: w, lex: w, gloss: '', pos: name ? 'noun_prop' : '', kind: verb ? 'v' : 'n', type: name ? ['اسم علم', 'name'] : KIND[t], pat: '', form: '', wazn: ks[0] ? waznOf(w, ks[0], verb) : '', segs: [{ k: 'stem', t: w, ar: '' }], feats: { ar: t === 'l' ? ['جمع'] : [], en: t === 'l' ? ['plural'] : [] }, alts: [], marks: HARAKA.test(w), in: [], key: ks[0] || '', root: shown(ks[0] || ''), roots: ks, more: { l: l[0], ...(of && { far, of: [of, how] }) }, out: 1 }; };
const byRule = async (one, load) => { const l = (await load(ruleFile(one)).catch(() => ({})))[letters(one)] || [], seen = new Set(); return (HARAKA.test(one) ? l.filter(r => close(one, r[0], true) > 1 || (!HARAKA.test(r[0]) && spelledSo(one, r[0]))) : l.filter(r => spelledSo(one, r[0]))).filter(r => !seen.has(r[0] + r[1]) && seen.add(r[0] + r[1])).slice(0, 4).map(ruled); };

/* ---- what is joined to a word ---- */
const AFTER = { ا: 'تنوين النصب', ون: 'علامة الجمع', ين: 'علامة الجمع أو المثنى', ان: 'علامة المثنى', ات: 'علامة الجمع' }, PRONOUN = /^(ه|ها|هم|هن|هما|ك|كم|كن|كما|نا|ي|ني)$/;
// the word as it was written, with what is joined to it apart. What is neither before nor after a word is taken for the word's own
function form(x, one) {
  const l = [...one.matchAll(/([^\u064b-\u0652\u0670])([\u064b-\u0652\u0670]*)/g)].map(m => m[0]), stem = bare(x.lex).length, at = letters(one).indexOf(letters(x.lex)), cut = (a, b) => l.slice(a, b).join(''), b = at < 0 ? '' : bare(cut(0, at)), e = at < 0 ? '' : bare(cut(at + stem));
  if (at < 0 || !/^[وفأ]?[بلكس]?(?:ا?ل)?$/.test(b) || (e && !AFTER[e] && !PRONOUN.test(e))) return { ...x, diac: one, segs: [{ k: 'stem', t: one, ar: '' }] };
  const segs = [], al = /ا?ل$/.exec(b.length > 1 || b === 'ل' && /^ل\u0652/.test(l[at - 1]) ? b : ''), z = at - (al ? al[0].length : 0);
  for (const c of l.slice(0, z)) segs.push({ k: 'pre', t: c, ar: /^[وف]/.test(c) ? 'حرف عطف' : /^أ/.test(c) ? 'همزة الاستفهام' : /^س/.test(c) ? 'حرف استقبال' : 'حرف جر' }); if (al) segs.push({ k: 'pre', t: cut(z, at), ar: 'أداة تعريف' });
  segs.push({ k: 'stem', t: cut(at, at + stem), ar: '' }); if (e) segs.push({ k: 'suf', t: cut(at + stem), ar: AFTER[e] || 'ضمير متصل' }); return { ...x, diac: one, segs };
}
// A form of a word that the analysis lacks: ways to take off و ف and ال and one letter of بكل before it, and a plural, a dual or a pronoun after it. [what stands before, the word, what stands after]
function* peeled(one) {
  const at = bare(one) === one ? null : [...one.matchAll(/([^\u064b-\u0652\u0670])([\u064b-\u0652\u0670]*)/g)].map(m => m[0]), w = bare(one), piece = (a, b) => (at ? at.slice(a, b).join('') : w.slice(a, b));
  for (const m of [/^[وف]?[بك]?ال/, /^[وف]?لل/, /^[وف]?[بكل]/, /^[وف]/, /^/]) { const p = m.exec(w)?.[0]; if (p === undefined) continue; const from = p.endsWith('لل') && p.length > 1 ? p.length : p.length;
    for (const s of ['', 'هما', 'ها', 'هم', 'هن', 'كما', 'كم', 'كن', 'نا', 'ه', 'ك', 'ي', 'ات', 'ون', 'ين', 'ان', 'ا']) { if ((!p && !s) || !w.endsWith(s) || w.length - from - s.length < 3 || (/ل$/.test(p) && p.length > 1 && s && !AFTER[s])) continue; const b = piece(from, w.length - s.length); if (s === 'ات') yield [p, b + 'ة', s]; yield [p, b.replace(/^(.)\u0651/, '$1'), s]; if (PRONOUN.test(s) && bare(b).endsWith('ت')) yield [p, b.replace(/ت[\u064b-\u0650]?$/, 'ة'), s]; } }
}

// ك or ب taken off a word, though what is left is hardly used today and the Quran doesn't have it: most often that is chance
const chance = c => c.how === 'form' && c.a?.lp <= -50 && !(c.q >= 1) && c.y.segs.some(s => s.k === 'pre' && /^[كبلف]\u064e?\u0650?$/.test(s.t) && !/مضارع|تعريف/.test(s.ar));

/* ---- every word that the spelling can be ---- */
// Each is { y: the reading, row, how: 'word' | 'form' | 'tool' | 'root', q: how often the Quran has this spelling as this word, fit }
async function candidates(one, raw, load, again) {
  const marked = HARAKA.test(one), z = letters(one), rows = async w => (await load(fileOf(w)))[letters(w)] || [], out = [], first = (await rows(one)).filter(r => marked ? close(one, r[0], true) : spelledSo(one, r[0]));
  const said_ = (await load(fileOf(one)))['!']?.[z] || [], just = marked ? said_.filter(([f]) => close(one, f) > 1) : said_, quran = marked && !just.length ? said_.filter(([f]) => close(one, f)) : just, said = (keys, w, kind) => { let q = 0, lemma = false; for (const [, k, lex, t, c, off] of quran) if (keys.includes(k) && (!t || t === kind || off)) { q += c; if (off || which(lex, w) === 2) lemma = true; } return { q, lemma }; };
  const have = (row, kind) => out.find(c => c.row === row && kindOf(c.y) === kind), taken = new Set();
  // 1. the word itself, as the books have it. What the analysis knows of that very word goes with it
  const mine = (row, kind) => { const l = raw.filter(a => !none(a) && a.segs.every(s => s.k !== 'pre' || !/حرف|همزة|لام/.test(s.ar) || /مضارعة/.test(s.ar)) && letters(a.diac) === letters(a.lex) && kindOf(a) === kind && !isTool(a.pos) && alike(a.lex, row[0])); l.sort((x, y) => x.segs.length - y.segs.length); return l.find(a => rootsOf(row).includes(a.key)) || l[0] || null; };
  for (const row of first) kindsOf(row).sort((x, y) => (row[3]?.first ? 0 : !!mine(row, y) - !!mine(row, x))).forEach((kind, i) => { const a = mine(row, kind); if (a) taken.add(a); const y = reading(row, kind, a), own = row[0].replace(/^ٱ/, 'ا'); if (a && (bare(a.diac) !== bare(own) || close(own, a.diac) < 2 || (kind === 'n' && a.segs.some(s => s.k === 'suf' && !/^تاء التأنيث/.test(s.ar))))) Object.assign(y, { diac: own, segs: [{ k: 'stem', t: own, ar: y.segs.find(s => s.k === 'stem')?.ar || '' }] }); out.push({ y, row, how: 'word', ...said(rootsOf(row), row[0], kind), a, second: i && !a }); });
  // 2. the forms that the analysis can read: the word that each is a form of is looked up in the list. All their files are asked for at once
  for (const f of new Set(raw.filter(a => !none(a) && !taken.has(a) && a.lex).map(a => fileOf(a.lex)))) load(f).catch(() => {});
  for (const a of raw) {
    if (none(a) || taken.has(a)) continue; const kind = kindOf(a), itself = letters(a.diac) === letters(a.lex) && a.segs.length < 2;
    if (isTool(a.pos) && !(await rows(a.lex)).some(r => a.key && alike(a.lex, r[0]) && rootsOf(r).includes(a.key))) { if (itself && first.some(r => r[3]?.whole)) continue; out.push({ y: { ...a }, how: 'tool', whole: itself, q: quran.reduce((n, [f, k, lex, , c]) => n + ((!k || a.key || letters(lex) === letters(a.lex)) && close(f, a.diac) > 1 ? c : 0), 0), a }); continue; }
    const l = await rows(a.lex), of = r => (kindsOf(r).includes(kind) ? 2 : 0) + (rootsOf(r).includes(a.key) ? 1 : 0), its = l.filter(r => alike(a.lex, r[0])).sort((x, y) => (kind === 'n' && of(x) > 1 && of(y) > 1 && books(y) - books(x)) || of(y) - of(x));      // قياسها is قياس, under the root that the books give it: for a noun the list goes before the analysis
    let row = its.find(r => of(r) > 1) || its[0], other = false;
    if (!row && !itself) { row = l.filter(r => of(r) === 3 && parseInt(r[2], 16) && which(a.lex, r[0]) === 1).sort((x, y) => books(y) - books(x))[0]; other = !!row; }      // the list prints the word with fewer harakat, or with more
    if (row && itself && have(row, kind)) continue; const y = row ? reading(row, kind, a) : { ...a, ...(!isTool(a.pos) && a.pos !== 'noun_prop' && { out: 1 }) }; if (row && kindOf(y) === kind) y.diac = a.diac;
    if (y.out && !row && itself && l.some(r => r[3]?.use && bare(r[0]) === r[0] && !parseInt(r[2], 16))) y.more = { use: 1 };      // the list has it without harakat, and says that the books' text holds it
    out.push({ y, row, how: itself ? 'word' : 'form', ...(row ? said(rootsOf(row), row[0], kind) : said([a.key], a.lex, kind)), a, other });
  }
  // 3. a form of the Quran that the analysis cannot read, or reads as another verb: فَأَعْرِضْ is of أَعْرَضَ, though its letters also fit عَرَضَ
  for (const [f, k, lex, t, c, off] of quran) if (k) { const its = out.filter(c => c.q >= 1 && (c.y.roots || [c.y.key]).includes(k)), fit = its.filter(c => close(f, c.y.diac) > 1), r_ = off ? null : (await rows(lex)).find(r => rootsOf(r).includes(k) && which(r[0], lex) === 2); if (fit.length && !(marked && r_ && t === 'v' && /^أ\u064e/.test(lex) && /أ/.test(f) && fit.every(c => !c.lemma && letters(c.y.lex) !== letters(lex)))) continue; const far = c => { const a = spelled(c.y.diac), b = spelled(f); return a.reduce((n, x, i) => n + (x.v !== b[i]?.v && !!x.v && !!b[i]?.v ? 1 : 0) + (x.d !== b[i]?.d ? 1 : 0), 0); }, near = its.filter(c => bare(c.y.diac) === bare(f) && (c.lemma && !off || !r_)).sort((x, y) => far(x) - far(y))[0]; if (near) { const y = dress(near.y, f); if (close(f, y.diac) > 1) { near.y = y; continue; } } const r = (await rows(lex)).filter(r => rootsOf(r).includes(k) && which(r[0], lex) === 2).sort((x, y) => kindsOf(y).includes(t) - kindsOf(x).includes(t))[0]; if (!r && marked && !off) continue; const kind = t || (r ? kindsOf(r)[0] : 'n'), a = r && (await again(r[0])).find(a => !none(a) && kindOf(a) === kind && alike(a.lex, r[0])), y = reading(r || [lex, k, '0', null], kind, null); delete y.out; if (a) Object.assign(y, { wazn: y.wazn || a.wazn, form: a.form }); out.push({ y: form(y, f), row: r, how: letters(lex) === z ? 'word' : 'form', q: c, lemma: true }); }
  // 4. a word that only the books have, with something joined to it
  const some = out.filter(c => c.row && c.how !== 'tool' && (!marked || close(one, c.y.diac) > 1)), found = some.length > 0, doubt = found && some.every(chance), al = /^[وف]?(?:[بك]?ال|لل)/.test(bare(one)), name = marked && /\u064bا$/.test(one) && quran.some(e => e[0] === one && !e[1]);      // نُوحًا is نُوح, and no verb
  if (!found || al || name || doubt) for (const [p, w, s] of peeled(one)) { if (found && !/ل$/.test(p) && !(name && s === 'ا') && !(doubt && !p)) continue; if (doubt && !al && !name && p || s === 'ات' && w.endsWith('ة') && !doubt && out.some(c => c.a)) continue; for (const r of await rows(w)) { const kinds = kindsOf(r).filter(k => (p.replace(/^[وف]/, '') || AFTER[s] ? k === 'n' : true)); if (!kinds.length || (!parseInt(r[2], 16) && !(s === 'ات' ? 'ruw' : 'ru').includes(r[3]?.l || '-')) || (marked ? close(w, r[0], true) < 2 : !spelledSo(w, r[0])) || out.some(c => c.row === r)) continue;
    const y = reading(r, kinds[0], null); out.push({ y: marked ? form(y, one) : { ...y, diac: p + (s === 'ات' ? r[0].replace(/\u064e?ة$/, '\u064e') : r[0]) + s, segs: [...(p ? [{ k: 'pre', t: p, ar: /ل$/.test(p) && p.length > 1 ? 'أداة تعريف' : 'حرف' }] : []), { k: 'stem', t: s === 'ات' ? r[0].replace(/\u064e?ة$/, '\u064e') : r[0], ar: '' }, ...(s ? [{ k: 'suf', t: s, ar: AFTER[s] || 'ضمير متصل' }] : [])] }, row: r, how: 'form', q: 0, off: 1, cut: p.length * .3 }); } }
  const small = out.some(c => c.how === 'tool' && c.q); if (!marked) for (const c of out) { c.very = quran.some(([f, k]) => (k ? (c.y.roots || [c.y.key]).includes(k) && c.q : c.a && !small) && close(f, c.y.diac) > 1); if (c.how !== 'tool') { const n = quran.reduce((n, [f, k, , , q]) => n + (k && (c.y.roots || [c.y.key]).includes(k) && close(f, c.y.diac) > 1 ? q : 0), 0); c.q = n || (c.q ? .3 : 0) || (c.very ? 1 : 0); } const a = bare(nfc(one)).replace(/ٱ/g, 'ا'), b = bare(nfc(c.y.diac)).replace(/ٱ/g, 'ا').replace(/([^ا])وا$/, a.endsWith('وا') ? '$&' : '$1و'); c.miss = c.how === 'root' || a === b ? 0 : /[أإآ]/.test(a[0]) && /[أإآ]/.test(b[0]) && a[0] !== b[0] ? 12 : [...a].some((x, i) => i && 'أإآ'.includes(x) && b[i] === 'ا') ? 18 : /[^ا]ا$/.test(a) && /أ$/.test(b) ? 7 : a.slice(1) === b.slice(1) && a[0] === 'ا' ? 1 : a.replace(/[أإآ]/g, 'ا') === b.replace(/[أإآ]/g, 'ا') && /ا/.test(a) ? 4 : 5; if (c.how === 'word' && !c.a) c.miss += /^[وف]?[بك]?ال...?/.test(a) ? 8 : /^[يتن]/.test(a) && out.some(o => o.row && o.how === 'form' && o.y.segs.some(s => /مضارع/.test(s.ar))) ? 4 : 0; }
  if (marked && !just.length) for (const c of out) if (c.q) c.q = Math.min(c.q, .9);        // the Quran's spelling is only near this one
  const at_ = quran.filter(([f]) => f === one).sort((x, y) => y[4] - x[4])[0], loose = marked && at_ && !at_[1]; // The analysis puts first what people mean by these letters today: عَطْف and not عِطْف, أَشَارَ and not أَشَرَ. That decides between words of the list, unless the Quran has another of them
  const alone = out.some(o => o.how === 'word'), solid = out.some(o => o.how === 'word' && o.row && books(o.row) > 4), most = c => out.reduce((n, o) => (o === c ? n : Math.max(n, o.q || 0)), 0);
  const has_ = out.some(o => o.how === 'word' && o.row && books(o.row));          // a word that one of these books explains comes before one that only a list or another book has
  // كُزْب is a word of the books, so كزب is not first of all كَ and زُبّ: a letter comes off a word that the books have only for a word that is in use today or in the Quran
  const entire = out.filter(o => (o.how === 'word' && o.row && books(o.row) > 1) || o.off === 1 && !o.cut); out.forEach(c => { c.split = chance(c) && entire.some(o => (o.miss || 0) <= (c.miss || 0)); });
  out.forEach((c, i) => { c.under = has_ && !c.a && !!c.row?.[3]?.l; c.top = c.a && c.a === raw[0] && most(c) < 1 && !((alone || raw.some(a => a.asRoot)) && /مجزوم|أمر|للمجهول/.test([...(c.y.feats?.ar || []), ...c.y.segs.map(s => s.ar)].join())) && !(kindOf(c.y) === 'v' && c.y.segs.some(s => s.k === 'suf' && PRONOUN.test(bare(s.t)) && !/الفاعل/.test(s.ar))) && !(alone && c.y.segs.some(s => (s.k === 'suf' && PRONOUN.test(bare(s.t))) || (solid && /مضارع/.test(s.ar)) || (s.k === 'pre' && !/مضارع|تعريف/.test(s.ar)))); c.i = i; c.fit = marked ? close(one, c.y.diac, !!c.y.segs?.length && !c.y.segs.some(s => s.k === 'suf')) : 1; c.here = !!at_?.[1] && c.lemma && (c.y.roots || [c.y.key]).includes(at_[1]) && (!at_[3] || at_[5] || at_[3] === kindOf(c.y)); c.loose = loose ? (c.how === 'tool' ? 4 : 0) + (name && c.off === 1 ? 3.5 : 0) + (c.a ? 2 : 0) - (AFTER[bare(c.y.segs.at(-1)?.t || '')] && c.y.segs.length > 1 ? 1 : 0) - c.i / 100 : 0; }); return out;
}
// written without harakat: ا can be any alif, and أ only itself
const spelledSo = (one, w) => { const a = bare(nfc(one)).replace(/ٱ/g, 'ا'), b = bare(nfc(w)).replace(/ٱ/g, 'ا'); return a.length !== b.length ? /^[اأإآ]/.test(a) : [...a].every((c, i) => c === b[i] || c === 'ا' || (i && 'اأآ'.includes(c) && 'اأآ'.includes(b[i])) || (c === 'أ' && b[i] === 'ا') || ('يى'.includes(c) && 'يى'.includes(b[i])) ); };

/* ---- their order ---- */
const many = n => Math.log2(1 + n);
// Written without harakat: the word that most books explain, and that the Quran has. A form with something joined to it, a command and a passive come after a word that stands as it is
export function worth(c) { const miss = (c.miss || 0) - (c.top ? 8 : 0);
  const n = c.row ? books(c.row) : 0, segs = c.y.segs || [], pre = segs.filter(s => s.k === 'pre' && !/مضارع|تعريف/.test(s.ar)).reduce((n, s) => n + (/جر/.test(s.ar) ? 2.5 : /استفهام/.test(s.ar) ? 7 : 3.5), 0), stem = segs.find(s => s.k === 'stem')?.ar || '', feats = c.y.feats?.ar?.join(' ') || '';
  if (c.how === 'root') return 9;
  const known = Math.min(3, many(c.row?.[3]?.q || 0) / 3), passive = c.how === 'word' && kindOf(c.y) === 'v' && /^(?:.\u064f.\u0651?\u0650|.\u0650ي.$)/.test(nfc(c.y.lex)), last = c.y.feats?.ar?.includes('مجزوم'), base = !c.y.form || c.y.form === 'I', plain = c.how === 'form' && !segs.some(s => s.k === 'suf') && !/مضارع|أمر/.test(segs.map(s => s.ar).join()) && !/للمجهول/.test(feats) && !AFTER[bare(c.y.diac).slice(bare(c.y.lex).length)];
  if (c.how === 'tool') { const j = segs.find(s => s.k === 'pre' && !/جر/.test(s.ar))?.t[0]; return (/^(بلى|إذن)$/.test(bare(c.y.diac)) ? 28 : c.q ? 18 + many(c.q) + (c.whole ? 5 : 1) : c.whole && /^(adv|conj|part|prep|pron)/.test(c.y.pos) ? 19 : c.whole ? 13 : 15) - (j ? { و: 1, ف: /ضمير/.test(stem) ? 6 : 3 }[j] ?? 3 : 0) - (/جر/.test(segs[0]?.ar) && /^ما?$/.test(bare(segs.at(-1).t)) ? 2 : 0) - miss; }
  if (c.very && c.a?.pos === 'noun_prop' && (!c.row || c.row[3]?.l)) return 20;
  if (c.how === 'word') return (n && c.a ? Math.max(n, 10) + 8 : n ? (n < 6 ? n * 1.2 + 4.8 : n + 6) : c.under ? 5.5 : !c.a && c.row?.[3]?.l === 'x' ? 8 : c.a?.pos === 'noun_prop' ? 6 : c.a && c.row?.[3]?.l === 'w' ? 19.3 : 12.8) + n / 20 + known + (c.q ? (c.q < 1 ? 1 : 2) + Math.min(1.5, many(c.q) / 4) + (c.q > 19 ? 1.5 : 0) : 0) + (kindOf(c.y) === 'v' ? (!n ? -6 : c.row[3]?.first === 'n' && c.row[2].endsWith('w') ? -1.5 : base ? 0 : /^ت/.test(c.y.lex) ? -3.5 : -1.5) : 0) - (passive ? 3 : 0) - (c.second ? 3 : 0) - miss;
  return (n > 11 ? 11 + n / 20 : n ? 5 + n * .55 : 7) + known + (c.q ? (c.q < 1 ? 3 : 7) + many(c.q) * .8 : 0) + (plain ? (letters(segs.find(s => s.k === 'stem')?.t || '') === letters(c.y.lex) ? 8 : 6) : 0) - (kindOf(c.y) === 'v' && !base ? 1.5 : 0) - (/مثنى|المثنى|غائبين|الغائبان/.test(feats) && c.q < 1 ? 2.5 : 0) + (c.very ? .6 : 0) - pre - (segs.some(s => /مضارع/.test(s.ar)) ? 1 : 0) - segs.filter(s => s.k === 'suf').reduce((n, s) => n + (/^(تاء التأنيث|علامة|جمع|ضمير الفاعل)/.test(s.ar) ? .5 : kindOf(c.y) === 'v' ? 3.6 : 2), 0) - (/أمر/.test(stem) ? 3 : 0) - (/للمجهول/.test(feats) ? 3 : 0) - (c.a?.emph ? 4 : 0) - (last ? 3 : 0) - (c.split ? 12 : 0) - (c.off ? 2 : 0) - (c.cut || 0) - (/^obj/.test(c.y.x || '') ? 3 : 0) - miss - c.i / 100;
}
const shaddas = w => (nfc(w).match(/\u0651/g) || []).length;        // a book that marks some letters of a word would have marked a doubled one
const whole_ = w => sounds(w.replace(/\u064e?ة$/, ''));        // ثَانِي and ثَانِيَة are one word to a reader
function sorted(one, list) {
  if (!HARAKA.test(one)) return list.map(c => [c, worth(c)]).sort((a, b) => b[1] - a[1] || a[0].i - b[0].i).map(x => x[0]);
  // With its harakat a word is itself and no other. Two words of the list that are said the same keep the order of the list
  const noun = /[\u064b-\u064d\u0650]\u0651?ا?$/.test(nfc(one).replace(/([\u064b-\u0650])\u0651/, '$1')), open_ = !/(?:[\u064c-\u0650\u0652]|\u064bا?)$/.test(nfc(one).replace(/([\u064b-\u0650])\u0651/g, '$1')), past = /َ$/.test(nfc(one)), nth = c => (c.how === 'word' && c.row && sounds(c.row[0]) === sounds(one) && bare(c.row[0]).replace(/^ٱ/, 'ا') === bare(one) ? 1 : 0), whole = w => letters(w).replace(/ة$/, ''),
    helped = c => { const stem = c.y.segs?.find(s => s.k === 'stem')?.t || ''; return c.a && !(kindOf(c.y) === 'n' && whole(stem) === whole(c.y.lex) && !alike(stem.replace(/ة$/, ''), c.y.lex.replace(/\u064e?ة$/, ''))) ? 1.5 : 0; },
    v = c => ((c.lemma ? 4 : c.q ? 3 : 0) + (c.q ? helped(c) + many(c.q) / 20 + (c.y.form === 'I' && /للمجهول/.test(c.y.feats?.ar?.join()) ? .4 : 0) : 0) + c.loose) - (c.y.out ? (c.how === 'word' ? .4 : 2) : 0) + (c.fit === 1 ? worth(c) / 8 - (shaddas(c.y.segs?.find(s => s.k === 'stem')?.t || c.y.diac) > shaddas(one) ? 1.2 : 0) : 0) - (c.fit < 3 && /\u0651[\u064b-\u0652]?$/.test(nfc(one).replace(/([\u064b-\u0650])\u0651/g, '\u0651$1')) !== /\u0651[\u064b-\u0652]?$/.test(nfc(c.y.diac).replace(/([\u064b-\u0650])\u0651/g, '\u0651$1')) ? .3 : 0) + (c.fit > 2 && !nth(c) ? 10.5 : c.fit > 1 ? 10 : c.fit * 5) + (open_ && nth(c) && !list.some(o => o.here || o.loose > 3) ? 9 : 0) + (c.here ? 1.5 : 0) - (c.off === 1 && !c.q && c.y.segs.at(-1)?.ar === AFTER.ان ? .7 : 0) + (c.row?.[3]?.whole && nth(c) ? 1.5 : 0) - (noun && !c.q && kindOf(c.y) === 'v' ? 6 : 0) + (past && c.how === 'word' && kindOf(c.y) === 'v' ? .6 : 0);
  return list.map(c => [c, v(c), nth(c), c.fit > 1 && nth(c) ? 0 : worth(c)]).sort((a, b) => b[1] - a[1] || b[2] - a[2] || b[3] - a[3] || a[0].i - b[0].i).map(x => x[0]);
}

// Is the reading a word of the books that is written just so, with nothing joined to it but ال
const isOwn = (y, one) => !!y.in?.length && !!y.listed && (letters(y.listed) === letters(one) || 'ال' + letters(y.listed) === letters(one)) && !y.segs?.some(s => s.k === 'suf' || (s.k === 'pre' && !/تعريف/.test(s.ar)));
// What a search means, from the letters to the roots: the one way in for the page, the Worker's pages, the API and the word check. M: the analysis; R: the roots; load: a file by its address; at: 99 and up for a fruit that would open as another word: its number among the words of the list that are spelled so. A smaller one is a place in the answer, and the page takes it from there
// sure: false where the word came with its harakat and no source here has it so. The readings are then only near ones
// Letters that Arabic has none for, as Iraq, the Gulf or Tunis type them: each stands for one of ours, and dropped it would leave another word. The g is ق in most mouths and ج in Egypt, so the likelier of these two is taken, a word of its own before a form of another, one with ك where neither is known, and ج where none is
const OURS = { چ: 'ج', ژ: 'ج', ڤ: 'ف', پ: 'ب', ک: 'ك', ی: 'ي', ە: 'ه', ہ: 'ه' }, G = /[گڭݣڴڨ]/g;
export async function ours(M, q) {
  q = q.replace(/[چژڤپکیەہ]/g, c => OURS[c]); if (!q.match(G)) return q; let best = '', lp = -1e9;
  for (const c of 'قجك') { if (c === 'ك' && best) break; const w = q.replace(G, c); for (const a of await M.known(bare(w))) { const v = a.lp + (bare(nfc(a.lex)) === bare(w) ? 100 : 0); if (v > lp) { lp = v; best = w; } } } return best || q.replace(G, 'ج');
}
export async function look(M, R, q, load, at = 0, inside = false) {
  if (!inside) q = await ours(M, q);
  // a mark on the wrong letter before ة: ذُرِيِّة is ذُرِّيَّة
  if (!inside && odd(q)) q = await mend(modern(q), async w => (await load(fileOf(w)))[letters(w)] || [], async w => { const { list, sure } = await look(M, R, w, load, 0, true), y = list[0]; return sure && y?.listed !== undefined && kindOf(y) === 'v' ? y.lex : ''; });
  const twin = { [TWIN.v]: 'v', [TWIN.n]: 'n' }[at]; if (twin) at = 0; const { one, list: raw } = await readings(M, R, modern(q)); if (raw[0]?.asRoot && raw.length < 2 && / |\.|-/.test(q.trim())) return { one, list: raw, sure: true }; if (raw[0]?.name) return { one, list: raw, sure: true };
  const marked = HARAKA.test(one), old = R.old || {}; let l = await candidates(one, raw, load, async w => (await readings(M, R, w)).list);
  for (const a of raw) if (a.asRoot && !l.some(c => c.how === 'word' && c.row && (c.y.roots || []).includes(a.key))) l.push({ y: a, how: 'root', q: 0, fit: 1, i: l.length });
  l = sorted(one, l);
  // Without harakat, a whole word that most of the books have comes before the same letters cut into و or ب and another word: ورد is وَرَدَ, and not وَرَدٌّ. Small words with something joined to them (بها, وهم) keep their place, and so do those that the Quran has so cut (وكيف), and what people mean by the spelling (below)
  if (!marked && at < 99) { const cut = c => c?.how === 'form' && c.y.segs?.some(s => s.k === 'pre' && !/مضارع|تعريف/.test(s.ar)), i = cut(l[0]) ? l.findIndex(c => c.how === 'word' && c.row && books(c.row) > 7 && spelledSo(one, c.row[0]) && !(l[0].q >= 1 && !(c.q >= 1)) && !c.y.segs?.some(s => s.k === 'pre' && !/مضارع|تعريف/.test(s.ar))) : -1; if (i > 0) l.unshift(...l.splice(i, 1)); }
  // Without harakat, the reading that people mean comes first: يَجِبُ and not يُجِبْ (build/usual.mjs). The others keep their order
  const usual = !marked && at < 99 && (await load(fileOf(one)))['+']?.[bare(nfc(one))]; if (usual) { const form = usual.replace('*', ''), its = l.map((c, i) => i).filter(i => { const y = l[i].y; return y.diac && !y.asRoot && kindOf(y) === (form === usual ? 'n' : 'v') && sounds(y.diac) === sounds(form) && bare(nfc(y.diac)) === bare(form); }), i = its.find(i => l[i].a) ?? its[0] ?? 0; if (i > 0 && !/^[=~]/.test(usual)) l.unshift(...l.splice(i, 1)); }
  if (twin) { const i = l.findIndex(c => c.fit > 1 && kindOf(c.y) === twin); if (i > 0) l.unshift(...l.splice(i, 1)); }
  if (at >= 99) { const r = ((await load(fileOf(one)))[letters(one)] || []).filter(r => (HARAKA.test(one) ? sounds(r[0]) === sounds(one) : r[0] === one))[at - 99], i = l.findIndex(c => c.row === r && c.how === 'word'); if (r && i > 0) l.unshift(...l.splice(i, 1)); }
  if (marked && l[0]?.fit) l = l.filter((c, i) => !i || c.fit || !c.row || c.row !== l[0].row);      // another form of the same word, with other harakat, is not what was asked
  // the words of the list that what is printed can be: more than one where the book left harakat out, and the Quran does not have it so
  const can = [], known = marked && ((await load(fileOf(one)))['!']?.[letters(one)] || []).some(e => e[0] === one); if (marked && !known && l[0]?.how !== 'tool') for (const c of l) if (c.row && c.how !== 'root' && c.fit && c.fit >= l[0].fit && parseInt(c.row[2], 16) && worth(c) > worth(l[0]) - 7 && !can.some(o => sounds(o) === sounds(c.row[0]) || whole_(o) === whole_(c.row[0])) && !(can.length && c.row[2].endsWith('l') !== l[0].row?.[2].endsWith('l') && letters(c.row[0]) !== letters(can[0]) && rootsOf(c.row)[0] === rootsOf(l[0].row || c.row)[0])) can.push(c.row[0]);
  const only = new Set(l.filter(c => c.row && c.fit && c.how !== 'root').map(c => sounds(c.row[0]))).size < 2;      // one word alone fits what was written
  let list = l.map(c => (marked && c.fit && c.how !== 'root' && (c.fit < 3 || (/ى$/.test(bare(one)) && /ا$/.test(bare(c.y.diac)))) ? dress(c.y, one, c.fit === 1 && only) : c.y)); if (!list.length) list = raw;
  // the same word twice, as two endings of one form
  const seen = new Set(); list = list.filter(y => { if (none(y)) return true; const k = [sounds(y.diac), y.listed || y.lex, (y.roots || [y.key]).join(), kindOf(y)].join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
  // the analysis still gives a word that no list has the root that is none (زلزلت: ز ل ز ل): it stands under the root that the entries went to (build/roots.py)
  list = list.map(y => !y.roots && y.key && !R.has(y.key) && old[y.key] && R.has(old[y.key]) ? { ...y, key: old[y.key], root: shown(old[y.key]), wazn: waznOf(y.lex, old[y.key], y.pos === 'verb'), pat: '', moved: 1 } : y);
  list = list.map(y => (y.x === 'deriv' && !y.wazn && y.key ? { ...y, wazn: waznOf(y.lex, y.key) } : y));
  // = the same word written shorter (بن is ابن), ~ a slip for a word that is hundreds of times as common (لذيد for لذيذ). That word comes first, and what the letters can also be comes after it
  if (usual && /^[=~]/.test(usual) && !inside) { const y = (await look(M, R, usual.slice(1), load, 0, true)).list[0]; if (y && !none(y) && !y.asRoot) list.unshift({ ...y, full: usual.slice(1), ...(usual[0] === '~' && { slip: 1 }) }); }
  // A spelling that no source has as a word of its own, and that the letters allow only as a form of another one (هاذا: the plural هاذ with an ending), opens on the word that is meant by it. The others come after it.
  // By rule: a long a that the usual spelling leaves out, written as it is said (هَاذَا is هَٰذَا, ذالك is ذَٰلِكَ, with what is joined to them; not a name, whose two spellings are both usual); and the everyday slips (lib/slips.js), unless its harakat say otherwise
  if (!inside && at < 99 && !list[0]?.full && !list.some(y => y.asRoot || isOwn(y, one))) {
    const b = bare(nfc(one)), long = async () => { for (let i = 1; i < b.length; i++) if (b[i] === 'ا') { const w = b.slice(0, i) + b.slice(i + 1), y = w.length > 2 && (await look(M, R, w, load, 0, true)).list.find(y => /\u0670/.test(y.diac || '') && !none(y) && !y.out && y.pos !== 'noun_prop' && bare(nfc(y.diac).replace(/\u064e?\u0670/, 'ا')) === b && (!marked || close(one, nfc(y.diac).replace(/\u064e?\u0670/, '\u064eا'), true) > 0)); if (y) return { ...y, full: w, long: 1 }; } },
      said = await long(), to = !said && !marked && slip(b), y = said || (to && !/ /.test(to) && (await look(M, R, to, load, 0, true)).list[0]); if (y && !none(y) && !y.asRoot) list = [said || { ...y, full: to, slip: 1 }, ...list];
  }
  const sure = !marked || (!!l[0] && l[0].how !== 'root' && l[0].fit > 0), top = list[0], more = at < 99 && (!top || /^(guess|obj2?)$/.test(top.x) || (!sure && !top.asRoot)) ? await byRule(one, load) : [];
  // A written form that the analysis cannot take apart (وكواسجهم), with the word that it is of; two words run together; or a likely slip (texts/all-words/spellings.tsv.xz: data/f/NNN.json)
  if (!more.length && !inside && at < 99 && (!top || /^(guess|obj2?)$/.test(top.x))) { const [kind, ...ws] = (await load(spelledFile(one)).catch(() => ({})))[bare(nfc(one)).replace(/ٱ/g, 'ا')] || [];
    if (kind === 'w') for (const w of ws) { const own = w.split('+').at(-1), y = letters(own) === letters(one) ? null : (await look(M, R, own, load, 0, true)).list[0]; if (y && !none(y) && !y.asRoot && !more.some(m => m.lex === y.lex && m.key === y.key)) more.push({ ...form({ ...y, feats: { ar: [], en: [] } }, one), marks: false, of: own }); }
    else if (kind) return { one, list, can, sure, hint: { kind: kind === 't' ? 'two' : 'slip', words: ws[0].split(' ') } }; }
  if (/^obj/.test(top?.x || '') && more.some(y => y.key === top.key)) more.length = 0;      // the analysis reads it as a form of that very word, with its harakat: فأسقيناكموه
  // A spelling that an academy gives as a term, and that no book has as a word: أتمتة. It comes before a form of another word that is not written quite so (أَتَمَّتْهُ), or that is hardly used, and after one that people do use. An academy's list means a noun, and names it: data/r
  if (!more.length && !inside && at < 99 && usual?.[0] === '^') { const t = usual.slice(1), y = ((await load(ruleFile(t)).catch(() => ({})))[letters(t)] || []).filter(r => sounds(r[0]) === sounds(t)).slice(0, 1).map(ruled), used = top && !none(top) && bare(nfc(top.diac)) === bare(nfc(one)) && (top.lp > -11 || l[0]?.q >= 1 || isOwn(top, one)); if (y.length && !list.some(o => sounds(o.diac || '') === sounds(t) && kindOf(o) === 'n')) return { one, list: used ? [top, ...y, ...list.slice(1)] : [...y, ...list], can, sure }; }
  if (more.length) return { one, list: [...more, ...list.filter(y => y.x !== 'guess')], can, sure: true };
  return { one, list, can, sure };
}

// The readings of a word in the order of the page, for the word check, and what else is known of a spelling that has none: two words run together, or a likely slip
export const opens = async (M, R, w, load) => { const { list, hint } = await look(M, R, w, load); if (hint) list[0] = { ...list[0], hint }; return list; };

/* ---- a word that was touched ---- */
// A reader who touches وَالْقُمَّلَ in a text wants the word قُمَّل, without the و and the ال. A verb gives its past (فَأَرْسَلْنَا is أَرْسَلَ), and a noun loses the letters before and after it and its ending, but not a letter of its own: رَحْمَتِهِ is رَحْمَة, كُتُبِهِمْ is كُتُب.
// { q: what to open, at: which of its readings }. Where no address opens that very word, or no list tells which word it is, what was touched is opened as it stands
const rest = w => nfc(w).replace(/([\u064b-\u0650])\u0651/g, '\u0651$1').replace(/^ٱ/, 'ا').replace(/^(.)\u0651/, '$1').replace(/\u064b?ا?$/, m => (m.length > 1 ? '' : m)).replace(/[\u064b-\u0650\u0652]$/, '');
export async function touched(M, R, w, load) {
  const { list, sure, can = [] } = await look(M, R, w, load), keep = { q: w, at: 0, can }, a = list[0]; if (!sure || none(a) || !a.segs?.length || a.x === 'near') return keep;
  if (kindOf(a) === 'v') { const g = ((await load(fileOf(w)))['!']?.[letters(w)] || []).filter(e => e[0] === w); if (g.length && g.every(e => !e[1])) return keep; }      // the Quran has it as a particle or a name
  const segs = a.segs, k = segs.findIndex(s => s.k === 'stem'), stem = segs[k]?.t || '', next = segs[k + 1], fem = next && /^تاء التأنيث/.test(next.ar), verb = kindOf(a) === 'v', want = [], key = y => (y.roots || [y.key]).join(), mine = (b, q) => b && !none(b) && ((b.listed || b.lex) === (a.listed || a.lex) || (q !== a.lex && letters(b.diac) === letters(q))) && key(b) === key(a) && (kindOf(b) === 'v') === verb && !b.segs.some(s => (s.k === 'pre' && !/مضارع/.test(s.ar)) || (s.k === 'suf' && !/^تاء التأنيث/.test(s.ar) && letters(b.diac) !== letters(b.lex)));
  const tool = isTool(a.pos || '') && !a.listed, same_ = letters(stem) === letters(a.lex); if (bare(a.lex).length < 2) return keep; if (tool && bare(stem).replace(/ى/g, 'ي') !== bare(a.lex).replace(/ى/g, 'ي')) want.push(stem);
  if (!verb && !tool && (fem || (next && /^جمع مؤنث/.test(next.ar) && same_))) want.push(rest(stem) + '\u064eة'); if (!verb && !tool && !same_ && a.feats?.ar?.includes('جمع') && !(next && /^جمع|^علامة/.test(next.ar))) want.push(rest(stem)); want.push(a.lex); if (/\u0670/.test(a.lex)) want.push(a.lex.replace(/\u0670/g, ''));
  for (const q of want) { if (bare(q).length < 2) continue; if (q === w) return keep; const { list: l, sure } = await look(M, R, q, load), i = l.findIndex(y => mine(y, q)); if (sure && i >= 0) return { q, at: i, can }; }
  return keep;
}
