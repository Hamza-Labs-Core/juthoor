// The first page: Arabic as a forest. Every root is its own tree, and the reader walks among them from right to left, in the order of the alphabet.
import { pen } from './pen.js';
import { get, el, ar, wsp } from './lib/dictionary.js';
import { LETTERS, CLEARING, TALL, GIANT, VIEW, layout } from './lib/forest.js';
import { seeded, clamp, lerp, mix } from './lib/roots.js';
import { land, earth, sapling, seedling, turf, tuft, strip, shade, top, sheet, slip, LOOK } from './scene.js';
import { kindOf } from './grow.js';
import { address } from './trail.js';
const $ = i => document.getElementById(i), html = document.documentElement, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, night = () => html.dataset.theme === 'dark', TW = 640, NAME = { ء: 'الهمزة' };
let info, groves = [], total = 0, k = 1, FH = 0, ground = 0, W = 0, phone = false, go, keep, made = '', tiles = new Map(), links = new Map(), busy = false, near = null, soil, field, last;
const walk = () => $('walk'), pos = () => -walk().scrollLeft, dpr = () => Math.min(devicePixelRatio || 1, 1.5), wide = x => x * k;
// the few trees that every root's tree is stamped from, one set for day and one for night
const sets = {}; let kinds;
function trees() {
  const mode = night(); if (sets[mode]) return sets[mode]; const set = sets[mode] = { big: [[], [], [], [], []], small: [[], [], [], [], []], giant: [], far: new Map(), n: 0 }; kinds ??= ['olive', 'oak', 'acacia', 'fig', 'almond'];
  const seeds = kinds.map(id => { const l = []; for (let i = 0; l.length < 4; i++) if (kindOf('f' + i).id === id) l.push('f' + i); return l; }), s = Math.min(1.5, dpr() * Math.min(1, k * .9));
  (async () => { for (let v = 0; v < 2; v++) for (let q = 0; q < 5; q++) { if (night() !== mode) return delete sets[mode]; const [a, b] = await Promise.all([sapling(seeds[q][v], mode, { roots: true, s }), sapling(seeds[q][v + 2], mode, { roots: true, small: true, s: Math.max(1, s) })]); set.big[q].push(a); set.small[q].push(b); set.n++; if (set.n === 5 || set.n === 10) { for (const t of tiles.values()) t.done = 0; paintSoon(); } else if (set.n === 1) paintSoon(); } set.full = true;
    // the tallest are painted larger, one of each kind, when all the rest is there
    for (let q = 0; q < 5; q++) { if (night() !== mode) return delete sets[mode]; set.giant[q] = await sapling(seeds[q][0], mode, { roots: true, s: Math.min(2.3, dpr() * k * 1.7) }); } for (const t of tiles.values()) t.done = 0; paintSoon(); })().catch(() => {});
  const P = LOOK[mode ? 'night' : 'day']; set.seed = P.leaf.map((_, tone) => { const [cv, w, g] = seedling(P, { tone }, false); return { cv, W: w, H: w, cx: w / 2, ground: g, tall: 62, young: 1 }; }); return set;
}
const pickOf = t => t.kind ??= [Math.max(0, kinds.indexOf(kindOf(t.root).id)), Math.floor(seeded('v' + t.root)() * 2)];
function stamp(c, t, x, y, h, row) {                 // the tree of one root, its foot at x, y
  const S = trees(), [q, v] = pickOf(t), few = !t.words, set = t.size > .3 ? S.big : S.small, l = few ? S.seed : set[q].length ? set[q] : set.find(a => a.length); if (!l?.length) return; const T = !row && t.size > .75 && S.giant[q] || (few ? l[q] : l[v % l.length]), z = h / T.tall, zx = z * (few ? 1 : t.girth); c.save(); c.translate(x, y); c.transform(1, 0, few ? 0 : t.lean, 1, 0, 0);
  if (row) {                                         // those behind are paler and lose their roots
    const id = row + ' ' + (few ? 's' : set === S.big ? 'b' : 'm') + l.indexOf(T) + q; let f = S.far.get(id); if (!f) { const w = Math.round(T.W * (row > 1 ? .62 : .85)), g = Math.round(T.ground * (row > 1 ? .62 : .85)); f = document.createElement('canvas'); f.width = w; f.height = g + 3; const a = pen(f); a.drawImage(T.cv, 0, 0, w, T.H * w / T.W); a.globalCompositeOperation = 'source-atop'; a.fillStyle = LOOK[night() ? 'night' : 'day'].hill[row > 1 ? 0 : 1]; a.globalAlpha = row > 1 ? .3 : .13; a.fillRect(0, 0, w, g + 3); S.far.set(id, f); } c.drawImage(f, -T.cx * zx, -T.ground * z, T.W * zx, f.height * T.W / f.width * z); return c.restore();
  }
  c.drawImage(T.cv, -T.cx * zx, -T.ground * z, T.W * zx, T.H * z); c.restore();
}
// where a tree stands: at the cut edge, or further up the open ground
const foot = (t, wx) => t?.row ? ground - t.back * VIEW * k : top(wx, ground) + 2;
const near_ = (g, a, b) => g.x - wide(TALL[0] * GIANT) < b && g.x + wide(g.w + TALL[0] * GIANT) > a;   // a tree at the edge of its grove reaches over the edge
function items(a, b) { const out = []; for (const g of groves) if (g.items && near_(g, a, b)) for (const t of g.items) { const x = g.x + wide(t.x), h = TALL[t.row] * t.size * k; if (x + h > a && x - h < b) out.push([t, x, h]); } return out; }
function paint(i) {
  const a = i * TW, b = Math.min(total, a + TW), w = b - a, s = dpr(), [cv, c] = sheet(w, FH, s), P = LOOK[night() ? 'night' : 'day'], world = total - b, X = x => b - x, L = items(a, b).sort((p, q) => q[2] - p[2] || p[1] - q[1]), T = trees();
  // the open ground, from the hills to the edge, and the trees on it, the furthest first
  const V = VIEW * k, N = 1400; if (!field || field.of !== night() + ' ' + k) field = Object.assign(strip(N, Math.round(V), night(), s), { of: night() + ' ' + k, dark: shade(night()) });
  for (let n = Math.floor(world / N); n * N < world + w; n++) { c.save(); c.translate(n * N - world, ground - V); if (n % 2) { c.translate(N, 0); c.scale(-1, 1); } c.drawImage(field, 0, 0, N, Math.round(V) + 14); c.restore(); }
  for (const [t, x, h] of L) { const d = 1 - (t.back || 0), W_ = h * .62 * t.girth, H_ = Math.min(h * .16, V * .2) * (.4 + .6 * d); c.globalAlpha = t.row ? .9 : .75; c.drawImage(field.dark, X(x) + (night() ? -1 : 0) * W_ * .5 - W_ * .22, foot(t, world + X(x)) - H_ * (t.row ? .5 : .85), W_, H_); } c.globalAlpha = 1;
  for (const [t, x, h] of L.filter(q => q[0].row).sort((p, q) => q[0].back - p[0].back)) { const y = foot(t); stamp(c, t, X(x), y + 1, h, t.row); if (t.words) tuft(c, seeded('t' + t.root), P, X(x), y, h * .035 + 2, (1 - t.back) * k); }
  c.save(); c.beginPath(); c.moveTo(0, FH); for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, top(world + x, ground)); c.lineTo(w, FH); c.closePath(); c.clip();
  if (!soil || soil.of !== P.soil[1] + FH) { const r = seeded('forest'), [e, x] = sheet(1024, FH - ground + 10, 1); earth(x, r, 1024, FH - ground + 10, P.soil[1], 0, 1.1); soil = Object.assign(e, { of: P.soil[1] + FH }); }
  for (let n = Math.floor(world / 1024); n * 1024 < world + w; n++) { c.save(); c.translate(n * 1024 - world, ground - 8); if (n % 2) { c.translate(1024, 0); c.scale(-1, 1); } c.drawImage(soil, 0, 0, 1024, FH - ground + 10); c.restore(); }
  const g = c.createLinearGradient(0, ground, 0, FH); g.addColorStop(0, P.soil[0] + 'f2'); g.addColorStop(.22, P.soil[0] + '8a'); g.addColorStop(1, P.soil[0] + '10'); c.fillStyle = g; c.fillRect(0, ground - 8, w, FH); c.restore();
  const grass = (front, seed) => { c.save(); c.translate(-world, 0); turf(c, seeded(seed + i), 0, ground, P, front, world, world + w); c.restore(); }; grass(0, 'g'); for (const [t, x, h] of L) if (!t.row) stamp(c, t, X(x), foot(null, world + X(x)), h, 0); grass(1, 'h');
  for (const v of groves) { const x = v.x + wide(CLEARING / 2 - 20); if (x > a - 90 && x < b + 90) sign(c, v, X(x), foot(null, world + X(x)), P); } cv.style.cssText = `position:absolute;top:0;right:${a}px;width:${w}px;height:${FH}px`; return Object.assign(cv, { done: T.giant.length === 5 ? 4 : T.full ? 3 : T.n >= 5 ? 2 : 1, full: groves.every(v => v.items || !near_(v, a, b)) });
}
// the letter of a grove, on a board at its edge
function sign(c, v, x, y, P) { const h = 150 * k, w = 116 * k, dark = night(); c.fillStyle = dark ? '#1b2440' : '#4a2f18'; for (const d of [-.3, .3]) c.fillRect(x + d * w - 4 * k, y - h, 8 * k, h + 6); slip(c, { x, y: y - h + 34 * k, w, h: 84 * k }, dark); c.fillStyle = dark ? '#ffd9a0' : '#3a1c06'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `400 ${62 * k}px Rakkas`; c.fillText(v.l, x, y - h + 56 * k); }

let raf = 0; const paintSoon = () => { raf ||= requestAnimationFrame(step); };
// the place of the reader: the letter, and how far into its trees the middle of the window is, so that it holds in a window of another size. It is kept in the reader's own browser, so home comes back to it after a refresh too, and when a word was opened from its address
// the tree of a grove that was passed last on the way to x
const passed = (g, x) => { let best = null; for (const t of g.items || []) if (g.x + wide(t.x) <= x && (!best || t.x > best.x)) best = t; return best; };
const PLACE = 'forest', spot = () => { const x = pos() + W / 2, g = groves.findLast(g => g.x <= x) || groves[0]; const r = passed(g, x)?.root; return [g.l, Math.round((x - g.x) / k), ...(phone || r ? [+phone, r] : [])].join(' ').trim(); };
const placeOf = s => { const [l, u, on, r] = String(s ?? '').split(' '), g = groves.find(g => g.l === l), same = +(on || 0) === +phone, t = !same && g?.items?.find(t => t.root === r), x = t ? t.x + 3 : same ? +u : +u * g?.w / (g?.other || 1); return g && u && +u >= 0 ? clamp(g.x + wide(Math.min(x, g.w)) - W / 2, 0, Math.max(0, total - W)) : null; };
// a phone's forest and a wide one are not as long as each other, so there the place is the root that stood in the middle
const placed = async s => { const at = placeOf(s); if (at == null || +(s.split(' ')[2] || 0) === +phone) return at; const g = groves.find(g => g.l === s[0]); load(g.x); await g.wait; return placeOf(s); };
const note = () => { last = spot(); try { localStorage.setItem(PLACE, last); } catch {} return last; }, save = () => keep({ x: note() }), saved = () => { try { return localStorage.getItem(PLACE); } catch {} };
function step() {
  raf = 0; const box = $('ground'); if (!box || $('forest').hidden) return; const p = pos(), i0 = Math.max(0, Math.floor((p - TW * .6) / TW)), i1 = Math.min(Math.ceil(total / TW) - 1, Math.floor((p + W + TW * .6) / TW)); load(p);
  for (const [i, t] of tiles) if (i < i0 - 1 || i > i1 + 1) { t.remove(); t.width = 1; tiles.delete(i); }
  const mid = (p + W / 2) / TW, S = trees(), goal = S.giant.length === 5 ? 4 : S.full ? 3 : S.n >= 5 ? 2 : 1; let todo = []; if (S.n) for (let i = i0; i <= i1; i++) { const t = tiles.get(i); if (!t || t.done < goal || !t.full) todo.push(i); } todo.sort((a, b) => Math.abs(a + .5 - mid) - Math.abs(b + .5 - mid));
  const ready = todo.filter(i => groves.every(v => v.items || !near_(v, i * TW, (i + 1) * TW))); if (ready.length) { const i = ready[0], old = tiles.get(i), w0 = performance.now(), t = paint(i); (open.cost ??= []).push(performance.now() - w0); box.prepend(t); tiles.set(i, t); old?.remove(); if (ready.length > 1) paintSoon(); } label(p); where(p);
}
function load(p) { for (const g of groves) if (!g.items && !g.wait && g.x < p + W * 2.5 && g.x + wide(g.w) > p - W * 1.5) g.wait = get(`data/forest/f-${String(g.i).padStart(2, '0')}.txt`).then(t => { g.items = layout(t.split('\n').map(l => { const [r, w, b] = l.split(' '); return [r, +w, +b]; }), phone).items; paintSoon(); }).catch(() => { g.wait = null; }); }
// the names of the roots, as links a reader can tap, tab to and hear
function label(p) {
  const want = new Set(); for (const [t, x, h] of items(p - 60, p + W + 60)) { if (x < p - 80 || x > p + W + 80) continue; want.add(t.root); if (links.has(t.root)) continue; const a = el('a', 'root r' + t.row, wsp(t.root)); a.href = address(wsp(t.root)); a.dataset.root = t.root; a.title = t.words ? count(t.words) : 'جذر في المعاجم'; const y = foot(t, total - x), z = t.row ? 0 : Math.max(18, h * .13); a.style.cssText = `right:${x}px;top:${(y + (t.row ? 1 : z)).toFixed(0)}px;font-size:${(t.row ? [0, 19, 16][t.row] * lerp(.85, 1.12, clamp(k - .4)) : clamp(h * .13, 22, 48)).toFixed(1)}px`; $('ground').append(a); links.set(t.root, a); }
  for (const [r, a] of links) if (!want.has(r)) { a.remove(); links.delete(r); }
}
const noun = (n, one, few, many) => n % 100 > 10 ? many : n % 100 > 2 ? few : one;
const count = n => n === 1 ? 'كلمة واحدة' : n === 2 ? 'كلمتان' : n < 11 ? `${ar(n)} كلمات` : `${ar(n)} كلمة`;
let letter = ''; function where(p) {
  const x = p + W / 2, g = groves.findLast(g => g.x <= x) || groves[0]; if (!g) return; if (letter !== g.l) { letter = g.l; for (const b of $('letters').children) { const on = b.dataset.l === g.l; b.ariaCurrent = on ? 'true' : null; if (on) { const n = $('letters'); n.scrollTo?.({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); } } $('second').replaceChildren(); $('second').of = ''; }
  if (g.items && $('second').of !== g.l) { const s = $('second'), had = new Set(); s.of = g.l; s.replaceChildren(); for (const t of [...g.items].sort((a, b) => a.n0 - b.n0)) { const c = t.root[1]; if (!c || had.has(c)) continue; had.add(c); const b = el('button', '', `${g.l}${c}`.replace(/^ء/, 'أ')); b.type = 'button'; b.dataset.c = c; b.onclick = () => glide(g.x + wide(g.items.find(q => q.root[1] === c).x) - W / 2 + 2); s.append(b); } }
  if (g.items) { const c = passed(g, x)?.root[1] || ''; for (const b of $('second').children) { const on = b.dataset.c === c; if ((b.ariaCurrent === 'true') !== on) { b.ariaCurrent = on ? 'true' : null; if (on) { const n = $('second'); n.scrollTo?.({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2 }); } } } }
}
const glide = (x, now) => { const w = walk(), to = clamp(x, 0, Math.max(0, total - W)), far = Math.abs(to - pos()) > W * 3; w.scrollTo({ left: -to, behavior: still() || now || far ? 'auto' : 'smooth' }); paintSoon(); };

// up to the tree, and in
function enter(root, a) {
  if (busy) return; save(); const at = pos(), open = () => { busy = false; go(root); }; if (still()) return open(); busy = true; const f = $('grove'), t = items(at - 400, at + W + 400).find(([t]) => t.root === root), x = t ? W - (t[1] - at) : W / 2, y = t ? foot(t[0], total - t[1]) : ground; f.style.transformOrigin = `${x}px ${y}px`; f.classList.add('near'); setTimeout(open, 620);
}
// a small tree under a great one is the one that is meant
const hit = (x, y) => { const p = pos() + W - x; let best = null; for (const [t, X, h] of items(p - 200, p + 200)) { const f = foot(t, total - X), dx = Math.abs(X - p), up = f - y; if (up > -h * .45 * (t.row ? 0 : 1) - 26 && up < h * 1.02 && dx < h * (up > h * .3 ? .5 : .2) + 14 && (!best || h < best[1] * .7 || (h < best[1] * 1.4 && dx < best[2]))) best = [t, h, dx]; } return best?.[0]; };

export async function open({ x, visit, keep: hold }) {
  go = visit; keep = hold; const f = $('forest'); f.hidden = false; const g = $('grove'); g.classList.remove('near'); g.style.transformOrigin = ''; if (!info) build(); info ??= await get('data/forest/forest.json'); size(); let at = await placed(x) ?? await placed(last ?? saved()); if (at == null) {
    // it opens on the root that gave the site its name
    const v = groves.find(v => v.l === 'ج'); load(v.x); await v.wait; const t = v.items?.find(t => t.root === 'جذر'); at = t ? v.x + wide(t.x) - W / 2 : v.x; } walk().scrollLeft = -at;
  paintSoon(); await new Promise(r => setTimeout(r)); return true;
}
// the roots with the most words. The count of a root with a weak letter runs a little high, so the page says "among the richest" and gives no number
export const rich = () => info?.rich || [];
export const close = () => { const f = $('forest'); if (!f.hidden && info) note(); f.hidden = true; busy = false; };
export const redraw = () => { made = ''; soil = field = null; for (const t of tiles.values()) t.remove(); tiles.clear(); size(true); paintSoon(); };
function size(again) {
  W = html.clientWidth; const bars = $('ways').offsetHeight || 104, h = clamp(innerHeight - bars, 420, 1500), small = W < 700, z = small ? clamp(Math.min(h / 730, W / 400), .6, 1.6) : clamp(Math.min(h / 840, W / 460), .6, W < 1200 ? 1.6 : 1.02), id = [W, h, z, night()].join(); if (id === made) return; made = id; const turned = total && small !== phone ? spot() : '', mid = total ? (pos() + W / 2) / k : 0; FH = Math.round(h); k = z; phone = small; ground = Math.round(FH * (small ? .82 : .8)); groves = info.groves.map(([l, n, w, w2 = w], i) => { const old = turned ? null : groves[i]; return { l, n, w: small ? w2 : w, other: small ? w : w2, i, x: 0, items: old?.items, wait: old?.wait }; }); let x = 0; for (const g of groves) { g.x = x; x += wide(g.w); } total = Math.round(x + 60 * k); $('grove').style.height = FH + 'px'; $('ground').style.width = total + 'px'; for (const t of tiles.values()) t.remove(); tiles.clear(); for (const a of links.values()) a.remove(); links.clear(); letter = '';
  const sky = $('fsky'), was = [...sky.children], n = night(); land(sky, { W, H: Math.round(ground - VIEW * k + 46), ground: ground - VIEW * k, skyOnly: true, night: n, seed: '', cx: W / 2, bare: true, sun: { x: W * (W < 700 ? .14 : .1), y: W < 700 ? 118 : 150 * Math.min(1.2, k), r: (n ? 34 : 25) * clamp(k, .7, 1.2) } }); for (const c of was) c.remove(); if (again) { walk().scrollLeft = -(turned ? placeOf(turned) ?? 0 : mid * k - W / 2); if (turned) placed(turned).then(at => { if (at != null && made === id) { walk().scrollLeft = -at; paintSoon(); } }); } $('count').textContent = `${ar(info.roots)} ${noun(info.roots, 'جذر', 'جذور', 'جذرا')} من ${ar(info.books)} ${noun(info.books, 'معجم', 'معاجم', 'معجما')}`;
}
function build() {
  const w = walk(), L = $('letters'); for (const l of LETTERS) { const b = el('button', '', l === 'ء' ? 'أ' : l); b.type = 'button'; b.dataset.l = l; b.ariaLabel = 'حرف ' + (NAME[l] || l); b.onclick = () => glide(groves.find(g => g.l === l).x - 24); L.append(b); }
  let t; w.addEventListener('scroll', () => { paintSoon(); clearTimeout(t); t = setTimeout(() => { if (!$('forest').hidden && !busy) save(); }, 160); }, { passive: true });
  // drag with a mouse, tap a tree
  let x0 = null, s0 = 0, moved = false, v = 0, lx = 0, lt = 0; w.addEventListener('pointerdown', e => { v = 0; if (e.pointerType !== 'mouse' || e.button) return; x0 = lx = e.clientX; lt = e.timeStamp; s0 = w.scrollLeft; moved = false; }); addEventListener('pointermove', e => { if (x0 != null) { if (Math.abs(e.clientX - x0) > 5) { moved = true; w.classList.add('drag'); } if (moved) { w.scrollLeft = s0 - (e.clientX - x0); v = lerp(v, (e.clientX - lx) / Math.max(1, e.timeStamp - lt), .4); lx = e.clientX; lt = e.timeStamp; } return; } if (e.pointerType === 'mouse' && e.target.closest?.('#walk')) { const r = w.getBoundingClientRect(), t = hit(e.clientX - r.left, e.clientY - r.top), a = t && links.get(t.root); if (near !== a) { near?.classList.remove('on'); near = a; near?.classList.add('on'); } w.style.cursor = t ? 'pointer' : ''; } });
  addEventListener('pointerup', () => { if (x0 == null) return; x0 = null; w.classList.remove('drag'); const roll = () => { if (Math.abs(v) < .02 || x0 != null) return; w.scrollLeft -= v * 16; v *= .94; requestAnimationFrame(roll); }; if (moved && !still()) roll(); });
  w.addEventListener('click', e => { if (moved) { moved = false; e.preventDefault(); return; } const a = e.target.closest?.('a.root'); if (a && (e.ctrlKey || e.metaKey)) return; e.preventDefault(); const r = w.getBoundingClientRect(), root = a?.dataset.root || hit(e.clientX - r.left, e.clientY - r.top)?.root; if (root) enter(root); });
  w.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1, PageDown: 3, PageUp: -3 }[e.key]; if (!d) return; e.preventDefault(); glide(pos() + d * W * .28); });
  // walk while the button is held
  for (const [id, d] of [['on', 1], ['back', -1]]) { const b = $('go-' + id); let run = 0; const move = t => { let last = t, sp = 0; const f = n => { if (!run) return; sp = Math.min(1, sp + (n - last) / 500); w.scrollLeft -= d * (n - last) * (.35 + .75 * sp) * Math.max(1, W / 1100); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); }; b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); run = performance.now(); const me = run; setTimeout(() => { if (run === me) move(performance.now()); }, 220); }; b.onpointerup = b.onpointercancel = () => { const short = run && performance.now() - run < 220; run = 0; if (short) glide(pos() + d * W * .7); }; b.onclick = e => { if (!e.detail) glide(pos() + d * W * .7); }; }
}
