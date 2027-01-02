// A direct visit to a word or a root, such as /كلمة/كتاب or /جذر/كتب: the same page as everywhere, with that word's title, preview and first meanings already in it,
// for search engines, shared links and readers without scripts. Moving from word to word inside the page never comes here.
import { rootKey, dediac } from '../page/morph.js';
import { clean, entriesOf, keysOf, MAX_LENGTH } from '../page/lookup.js';
import { look } from '../page/lib/placed.js'; import { madeOf, standing, borrowed, fusha, fushaSays, letters, sources } from '../page/lib/standing.js';
import { articleOf, says, toldAs } from '../page/lib/small.js';
import { matches, which } from '../page/lib/which.js';
import { together } from '../page/lib/pair.js';
import { pathOf, wordAt, titleOf, slug, isPair, tribeAt } from '../page/lib/names.js'; import { tribes } from './tribes.js';
import man from '../page/data/said/manifest.json' with { type: 'json' };
import { roots, order, books, asset, lexicon } from './api.js';

const SITE = 'https://juthoor.hamzalabs.dev', wsp = k => [...k].join(' '), pad = n => String(n).padStart(4, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), plain = s => dediac(s || '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/^ال(?=..)/, '');
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), url = w => SITE + encodeURI(pathOf(w));
const cut = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)) + ' …', tidy = s => s.replace(/⟦\d+:\d+⟧|[⟦⟧]/g, '').replace(/\s+/g, ' ').trim();
const FULL = 40_000;                                       // letters of meanings in one page. A page that has more says how many it shows, of how many
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n < 11 ? `${ar(n)} ${few}` : `${ar(n)} ${many}`;

async function meanings(env, key) {
  const f = man.m; let a = 0, b = f.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (f[m] <= key) a = m; else b = m - 1; }
  return ((await (await asset(env, `data/said/m-${pad(a)}.json`)).json())[key]?.m || []).filter(Array.isArray);            // a 0 holds the place of a meaning that was taken out, so that the numbers of the others stay
}
const family = async (env, key) => (entriesOf(await (await asset(env, `data/s/h-${String(roots.get(key)[1]).padStart(3, '0')}.json`)).text(), key).find(r => r[1] === 'words')?.[2] || (await (await asset(env, 'data/s/family.json')).json())[key] || []).map(w => w[0]);      // family.json: the roots that came after the h- files were made

export async function page(request, env, ctx) {
  const at = new URL(request.url), w = clean(wordAt(at.pathname)), cache = caches.default, id = new Request(`${at.origin}${at.pathname}?of=${env.VERSION?.id || ''}`), had = await cache.match(id); if (had) return had;
  const people = tribeAt(at.pathname); if (people !== null) { const t = await tribes(people, async f => (await asset(env, f)).json(), i => books[i]?.title || ''), r = new Response(t || (await tribes('', async f => (await asset(env, f)).json(), i => books[i]?.title || '')).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"'), { status: t ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': t ? 'public, max-age=600, s-maxage=86400' : 'no-store' } }); if (t) ctx.waitUntil(cache.put(id, r.clone())); return r; }
  const html = await (await asset(env, '')).text(), root = /^\S( \S)+$/.test(w); let about = null, move = '';
  // Whatever goes wrong while the words are written into the page, a reader still gets the page, which finds the word by itself. That answer is not kept
  if (w && w.length <= MAX_LENGTH && /[\u0621-\u064a]/.test(w)) try { about = await aboutOf(env, w); } catch (e) { console.error('page:', w, e.stack || e.message); return new Response(fill(html, '', null), { headers: { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' } }); }
  if (about?.self && root && encodeURI(pathOf(about.self)) !== encodeURI(decodeURI(at.pathname))) move = url(about.self);
  if (move) return new Response(null, { status: 301, headers: { location: move } });
  const r = new Response(fill(html, w, about), { status: about ? 200 : 404, headers: { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': (about ? 'public, max-age=600, s-maxage=86400' : 'no-store')  } });
  if (about) ctx.waitUntil(cache.put(id, r.clone())); return r;
}
// What is known of an address, and is it offered to search engines? build/sitemap.mjs asks the same two, so the site map names a page only when the page itself says yes, and no other reason counts
export const aboutOf = (env, w) => isPair(w) ? ofPair(env, w) : /^\S( \S)+$/.test(w) ? ofRoot(env, w) : ofWord(env, w);
const topOf = x => { const l = x?.rows || [], t = l.filter(r => !(r[5] >= 0)); return t.length ? t : l; };       // the meanings that stand under another are not told apart, unless there are no others
const firstOf = x => x?.made && !x.listed ? '' : (r => r ? tidy(r[1]) : '')(topOf(x)[0]);
const made = a => !!madeOf(a) && !a.more.use;      // made by rule, or found in other books: no dictionary has it, not even in what it says of others
export const offered = x => !!x?.listed && !!(firstOf(x) || x.told);
// What sources say of a word that no book here explains: what it is, who has it, and its fusha word. كمبيوتر: كلمة حديثة. الفصيح: حاسوب. A source with a foreign name is left to the page itself, which names them all
async function toldOf(env, a, w) {
  const get = async f => (await asset(env, f)).json(), S = await standing(a, get), F = borrowed(a, S) || letters(a.listed || a.lex || '') !== letters(w) ? await fusha(w, a, get, false) : null; if (madeOf(a) && !S?.says.length) return a.more.use ? `${w}: ${madeOf(a).says}` : ''; if (!S?.short) { const t = a.segs?.find(s => s.k === 'stem')?.ar; return t ? `${w}: ${t}.` : ''; } const names = await sources(get), by = [...new Set([...S.src, ...S.says.flatMap(s => s.by)])].map(k => typeof k === 'number' ? books[k]?.title : names[k]?.title).filter(t => /^[^A-Za-z]+$/.test(t || ''));
  const says = F && !F.none ? fushaSays(F).map(([lead, l]) => lead + l.map(x => x.t).join('، ')) : [], right = [...new Set(S.says.filter(s => s.other && /^(wrong|spelling|people|weak)$/.test(s.is)).map(s => s.other))]; return [`${w}: ${/^\S+ة$/.test(S.short) ? 'كلمة ' : ''}${S.short}`, ...(right.length ? [`${S.is === 'differ' ? 'ومنهم من يرى الصواب' : 'والصواب'}: ${right.join('، ')}`] : []), ...says].join('. ') + '.' + (by.length ? ` المصدر: ${by.slice(0, 4).join('، ')}.` : '');
}
async function ofRoot(env, w) {
  const flat = w.replace(/ /g, ''), bare = flat.replace(/[أإآؤئ]/g, 'ء'), typed = rootKey(flat), key = roots.names.has(bare) ? bare : roots.has(typed) ? typed : roots.old[typed]; if (!roots.has(key)) return null; const [rows, words] = await Promise.all([meanings(env, key), family(env, key)]);
  if (roots.names.has(key)) return { self: slug(key), of: slug(key), name: key, rows, words: [], listed: true };                 // a word with no root has the address of a word
  return { self: wsp(key), of: wsp(key), key, rows, words, listed: true };
}
async function ofWord(env, w) {
  const name = dediac(w).replace(/[أإآؤئ]/g, 'ء'); if (roots.names.has(name)) return ofRoot(env, wsp(name));
  const { list, sure } = await look(lexicon(env), roots, w, async f => (await asset(env, f)).json()), its = x => dediac(x.listed || x.lex || x.diac || '') === w, could = x => its(x) && !x.asRoot && x.x !== 'guess' && !made(x), own = x => could(x) && x.x !== 'deriv';
  const a = list[0] && sure && !list[0].asRoot && !could(list[0]) && list.some(own) && (list.find(x => own(x) && x.key) || list.find(x => could(x) && x.key) || list.find(own)) || list[0];      // توتر opens as a form of أوتر, and is a word of its own: this is its address, and no other word's
  if (a && !sure && roots.has(a.key)) return { ...await ofRoot(env, wsp(a.key)), of: w, listed: false };      // no source has it with these harakat: the root of the nearest word, and not that word
  if (!a || a.x === 'guess') return { of: w, rows: [], words: [], listed: false };
  if (a.asRoot) return { ...await ofRoot(env, wsp(a.key)), of: w, listed: false };
  const key = keysOf(a).find(k => roots.has(k)), lex = dediac(a.lex || a.diac), self = key && slug(key) === lex ? wsp(key) : lex; if (!key) {                                                                     // no root, and yet the books explain it: إذا, درهم
    const k = await articleOf(a, async f => (await asset(env, f)).json()).catch(() => null), f = k && says(toldAs(a.lex)); if (!k || !roots.has(k)) { const told = lex === w ? await toldOf(env, a, w) : ''; return { of: w, self, a, rows: [], words: [], told, listed: !!told }; }
    const here = (await meanings(env, k)).map(r => [r, f(dediac(r[1]).replace(/[⟦⟧]/g, ''))]).filter(x => x[1] >= 0).sort((x, y) => x[1] - y[1]).map(x => x[0]); return { of: w, self, a, rows: here, words: [], told: here.length || lex !== w ? '' : await toldOf(env, a, w), listed: true };
  }
  const keys = keysOf(a).filter(k => roots.has(k)), [lists, trees] = await Promise.all([Promise.all(keys.map(k => meanings(env, k))), Promise.all(keys.map(k => family(env, k)))]), words = trees[keys.indexOf(key)], all = lists.flat(), me = plain(a.lex), said = t => Math.max(matches(a.lex, t), which(a.diac || a.lex, t)), at = r => plain(r[0]) === me ? said(r[0].trim().split(' ')[0]) : 0;      // the harakat inside a word make it another word: رَبّ is not رُبّ
  const mine = [2, 1].flatMap(n => all.filter(r => at(r) === n)), near = all.filter(r => !mine.includes(r) && plain(r[0]) !== me && r[1].split(/[^\u0621-\u0652\u0670\u0671]+/).some(x => plain(x) === me && said(x)));
  return { of: w, self, key, both: keys.length > 1 ? keys.map(k => wsp(slug(k))).join('، ') : '', a, rows: [...mine, ...near, ...(mine.length + near.length ? [] : all)], all, kin: !(mine.length + near.length), words, more: keys.map((k, i) => [k, trees[i]]).filter(([k]) => k !== key), made: madeOf(a), listed: (trees.flat().some(x => dediac(x) === lex) || list.some(x => x.x === 'book' && own(x))) && !made(a) };      // a word that no dictionary has, made by rule or found in other books, is not offered to search engines. One that the dictionaries use in what they say of others is
}
// Two words side by side: first what the books say of the two together, then the first meanings of each. It is for readers and for shared links, and is not offered to search engines
async function ofPair(env, w) {
  const two = w.split(' | '), [a, b] = await Promise.all(two.map(q => ofWord(env, q))); if (!a && !b) return null; const lex = (x, q) => x?.a?.lex || q, all = [...new Set([...(a?.all || a?.rows || []), ...(b?.all || b?.rows || [])])];
  const both = together({ w: lex(a, two[0]) }, { w: lex(b, two[1]) }, all.map(r => ({ r, t: r[1].replace(/[⟦⟧]/g, '') }))).map(x => [x.r[0], x.t.slice(x.a, x.b), x.r[2]]); return { of: w, self: w, two, rows: [...both.slice(0, 12), ...[a, b].flatMap(x => (x?.rows || []).filter(r => !(r[5] >= 0)).slice(0, 3))], words: [], listed: false };
}
function fill(html, w, x) {
  const top = topOf(x), title = titleOf(w), root = x?.key ? wsp(slug(x.key)) : '', hex = b => [...b].map(c => books[parseInt(c, 16)]?.title).filter(Boolean);
  const made = x?.told ? `${x.told} ` : x?.made ? `${x.made.of ? `${x.made.how} ${x.made.of}. ` : ''}${x.made.says} ` : '', facts = made + (x?.two ? `${x.two.join(' و ')} جنبا إلى جنب: ما قالته المعاجم فيهما، ومعنى كل منهما. ` : !x ? 'لا كلمة في هذا العنوان. اكتب كلمة أو جذرا في خانة البحث.' : root ? `${x.both ? `جذورها في المعاجم: ${x.both}. الجذر ${root}` : `الجذر ${root}`}${x.words.length ? `، وله ${count(x.words.length, 'كلمة واحدة', 'كلمتان', 'كلمات', 'كلمة')}` : ''}. ` : ''), first = firstOf(x), text = cut(x?.kin ? `${facts}${first}` : (first ? `${first} ` : '') + facts, 165);      // kin: no book explains the word itself, so its root comes before what is said of its sisters
  const self = x?.self ? url(x.self) : SITE + '/', index = offered(x), name = w ? (/^\S( \S)+$/.test(w) ? slug(w) : w.replace(' | ', ' و ')) : 'جذور';
  const link = (q, t = q) => `<a href="${esc(encodeURI(pathOf(q)))}">${esc(t)}</a>`, i = x?.key ? order.indexOf(x.key) : -1, by = i < 0 ? [] : [...order.slice(Math.max(0, i - 4), i), ...order.slice(i + 1, i + 5)];
  let here = 0; for (let n = 0; here < top.length && n < FULL; here++) n += Math.min(700, top[here][1].length);
  const read = `<article id="read"><h1>${esc(/^\S( \S)+$/.test(w) ? `معنى الجذر ${slug(w)}` : x?.two ? name : w ? `معنى ${w}` : 'جذور')}</h1><p>${esc(facts)}${x?.two ? x.two.map(q => link(q)).join('، ') : ''}${root && !/^\S( \S)+$/.test(w) ? link(root, `كل ما في الجذر ${root}`) : ''}</p>${top.length ? `<h2>في المعاجم</h2><ol>${top.slice(0, here).map(r => `<li><p>${esc(cut(tidy(r[1]), 700))}</p><cite>${esc(hex(r[2]).join('، '))}</cite></li>`).join('')}</ol>${here < top.length ? `<p>هذه أول ${ar(here)} من ${ar(top.length)}.</p>` : ''}` : ''}${(x ? [[x.key, x.words], ...(x.more || [])] : []).map(([k, l]) => l.length ? `<h2>كلمات الجذر ${esc(wsp(slug(k)))}</h2><p>${[...new Set(l)].map(k => link(dediac(k), k)).join('، ')}</p>` : '').join('')}${by.length ? `<h2>جذور تجاوره</h2><p>${by.map(k => link(wsp(k), wsp(slug(k)))).join('، ')}</p>` : ''}<p>${link('', 'جذور: معجم عربي على الجذور')}</p></article>`;
  const data = !index ? '' : `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [{ '@type': 'DefinedTerm', '@id': self, name, url: self, inLanguage: 'ar', description: cut(x.kin || !first ? text : first, 300), inDefinedTermSet: { '@type': 'DefinedTermSet', name: 'جذور', url: SITE + '/' } }, { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'جذور', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name, item: self }] }] }).replace(/</g, '\\u003c')}</script>`;
  // The files of the page are named from the top, because this address has folders in it
  return html.replace(/\b(href|src)="(?![a-z]+:|\/|#)([^"]+)"/g, '$1="/$2"').replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (_, p) => p + esc(text)).replace(/(<meta property="og:title" content=")[^"]*/, (_, p) => p + esc(title)).replace(/(<meta property="og:url" content=")[^"]*/, (_, p) => p + esc(self)).replace(/(<meta property="og:type" content=")[^"]*/, '$1article')
    .replace(/<link rel="canonical"[^>]*>/, () => index ? `<link rel="canonical" href="${esc(self)}">` : `<link rel="canonical" href="${esc(self)}"><meta name="robots" content="noindex, follow">`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => data).replace(/<article id="read">[\s\S]*?<\/article>/, () => read);
}
