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
// What a source says of this very word: { label, list: its meanings, lane: there is an entry of Lane's }. The meanings of another word are never given for it, whatever it is to that word: its plural, its masdar, a participle, a nisba
const has = row => !!row?.[1]?.length;
export const read = row => has(row) ? { label: row[0], list: led(row[0], merged(row[1])), lane: row[3] === 1 } : null;
// For a word that has none: the nearest word it belongs to that has some, by name alone. { of: [[what, word], ...], sure: a source says so, and not only its pattern }
export function beside(row, map, first = []) {
  const of = [...first], [w, p, v, how, up] = (!has(row) && row?.[2]) || []; if (w) { of.push([w, p, how]); if (!has(rowIn(map, p, v === 'v')) && up) of.push([up[0], up[1], 'rule']); }
  const at = of.findLastIndex(([, p]) => has(rowIn(map, p, false)) || has(rowIn(map, p, true))); return at < 0 ? null : { of: of.slice(0, at + 1), sure: of.slice(0, at + 1).every(x => !/^rule/.test(x[2])) };
}
// The open word as it stands, without what is only joined to it (and, the, his): كتابهم is كتاب. A noun in another shape, رجال or موجودة, is a word of its own; a verb in another tense is the same verb
export function shape(a, lex) {
  if (a.pos === 'verb' || a.kind === 'v' || !a.segs?.length) return null; const l = a.segs.map(x => x.k).lastIndexOf('stem'); if (l < 0) return null; const end = (a.segs[l + 1]?.k === 'suf' && nfc(a.segs[l + 1].t).match(/^[\u064b-\u0652]?(?:ة|ت(?=$|[\u064b-\u0652]$)|ات|ون|ين|ان)/)?.[0] || '').replace('ت', m => /ا/.test(a.segs[l + 1].t) ? m : 'ة'), w = nfc(a.segs[l].t) + end;
  if (letters(w) === letters(lex) || (!end && a.feats?.en?.includes('singular') && !a.feats.en.includes('feminine'))) return null; const f = a.feats?.en || [], n = f.includes('plural') ? 'plural' : f.includes('dual') ? 'dual' : f.includes('feminine') ? 'feminine' : ''; return n ? { w, what: n !== 'feminine' && f.includes('feminine') && /^adj/.test(a.pos) ? n + ', feminine' : n } : null;
}
export async function open(model, get) {
  const key = model.key || '', a = model.a || {}, verb = a.pos === 'verb' || a.kind === 'v', lex = nfc(a.lex || model.word || ''), map = key ? (await get(`data/en/${fileOf(key)}.json`)).r[key] || {} : {}, other = lex && !a.asRoot ? shape(a, lex) : null, word = other?.w || lex; let mine = null, near = null;
  if (word && !a.asRoot) {
    const row = rowIn(map, word, verb), made = model.stand?.made?.of; mine = read(row);
    if (!mine && !model.guess) { const l = letters(word), m = (await get(`data/en/${fileOf(l)}.json`)).w[l], r = rowIn(m, word, false); if (r && (r[4] === 1) === verb) mine = read(r); }          // a word of no tree
    if (!mine && !other && a.gloss && !model.guess && a.x !== 'deriv') mine = { label: a.gloss.split(';')[0], list: merged([[1, a.gloss.split(';')]]), lane: false };
    if (!mine) near = (other && beside(rowIn(map, lex, verb), map, [[other.what, lex, 'camel']])) || beside(row, map) || (made ? beside(rowIn(map, made, true) || rowIn(map, made, false), map, [['made from', made, 'rule']]) : null);
  }
  return { map, mine, near, word, of: k => read(rowIn(map, k.word, k.kind === 'v')) };
}

const ofLine = (of, link) => { const s = el('span', 'eof'); of.forEach(([w, p], i) => { s.append(i ? ', ' : '', what(w)[0] + ' '); const a = link(p); a.lang = 'ar'; a.dir = 'rtl'; s.append(a); }); return s; };
const arabic = (box, t) => { for (const [i, x] of t.split(/([\u0600-\u06ff][\u0600-\u06ff\s]*[\u0600-\u06ff]|[\u0600-\u06ff])/).entries()) if (i % 2) { const b = el('bdi', 'ar', x); b.lang = 'ar'; box.append(b); } else if (x) box.append(x); return box; };
const tags = m => { const s = el('small', 'from'); m.s.forEach((k, i) => { s.append(i ? ' · ' : '', SOURCES[k].name + (m.at[k] ? `, p. ${m.at[k]}` : '')); }); return s; };

/* ---- the other languages ---- */
// code: [its own name, its Arabic name, for the browser, the wordnet that has it]. Each was taken in when it had a quarter of the thousand commonest words, counted with the words they are made from; in the order of how many words each translates itself. The reader's own comes first
export const TONGUES = {
  fr: ['Français', 'الفرنسية', 'fr', 'WOLF'], pl: ['Polski', 'البولندية', 'pl', 'plWordNet'], es: ['Español', 'الإسبانية', 'es', 'MCR'], pt: ['Português', 'البرتغالية', 'pt', 'OpenWN-PT'], de: ['Deutsch', 'الألمانية', 'de', 'OdeNet'], it: ['Italiano', 'الإيطالية', 'it', 'MultiWordNet'], nl: ['Nederlands', 'الهولندية', 'nl', 'Open Dutch WordNet'],
  ja: ['日本語', 'اليابانية', 'ja', 'Japanese WordNet'], ru: ['Русский', 'الروسية', 'ru', ''], cmn: ['中文', 'الصينية', 'zh', 'Chinese Open Wordnet'], sv: ['Svenska', 'السويدية', 'sv', ''], fa: ['فارسی', 'الفارسية', 'fa', 'Persian Wordnet'], ms: ['Bahasa Melayu', 'الملايوية', 'ms', 'Wordnet Bahasa'], tr: ['Türkçe', 'التركية', 'tr', ''],
  id: ['Bahasa Indonesia', 'الإندونيسية', 'id', 'Wordnet Bahasa'], ko: ['한국어', 'الكورية', 'ko', ''], hi: ['हिन्दी', 'الهندية', 'hi', ''], az: ['Azərbaycanca', 'الأذرية', 'az', ''], sw: ['Kiswahili', 'السواحلية', 'sw', ''], ur: ['اردو', 'الأردية', 'ur', ''], bn: ['বাংলা', 'البنغالية', 'bn', ''] };
const origin = (c, s) => s < 1 ? 'Wiktionnaire' : s === 1 ? `${TONGUES[c][0]} Wiktionary` : s === 2 ? TONGUES[c][3] : 'Wiktionary';
// what stands first: the language the reader chose here before, then the languages of the browser
const mine_ = () => { let own; try { own = localStorage.getItem('tongue'); } catch {} return [own, ...(navigator.languages || [navigator.language || '']).map(l => Object.keys(TONGUES).find(c => TONGUES[c][2] === l.slice(0, 2).toLowerCase()))].filter((c, i, l) => TONGUES[c] && l.indexOf(c) === i); };
// a word's meanings in each language: only those of this very word
export const others = (map, lex, verb) => rowIn(map, lex, verb)?.[0] || {};

/* ---- the place ---- */
export async function place({ model, link, btn, get, said, up }) {
  const E = await open(model, get), d = el('div', 'eng'), m = E.mine, a = model.a || {}, verb = a.pos === 'verb' || a.kind === 'v', lex = nfc(a.lex || model.word || ''), key = model.key || '', O = key && !a.asRoot ? others((await get(`data/tr/${fileOf(key)}.json`).catch(() => ({})))[key], E.word, verb) : {}, near = mine_(), codes = Object.keys(TONGUES).filter(c => O[c]).sort((x, y) => (near.indexOf(y) + 1 && 99 - near.indexOf(y)) - (near.indexOf(x) + 1 && 99 - near.indexOf(x)));
  d.lang = 'en'; d.dir = 'ltr'; const jumps = el('div', 'jumps'), go = (t, n, c) => { const b = btn(t, '', () => { if (c) { try { localStorage.setItem('tongue', c); } catch {} } n.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); if (c) { b.lang = TONGUES[c][2]; b.dir = 'auto'; } jumps.append(b); };
  const title = (t, ar_, c) => { const h = el('h3', 'tongue'), s = el('small', '', ar_); s.lang = 'ar'; s.dir = 'rtl'; const n = el('bdi', '', t); if (c) n.lang = TONGUES[c][2]; h.append(n, s); return h; };
  if (!a.asRoot) {
    const s = el('section', 'shelf'), h = title('English', 'الإنجليزية'); if (said?.latin) { const i = el('i', 'ipa', `${said.latin}  /${said.ipa}/`); i.lang = 'ar-Latn'; h.append(i); } s.append(h);
    const ar = w => { const b = el('bdi', 'ar', w); b.lang = 'ar'; return b; };
    if (m) { if (verb && letters(a.diac || '') !== letters(lex)) { const p = el('p', 'known', 'A form of the verb '); p.append(ar(lex), ':'); s.append(p); }
      const ol = el('ol', 'means'); for (const x of m.list) { const li = el('li'); arabic(li, x.t); li.append(tags(x)); ol.append(li); } s.append(ol); if (m.lane) s.append(lane(E.word, verb, key, get)); }
    else { const p = el('p', 'known', 'No free source gives an English meaning for this word itself. What the old dictionaries say of it is in Arabic, under '); const b = btn('المعنى', 'jump', up); b.lang = 'ar'; p.append(b, '.'); s.append(p);
      if (E.near) { const q = el('p', 'known beside'); if (E.near.sure) q.append(ar(E.word), /^(the|a|one|more|relating|made)\b/.test(what(E.near.of[0][0])[0]) ? ' is ' : ' is the ', ofLine(E.near.of, link), ', which has its own translation.'); else { const w = link(E.near.of.at(-1)[1]); w.lang = 'ar'; w.dir = 'rtl'; const t = el('span', 'eof'); t.append(w); q.append('By its pattern it may come from ', t, ', though no source here says so.'); } s.append(q); } }
    d.append(s); if (codes.length) go('English', s);
    if (codes.length) { const t = el('section', 'shelf tongues'); for (const c of codes) { const r = tongue(c, O[c], title, btn); t.append(r); go(TONGUES[c][0], r, c); } d.append(t); const none = Object.keys(TONGUES).filter(c => !O[c]); if (none.length) { const p = el('p', 'lack', 'Not in the free sources yet: '); none.forEach((c, i) => { const b = el('bdi', '', TONGUES[c][0]); b.lang = TONGUES[c][2]; p.append(i ? ', ' : '', b); }); p.append('.'); t.append(p); } }
    else d.append(Object.assign(el('section', 'shelf'), { innerHTML: '' })), d.lastChild.append(title('Other languages', 'لغات أخرى'), el('p', 'known', `None of the ${Object.keys(TONGUES).length} other languages here has this word in a free source yet.`));
  }
  const fam = model.family.map(k => [k, E.of(k)]).filter(([k]) => a.asRoot || sounds(k.word) !== sounds(lex) || (k.kind === 'v') !== verb), told = fam.filter(x => x[1]), none = fam.length - told.length;
  if (told.length) { const s = el('section', 'shelf'); s.append(title(a.asRoot ? 'The words of this root' : 'Other words of this root', a.asRoot ? 'كلمات الجذر' : 'بقية كلمات الجذر')); const ul = el('ul', 'kin'), put = l => { for (const [k, r] of l) { const li = el('li'), w = link(k.word, '', k.nth); w.lang = 'ar'; w.dir = 'rtl'; const x = el('span'); arabic(x, r.list[0].first); li.append(w, x); ul.append(li); } }, l = told, few = l.length > 14 && !a.asRoot ? 10 : l.length; put(l.slice(0, few)); s.append(ul); if (few < l.length) { const b = btn(`All ${l.length} words`, 'jump', () => { put(l.slice(few)); b.remove(); }); s.append(b); } if (none) s.append(el('p', 'lack', `${none} more ${none > 1 ? 'words have' : 'word has'} no English in these sources.`)); d.append(s); if (codes.length) go('Words of the root', s); }
  if (jumps.children.length > 1) { const far = [...jumps.children].slice(5); if (far.length > 1) { const b = btn(`${far.length} more`, 'also', () => { b.remove(); far.forEach(x => { x.hidden = false; }); }); far.forEach(x => { x.hidden = true; }); jumps.append(b); } d.prepend(jumps); }
  const src = el('details', 'whence'); src.append(el('summary', '', 'Where the translations come from')); const u = el('ul'); for (const s of SOURCES) { const li = el('li'), l = el('a', '', s.name); l.href = s.url; li.append(l, `. ${s.by}. ${s.licence}.`); u.append(li); }
  for (const [n, t] of NETS) { const li = el('li'); li.append(`${n}. ${t}`); u.append(li); } src.append(u, el('p', '', 'The other languages come from the translation tables of Wiktionary, as read by DBnary (CC BY-SA 3.0), from the French Wiktionary, and from free wordnets joined by the Arabic WordNet (CC BY-SA 3.0). A word is shown only where two of them lead to it, or where its source names the Arabic word itself. Entries were joined and shortened here to fit the page, and what comes from share-alike sources stays under their licence. ')); const all = el('a', '', 'The terms and notices of every source, whole'); all.href = '/data/tr/notices.txt'; src.lastChild.append(all, '.'); d.append(src); return d;
}
const NETS = [['WOLF', 'French wordnet, Inria. CeCILL-C.'], ['MCR', 'Spanish, Multilingual Central Repository. CC BY 3.0.'], ['OdeNet', 'German wordnet. CC BY-SA 4.0.'], ['Wordnet Bahasa', 'Indonesian and Malay. MIT.'], ['Persian Wordnet', 'Free to use.'], ['OpenWN-PT', 'Portuguese. CC BY-SA.'], ['MultiWordNet', 'Italian, FBK. CC BY 3.0.'], ['Open Dutch WordNet', 'CC BY-SA 4.0.'], ['plWordNet', 'Polish, Wrocław University. plWordNet licence.'], ['Chinese Open Wordnet', 'NTU. WordNet licence.'], ['Japanese WordNet', 'NICT. WordNet licence.']];
// One language: its words in a line for each meaning. The French Wiktionary's own article on the Arabic word can be long: its first three meanings stand, and the whole of it opens on a press
function tongue(c, list, title, btn) {
  const d = el('div', 'tongue'), [name, ar_, code] = TONGUES[c], box = el('div', 'said'); d.id = 'tongue-' + c; d.append(title(name, ar_, c), box);
  const put = (ol, [s, t]) => { const li = el('li'), x = el('span', '', s[0] === 0 ? '' : t.join(c === 'fa' || c === 'ur' ? '، ' : c === 'cmn' || c === 'ja' ? '、' : ', ')); x.lang = code; x.dir = 'auto'; if (s[0] === 0) arabic(x, t); li.append(x); ol.append(li); return li; }, whole = list.filter(x => x[0][0] === 0), short = list.filter(x => x[0][0] !== 0 && (!whole.length || x[0].includes(1)));          // beside an article of its own, only the words that the French one lists for this word
  if (short.length) { const ol = el('ol', 'means' + (short.length < 2 ? ' one' : '')); for (const x of short) put(ol, x); box.append(ol); box.append(el('small', 'from', [...new Set(short.flatMap(x => x[0]))].map(s => origin(c, s)).filter((x, i, l) => x && l.indexOf(x) === i).join(' · '))); }
  const article = () => { const ol = el('ol', 'means'); for (const [s, t] of whole) for (const x of t) put(ol, [s, x]); box.append(ol, el('small', 'from', 'Wiktionnaire')); }, n = whole.reduce((k, x) => k + x[1].length, 0);
  if (n && n < 4) article(); else if (n) { const first = el('ol', 'means'); for (const x of whole[0][1].slice(0, 3)) put(first, [[0], x]); box.append(first); const b = btn(`L’article entier, ${n} sens`, 'jump', () => { b.remove(); first.remove(); article(); }); b.lang = 'fr'; box.append(b); } return d;
}
function lane(lex, verb, key, get) {
  const box = el('section', 'lane'), h = el('h3', '', 'Lane’s Lexicon'), b = el('button', '', 'Read his whole entry'); h.append(el('small', '', '1863 to 1893')); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { const map = (await get(`data/enl/${fileOf(key)}.json`)).r[key], l = rowIn(map, lex, verb) || []; b.remove(); for (const [t, p] of l) { const ol = el('ol'); for (const x of t) ol.append(arabic(el('li'), x)); if (p) h.lastChild.textContent = `1863 to 1893, page ${p}`; box.append(ol); } } catch { b.disabled = false; b.textContent = 'It did not load. Try again'; } }; box.append(h, b); return box;
}
