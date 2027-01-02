// The handwritten copies of the books: the page of each on which the root stands. They come last in the books, under the oldest of them, as leaves that lay deepest in the ground, and a touch opens a leaf large.
// build/manuscripts.py makes the lists and worker/manuscripts.js gives the pictures. Without the lists nothing of this shows, and neither does a page whose picture is not in the store. Nothing is asked for before the books are opened, and a picture only as the reader comes near it.
// A picture is shown whole and in its own colours, by day and by night: some libraries ask for that.
import { el, ar, wsp, get } from './lib/dictionary.js'; import { fileOf } from './lib/said.js';
const DIR = 'data/ms/', srcOf = (x, p) => new URL(`manuscripts/${x.i}/${String(parseInt(p)).padStart(4, '0')}${x.h ? p.at(-1) : ''}.jpg`, import.meta.url).href;
let X, list; export const use = x => { X = x; };
const ready = () => list ??= get(DIR + 'list.json').then(l => { l.m.forEach((x, n) => { x.at = n; }); return l; }, () => null);
const gone = new Set();      // manuscripts whose pictures are not in the store. They are sent whole, so one that lacks this page is not asked again in this visit
const keys = m => m.small || m.guess || !m.key ? [] : m.said?.keys || [m.key];
// the pages of a word's roots, book by book, the latest book first as the layers stand: [[{ x: manuscript, p: page, how, k: root }, ...], ...]
async function pages(m) {
  const L = keys(m).length ? await ready() : null, by = new Map(); if (!L?.m.length) return [];
  for (const k of keys(m)) { const t = (await get(`${DIR}${String(Math.floor(await fileOf(k) / L.g)).padStart(4, '0')}.json`).catch(() => ({})))[k]; for (const s of t?.split(' ') || []) { const [, n, p, how] = /^(\d+):(\d+[abrl]?)([~<>*]?)$/.exec(s), x = L.m[n], l = by.get(x.b) ?? by.set(x.b, []).get(x.b); if (!l.some(r => r.x === x)) l.push({ x, p, how, k }); } }
  return [...by].map(([b, l]) => [X.books.findIndex(o => o.id === b), l.sort((a, b) => a.x.at - b.x.at)]).filter(g => g[0] >= 0).sort((a, b) => b[0] - a[0]).map(g => g[1]);
}
const root = k => wsp(k.replace(/ء/g, 'أ')), title = x => X.books.find(b => b.id === x.b)?.title || '', SIDE = { r: 'اليمنى', l: 'اليسرى' };
// how sure the page is: nothing is said of one that was read by eye
const doubt = ({ p, how }) => { const on = SIDE[p.at(-1)], s = on ? `المادة في الصفحة ${on}` : ''; if (!how) return s && s + '.'; if (how === '*') return 'الصفحة تقريبية، وقد تكون المادة على بعد صفحات منها.'; const t = { '<': 'وقد تكون المادة في التي قبلها', '>': 'وقد تكون المادة في التي بعدها' }[how]; return `الصفحة محسوبة${t ? '' : ' من ترتيب الكتاب'}${on ? `، وهي ${on}` : ''}${t ? '، ' + t : ''}.`; };
const there = async r => { if (gone.has(r.x)) return false; try { const a = await fetch(srcOf(r.x, r.p), { method: 'HEAD' }); if (a.status === 404) gone.add(r.x); return a.ok; } catch { return false; } };
const load = src => new Promise((yes, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => yes(i); i.onerror = () => no(Error(src)); i.src = src; });
const near = n => typeof IntersectionObserver === 'undefined' ? Promise.resolve() : new Promise(go => { const o = new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { o.disconnect(); go(); } }, { rootMargin: '600px 0px' }); o.observe(n); });

export function shelf(host) { const box = el('section', 'scripts'), o = host.querySelector('.others'); box.id = 'scripts'; box.hidden = true; o ? o.before(box) : host.append(box); return box.done = fill(host, box, X.model).catch(() => box.remove()); }
async function fill(host, box, me) {
  const all = await pages(me), off = () => me !== X.model || !box.isConnected; let any = false; for (const g of all) { for (const r of g) if (any = await there(r)) break; if (any) break; } if (!any || off()) return box.remove();
  const h = el('h2', '', 'في المخطوطات'), ul = el('ul', 'folios'), end = el('i', 'end'), several = keys(me).length > 1; h.id = 'scripts-t'; box.setAttribute('aria-labelledby', h.id); box.append(h, el('p', 'where', 'صفحة المادة بخط النساخ. المسها لتراها كبيرة.'), ul, end); box.hidden = false; box.classList.add('soon'); const sign = way(host, box);
  const leaf = async r => { if (gone.has(r.x)) return null; let i; try { i = await load(srcOf(r.x, r.p)); } catch { return null; } const { x } = r, li = el('li'), b = X.btn('', 'folio', () => X.T.step({ ...X.T.now(), spot: '', leaf: { i: x.i, p: r.p, s: r.p, how: r.how } }, 'same')), skin = el('span', 'skin'), say = el('span', 'say'); i.alt = `صفحة من مخطوطة، فيها مادة ${root(r.k)}`; if (i.naturalWidth > i.naturalHeight * 1.05) li.className = 'broad'; b.ariaHasPopup = 'dialog'; skin.append(i);
    say.append(el('b', '', title(x)), ...(several ? [el('span', '', `مادة ${root(r.k)}`)] : []), el('span', '', ar(x.w)), el('span', '', x.l)); if (doubt(r)) say.append(el('small', '', doubt(r))); b.append(skin, say); li.append(b); return li; };
  for (const left = [...all]; left.length;) {
    await near(end); if (off()) return; const now = left.splice(0, 2), made = await Promise.all(now.map(async g => { for (const [n, r] of g.entries()) { const li = await leaf(r); if (li) return [li, g.slice(n + 1)]; } return null; })); if (off()) return; box.classList.remove('soon');
    for (const m of made) if (m) { const [li, more] = m; ul.append(li); others(li, more, leaf); }
  }
  end.remove(); if (!ul.firstChild) { box.remove(); sign.remove(); }
}
// the other copies of the same book, the best of which stands already
async function others(li, more, leaf) { const l = []; for (const r of more) if (await there(r)) l.push(r); if (!l.length || !li.isConnected) return; const b = X.btn('نسخ أخرى', 'jump', async () => { b.disabled = true; const made = (await Promise.all(l.map(leaf))).filter(Boolean); li.after(...made); b.remove(); made[0]?.querySelector('button').focus({ preventScroll: true }); }); b.append(el('small', '', ' ' + ar(l.length))); li.append(b); }
// The leaves lie below all the books, so a small one hangs on the root beside the first book and leads down to them, and Back leads up again. It takes no room, so nothing moves when it comes
function way(host, box) { const A = host.querySelector('.layer:not(.none)'), b = X.btn('', 'dig', async () => { await X.T.step({ ...X.T.now(), spot: '' }, 'same'); box.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); b.append(el('i'), el('span', '', 'مخطوطات')); b.ariaLabel = 'إلى صفحات المخطوطات'; A?.append(b); return b; }

/* one page, large. Where it stands is a step of the trail, so Back closes it, and the word is as it was left */
let D, on = null; const dialog = () => { if (D) return D; D = el('dialog'); D.id = 'leaf'; D.addEventListener('cancel', e => { e.preventDefault(); X.T.go(-1); }); D.addEventListener('click', e => e.stopPropagation()); document.body.append(D); return D; };
const PATH = { back: 'M9 5l7 7-7 7', on: 'M15 5l-7 7 7 7', more: 'M12 5v14M5 12h14', less: 'M5 12h14' }, tool = (d, name, f) => { const b = X.btn('', 'tool', f); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATH[d]}"/></svg>`; b.ariaLabel = b.title = name; return b; };
// the page after this one, or before it (d: 1 or -1), in the order that the manuscript is read. null at its ends
export function turn(x, p, d) { const s = x.h ? 2 : 1; let k = parseInt(p) * s + (x.h && p.at(-1) === 'b' ? 1 : 0) + d; const has = n => x.n.some(([a, z]) => n >= a && n <= z), last = (x.n.at(-1)[1] + 1) * s; for (; k >= x.n[0][0] * s && k < last; k += d) if (has(Math.floor(k / s))) return Math.floor(k / s) + (x.h ? 'ab'[k % 2] : ''); return null; }
const out = (href, t) => { const a = el('a', '', t); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
export async function view(at) {
  if (!at) { on = null; return D?.open && D.close(); } if (on?.i === at.i && D?.open) return; on = at; const L = await ready(), x = L?.m.find(m => m.i === at.i); if (on !== at) return; if (!x) return X.T.go(-1);
  const d = dialog(), bar = el('div', 'bar'), stage = el('div', 'stage'), foot = el('div', 'foot'), tools = el('div', 'turns'), where = el('p', 'n'), told = el('p', 'told'), from = el('p', 'from'), whence = el('p', 'from'), total = x.n.at(-1)[1]; let p = at.p, img = null, k = 1, dx = 0, dy = 0, most = 4;
  // drawn at its place and size. It never leaves the window by more than what of it is larger than the window
  const put = () => { if (!img) return; const w = Math.max(0, (img.offsetWidth * k - stage.clientWidth) / 2), h = Math.max(0, (img.offsetHeight * k - stage.clientHeight) / 2); dx = Math.min(w, Math.max(-w, dx)); dy = Math.min(h, Math.max(-h, dy)); img.style.transform = k === 1 ? '' : `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${k.toFixed(3)})`; stage.classList.toggle('big', k > 1); less.disabled = k <= 1; more.disabled = k >= most; };
  const zoom = (to, cx = 0, cy = 0) => { to = Math.min(most, Math.max(1, to)); if (to < 1.02) to = 1; dx = cx - (cx - dx) * to / k; dy = cy - (cy - dy) * to / k; k = to; put(); };
  const show = async q => { p = q; on.p = q; const i = parseInt(p), half = x.h ? { a: '، اليمنى', b: '، اليسرى' }[p.at(-1)] : ''; where.textContent = `الصورة ${ar(i)}${half} من ${ar(total)}`; next.disabled = !turn(x, p, 1); prev.disabled = !turn(x, p, -1); const home = parseInt(p) === parseInt(at.s) && (!x.h || p.at(-1) === at.s.at(-1)); told.replaceChildren(home ? doubt({ p: at.s, how: at.how }) : X.btn('إلى صفحة المادة', 'jump', () => to(at.s)));
    stage.ariaBusy = 'true'; if (!img) stage.replaceChildren(el('p', 'wait', 'جار التحميل')); let n; try { n = await load(srcOf(x, q)); } catch {} if (on !== at || p !== q) return; stage.ariaBusy = 'false'; if (!n) { img = null; stage.replaceChildren(el('p', 'wait', 'ليست عندنا صورة هذه الصفحة')); return; }
    img = n; n.alt = `الصورة ${ar(i)}${half} من مخطوطة ${title(x)}`; n.draggable = false; k = 1; dx = dy = 0; stage.replaceChildren(n); most = Math.min(8, Math.max(3, n.naturalWidth / (n.offsetWidth || 1) * 1.5)); put(); const q2 = turn(x, q, 1); if (q2) load(srcOf(x, q2)).catch(() => {}); };
  const to = q => { if (!q) return; X.T.keep({ leaf: { ...at, p: q } }); show(q); }, go = d => to(turn(x, p, d));
  // an Arabic book is turned from left to right: the page that follows lies on the left
  const prev = tool('back', 'الصفحة السابقة', () => go(-1)), next = tool('on', 'الصفحة التالية', () => go(1)), more = tool('more', 'كبر الصفحة', () => zoom(k * 1.6)), less = tool('less', 'صغر الصفحة', () => zoom(k / 1.6)); where.setAttribute('aria-live', 'polite');
  const name = el('b', '', title(x)); name.id = 'leaf-t'; d.setAttribute('aria-labelledby', name.id); bar.append(name, X.btn('أغلق', '', () => X.T.go(-1))); tools.append(prev, less, where, more, next); const c = el('bdi', '', x.c); c.dir = 'ltr'; c.lang = 'en'; from.append(c); whence.append(x.u ? out(x.u, x.t) : el('span', '', x.t), ' ', out(x.p, 'صفحتها في موقع المكتبة')); foot.append(tools, told, el('p', 'whose', `${ar(x.w)}. ${x.l}.`), from, whence);
  const pts = new Map(), mid = () => { const r = stage.getBoundingClientRect(), l = [...pts.values()]; return [l.reduce((s, q) => s + q.x, 0) / l.length - r.left - r.width / 2, l.reduce((s, q) => s + q.y, 0) / l.length - r.top - r.height / 2]; }, span = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }; let held = null, tapped = 0;
  const hold = () => { const [x, y] = mid(); held = { x, y, d: pts.size > 1 ? span() : 0, k, sx: held?.sx ?? x, sy: held?.sy ?? y, two: pts.size > 1 || held?.two }; };
  stage.onpointerdown = e => { if (e.button) return; if (!pts.size) held = null; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { stage.setPointerCapture(e.pointerId); } catch {} hold(); };
  stage.onpointermove = e => { const q = pts.get(e.pointerId); if (!q) return; q.x = e.clientX; q.y = e.clientY; const [x, y] = mid(); if (pts.size > 1 && held.d) zoom(held.k * span() / held.d, x, y); if (k > 1) { dx += x - held.x; dy += y - held.y; put(); } held.x = x; held.y = y; };
  const let_ = e => { if (!pts.has(e.pointerId)) return; const [x, y] = mid(), h = held; pts.delete(e.pointerId); if (pts.size) return hold(); const mx = x - h.sx, my = y - h.sy; held = null; if (e.type !== 'pointerup' || h.two) return; if (k === 1 && Math.abs(mx) > 50 && Math.abs(mx) > Math.abs(my) * 1.5) return go(mx > 0 ? 1 : -1); if (Math.hypot(mx, my) > 9) return; if (e.timeStamp - tapped < 320) { tapped = 0; zoom(k > 1 ? 1 : Math.min(most, 2.6), x, y); } else tapped = e.timeStamp; }; stage.onpointerup = stage.onpointercancel = let_;
  stage.onwheel = e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoom(k * Math.exp(-e.deltaY * (e.deltaMode ? 24 : 1) * (e.ctrlKey ? .01 : .002)), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); };
  d.onkeydown = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const f = { ArrowLeft: () => k > 1 ? (dx += 90, put()) : go(1), ArrowRight: () => k > 1 ? (dx -= 90, put()) : go(-1), ArrowUp: () => { dy += 90; put(); }, ArrowDown: () => { dy -= 90; put(); }, PageDown: () => go(1), PageUp: () => go(-1), '+': () => zoom(k * 1.6), '=': () => zoom(k * 1.6), '-': () => zoom(k / 1.6), 0: () => zoom(1) }[e.key]; if (f) { e.preventDefault(); f(); } };
  d.put = put; d.replaceChildren(bar, stage, foot); if (!d.open) d.showModal?.(); show(p);
}
addEventListener('resize', () => { if (D?.open) D.put?.(); });

// the libraries, for the credits at the end of the page
export async function credits() { const L = await ready(); if (!L?.m.length) return null; const ul = el('ul'); for (const x of L.m) { const li = el('li'), c = el('bdi', '', x.c); c.dir = 'ltr'; c.lang = 'en'; li.append(out(x.p, `${title(x)}، ${x.l}`), '. ', c, '. ', x.u ? out(x.u, x.t) : x.t, '.'); ul.append(li); } return ul; }
