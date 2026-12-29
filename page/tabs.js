// What stands under each tab. main.js loads this with the first word, and each part reads its own small files only when its tab opens.
import { player, parted, atRest, recording } from './voice.js';
import { el, ar, cite, bare, wsp } from './lib/dictionary.js';
import * as Said from './lib/said.js';
import { madeFrom } from './lib/kin.js';
let X;                                    // what main.js hands over: { model, books, link, btn, T, toBook, same }
export const use = x => { X = x; };
const SURA = 'الفاتحة البقرة آل_عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق البروج الطارق الأعلى الغاشية الفجر البلد الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة الفيل قريش الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس'.split(' ').map(s => s.replace('_', ' '));
const out = (href, t) => { const a = el('a', '', t); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }, note = (...x) => { const p = el('p', 'why'); p.append(...x); return p; };
const marked = (text, spans) => { const f = document.createDocumentFragment(); let i = 0; for (const [a, b] of spans || []) { f.append(text.slice(i, a), el('mark', '', text.slice(a, b))); i = b; } f.append(text.slice(i)); return f; };
const jump = (t, tab, spot) => X.btn(t, 'jump', () => X.same({ tab, spot }));

// Is this headword the word that was asked for? Its letters are the same, and no vowel written in both differs
const plainOf = s => bare(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي'), spell = s => [...s.matchAll(/([\u0621-\u064a])([\u064b-\u0652\u0670]*)/g)].map(m => [plainOf(m[1]), /\u0651/.test(m[2]), m[2].match(/[\u064e-\u0650\u0652]/)?.[0] || '']);
const agree = (a, b) => { const x = spell(a), y = spell(b); return x.length === y.length && x.every(([c, d, v], i) => c === y[i][0] && (i === x.length - 1 || ((!v || !y[i][2] || v === y[i][2]) && (d === y[i][1] || !(v && y[i][2]))))); };
const heads = (own, verb) => h => { const l = h.trim().split(' ')[0], t = [l]; if (!verb && /^[وف]?\u064e?ال/.test(l)) t.push(l.replace(/^[وف]?\u064e?ال/, '').replace(/^(.)\u0651/, '$1')); for (const x of [...t]) t.push(x.replace(/(ه|ها|هم|ت|تا)[\u064b-\u0652]*$/, '')); return t.some(x => own.some(o => agree(x, o))); }, rest = s => s.replace(/[\u064b-\u0650]$/, '');
const asked = () => { const a = X.model.a; if (!a?.lex || a.asRoot || X.model.guess) return null; return heads([rest(a.lex), a.segs.find(s => s.k === 'stem')?.t].filter(Boolean), a.pos === 'verb'); };

/* a list that shows its first lines, and more when asked. How many are open is kept with the step, so going back finds the same page */
function some(list, make, n = 8, id = '') {
  const box = el('div'), ul = el('ul', 'finds'), rest = X.btn('', 'rest', () => { put(at + 12); if (id) X.T.keep({ seen: { ...X.T.now().seen, [id]: at } }); }); let at = 0;
  const put = to => { for (; at < Math.min(list.length, to); at++) ul.append(make(list[at], at)); rest.hidden = at >= list.length; rest.textContent = `أرني المزيد، بقي ${ar(list.length - at)}`; };
  put(Math.max(n, X.T.now().seen?.[id] || 0)); box.append(ul, rest); box.upTo = i => put(i + 1); return box;
}
/* one tab's own parts, one at a time */
function parts(tab, list) {
  list = list.filter(p => p.n || p.keep); const box = el('div'), row = el('div', 'subs'), pane = el('div'); let on = '';
  const open = async (id, keep) => { const p = list.find(p => p.id === id) || list[0]; if (on === p.id) return; on = p.id; for (const b of row.children) b.ariaPressed = String(b.dataset.id === on); if (keep) X.T.keep({ sub: { ...X.T.now().sub, [tab]: on } }); pane.replaceChildren(el('p', 'wait', 'جار التحميل')); let d; try { d = await p.make(); } catch { d = note('تعذر التحميل. تحقق من الاتصال ثم أعد المحاولة.'); } if (on === p.id) { pane.replaceChildren(d); if (d.upTo) box.list = d; } };
  row.setAttribute('role', 'group'); for (const p of list) { const b = X.btn(p.title, '', () => open(p.id, true)); b.dataset.id = p.id; if (p.n) b.append(el('small', '', ar(p.n))); row.append(b); } row.hidden = list.length < 2; box.append(row, pane); box.open = open; box.done = open(X.T.now().sub?.[tab]); return box;
}
const srcs = (ids, go, title) => { const s = el('p', 'srcs'), put = l => l.forEach(b => { const n = X.btn(X.books[b].title, '', () => go(b)); if (title) n.title = title(b); s.append(n); }); put(ids.slice(0, 3)); if (ids.length > 3) { const m = X.btn(`و${ar(ids.length - 3)} غيرها`, 'also', () => { m.remove(); put(ids.slice(3)); }); s.append(m); } return s; };
const from = r => srcs([...new Set(r.map(p => p[0]))], b => X.toBook(r.find(p => p[0] === b)), b => { const p = r.find(q => q[0] === b); return cite({ vol: p[1], page: p[2] }); });

/* the meanings: under the word they explain, first those of the word that was asked for */
const HEAD = s => bare(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/[^\u0621-\u064a ]/g, '').trim().replace(/^[وف]?ال/, '').replace(/^ال/, ''), KIND = { q: 'الآية', p: 'البيت', h: 'الحديث' };
export async function meanings() {
  const { m: rows } = await Said.meanings(X.model.key).then(d => d || { m: [] }, () => ({ m: [] })), under = new Map(), by = new Map(); rows.forEach((r, i) => { if (!r) return; if (r[5] >= 0) return (under.get(r[5]) ?? under.set(r[5], []).get(r[5])).push(i); const h = r[0] ? HEAD(r[0]) : '-' + i; (by.get(h) ?? by.set(h, []).get(h)).push(i); });
  const all = [...by.values()], like = asked(), nisba = like && /^(لعله )?منسوب/.test(madeFrom(rest(X.model.a.lex), X.model.family)?.how), sure = (w, t = '') => like(w) && (!nisba || /ي\u0651/.test(w.normalize('NFC')) || /منسوب|نسبة|نسبه|ينسب/.test(t)), hit = like && (w => sure(w)), mine = hit ? all.map(g => g.filter(i => rows[i][0] && sure(rows[i][0], rows[i][1]))).filter(g => g.length) : [], count = l => l.reduce((s, g) => s + g.length, 0);
  const places = async i => (await Said.places(X.model.key))[i];
  const item = i => {
    const [h, t, bs, adds = 0, ex] = rows[i], kids = under.get(i) || [], li = el('li', 'mean'), p = el('p'), at = h ? t.indexOf(h) : -1, books = [...new Set([bs, ...kids.map(k => rows[k][2])].join(''))].map(b => parseInt(b, 16)); li.id = 'm-' + i;
    let k = 0; for (const x of [...t.matchAll(/⟦(\w)(\d+)⟧/g), null]) { const s = t.slice(k, x ? x.index : t.length); p.append(at >= k && at < k + s.length ? marked(s, [[at - k, at - k + h.length]]) : s); if (x) { p.append(jump(KIND[x[1]], 'ex', 'x-' + x[2])); k = x.index + x[0].length; } } li.append(p); if (t.length > 620) { p.classList.add('long'); const b = X.btn('أكمل النص', 'jump', () => { p.classList.remove('long'); b.remove(); }); li.append(b); }
    const foot = srcs(books, async b => { for (const n of [i, ...kids]) { const q = (await places(n))[0].find(q => q[0] === b); if (q) return X.toBook(q); } }), more = adds + kids.length;
    if (ex?.length) foot.append(jump(ex.length > 1 ? `شواهده، ${ar(ex.length)}` : 'شاهده', 'ex', 'x-' + ex[0]));
    if (more) { const box = el('div', 'extra'); box.hidden = true; const b = X.btn(`زيادات الكتب، ${ar(more)}`, 'jump', async () => { box.hidden = !box.hidden; b.ariaExpanded = String(!box.hidden); if (box.firstChild) return; const [r, a, y] = await places(i), line = (t, s) => { const q = el('p', 'adds'); q.append(el('b', '', t + ' '), s); box.append(q); }; for (const [n, w] of y || []) line(`ينقله ${X.books[r[n][0]].title} عن`, w); for (const [n, w, v] of a || []) line(`${v ? 'يضبطها' : 'يزيد'} ${X.books[r[n][0]].title}:`, w); for (const n of kids) line(`${X.books[parseInt(rows[n][2][0], 16)].title}:`, rows[n][1].replace(/⟦\w+⟧/g, '…')); }); b.ariaExpanded = 'false'; foot.append(b); li.append(foot, box); } else li.append(foot);
    return li;
  };
  const group = g => { if (g.length === 1) return item(g[0]); const li = el('li', 'group'), ul = el('ul'), name = g.map(i => rows[i][0]).reduce((a, b) => b.length > a.length ? b : a), more = X.btn('', 'rest', () => put(1e9)); let at = 0; const put = n => { for (; at < Math.min(n, g.length); at++) ul.append(item(g[at])); more.hidden = at >= g.length; more.textContent = `بقية معاني «${bare(name)}»، ${ar(g.length - at)}`; }; put(3); li.append(el('h4', '', g.every(i => agree(rows[i][0], name)) ? name : bare(name)), ul, more); li.put = put; return li; };
  const show = (l, id) => { const b = some(l, group, id === 'mine' ? 6 : 8, id); b.to = i => { const n = l.findIndex(g => g.includes(i)); if (n < 0) return; b.upTo(n); const li = b.firstChild.children[n]; li.put?.(l[n].indexOf(i) + 1); }; return b; };
  // A word the books give no line of its own: said openly, with the word it is made from and that word's meanings, and the places where the books use it
  const a = X.model.a, kin = [], fam = X.model.family; let base = [], lines = []; if (hit && !mine.length) {
    for (let w = rest(a.lex), k; kin.length < 3 && (k = madeFrom(w, fam)); w = k.from) { kin.push(k); const h = heads([k.from], fam.find(f => f.word === k.from)?.kind === 'v'); base = all.map(g => g.filter(i => rows[i][0] && h(rows[i][0]))).filter(g => g.length); if (base.length) break; }
    if (bare(a.lex).length > 3) lines = all.flat().filter(i => (rows[i][1].match(/[\u0621-\u0652\u0670]+/g) || []).some(hit)).map(i => [i]);
  }
  const alone = () => { const d = el('div'), p = el('p', 'lead'); p.append(el('b', '', rest(a.lex))); kin.forEach((k, i) => p.append(`${i ? '، وهو ' : ': '}${k.how} `, X.link(k.from))); if (kin.length) p.append('.'); d.append(p); const n = kin.at(-1)?.from;
    d.append(note(all.length ? `لم تفرد هذه المعاجم لهذه الكلمة مدخلا. ${base.length ? `وهذه معاني «${n}» التي أخذت منها.` : lines.length ? 'وهذه مواضع ذكرها فيها.' : `ومعاني جذرها تحت «كل الجذر ${wsp(X.model.root)}».`}` : 'كلمة حديثة أو معربة، ليست في هذه المعاجم.'));
    if (a.gloss) { const g = el('p', 'why'), e = el('span', '', a.gloss.split(';').join(', ')); e.dir = 'ltr'; e.lang = 'en'; g.append('معناها بالإنجليزية: ', e); d.append(g); }
    if (lines.length) { if (base.length) d.append(el('h3', '', `«${bare(a.lex)}» في كلام المعاجم`)); d.append(some(lines, group, 3, 'lines')); } if (base.length) { d.append(el('h3', '', `معاني «${n}»`)); d.append(show(base, 'base')); } return d; };
  const box = parts('m', [{ id: 'mine', title: `«${a?.lex ? bare(a.lex) : ''}»`, n: mine.length ? count(mine) < count(all) ? count(mine) : 0 : 0, keep: hit && !mine.length, make: () => mine.length ? show(mine, 'mine') : alone() }, { id: 'root', title: `كل الجذر ${wsp(X.model.root)}`, n: count(all), make: () => show(all, 'root') }]);
  box.reach = async i => { const p = [...under].find(([, l]) => l.includes(i)); if (p) i = p[0]; await box.open('root', true); box.list?.to(i); return 'm-' + i; }; return box;
}

/* the examples, by kind */
export async function examples() {
  const has = X.model.has, all = has.q || has.p || has.h ? await Said.examples(X.model.key) : [], list = k => all.map((x, i) => ({ ...x, i })).filter(x => x.k === k);
  const item = x => {
    const li = el('li', 'ex'), p = el('p', x.k === 'p' ? 'verse' : x.k === 'q' ? 'aya' : ''); li.id = 'x-' + x.i;
    if (x.k === 'p') x.t.forEach((h, n) => { const s = el('span'); s.append(marked(h, (x.w || []).filter(w => w[0] === n).map(w => [w[1], w[2]]))); p.append(s); }); else if (x.k === 'q') aya(p, x.t, x.w); else p.append(...(x.in ? [el('b', '', x.in + ': ')] : []), marked(x.t, x.w));
    li.append(p); const who = x.k === 'q' ? `سورة ${SURA[x.s - 1]}، الآية ${ar(x.a)}` : x.by?.map(b => b[0]).join('، أو ') || ''; if (who) li.append(el('p', 'who', who)); for (const e of x.e || []) { const q = el('p', 'adds'); q.append(el('b', '', `${X.books[e.r[0][0]].title}: `), e.t); li.append(q); }
    const foot = from(x.r); if (x.g?.length) foot.append(jump('معناه', 'm', 'm-' + x.g[0]));
    if (x.v?.length) { const box = el('div', 'extra'), b = X.btn(x.k === 'q' ? 'قراءة أخرى' : 'رواية أخرى', 'jump', () => { box.hidden = !box.hidden; b.ariaExpanded = String(!box.hidden); }); b.ariaExpanded = 'false'; box.hidden = true; for (const [n, w] of x.v) { const q = el('p', 'adds'); q.append(el('b', '', `في ${X.books[x.r[[].concat(n)[0]][0]].title}: `), [].concat(w).join(' ... ')); box.append(q); } foot.append(b); li.append(foot, box); } else li.append(foot);
    if (x.o) li.append(note('نهاية هذا الحديث مستنتجة، فالكتاب لا يضع لها علامة.')); return li;
  };
  const made = (k, ...top) => { const l = list(k), b = some(l, item, k === 'p' ? 8 : 6, k), d = el('div'); d.append(...top, b); d.upTo = () => {}; d.to = i => b.upTo(l.findIndex(x => x.i === i)); return d; };
  const box = parts('ex', [{ id: 'q', title: 'القرآن', n: has.q, make: () => { const d = made('q'); d.append(tanzil()); return d; } }, { id: 'p', title: 'الشعر', n: has.p, make: () => made('p') }, { id: 'h', title: 'الحديث', n: has.h, make: () => made('h', note('مذكور للاستشهاد اللغوي كما ورد في المعجم، ولم تراجع صحته هنا.')) }, { id: 'all', title: 'الجذر في القرآن كله', n: has.quran, make: everywhere }]);
  box.reach = async i => { await box.open(all[i].k, true); box.list?.to(i); return 'x-' + i; }; return box;
}
const aya = (p, t, w) => { const on = new Set(w); p.append('﴿'); t.split(' ').forEach((s, n) => p.append(n ? ' ' : '', on.has(n + 1) ? el('mark', '', s) : s)); p.append('﴾'); };
const tanzil = () => note('نص القرآن من ', out('https://tanzil.net', 'Tanzil Project'), '، كما هو بلا تغيير.');
async function everywhere() {
  const l = await Said.quran(X.model.key) || [], d = el('div'); for (const [lemma, at] of l) { const row = el('p', 'refs'), pane = el('div'), more = X.btn('', 'rest', () => put(1e9)); let n = 0; const put = to => { for (; n < Math.min(at.length, to); n++) { const [s, v, w] = at[n], b = X.btn(`${SURA[s - 1]} ${ar(v)}`, '', async () => { const same = b.ariaExpanded === 'true'; for (const o of row.children) o.ariaExpanded = 'false'; pane.replaceChildren(); if (same) return; b.ariaExpanded = 'true'; const p = el('p', 'aya'); aya(p, await Said.verse(s, v), w); pane.append(p); }); b.ariaExpanded = 'false'; row.append(b); } more.hidden = n >= at.length; more.textContent = `بقية المواضع، ${ar(at.length - n)}`; }; put(12); d.append(el('h4', 'aya', lemma), row, more, pane); }
  d.append(tanzil(), note('حصر المواضع من ', out('https://corpus.quran.com', 'Quranic Arabic Corpus'), '.')); return d;
}

/* synonyms, opposites, the old tribes' words and all the rest */
const SECTION = { synonym: 'المترادفات', opposite: 'ضد الكلمة', contrary: 'كلمة لمعنيين متضادين', shade: 'الفرق بين المتقاربين', form: 'صيغ من الجذر بمعنى واحد', dialect: 'لغات القبائل والأقاليم', variant: 'لغات لم تنسب إلى قبيلة', plural: 'الجموع', verb: 'تصريف الفعل ومصادره', feminine: 'المؤنث', diminutive: 'التصغير', figure: 'المجاز', proverb: 'الأمثال', origin: 'المعرب والدخيل', itba: 'الإتباع', place: 'المواضع والبلدان', name: 'الأعلام والقبائل', plant: 'النبات', animal: 'الحيوان', error: 'ما نبهوا على الخطأ فيه', dispute: 'ما اختلف فيه العلماء' };
export const IN = { pair: ['synonym', 'opposite', 'contrary', 'shade', 'form'], dia: ['dialect', 'variant'], more: Object.keys(SECTION).slice(7) };
const TIE = { synonym: x => x.k === 'said' ? 'مرادف' : 'يفسر به', opposite: x => ({ ضد: 'ضد', نقيض: 'نقيض', خلاف: 'خلاف' })[x.k] || 'ضد', shade: () => 'يفرق عن', form: () => 'بمعنى', variant: () => 'لغة في', itba: () => 'إتباع لـ' };
export async function sections(tab) {
  const load = { pair: Said.relations, dia: Said.dialects, more: Said.more }[tab], mine = asked();
  const item = k => x => { const li = el('li', 'rel'), top = el('p', 'pairs');
    if (TIE[k] && x.to) { top.append(X.link(x.to, 'to')); if (x.w) top.append(el('small', '', `${TIE[k](x)} «${x.w}»`)); } else if (k === 'error' && x.to) top.append(el('b', '', x.w || ''), el('small', '', `لا «${x.to}»`)); else if (k === 'proverb') top.append(el('b', '', x.to)); else if (x.w) { top.append(el('b', '', x.w)); if (x.l) top.append(el('small', '', x.l.join('، '))); } else if (x.l) top.append(el('b', '', x.l.join('، ')));
    if (k === 'contrary') top.append(el('small', '', x.two ? x.two.join('، وضده: ') : x.k ? 'بشك من الكتاب' : '')); if (x.by) top.append(...x.by.map(([n]) => el('small', 'tribe', n))); if (x.to && k === 'dialect') top.append(el('small', '', `يقولون: ${x.to}`)); if (top.firstChild) li.append(top);
    li.append(el('p', 'quote', x.t)); if (x.u) li.append(note('الكلمة المقصودة مستنتجة من السطر.')); li.append(x.f && x.tr ? (() => { const s = el('p', 'srcs'); s.append([...new Set(x.r.map(p => X.books[p[0]].title))].slice(0, 3).join('، '), ' ', X.link(wsp(x.tr), '')); s.lastChild.textContent = `تحت ${wsp(x.tr)}`; return s; })() : from(x.r)); return li; };
  const all = () => load(X.model.key), box = parts(tab, IN[tab].map(k => ({ id: k, title: SECTION[k], n: X.model.has[k], make: async () => { let l = (await all())[k] || []; if (mine) { const a = x => x.w && mine(x.w); l = [...l.filter(a), ...l.filter(x => !a(x))]; } const b = some(l, item(k), 8, k); if (tab !== 'dia') return b; const d = el('div'); d.append(note('هذا ما دونه علماء اللغة عن لغات العرب القديمة، وليس تسجيلا مباشرا لها.'), b); return d; } }))); return box;
}

/* today's spoken words, apart from the old tribes' */
const EN = () => document.documentElement.dataset.en === '1';
const LANG = { ber: 'الأمازيغية', fr: 'الفرنسية', en: 'الإنجليزية', it: 'الإيطالية', tr: 'التركية', fa: 'الفارسية', es: 'الإسبانية', gr: 'اليونانية', he: 'العبرية', ota: 'التركية العثمانية', cop: 'القبطية', arc: 'الآرامية' }, FM = { pl: 'الجمع', f: 'المؤنث', pres: 'المضارع', du: 'المثنى' };
const ltr = (t, c = '', l = 'en') => { const s = el('span', c, t); s.lang = l; s.dir = 'ltr'; return s; };
export async function spoken() {
  const info = await Said.spokenInfo(), P = info.places, up = p => { const l = []; while ((p = P[p]?.[2])) l.push(p); return l; };
  // as exact as the source is: a region steps back when one of its countries is named, a town when its country is
  const where = at => at.filter(p => !(/^(LEV|GULF)/.test(p) ? at.some(q => q !== p && up(q).includes(p)) : up(p).some(q => at.includes(q) && !/^(LEV|GULF)/.test(q)))).map(p => P[p][0]);
  const cards = [], ids = new Set(), add = l => { for (const c of l) { const id = JSON.stringify(c.src || c.w); if (!ids.has(id)) { ids.add(id); cards.push(c); } } }; if (!X.model.a?.asRoot) add(await Said.spokenWord(X.model.one)); const own = cards.length; if (X.model.key) add(await Said.spokenRoot(X.model.key));
  const item = c => {
    const li = el('li', 'say'), top = el('p', 'pairs'); top.append(player(c.v?.[0] || c.w, c.w), el('b', '', c.v?.[0] || c.w)); if (EN() && c.say?.[0]) top.append(ltr('/' + c.say[0][0] + '/', 'ipa', 'ar-Latn')); if (c.v?.length > 1) top.append(el('small', '', c.v.slice(1, 3).join('، '))); li.append(top);
    // the meanings, one line for each set of places that shares them
    const sets = new Map(), veil = []; for (const m of c.m) { if (m.c && !c.c) { veil.push(m); continue; } const k = where(m.at).join('، '); (sets.get(k) ?? sets.set(k, []).get(k)).push(m); }
    const lines = [...sets].map(([k, l]) => { const p = el('p', 'sense'), ours = l.filter(m => m.l === 'ar').map(m => m.t + (m.au ? ' (لم يراجع)' : '')); p.append(el('small', '', k), ' ', ours.join('، '), ours.length && ours.length < l.length ? ' ' : ''); for (const g of ['en', 'fr', 'de']) { const t = l.filter(m => (m.l || 'en') === g).map(m => m.t); if (t.length) p.append(ltr(t.slice(0, 8).join(', '), '', g), ' '); } return p; }); li.append(...lines.slice(0, 3)); const box = el('div', 'extra'); box.hidden = true; box.append(...lines.slice(3));
    for (const [w, k, at] of c.fm || []) box.append(el('p', 'adds', `${FM[k] || ''}: ${w}${where(at || []).length ? '، ' + where(at || []).join('، ') : ''}`)); for (const [a, b] of (c.ex || []).slice(0, 4)) { const p = el('p', 'adds'); p.append(/[\u0621-\u064a]/.test(a) ? a : ltr(a, '', 'ar-Latn')); if (b) p.append(el('br'), ltr(b)); box.append(p); } for (const n of c.n || []) box.append(el('p', 'adds', n)); if (c.pl) box.append(note('مكانها كما يذكره مصدرها: ' + c.pl.join('، '))); if (c.d) box.append(note('المصدر يكتبها بحروف لاتينية، وكتابتها العربية هنا مستنتجة من نطقها.'));
    const tags = []; if (c.under && c.under !== X.model.key) tags.push(['جذرها', c.under]); if (c.rl === 'l') tags.push(['جذرها محتمل، لم ينص عليه مصدر']); if (c.ln) tags.push([`دخيلة من ${LANG[c.ln[0]] || 'لغة أخرى'}${c.ln[1] ? ': ' + c.ln[1] : ''}`]); if (c.un) tags.push([`عبارة تحت «${c.un}»`]);
    const foot = el('p', 'srcs'); for (const [t, k] of tags) { const s = el('span', '', t + (k ? ' ' : '')); if (k) s.append(X.link(wsp(k), '')); foot.append(s); } foot.append(el('span', '', [...new Set((c.src || []).map(s => info.sources[s[0]]?.name.split(',')[0]))].filter(Boolean).slice(0, 4).join('، ')));
    const tog = (t, b) => { const n = X.btn(t, 'jump', () => { b.hidden = !b.hidden; n.ariaExpanded = String(!b.hidden); }); n.ariaExpanded = 'false'; foot.append(n); }; if (box.firstChild) tog(c.ex?.length ? 'أمثلة وتفصيل' : 'تفصيل', box); li.append(foot, box); if (veil.length) { const v = el('div', 'extra'); v.hidden = true; for (const m of veil) { const p = el('p', 'sense'); p.append(el('small', '', where(m.at).join('، ')), ' ', m.l === 'ar' ? m.t : ltr(m.t, '', m.l || 'en')); v.append(p); } tog('معنى قد يسيء', v); li.append(v); } return li;
  };
  const fine = cards.filter(c => !c.c), asked = cards.slice(0, own).filter(c => !c.c), rest = l => l.filter(c => !asked.includes(c)), kinds = [['ask', `«${X.model.one}»`, asked, 8], ['new', 'كلمات عامية', rest(fine.filter(c => c.pos !== 'phrase' && c.fs !== 2)), 8], ['phrase', 'عبارات', rest(fine.filter(c => c.pos === 'phrase')), 8], ['same', 'كالفصحى', rest(fine.filter(c => c.pos !== 'phrase' && c.fs === 2)), 8], ['rude', 'ألفاظ قد تسيء', cards.filter(c => c.c), 8]];
  const box = parts('ammiya', kinds.map(([id, title, l, n]) => ({ id, title, n: l.length, make: () => some(l, item, n, 'a' + id) }))); if (!cards.length) box.append(note('لا كلمات عامية هنا بعد.')); box.append(note('كلام الناس اليوم، من معاجم مفتوحة لا من الكتب القديمة. أكثر المعاني بالإنجليزية كما في مصادرها. المصادر ورخصها في أسفل الصفحة.')); return box;
}

/* how it is said, in Arabic letters, a syllable at a time */
export const spoken_ = s => { const w = el('span', 'ut'); s.syl.forEach((t, i) => { if (i) w.append(el('small', '', '-')); w.append(i === s.at && s.syl.length > 1 ? el('i', '', t) : t); }); return w; };
export const sounds = (diac, s) => parted(atRest(diac), s, bare(diac));
const VOICE = { egypt: 'ar-eg', levant: 'ar-lb', gulf: 'ar-ae', iraq: 'ar-iq', hijaz: 'ar-sa', yemen: 'ar-ye', libya: 'ar-ly', morocco: 'ar-ma', sudan: 'ar-sd', tunis: 'ar-tn', algeria: 'ar-dz', oman: 'ar-om' };
const LAND = { EG: 'egypt', LEV: 'levant', PS: 'levant', JO: 'levant', SY: 'levant', LB: 'levant', GULF: 'gulf', AE: 'gulf', BH: 'gulf', OM: 'oman', IQ: 'iraq', SA: 'hijaz', YE: 'yemen', LY: 'libya', MA: 'morocco', DZ: 'algeria', SD: 'sudan', TN: 'tunis' }, land = p => p === 'SA-najd' ? 'najd' : LAND[p.split('-')[0]] || '';
// the entry of the word on the page among those written like it
const pick = (l, a) => { const n = t => (t || '').normalize('NFC').replace(/ٱ/g, 'ا').replace(/[\u064b\u064c\u064d\u064e\u064f\u0650]+$/, ''), kind = { v: 'verb', n: 'noun', a: 'adj' }[a.kind || a.pos], same = l.filter(e => n(e.l) === n(a.lex || a.diac)); return same.find(e => e.p === kind) || same[0] || null; };
// A recording is found by spelling alone, so where two words share the spelling it goes only to the first of a kind, and to none when a verb and a noun share it
const mine = (r, e, l) => { const with_ = l.filter(x => [...x.same || [], ...x.other || []].some(o => o.a?.some(q => q[1] === r[1]))); return with_.length < 2 || (with_[0] === e && with_.every(x => x.p === e.p)); };
export async function saying() {
  const W = await import('./lib/word.js'), d = el('div'), a = X.model.a, s = await W.said(a.diac), top = el('p', 'pairs'); top.append(sounds(a.diac, s)); if (EN()) top.append(ltr(`${s.latin}  /${s.ipa}/`, 'ipa', 'ar-Latn')); d.append(top); if (s.syl.length > 1) d.append(note('اضغط «مقاطع» لتسمعها مقطعا مقطعا، أو المس مقطعا وحده. والمقطع الملون هو الذي يشد عليه الصوت.')); if (!s.sure) d.append(note('ضبط الكلمة ناقص، فالنطق تقريبي.'));
  const lex = (a.lex || a.diac).replace(/ٱ/g, 'ا'), base = lex === a.diac ? s : await W.said(lex), [info, l] = await Promise.all([Said.spokenInfo().catch(() => null), Said.formal(bare(lex)).catch(() => [])]), P = info?.places || {}, up = p => { const o = []; while ((p = P[p]?.[2])) o.push(p); return o; }, e = info && pick(l, a);
  const names = at => [...new Set(at)].filter((p, i, A) => !up(p).some(q => A.includes(q))).map(p => P[p]?.[0]).filter(Boolean), had = new Set(), town = new Set(), by = new Set(e ? [...e.same || [], ...e.other || []].flatMap(o => o.by || []) : []), rows = [];
  // one way of saying it: a button, the word in Arabic letters, and every place that says it so
  const row = (t, w, at, id, latin, a_ = [], word) => { const li = el('li'), box = el('div'); li.append(player(t || w, `${bare(w)}، ${at[0] || ''}`, VOICE[id]), box); const u = word ? X.link(bare(word), 'ut') : el('span', 'ut'); u.textContent = t || w; box.append(u); if (EN() && latin) box.append(' ', ltr(latin, 'ipa', 'ar-Latn')); box.append(el('small', '', at.join('، '))); if (a_.length) { const r = el('span', 'voices'); for (const q of a_.slice(0, 3)) r.append(recording(q, P[q[0]]?.[0] || '')); box.append(r); } return li; };
  const ways = async list => { const m = new Map(); for (const [w, ipa, v, at, rec] of list) { if (/\(/.test(ipa || '')) town.add(1); const h = ipa ? await W.heard(ipa, w) : null, t = h?.t || v || '', k = t ? W.alike(t) : bare(w) + '?', g = m.get(k); if (g) { g.at.push(...at); g.rec.push(...rec); if (!g.latin) g.latin = h?.latin; } else m.set(k, { t, w, at: [...at], latin: h?.latin, rec: [...rec] }); } return [...m.values()]; };
  const real = e ? await ways((e.same || []).filter(x => !x.q).map(x => [x.w, x.s, x.v, x.at, (x.a || []).filter(r => mine(r, e, l))])) : [], ul = el('ul', 'accents'), std = W.alike(base.flat), like = real.find(g => W.alike(g.t) === std);
  d.append(el('h4', '', 'كيف يقولها الناس اليوم')); ul.append(row(base.flat, lex, ['الفصحى', ...names(like?.at || [])], '', base.latin, like?.rec)); for (const g of real) { for (const p of g.at) { had.add(land(p)); if (p === 'GULF') had.add('gulf'); } if (g !== like && g.t) ul.append(row(g.t, g.w, names(g.at), land(g.at[0]), g.latin, g.rec)); } d.append(ul);
  const only = real.filter(g => !g.t).flatMap(g => g.at); if (only.length) d.append(note(`ويقولها أيضا أهل ${names(only).join('، ')}، ولم يضبط المصدر نطقها.`)); if (town.size) d.append(note('في فلسطين حروف يختلف نطقها من بلدة إلى أخرى، كالقاف والذال، والمكتوب هنا أصلها.'));
  // the other word a country uses in its place
  const others = (e?.other || []).filter(o => !o.c).map((o, i) => [o, (o.q ? 200 : 0) + (o.f ? 100 : 0) + i]).sort((x, y) => x[1] - y[1]).map(x => x[0]);
  if (others.length) { d.append(el('h4', '', 'كلمات أخرى يقولونها بمعناها')); const made = []; for (const o of others) { const g = await ways(o.say.map(([i, v, at]) => [o.w, i, v, at, []])), rec = (o.a || []).filter(r => mine(r, e, l)); g.forEach((x, i) => { const li = row(x.t, o.w, names(x.at), land(x.at[0]), x.latin, i ? [] : rec, o.w); if (o.q) li.lastChild.append(el('small', '', 'محتملة، لم تثبت بعد')); made.push(li); }); } const ol = el('ul', 'accents'); ol.append(...made.slice(0, 12)); d.append(ol); if (made.length > 12) { const b = X.btn(`بقية الكلمات، ${ar(made.length - 12)}`, 'rest', () => { ol.append(...made.slice(12)); b.remove(); }); d.append(b); } }
  // where no source has it yet: worked out by rule, kept apart and called so
  const guess = new Map(); for (const [n, w, lt, id] of await W.accents(base.p, lex)) { if (had.has(id)) continue; const g = guess.get(w); if (g) g.at.push(n); else guess.set(w, { at: [n], latin: lt, id }); }
  if (guess.size) { const box = el('div', 'extra'), b = X.btn(`تقدير لبلاد بلا مصدر، ${ar([...guess.values()].reduce((n, g) => n + g.at.length, 0))}`, 'jump', () => { box.hidden = !box.hidden; b.ariaExpanded = String(!box.hidden); }); b.ariaExpanded = 'false'; box.hidden = !!real.length; if (!real.length) b.hidden = true; const gl = el('ul', 'accents'); for (const [w, g] of guess) gl.append(row(w, lex, g.at, g.id, g.latin)); box.append(note('هذا تقدير من نطق الفصحى بقواعد عامة، وليس من كلام أهلها، وقد يخطئ.'), gl); d.append(b, box); }
  if (/گ/.test(d.textContent)) d.append(note('گ: كالجيم في كلام أهل القاهرة، مثل «جمل» عندهم.')); if (/[\u0621-\u064a](?=[يو](?![\u064b-\u0652ا]))/.test([...d.querySelectorAll('.accents .ut')].map(x => x.textContent).join(' '))) d.append(note('الياء والواو بلا شكل قبلهما: مد ممال، كما يقول الناس «بيت» و«يوم».'));
  if (by.size) { const p = note('المصادر: '); [...by].map(k => info.sources[k]).filter(Boolean).forEach((q, i) => p.append(i ? '، ' : '', out(q.url, q.name.split(',')[0]))); p.append('. من معاجم مفتوحة وتسجيلات لأهلها، جمعت آليا ولم يراجعها أهل كل لهجة.'); d.append(p); }
  return d;
}
export async function credits() { const i = await Said.spokenInfo(), ul = el('ul'); for (const s of Object.values(i.sources)) { const li = el('li'); li.append(out(s.url, s.name), `. ${s.credit}. ${s.licence}`); li.dir = 'ltr'; li.lang = 'en'; ul.append(li); } return ul; }
