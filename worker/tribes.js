// The speech of the old tribes and regions as plain pages to read: /لغات lists them, with the habits of speech that have a name, and /لغات/تميم is one of them, every line that the books tell of it. What is on them is made by build/tribes.mjs.
import { pathOf, tribePath, slug } from '../page/lib/names.js';
const SITE = 'https://juthoor.hamzalabs.dev', esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), bare = s => s.replace(/[\u064b-\u065f\u0670\u0640]/g, '');
const a = (p, t) => `<a href="${esc(encodeURI(p))}">${esc(t)}</a>`, lines = n => n === 1 ? 'موضع واحد' : n === 2 ? 'موضعين' : `${ar(n)} ${n % 100 > 2 && n % 100 < 11 ? 'مواضع' : n % 100 > 10 ? 'موضعا' : 'موضع'}`;      // after في
const HOW = 'الكلام كلام المعاجم بنصه، وبرنامج هو الذي جمعه من بينها، فإن وجدت سطرا في غير موضعه فأبلغ عنه من صفحة الكلمة.';
const html = (title, about, path, nav, body) => `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>{ const d = document.documentElement, g = k => { try { return localStorage.getItem(k); } catch {} }; d.dataset.theme = g('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }</script>
<link rel="canonical" href="${SITE}${esc(encodeURI(path))}"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/policy.css">
<meta property="og:site_name" content="جذور"><meta property="og:type" content="article"><meta property="og:locale" content="ar_AR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${SITE}${esc(encodeURI(path))}"><meta property="og:image" content="${SITE}/share.jpg"></head>
<body class="tribes"><header><a href="/">جذور</a><nav>${nav}</nav></header>
<main>${body}</main></body></html>
`;
// a place in a book: its name, volume and page. The second and the rest stand after it, each once
const cite = (l, book) => `<cite>${l.map(([b, v, p]) => `<span>${esc(book(b))}، ${v ? `ج ${ar(v)}، ` : ''}ص ${ar(p)}</span>`).join(' ')}</cite>`;
// the word opens by its letters: one word, without what is joined to it in the line
const word = w => { const s = bare(w).trim().replace(/^[وف]?(?:ب|ك)?ال(?=..)/, ''); return /^[\u0621-\u064a]{2,}$/.test(s) ? a(pathOf(s), w) : esc(w); };
const root = k => /^[\u0621-\u064a]{2,}$/.test(k) ? a(pathOf([...k].join(' ')), `الجذر ${[...slug(k)].join(' ')}`) : '';
export async function tribes(name, get, book) {
  const all = await get('data/said/tribes.json');
  if (!name) {
    const told = (await get('data/said/tribe-000.json'))['*'], group = (k, t) => { const l = all.names.filter(x => x[1] === k); return `<h2>${t}</h2><ul class="names">${l.map(([n, , c]) => `<li>${a(tribePath(n), n)} <small>${ar(c)}</small></li>`).join('')}</ul>`; };
    return html('لغات العرب: كلام القبائل والأقاليم في المعاجم | جذور', `ما نسبته المعاجم القديمة إلى ${all.names.slice(0, 5).map(x => x[0]).join(' و')} وغيرهم من الكلام، في ${lines(all.lines)}، لكل قبيلة وإقليم صفحة.`, tribePath(''), '', `<h1>لغات القبائل والأقاليم</h1>
<p>قالت المعاجم في كثير من الكلمات إنها لغة قوم بعينهم. هنا ما قالته مجموعا، لكل قبيلة وإقليم صفحة، والعدد عدد المواضع.</p>
${group('t', 'القبائل')}${group('p', 'الأقاليم والبلدان')}${told.length ? `<h2>عادات في النطق لها اسم</h2><ol class="lines">${told.map(h => `<li><p><b>${word(h.name)}</b> <small>${h.by.map(n => a(tribePath(n), n)).join('، ')}</small></p><p>${esc(h.l[0][1])}</p>${cite(h.l[0][2].slice(0, 3), book)}</li>`).join('')}</ol>` : ''}<p class="how">${HOW}</p>`);
  }
  const at = all.names.find(x => x[0] === name) || all.names.find(x => bare(x[0]).replace(/^(?:بنو|بني|أهل|اهل) (?:ال)?|^ال/, '') === bare(name).replace(/^(?:بنو|بني|أهل|اهل) (?:ال)?|^ال/, '')); if (!at) return null;
  const [n, , c, file] = at, x = (await get(`data/said/tribe-${String(file).padStart(3, '0')}.json`))[n], told = (await get('data/said/tribe-000.json'))['*'].filter(h => h.by.includes(n)), by = new Map(); for (const l of x.l) { const k = slug(l[0][0]); (by.get(k) ?? by.set(k, []).get(k)).push(l); } const many = by.size > 5 && c > 30;
  const item = ([k, w, to, t, r]) => `<li><p>${w ? `<b>${word(w)}</b> ` : ''}${to ? `<small>يقولون: ${word(to)}</small> ` : ''}<small>${root(k)}</small></p><p>${esc(t)}</p>${cite(r, book)}</li>`, first = [...new Set(x.l.map(l => l[1]).filter(Boolean))].slice(0, 6).join('، ');
  return html(`لغة ${n}: كلماتها في المعاجم العربية | جذور`, `ما نسبته المعاجم العربية إلى ${n} من الكلام، في ${lines(c)}${first ? `: ${first}` : ''}.`, tribePath(n), a(tribePath(''), 'كل القبائل والأقاليم'), `<h1>لغة ${esc(n)}</h1>
${x.who ? `<p class="who">${esc(x.who[1])}. <cite><span>${esc(book(x.who[0]))}</span></cite> ${a(pathOf(x.who[2]), 'صفحة الكلمة')}</p>` : ''}<p>نسبت المعاجم إليهم كلاما في ${lines(c)}، وهي هنا على ترتيب الجذور.</p>
${told.length ? `<h2>عادات في النطق تنسب إليهم</h2><ol class="lines">${told.map(h => `<li><p><b>${word(h.name)}</b></p>${h.l.filter(l => bare(l[1]).includes(bare(n).replace(/^(?:بنو|أهل) (?:ال)?|^ال/, ''))).slice(0, 2).map(l => `<p>${esc(l[1])}</p>${cite(l[2].slice(0, 3), book)}`).join('')}</li>`).join('')}</ol>` : ''}
${many ? `<nav class="letters" aria-label="الحرف الأول من الجذر">${[...by.keys()].map(k => `<a href="#${esc(encodeURI(k))}">${k}</a>`).join(' ')}</nav>` : ''}${[...by].map(([k, l]) => `${many ? `<h2 id="${k}">${k}</h2>` : ''}<ol class="lines">${l.map(item).join('')}</ol>`).join('')}<p class="how">${HOW}</p>`);
}
