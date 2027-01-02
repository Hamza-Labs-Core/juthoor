// The translations of a word: its English, whole and with the source of each meaning, and then other languages. Nothing of this file or its data is loaded before a reader opens them.
// data/en/NNN.json holds the words of a root with every English meaning and its source; data/enl/NNN.json Lane's entries whole, only when asked for; data/tr/NNN.json the other languages. All are made by pipelines/english.
import { sounds } from './lib/names.js';
import { letters } from './lib/placed.js';
const FILES = 128, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
export const fileOf = k => { let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return String(h % FILES).padStart(3, '0'); };
export const SOURCES = [
  { name: 'Wiktionary', by: 'Wiktionary editors', licence: 'CC BY-SA 4.0', url: 'https://en.wiktionary.org/wiki/' },
  { name: 'Camel Morph', by: 'CAMeL Lab, New York University Abu Dhabi', licence: 'CC BY 4.0', url: 'https://github.com/CAMeL-Lab/camel_morph' },
  { name: 'VICAV', by: 'A Machine-readable Dictionary of Modern Standard Arabic, by Stephan Procházka, Lea Müller-Funk and Karlheinz Mörth, Austrian Academy of Sciences', licence: 'CC BY-NC-SA 3.0, not for commercial use', url: 'https://github.com/acdh-oeaw/vicav-content' },
  { name: 'Wikidata', by: 'Wikidata editors', licence: 'CC0', url: 'https://www.wikidata.org/' },
  { name: 'Salmoné', by: "H. Anthony Salmoné, An Advanced Learner's Arabic-English Dictionary, 1889. Digital text: Perseus Digital Library, Tufts University", licence: 'CC BY-SA', url: 'https://www.perseus.tufts.edu/' },
  { name: 'Lane', by: 'E. W. Lane, An Arabic-English Lexicon, 1863 to 1893. Digital text: Perseus Digital Library, corrected by the Alpheios Project', licence: 'CC BY-SA 3.0 US', url: 'https://github.com/alpheios-project/lan' }];
// what a word is to the word that it is made from
const WHAT = { plural: ['plural of', 'plural:'], masdar: ['verbal noun of', 'the act:'], 'active participle': ['active participle of', 'one who:'], 'passive participle': ['passive participle of', 'who is, passive of:'], feminine: ['feminine of', 'feminine:'], same: ['the same as', 'same as:'], nisba: ['relating to', 'relating to:'], 'one time': ['one instance of', 'once:'], manner: ['the manner of', 'the way:'], diminutive: ['diminutive of', 'little:'], comparative: ['more, or most: from', 'more:'], 'place or time': ['the place or time of', 'where or when:'], passive: ['passive of', 'passive:'], dual: ['dual of', 'two:'], 'noun from': ['a noun of the verb', 'from the verb:'] };
WHAT['passive participle'][1] = 'passive:'; const what = w => { const k = w.split(',')[0], f = /feminine/.test(w), m = WHAT[k === 'nisba of the masdar' ? 'nisba' : k] || [k + ' of', k + ':']; return [f && k !== 'feminine' && k !== 'nisba' ? 'feminine ' + m[0] : m[0], m[1]]; };

/* ---- one word ---- */
const nfc = w => (w || '').normalize('NFC').replace(/ٱ/g, 'ا');
function rowIn(map, word, verb) { if (!map) return null; const w = nfc(word), s = sounds(w), keys = verb ? ['v:' + w] : [w]; for (const k of keys) if (map[k]) return map[k]; for (const k in map) if (k.startsWith('v:') === verb && sounds(verb ? k.slice(2) : k) === s) return map[k]; return null; }
// Every meaning once, with all the sources that have it. A source that lists words of a meaning that stands here already joins it, and its other words of that list are added to the line; one that says it in a sentence keeps its own line
const STOP = new Set('to be or become the a an of in with for by at on and from was is it he his her one something someone make made get have had as sth sb'.split(' ')), stem = x => x.replace(/(?:ing|ed|es|s|e|y|ies|ness|er|or|ous)$/, '').replace(/(?:is|iz)$/, '').replace(/our/, 'or').slice(0, 8), bag = t => [...new Set((t.toLowerCase().replace(/\([^)]*\)/g, ' ').match(/[a-z-]{2,}/g) || []).filter(x => !STOP.has(x)).map(stem))].sort().join(' ');
export function merged(entries) {
  const out = [], all = new Set(); for (const [s, l, at] of entries) for (const t of l) {
    const parts = t.replace(/[.;,\s]+$/, '').split(/[,;](?![^(]*\))/).map(x => x.trim()).filter(Boolean), list = parts.length < 10 && !/[\u0600-\u06ff\[(]/.test(t) && parts.every(x => x.split(' ').length < 5), items = parts.map(bag);
    let best = null, most = 0; if (list) for (const o of out) if (o.list) { const n = items.filter(b => b && o.items.has(b)).length; if (n > most) { best = o; most = n; } } const same = out.find(o => o.t === t);
    if (same || (best && most * 3 >= items.length)) { const o = same || best; if (!o.s.includes(s)) o.s.push(s); if (at && s > 3) o.at[s] = at; if (!same) parts.forEach((x, i) => { if (items[i] && !all.has(items[i])) { o.t += ', ' + (s > 3 && !/^(I|God)\b/.test(x) ? x[0].toLowerCase() + x.slice(1) : x); all.add(items[i]); } }); }
    else { out.push({ t, first: t, s: [s], list, items: new Set(items), at: at && s > 3 ? { [s]: at } : {}, wiki: s === 0 ? at || '' : '' }); if (list) items.forEach(b => all.add(b)); }
  }
  return out;
}
// the meaning that is written on the fruit comes first in the list too
const led = (label, l) => { const one = label.split(/[,;]/)[0].trim().toLowerCase(), i = one ? l.findIndex(m => m.first.toLowerCase().includes(one)) : -1; return i > 0 ? [l[i], ...l.slice(0, i), ...l.slice(i + 1)] : l; };
// { label, of: [[what, word], ...], list: the meanings, lane: there is an entry of Lane's, only: the word is known by another }
export function read(row, map) {
  if (!row) return null; if (row[1].length) return { label: row[0], of: [], list: led(row[0], merged(row[1])), lane: row[3] === 1 };
  const [w, p, v, how] = row[2] || [], up = row[2]?.[4], of = [[w, p, how]]; let r = rowIn(map, p, v === 'v'); if (!r?.[1].length && up) { of.push([up[0], up[1], 'rule']); r = rowIn(map, up[1], up[2] === 'v'); } if (!r?.[1].length) return null;
  return { label: r[0], of, list: led(r[0], merged(r[1])), lane: false };
}
let files = {}; export async function open(model, get) {
  const key = model.key || '', a = model.a || {}, verb = a.pos === 'verb' || a.kind === 'v', lex = nfc(a.lex || model.word || ''); const map = key ? (await get(`data/en/${fileOf(key)}.json`)).r[key] || {} : {}; let mine = lex && !a.asRoot ? read(rowIn(map, lex, verb), map) : null;
  if (mine && !mine.of.length && !verb && a.feats?.en?.includes('plural') && lex && letters(a.segs?.find(x => x.k === 'stem')?.t || a.diac || '') !== letters(lex)) mine = { ...mine, of: [['plural', lex, 'camel']] };
  if (!mine && model.stand?.made?.of) { const r = read(rowIn(map, model.stand.made.of, true) || rowIn(map, model.stand.made.of, false), map); if (r) mine = { ...r, of: [['made from', model.stand.made.of, 'rule'], ...r.of] }; }
  if (!mine && lex && !a.asRoot && !model.guess) { const l = letters(lex), m = (await get(`data/en/${fileOf(l)}.json`)).w[l]; mine = read(rowIn(m, lex, verb) || rowIn(m, lex, !verb), {}); }
  if (!mine && a.gloss && !model.guess) mine = { label: a.gloss.split(';')[0], of: [], list: merged([[1, a.gloss.split(';')]]), lane: false };
  return { map, mine, of: k => read(rowIn(map, k.word, k.kind === 'v'), map) };
}

const ofLine = (of, link) => { const s = el('span', 'eof'); of.forEach(([w, p], i) => { s.append(i ? ', ' : '', what(w)[0] + ' '); const a = link(p); a.lang = 'ar'; a.dir = 'rtl'; s.append(a); }); return s; };
const arabic = (box, t) => { for (const [i, x] of t.split(/([\u0600-\u06ff][\u0600-\u06ff\s]*[\u0600-\u06ff]|[\u0600-\u06ff])/).entries()) if (i % 2) { const b = el('bdi', 'ar', x); b.lang = 'ar'; box.append(b); } else if (x) box.append(x); return box; };
const tags = m => { const s = el('small', 'from'); m.s.forEach((k, i) => { s.append(i ? ' · ' : '', SOURCES[k].name + (m.at[k] ? `, p. ${m.at[k]}` : '')); }); return s; };

/* ---- the other languages ---- */
// code: [its own name, its Arabic name, for the browser, the wordnet that has it]. Every language that has a quarter of the thousand commonest words, in the order of how many it has; the reader's own comes first
export const TONGUES = {
  fr: ['Français', 'الفرنسية', 'fr', 'WOLF'], es: ['Español', 'الإسبانية', 'es', 'MCR'], pt: ['Português', 'البرتغالية', 'pt', 'OpenWN-PT'], it: ['Italiano', 'الإيطالية', 'it', 'MultiWordNet'], pl: ['Polski', 'البولندية', 'pl', 'plWordNet'], de: ['Deutsch', 'الألمانية', 'de', 'OdeNet'], nl: ['Nederlands', 'الهولندية', 'nl', 'Open Dutch WordNet'],
  ja: ['日本語', 'اليابانية', 'ja', 'Japanese WordNet'], cmn: ['中文', 'الصينية', 'zh', 'Chinese Open Wordnet'], ru: ['Русский', 'الروسية', 'ru', ''], sv: ['Svenska', 'السويدية', 'sv', ''], ms: ['Bahasa Melayu', 'الملايوية', 'ms', 'Wordnet Bahasa'], id: ['Bahasa Indonesia', 'الإندونيسية', 'id', 'Wordnet Bahasa'], fa: ['فارسی', 'الفارسية', 'fa', 'Persian Wordnet'],
  tr: ['Türkçe', 'التركية', 'tr', ''], ko: ['한국어', 'الكورية', 'ko', ''], hi: ['हिन्दी', 'الهندية', 'hi', ''], az: ['Azərbaycanca', 'الأذرية', 'az', ''], sw: ['Kiswahili', 'السواحلية', 'sw', ''], ur: ['اردو', 'الأردية', 'ur', ''], bn: ['বাংলা', 'البنغالية', 'bn', ''] };
const origin = (c, s) => s < 1 ? 'Wiktionnaire' : s === 1 ? `${TONGUES[c][0]} Wiktionary` : s === 2 ? TONGUES[c][3] : 'Wiktionary';
// what stands first: the language the reader chose here before, then the languages of the browser
const mine_ = () => { let own; try { own = localStorage.getItem('tongue'); } catch {} return [own, ...(navigator.languages || [navigator.language || '']).map(l => Object.keys(TONGUES).find(c => TONGUES[c][2] === l.slice(0, 2).toLowerCase()))].filter((c, i, l) => TONGUES[c] && l.indexOf(c) === i); };
// a word's meanings in each language: its own, or else those of the word it is made from, which is said
export function others(map, lex, verb) { const row = rowIn(map, lex, verb), out = {}; if (!row) return out; for (const c in row[0]) out[c] = { list: row[0][c], of: [] }; for (const [w, p, v, how] of row[1] || []) { const r = rowIn(map, p, v === 'v'); if (r) for (const c in r[0]) out[c] ??= { list: r[0][c], of: [[w, p, how]] }; } return out; }

/* ---- the place ---- */
export async function place({ model, link, btn, get, said, up }) {
  const E = await open(model, get), d = el('div', 'eng'), m = E.mine, a = model.a || {}, verb = a.pos === 'verb' || a.kind === 'v', lex = nfc(a.lex || model.word || ''), key = model.key || '', O = key && !a.asRoot ? others((await get(`data/tr/${fileOf(key)}.json`).catch(() => ({})))[key], lex, verb) : {}, near = mine_(), codes = Object.keys(TONGUES).filter(c => O[c]).sort((x, y) => (near.indexOf(y) + 1 && 99 - near.indexOf(y)) - (near.indexOf(x) + 1 && 99 - near.indexOf(x)));
  d.lang = 'en'; d.dir = 'ltr'; const jumps = el('div', 'jumps'), go = (t, n, c) => { const b = btn(t, '', () => { if (c) { try { localStorage.setItem('tongue', c); } catch {} } n.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); if (c) { b.lang = TONGUES[c][2]; b.dir = 'auto'; } jumps.append(b); };
  const title = (t, ar_, c) => { const h = el('h3', 'tongue'), s = el('small', '', ar_); s.lang = 'ar'; s.dir = 'rtl'; const n = el('bdi', '', t); if (c) n.lang = TONGUES[c][2]; h.append(n, s); return h; };
  if (!a.asRoot) {
    const s = el('section', 'shelf'), h = title('English', 'الإنجليزية'); if (said?.latin) { const i = el('i', 'ipa', `${said.latin}  /${said.ipa}/`); i.lang = 'ar-Latn'; h.append(i); } s.append(h);
    if (m) { if (m.of.length) { const p = el('p', 'known'); p.append(el('bdi', 'ar', lex), ' is the ', ofLine(m.of, link), '. What that word means:'); if (/^(the|relating|one|more|made|feminine (?!of))/.test(what(m.of[0][0])[0])) p.childNodes[1].data = ': '; if (m.of[0][2] === 'rule') p.append(el('small', 'from', 'Linked by its pattern, not by a source.')); s.append(p); }
      const ol = el('ol', 'means'); for (const x of m.list) { const li = el('li'); arabic(li, x.t); li.append(tags(x)); ol.append(li); } s.append(ol); if (m.lane) s.append(lane(lex, verb, key, get)); }
    else { const p = el('p', 'known', 'No free source gives an English meaning for this word. The old dictionaries explain it in Arabic, under '); const b = btn('المعنى', 'jump', up); b.lang = 'ar'; p.append(b, '.'); s.append(p); }
    d.append(s); if (codes.length) go('English', s);
    if (codes.length) { const t = el('section', 'shelf tongues'); for (const c of codes) { const r = tongue(c, O[c], link, title, btn); t.append(r); go(TONGUES[c][0], r, c); } d.append(t); const none = Object.keys(TONGUES).filter(c => !O[c]); if (none.length) { const p = el('p', 'lack', 'Not in the free sources yet: '); none.forEach((c, i) => { const b = el('bdi', '', TONGUES[c][0]); b.lang = TONGUES[c][2]; p.append(i ? ', ' : '', b); }); p.append('.'); t.append(p); } }
    else d.append(Object.assign(el('section', 'shelf'), { innerHTML: '' })), d.lastChild.append(title('Other languages', 'لغات أخرى'), el('p', 'known', `None of the ${Object.keys(TONGUES).length} other languages here has this word in a free source yet.`));
  }
  const fam = model.family.map(k => [k, E.of(k)]).filter(([k]) => a.asRoot || sounds(k.word) !== sounds(lex) || (k.kind === 'v') !== verb), has = fam.filter(x => x[1]), none = fam.length - has.length;
  if (has.length) { const s = el('section', 'shelf'); s.append(title(a.asRoot ? 'The words of this root' : 'Other words of this root', a.asRoot ? 'كلمات الجذر' : 'بقية كلمات الجذر')); const ul = el('ul', 'kin'), put = l => { for (const [k, r] of l) { const li = el('li'), w = link(k.word, '', k.nth); w.lang = 'ar'; w.dir = 'rtl'; const x = el('span'); if (r.of.length) x.append(ofLine(r.of, link), '. '); arabic(x, r.list[0].first); li.append(w, x); ul.append(li); } }, l = has.sort((x, y) => x[1].of.length - y[1].of.length), few = l.length > 14 && !a.asRoot ? 10 : l.length; put(l.slice(0, few)); s.append(ul); if (few < l.length) { const b = btn(`All ${l.length} words`, 'jump', () => { put(l.slice(few)); b.remove(); }); s.append(b); } if (none) s.append(el('p', 'lack', `${none} more ${none > 1 ? 'words have' : 'word has'} no English in these sources.`)); d.append(s); if (codes.length) go('Words of the root', s); }
  if (jumps.children.length > 1) { const far = [...jumps.children].slice(5); if (far.length > 1) { const b = btn(`${far.length} more`, 'also', () => { b.remove(); far.forEach(x => { x.hidden = false; }); }); far.forEach(x => { x.hidden = true; }); jumps.append(b); } d.prepend(jumps); }
  const src = el('details', 'whence'); src.append(el('summary', '', 'Where the translations come from')); const u = el('ul'); for (const s of SOURCES) { const li = el('li'), l = el('a', '', s.name); l.href = s.url; li.append(l, `. ${s.by}. ${s.licence}.`); u.append(li); }
  for (const [n, t] of NETS) { const li = el('li'); li.append(`${n}. ${t}`); u.append(li); } src.append(u, el('p', '', 'The other languages come from the translation tables of Wiktionary, as read by DBnary (CC BY-SA 3.0), from the French Wiktionary, and from free wordnets joined by the Arabic WordNet (CC BY-SA 3.0). A word is shown only where two of them lead to it, or where its source names the Arabic word itself. Entries were joined and shortened here to fit the page, and what comes from share-alike sources stays under their licence. ')); const all = el('a', '', 'The terms and notices of every source, whole'); all.href = '/data/tr/notices.txt'; src.lastChild.append(all, '.'); d.append(src); return d;
}
const NETS = [['WOLF', 'French wordnet, Inria. CeCILL-C.'], ['MCR', 'Spanish, Multilingual Central Repository. CC BY 3.0.'], ['OdeNet', 'German wordnet. CC BY-SA 4.0.'], ['Wordnet Bahasa', 'Indonesian and Malay. MIT.'], ['Persian Wordnet', 'Free to use.'], ['OpenWN-PT', 'Portuguese. CC BY-SA.'], ['MultiWordNet', 'Italian, FBK. CC BY 3.0.'], ['Open Dutch WordNet', 'CC BY-SA 4.0.'], ['plWordNet', 'Polish, Wrocław University. plWordNet licence.'], ['Chinese Open Wordnet', 'NTU. WordNet licence.'], ['Japanese WordNet', 'NICT. WordNet licence.']];
// One language: its words in a line for each meaning. The French Wiktionary's own article on the Arabic word can be long: its first three meanings stand, and the whole of it opens on a press
function tongue(c, { list, of }, link, title, btn) {
  const d = el('div', 'tongue'), [name, ar_, code] = TONGUES[c], box = el('div', 'said'); d.id = 'tongue-' + c; d.append(title(name, ar_, c), box); if (of.length) { const p = el('p', 'known'); p.append(ofLine(of, link), ':'); box.append(p); }
  const put = (ol, [s, t]) => { const li = el('li'), x = el('span', '', s[0] === 0 ? '' : t.join(c === 'fa' || c === 'ur' ? '، ' : c === 'cmn' || c === 'ja' ? '、' : ', ')); x.lang = code; x.dir = 'auto'; if (s[0] === 0) arabic(x, t); li.append(x); ol.append(li); return li; }, whole = list.filter(x => x[0][0] === 0), short = list.filter(x => x[0][0] !== 0 && (!whole.length || x[0].includes(1)));          // beside an article of its own, only the words that the French one lists for this word
  if (short.length) { const ol = el('ol', 'means' + (short.length < 2 ? ' one' : '')); for (const x of short) put(ol, x); box.append(ol); box.append(el('small', 'from', [...new Set(short.flatMap(x => x[0]))].map(s => origin(c, s)).filter((x, i, l) => x && l.indexOf(x) === i).join(' · '))); }
  const article = () => { const ol = el('ol', 'means'); for (const [s, t] of whole) for (const x of t) put(ol, [s, x]); box.append(ol, el('small', 'from', 'Wiktionnaire')); }, n = whole.reduce((k, x) => k + x[1].length, 0);
  if (n && n < 4) article(); else if (n) { const first = el('ol', 'means'); for (const x of whole[0][1].slice(0, 3)) put(first, [[0], x]); box.append(first); const b = btn(`L’article entier, ${n} sens`, 'jump', () => { b.remove(); first.remove(); article(); }); b.lang = 'fr'; box.append(b); } return d;
}
function lane(lex, verb, key, get) {
  const box = el('section', 'lane'), h = el('h3', '', 'Lane’s Lexicon'), b = el('button', '', 'Read his whole entry'); h.append(el('small', '', '1863 to 1893')); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { const map = (await get(`data/enl/${fileOf(key)}.json`)).r[key], l = rowIn(map, lex, verb) || []; b.remove(); for (const [t, p] of l) { const ol = el('ol'); for (const x of t) ol.append(arabic(el('li'), x)); if (p) h.lastChild.textContent = `1863 to 1893, page ${p}`; box.append(ol); } } catch { b.disabled = false; b.textContent = 'It did not load. Try again'; } }; box.append(h, b); return box;
}
