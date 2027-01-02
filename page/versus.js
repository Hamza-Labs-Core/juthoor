// Two words side by side. Each is the golden fruit of its own tree; two words of one root hang on one tree, so the picture itself says whether they share a root. What the books say of the two together stands between them, and under the ground each word has its own side.
// main.js loads this only when two words are asked for, and hands over what it has for drawing (kit). Which passages speak of both, and how the letters differ, is worked out in lib/pair.js
import { el, ar, cite, bare, wsp, search, lettersOf } from './lib/dictionary.js';
import { partsOf } from './lib/parts.js'; import { seenFrom } from './lib/placed.js'; import { plainEnd, verbEnd } from './lib/letters.js'; import { matches, which } from './lib/which.js';
import * as Said from './lib/said.js'; import * as T from './trail.js'; import * as P from './lib/pair.js'; import { player, atRest } from './voice.js';
import { land, grow, lay, plain, grown, growing, forget, clear, hurry } from './scene.js';
import { ink } from './ink.js'; import { reach } from './title.js'; import { clamp } from './lib/roots.js'; import { SURA } from './tabs.js';
const html = document.documentElement, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, lone = c => 'اأإآٱدذرزوؤةىء'.includes(c), isVerb = a => a?.pos === 'verb' || a?.kind === 'v';
let K, box, field, two = [], L, facts, planted = 0, rooted = '', sheet, pane = '';
const said = m => { const a = m.a; return !a ? m.one : a.asRoot ? wsp(a.root) : isVerb(a) ? verbEnd(a.diac) : plainEnd(a.diac); }, lexOf = m => (m.a?.asRoot ? m.a.root : m.a?.listed || m.a?.lex || m.one).replace(/ٱ/g, 'ا'), known = m => !!m.a && !m.guess, stands = m => known(m) && m.key && !m.small && m.root.length > 0;
const style = () => (sheet ??= new Promise(ok => { const l = el('link'); l.rel = 'stylesheet'; l.href = new URL('./versus.css', import.meta.url); l.onload = l.onerror = ok; document.head.append(l); setTimeout(ok, 2500); }));

/* ---- the two words, and what the books have on them ---- */
// Where the two have a root in common, both are seen from it: one tree is enough
function meet(A, B) {
  const key = stands(A) && stands(B) && A.trees.map(t => t.key).find(k => B.trees.some(t => t.key === k)); if (!key) return false;
  for (const m of [A, B]) if (m.key !== key) { const t = m.trees.find(t => t.key === key); Object.assign(m, { a: seenFrom(m.a, key), key, root: t.root, family: t.family }); m.letters = lettersOf(m.a); } return true;
}
const rowsOf = async m => { const d = m.key || m.small ? await Said.meanings(m.said).catch(() => null) : null; return (d?.m || []).map((r, i) => r && { m, i, h: r[0], t: r[1], books: [...r[2]].map(b => parseInt(b, 16)), under: r[5] >= 0 ? r[5] : -1, ex: r[4] }).filter(Boolean); };
// other forms that the books use when they speak of the word: its plural
const also = async m => (stands(m) ? ((await Said.more(m.said).catch(() => null))?.plural || []).filter(x => x.w && matches(lexOf(m), x.w)).flatMap(x => x.l || []).filter(w => /^[\u0621-\u0652\u0670]{3,}$/.test(w)) : []);
const clean = r => { const marks = []; let t = ''; for (const s of r.t.split(/([⟦⟧])/)) if (s === '⟦') marks.push([t.length, 0]); else if (s === '⟧') { if (marks.length) marks.at(-1)[1] = t.length; } else t += s; return { ...r, t, cited: marks.filter(m => m[1]) }; };
// Words typed without harakat open on the readings that the books set side by side
async function readings(A, B) { const [a, b, told] = await spoken(A, B); return alike(a, b, told); }
// A noun is set beside a noun: خَلْف with the noun خَلَف, not with the verb خَلَفَ, which is written the same. Of several nouns: where the books said which harakat are meant, the one that has them, and else the first, which is no pronoun: هَمَّ gives هَمّ, and not هُم
async function alike(A, B, told) {
  if (!known(A) || !known(B) || isVerb(A.a) === isVerb(B.a)) return [A, B]; const turn = async (m, to) => { const like = x => x && !x.asRoot && isVerb(x) === to && whole(m, x), same = m.list.findIndex(x => like(x) && plainEnd(x.diac) === plainEnd(m.a.diac)), i = !bareQ(m) || (told && same >= 0) ? same : [m.list.findIndex(x => like(x) && (to || /^(?:noun|adj)/.test(x.pos || ''))), same, m.list.findIndex(like)].find(n => n >= 0) ?? -1; return i >= 0 ? search(m.q, i) : null; };
  const k = isVerb(A.a) ? 0 : 1, two = [A, B], noun = await turn(two[k], false), verb = noun ? null : await turn(two[1 - k], true); if (noun) two[k] = noun; else if (verb) two[1 - k] = verb; return two;
}
// The word as it was typed, and not a shorter one with something before or after it: ورد is وَرْد first, and then وَ and رَدّ
const bareQ = m => !/[\u064b-\u0652\u0670]/.test(m.q), flat = t => bare(t).replace(/[أإآٱ]/g, 'ا'), whole = (m, x) => flat(x.listed || x.lex || x.diac) === flat(m.q);
async function spoken(A, B) {
  const free = m => bareQ(m) && known(m) && !m.a.asRoot && m.list.length > 1, a = free(A), b = free(B); if (!a && !b || !A.a || !B.a) return [A, B]; const l = m => (free(m) ? m.list.slice(0, 7) : [m.a]), word = m => x => (x.asRoot || x.x === 'guess' || !whole(m, x) ? '' : x.listed || x.lex || x.diac);
  const rows = (await Promise.all([rowsOf(A), A.key === B.key ? [] : rowsOf(B)])).flat(), [i, j, told] = P.meant(l(A).map(word(A)), l(B).map(word(B)), rows); return Promise.all([a && i !== A.at ? search(A.q, i) : A, b && j !== B.at ? search(B.q, j) : B, told]);
}
async function read(A, B) {
  const [ra, rb, pa, pb] = await Promise.all([rowsOf(A), A.key === B.key && !A.small ? null : rowsOf(B), also(A), also(B)]), one = !rb, all = one ? ra : [...ra, ...rb];
  const w = [{ w: lexOf(A), also: pa }, { w: lexOf(B), also: pb }], both = known(A) && known(B) ? P.together(w[0], w[1], all.map(clean)) : [];
  const mine = [ra, rb || ra].map((l, k) => { const m = two[k]; if (!known(m)) return []; const top = l.filter(r => r.under < 0); return (m.a.asRoot ? top : P.own(lexOf(m), isVerb(m.a), m.family, top)).map(clean); });
  return { both, mine, one };
}
// the verses, lines and hadiths that have both words in them
async function gatherings(A, B) {
  const of = async m => { const at = new Map(); if (!stands(m)) return at; for (const [lemma, l] of await Said.quran(m.said).catch(() => null) || []) if (matches(lexOf(m), Said.today(lemma))) for (const [s, v, w] of l) at.set(s + ':' + v, w); return at; };
  const [a, b] = await Promise.all([of(A), of(B)]), out = []; for (const [k, w] of a) if (b.has(k) && !(A.key === B.key && String(w) === String(b.get(k)))) { const [s, v] = k.split(':').map(Number); out.push({ k: 'q', s, a: v, w, w2: b.get(k) }); }
  for (const x of out.slice(0, 24)) x.t = await Said.verse(x.s, x.a); const verses = out.filter(x => x.t).sort((x, y) => x.t.length - y.t.length);
  const lines = []; for (const m of A.key === B.key ? [A] : [A, B]) for (const x of stands(m) ? await Said.examples(m.said).catch(() => null) || [] : []) if (x.k !== 'q') lines.push({ x, m, t: [].concat(x.t).join(' … '), books: x.r.map(p => p[0]) });
  const near = P.together({ w: lexOf(A) }, { w: lexOf(B) }, lines).map(x => ({ ...x, k: x.x.k })); return [...verses, ...near];
}

/* ---- the big words ---- */
// A word drawn whole, in the colours of its parts; where the two are close in their letters, what is the same is dark and only what differs has a colour
function big(m, k, size, line) {
  const h = el('h2', 'v-big'), w = said(m), a = m.a; h.lang = 'ar'; h.style.fontSize = size + 'px'; if (!a || a.asRoot) { h.textContent = w; return h; }
  const letters = [...w.matchAll(/([^\u064b-\u0652\u0670])([\u064b-\u0652\u0670]*)/g)].map(x => x[0]), tint = n => { const i = el('i'); i.style.color = `var(${n})`; html.append(i); const c = getComputedStyle(i).color; i.remove(); return c; }, runs = [], kinds = letters.map((_, i) => { if (L.close) { const at = L.at.find(p => (k ? p.j : p.i) === i); return at?.is ? 'off' : 'like'; } return ''; });
  if (!L.close) { const ps = partsOf(a), ls = ps.letters || []; letters.forEach((_, i) => { kinds[i] = ls.length === letters.length ? ps[ls[i].p]?.kind || 'root' : 'root'; }); }
  let to = 0; letters.forEach((t, i) => { to += t.length; const n = letters[i + 1], joined = !!n && !lone(t[0]) && n[0] !== 'ء', last = runs.at(-1); if (last?.kind === kinds[i]) Object.assign(last, { to, joined }); else runs.push({ kind: kinds[i], to, joined }); });
  const COLOR = { root: '--root', pattern: '--pat', added: '--add', off: '--add', like: '--air', plain: '--air' }; let r = null; try { r = ink(letters.join(''), runs.map(x => ({ ...x, color: tint(known(m) ? COLOR[x.kind] || '--root' : '--air') })), size, Math.min(devicePixelRatio || 1, 3)); } catch (e) { console.warn('ink', e); }
  if (!r) { h.textContent = w; return h; } r.canvas.style.cssText = `width:${r.w}px;height:${r.h}px;left:calc(50% - ${(r.w / 2).toFixed(1)}px);top:${(line.up * size - r.up).toFixed(1)}px`; h.style.height = Math.ceil((line.up + line.down) * size) + 'px'; r.canvas.ariaHidden = 'true'; h.append(r.canvas, el('span', 'v-read', w)); return h;
}
const kindOf = (m, room = 1e9) => { const a = m.a; if (!a) return ''; if (a.asRoot) return 'جذر'; const t = a.type?.[0] || a.segs?.find(s => s.k === 'stem')?.ar?.split('،')[0] || (isVerb(a) ? 'فعل' : ''); const all = [t, a.wazn && `على وزن ${a.wazn}`].filter(Boolean).join(' '); return t && K.width('400 ' + (SMALL() ? 15 : 17) + 'px "Readex Pro"', all) > room ? t : all; };
function block(m, k, size, line, room) {
  const d = el('div', 'v-word v-' + 'ab'[k]), h = big(m, k, size, line), p = el('p', 'v-kind'), t = kindOf(m, room - 48); d.append(h);
  if (known(m) && !m.a.asRoot && m.a.marks !== false) p.append(player(atRest(m.a.diac), said(m))); p.append(t || (m.guess || !m.a ? 'لم أجدها في المعاجم' : '')); d.append(p);
  const way = L.close ? P.apart(said(two[0]), said(two[1]), L)[k] : []; if (way.length && way.length < 3) d.append(el('p', 'v-way', way.join(' و'))); return d;
}

/* ---- the picture ---- */
const SMALL = () => html.clientWidth < 1100 || innerHeight < 520;
function plan(one, at) {
  const W = html.clientWidth, small = SMALL(), RH = clamp(innerHeight, 640, 1180), trail = !document.getElementById('trail').hidden;
  if (small) { const top = trail ? 104 : 70, side = W / 2, half = one ? Math.min(W / 2 - 8, 250) : Math.min(W / 4 - 4, 180), crown = at, ground = crown + (one ? 372 : 360), H = ground + 206; return { W, H, small, one, top, ground, half, crown, cx: one ? [W / 2, W / 2] : [W * .75, W * .25], col: [[side, side], [0, side]] }; }
  const ground = Math.round(RH * .705), H = RH - 60, half = one ? clamp(W * .19, 216, 380) : clamp(W * .152, 168, 330), gap = 26, crown = trail ? 200 : 150, top = trail ? 118 : 84;
  // one tree, and the books tell the two words apart: the tree stands at the side, and what they say has the rest of the meadow. Without that, each word has its own meaning on its own side of the tree
  if (one && facts.both.some(r => r.tells > 1)) { const from = 40, to = W - gap - half * 2 - 30, mid = to - from, w = Math.min(330, mid / 2 - 10), c = from + mid / 2; return { W, H, small, one, top, ground, half, crown, cx: [W - gap - half, W - gap - half], col: [[c + 10, w], [c - 10 - w, w]], mid: [from, mid] }; }
  if (one) { const cx = W / 2, w = W / 2 - half - gap - 34; return { W, H, small, one, top: trail ? 118 : 84, ground, half, crown, cx: [cx, cx], col: [[cx + half + 34, w], [gap, w]] }; }
  const from = gap + half * 2 + 26, to = W - from, mid = to - from; return { W, H, small, one, top: trail ? 118 : 84, ground, half, crown, cx: [W - gap - half, gap + half], col: [[from + mid / 2 + 8, mid / 2 - 8], [from, mid / 2 - 8]], mid: [from, mid] };
}
function draw(animate) {
  const one = facts.shared, scene = box.querySelector('.v-scene'), sky = scene.querySelector('.v-sky'), tree = scene.querySelector('.v-tree'), leaves = scene.querySelector('.v-leaves'), F = 'px "Noto Naskh Arabic"', night = html.dataset.theme === 'dark', on = ++planted, small = SMALL(); let G = plan(one, 300);
  html.classList.toggle('pair-wide', !small); leaves.replaceChildren(); for (const n of scene.querySelectorAll('.v-word,.v-and,.v-stand')) n.remove();
  // the two words in letters of one size, as large as both have room for, and on one line
  const wide = m => K.width('100px Rakkas', said(m)), size = Math.round(Math.min(small ? 78 : 132, ...two.map((m, k) => (G.col[k][1] - (small ? 26 : 30)) / Math.max(40, wide(m)) * 100))), line = reach(two.map(said)); two.forEach((m, k) => { const d = block(m, k, size, line, G.col[k][1]), [x, w] = G.col[k]; d.style.cssText = `left:${x}px;width:${w}px;top:${G.top}px`; scene.append(d); });
  if (G.mid || small) { const d = el('span', 'v-and', 'و'); d.style.cssText = `left:${G.col[0][0] - 20 - (small ? 0 : one ? 10 : 8)}px;top:${G.top + line.up * size - (small ? 26 : 34)}px`; scene.append(d); }
  const under = () => Math.max(...[...scene.querySelectorAll('.v-word')].map(n => n.offsetTop + n.offsetHeight)); G.words = under();
  // on a phone the sheet hangs under the words, and the trees stand below it
  if (small) { const n = hung(G, scene); G = { ...plan(one, (n ? n.offsetTop + n.offsetHeight : G.words) + 62), words: G.words }; } const { W, H, ground, half, crown } = G; scene.style.height = H + 'px';
  const specs = [], shades = [], lying = [], berry = (w, x, y, bw, bh, kind, fz, at) => { const e = K.berry(w, x, y, bw, bh, kind, fz, 'a', at); leaves.append(e); return e; };
  const gold = (m, x, y) => { const fz = small ? 23 : 30, w = Math.round(Math.max(small ? 84 : 116, K.width('600 ' + fz + F, lexOf(m)) + (small ? 30 : 44))), h = small ? 52 : 68, e = berry(lexOf(m), x, y, w, h, 'self', fz, m.at || 0); e.title = 'افتح صفحتها'; return { x, y: y - h / 2, w, h, tint: K.TINT.self[+night], el: e, self: 1 }; };
  const sign = (m, x, y) => { if (!m.a?.wazn) return null; const w = small ? 92 : 130, h = small ? 28 : 34, e = el('span', 'wazn', small ? m.a.wazn : `وزن ${m.a.wazn}`); e.style.cssText = `left:${x - w / 2}px;width:${w}px;top:${y}px;height:${h}px;line-height:${h - 4}px`; leaves.append(e); return { x, y: y + h / 2, w, h, el: e }; };
  (one ? [0] : [0, 1]).forEach(k => {
    const m = two[k], cx = G.cx[k], pair = one ? two : [m]; if (!stands(m)) { const e = gold(m, one ? cx : cx, ground - (small ? 40 : 56)); lying.push({ e, k }); return; }
    const room = small ? 46 : 140, wd = Math.ceil((half + room) * 2), x0 = cx - wd / 2, goals = [], fruits = [], tags = [], letters = [], off = one ? half * (small ? .5 : .46) : 0, fz = small ? 15 : 19, low = ground - (small ? 104 : 148), top = crown + (small ? 76 : 104) + fz;
    pair.forEach((q, i) => { const x = one ? cx + (i ? -1 : 1) * off : cx, f = gold(q, x, crown), t = sign(q, x, crown + (small ? 32 : 44)); fruits.push({ ...f, x: x - x0 }); goals.push({ x: x - x0, y: f.y - 5 }); if (t) tags.push({ ...t, x: x - x0 }); });
    const skip = new Set(pair.map(q => K.sounds(lexOf(q)))), kin = K.kinOf(Math.round(half * 2 * (low - top + 60) / (small ? 4600 : 5600)) + (one ? 4 : 2), m.family, m.a).filter(q => q[1]).map(q => q[0]).filter(q => !skip.has(K.sounds(q.word)));
    for (const q of K.bunch(kin, m.key, { half: half - (small ? 2 : 10), top, low, fz, small })) { const x = cx + q.x, kind = q.k.kind === 'v' ? 'verb' : 'noun', e = berry(q.k.word, x, q.y, q.w, q.h, kind, q.fz, q.k.nth); e.title = K.caption(q.k); goals.push({ x: x - x0, y: q.y - q.h / 2 - 4 }); fruits.push({ x: x - x0, y: q.y - q.h / 2, w: q.w, h: q.h, tint: K.TINT[kind][+night], el: e }); }
    const z = m.root.length, g = Math.min(small ? (z > 3 ? 40 : 50) : z > 3 ? 62 : 80, (half * 2 - 10) / z), bulb = { w: g * z + (small ? 36 : 64), h: small ? 84 : 110, y: small ? 92 : 108 }; m.root.forEach((c, j) => letters.push({ t: c, x: cx - x0 + ((z - 1) / 2 - j) * g, y: ground + bulb.y + (small ? 12 : 20), size: Math.min(small ? 54 : 78, g * 1.08) }));
    const rl = K.link(m.root.join(' '), 'rl'); rl.ariaLabel = `الجذر ${m.root.join(' ')}`; rl.style.cssText = `left:${cx - z * g / 2 - 6}px;top:${ground + bulb.y - (small ? 36 : 50)}px;width:${z * g + 12}px;height:${small ? 74 : 100}px`; leaves.append(rl);
    shades.push({ x: cx + half * .45, y: ground - (small ? 6 : 14), w: half * 1.2, h: small ? 24 : 42 });
    specs.push({ key: ['pair', m.key, one, night, W, H, ground, half].join(), seed: m.key, x0, spec: { W: wd, H, u: 1, full: wd, ground, cx: cx - x0, crown: crown + 10, half: half + (small ? 4 : 8), small, part: small ? .78 : .74, goals, fruits, blades: [], twigs: [], tags, bulb, letters, exit: cx - x0 + (small ? -14 : (k ? 1 : -1) * 40) } });
  });
  const V = Math.min(small ? 200 : 268, (ground - crown) * .5), paintSky = () => { const was = [...sky.children]; land(sky, { W, H, ground, night, seed: '', cx: 0, bare: true, view: { hz: ground - V, shades, threads: [] }, sun: small ? { x: W * .5, y: G.top + 20, r: night ? 20 : 15, hide: true } : { x: G.mid && one ? W * .1 : one ? W * .33 : W * .5, y: 74, r: night ? 30 : 24, hide: one } }); for (const n of was) n.remove(); };
  const key = specs.map(q => q.key).join('|') + lexOf(two[0]) + lexOf(two[1]), fresh = animate && !still() && rooted !== key; if (fresh) for (const q of specs) if (!growing(q.key)) forget(q.key); rooted = key; leaves.className = 'v-leaves' + (fresh ? ' grow' : '');
  const start = () => {
    if (on !== planted) return; const old = [...tree.querySelectorAll('.lane')], lanes = specs.map(q => { const b = old.find(n => n.dataset.k === q.key) || el('div', 'lane'); b.dataset.k = q.key; b.style.cssText = `left:${q.x0}px;width:${q.spec.W}px;height:${q.spec.H}px`; return b; }), knots = lying.map(({ k }) => { const b = old.find(n => n.dataset.k === 'knot' + k) || el('div', 'lane knot'); b.dataset.k = 'knot' + k; return b; }), all = [...lanes, ...knots];
    const rest = () => { if (on === planted && all.every(b => b.dataset.rest === '1')) { tree.dataset.rest = '1'; leaves.classList.add('shown'); leaves.classList.remove('plain'); } }; delete tree.dataset.rest; clear(tree, true, all); tree.append(...all);
    specs.forEach((q, i) => { const lines = () => { leaves.classList.add('plain'); return plain(lanes[i], q.spec, night); }; try { grow(lanes[i], { ...q.spec, shown: () => setTimeout(rest), failed: () => { if (on === planted) lines(); } }, { night, seed: q.seed, key: q.key, still: !fresh }); } catch (e) { console.warn('drawing', e); lines(); } });
    lying.forEach(({ e }, i) => { try { lay(knots[i], { H, u: 1, small, ground, fruit: e, shown: () => setTimeout(rest) }, { night, key: key + i, still: !fresh }); } catch (x) { console.warn('drawing', x); knots[i].dataset.rest = '1'; leaves.classList.add('plain'); } }); rest();
  };
  paintSky(); if (fresh) setTimeout(start); else start(); field = G; if (!small) stand(G, scene); return G;
}

/* ---- the books' own words on a sheet, as large as there is room for ---- */
const lit = (p, t, spots, from = 0, to = t.length) => { let i = from; for (const [a, b, k] of spots) { if (b <= i || a >= to) continue; p.append(t.slice(i, a), el('mark', 'w' + k, t.slice(a, b))); i = b; } p.append(t.slice(i, to)); return p; };
// the part of a passage that is shown first. Where it stops inside the passage three dots say so
const part = (r, a = r.a ?? 0, b = r.b ?? r.t.length) => { let z = b; if (b < r.t.length) while (z > a && /[\s،:؛(]/.test(r.t[z - 1])) z--; const p = lit(el('p'), r.t, r.spots || [], a, z); if (a) p.prepend('… '); if (b < r.t.length) p.append(/[.؟!]$/.test(r.t.slice(a, z)) ? '' : ' …'); return p; };
const aya = x => { const p = el('p', 'aya'), l = x.t.split(' '); p.dataset.aya = `${x.s}:${x.a}`; p.append('﴿'); l.forEach((w, i) => p.append(i ? ' ' : '', x.w.includes(i + 1) ? el('mark', 'w1', w) : x.w2.includes(i + 1) ? el('mark', 'w2', w) : w)); p.append('﴾'); return p; };
const names = l => { const t = [...new Set(l)].map(b => K.books[b].title.replace(/ (في|والمحيط) .*/, '')); return t.length > 2 ? `${t[0]} و${ar(t.length - 1)} غيره` : t.join('، '); }, source = r => (r.k === 'q' ? `سورة ${SURA[r.s - 1]}، ${ar(r.a)}` : names(r.books)), dress = r => 'sheet ' + (r.k === 'q' ? 'gold' : r.k === 'h' ? 'silver' : 'plain');
// what each word means by itself: how its own passages begin, with the word lit
const alone = k => facts.mine[k].map(r => { const w = lexOf(two[k]), spots = [...r.t.matchAll(/[\u0621-\u063a\u0641-\u0652\u0670\u0671]+/g)].filter(t => matches(w, t[0]) >= (/[\u064b-\u0652\u0670]/.test(t[0]) ? 2 : 1)).map(t => [t.index, t.index + t[0].length, k + 1]), at = spots[0]?.[0] ?? (r.h ? Math.max(0, r.t.indexOf(r.h)) : 0), [a, b] = P.opening(r.t, at); return { ...r, spots, a, b, n: b - a }; }).filter(r => r.n > 14 && r.n < 240 && !/^\s*\S+\s*\S*\s*$/.test(r.t.slice(r.a, r.b)));
const told = () => [...facts.both.filter(r => r.tells > 1).slice(0, 8), ...facts.met.slice(0, 6), ...facts.both.filter(r => r.tells < 2).slice(0, 3)];
// a wooden stand in the grass, one sheet at a time
function stand(G, scene) {
  const put = (list, x, w) => {
    if (!list.length) return; const n = el('aside', 'v-stand'), sheet = el('div'), bar = el('div', 'pager'), who = el('span', 'who'); n.append(el('i'), sheet, bar); let at = 0; const high = G.ground - G.words - 14; n.style.cssText = `left:${x}px;width:${w}px;bottom:${G.H - G.ground - 5}px`; scene.append(n);
    const fill = r => { sheet.className = dress(r); sheet.replaceChildren(r.k === 'q' ? aya(r) : part(r)); let fz = r.t.length < 90 && G.mid ? 36 : 27; do sheet.style.fontSize = fz + 'px'; while (n.offsetHeight > high && --fz > 16); return n.offsetHeight <= high; }; let fit = list.filter(fill); if (!fit.length) fit = list.slice(0, 1);      // what does not fit is left to the tab under the ground
    const show = () => { fill(fit[at]); who.replaceChildren(source(fit[at])); prev.disabled = !at; next.disabled = at >= fit.length - 1; }, go = d => { at += d; show(); }, arrow = (t, d, path) => { const b = K.btn('', 'way', () => go(d)); b.ariaLabel = t; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`; return b; }, prev = arrow('السابق', -1, 'M9 5l7 7-7 7'), next = arrow('التالي', 1, 'M15 5l-7 7 7 7'); bar.append(prev, who, next); prev.hidden = next.hidden = fit.length < 2; show(); document.fonts?.ready?.then(() => n.isConnected && show());
  };
  // one tree: under each word its own meaning. Two trees: between them what the books say of both, and then the verses that have both
  const l = told(); if (!G.mid) { const own = [0, 1].map(alone); return two.forEach((m, k) => put(own[k].length ? own[k].slice(0, 12) : l, G.col[k][0], G.col[k][1])); }
  const w = Math.min(620, G.mid[1]), x = G.mid[0] + (G.mid[1] - w) / 2; put(l.length ? l : [0, 1].flatMap(k => alone(k).slice(0, 3)), x, w);
}
// on a phone one sheet hangs under the two words: the passage that tells most, or the meaning of each
function hung(G, scene) {
  const n = el('aside', 'v-stand v-hung'), l = told().filter(r => r.k !== 'q' || r.t.length < 190), r = l[0], own = [0, 1].map(k => alone(k).sort((a, b) => b.books.length * 30 - b.n - (a.books.length * 30 - a.n))[0]).filter(Boolean), sheet = el('div'); let who = ''; if (r && (r.tells > 1 || !G.one || own.length < 2)) { sheet.className = dress(r); sheet.append(r.k === 'q' ? aya(r) : part(r)); who = source(r); } else if (own.length) { sheet.className = 'sheet plain'; for (const o of own) sheet.append(part(o)); who = [...new Set(own.map(source))].join('، '); } else return null;
  const size = sheet.textContent.length; sheet.style.fontSize = (size < 90 ? 22 : size < 170 ? 19.5 : 17.5) + 'px'; n.append(sheet, el('p', 'who', who)); n.style.cssText = `top:${G.words + 8}px;left:10px;right:10px`; scene.append(n); return n;
}

/* ---- under the ground ---- */
const placesOf = async r => (await Said.places(r.m.said))[r.i]?.[0] || [];
// the books that say it. Each opens at that very place, on the page of the word whose entry it is
const from = (r, get = () => placesOf(r)) => { const s = el('p', 'srcs'), ids = [...new Set(r.books)], add = l => l.forEach(b => s.append(K.btn(K.books[b].title, '', async () => { const p = (await get()).find(p => p[0] === b); if (p) T.step({ q: r.m.q, tab: 'books', spot: 'b-' + p.join('-'), open: [K.books[b].id] }, 'new'); }))); add(ids.slice(0, 3)); if (ids.length > 3) { const b = K.btn(`و${ar(ids.length - 3)} غيرها`, 'also', () => { b.remove(); add(ids.slice(3)); }); s.append(b); } return s; };
const some = (l, make, n) => { const d = el('div'), u = el('ul', 'finds'); let at = 0; const b = K.btn('', 'rest', () => put(8)), put = k => { for (const to = Math.min(l.length, at + k); at < to; at++) u.append(make(l[at])); b.hidden = at >= l.length; b.textContent = `أرني المزيد، بقي ${ar(l.length - at)}`; }; put(n); d.append(u, b); return d; };
const sides = f => { const d = el('div', 'v-sides'); two.forEach((m, k) => { const s = el('section', 'v-' + 'ab'[k]), h = el('h3', '', said(m)); s.append(h, ...others(m, k), f(m, k)); d.append(s); }); return d; };
// the other readings of a word that was typed without harakat, each of which can take its place
const others = (m, k) => { if (!bareQ(m) || !known(m) || m.a.asRoot) return []; const now = said(m), l = [...new Set(m.list.filter(x => !x.asRoot && x.x !== 'guess' && whole(m, x)).map(x => (isVerb(x) ? verbEnd : plainEnd)(x.diac)))].filter(t => t !== now).slice(0, 7); if (!l.length) return []; const p = el('p', 'v-other'); p.append(el('small', '', 'أو'), ...l.map(t => K.btn(t, '', () => T.step({ q: P.join(...two.map((o, i) => (i === k ? t : o.q))) }, 'new')))); return [p]; };
// the part that speaks of the two comes first, and the whole passage is one touch away, in the same place
const passage = r => { const li = el('li', 'mean'), cut = r.a > 0 || r.b < r.t.length, p = part(r), foot = from(r); if (cut) { const b = K.btn('النص كله', 'jump', () => { li.firstChild.replaceWith(lit(el('p'), r.t, r.spots || [])); b.remove(); }); foot.append(b); } li.append(p, foot); return li; }, none = t => el('p', 'why', t);
const meanings = () => sides((m, k) => { const l = facts.mine[k]; return l.length ? some(l.map(r => ({ ...r, spots: [] })), r => { const li = passage({ ...r, a: 0, b: r.t.length }), at = r.h ? r.t.indexOf(r.h) : -1; if (at >= 0) li.replaceChild(lit(el('p'), r.t, [[at, at + r.h.length, k + 1]]), li.firstChild); return li; }, 3) : none(known(m) ? 'لم تفرد لها هذه المعاجم مدخلا.' : 'لم أجدها في هذه المعاجم.'); });
const example = r => { const li = el('li', 'ex'); if (r.k === 'q') { const s = el('div', 'sheet gold'); s.append(aya(r)); li.append(s, el('p', 'who', `سورة ${SURA[r.s - 1]}، الآية ${ar(r.a)}`)); } else { const s = el('div', r.k === 'h' ? 'sheet silver' : ''); s.append(lit(el('p'), r.t, r.spots)); li.append(s); if (r.x?.by?.length) li.append(el('p', 'who', r.x.by.map(b => b[0]).join('، أو '))); li.append(from(r, async () => r.x.r)); } return li; };
function tabs() {
  const both = facts.both, l = []; if (both.length) l.push({ id: 'both', title: 'ما قيل فيهما', n: both.length, make: () => some(both, passage, 4) });
  l.push({ id: 'm', title: 'المعنى', make: () => { const d = el('div'); if (!both.length && known(two[0]) && known(two[1])) d.append(none('لم أجد في هذه المعاجم قولا يجمع الكلمتين، وهذه معاني كل منهما.')); d.append(meanings()); return d; } });
  if (facts.met.length) l.push({ id: 'ex', title: 'الشواهد', n: facts.met.length, make: () => some(facts.met, example, 5) });
  return l;
}
const ICON = { both: 'M12 4v16M7 20h10M5 8l7-2 7 2M5 8l-2.500 5.500h5zM19 8l-2.500 5.500h5z' }, icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, smooth = () => (still() ? 'auto' : 'smooth');
// what was touched comes to the eye: on a phone the bar is at the foot, and the words it opens stand below the trees
const reachPane = () => { const y = box.querySelector('.v-pane').getBoundingClientRect().top + scrollY, bar = document.getElementById('top').offsetHeight, to = y - (html.clientWidth < 900 ? bar : bar + box.querySelector('.v-bar').offsetHeight); scrollTo({ top: Math.max(0, to), behavior: smooth() }); };
function show(id) {
  const l = tabs(), t = l.find(x => x.id === id) || l[0], row = box.querySelector('.v-tabs'), at = box.querySelector('.v-pane'); row.replaceChildren(...l.map(x => { const b = K.btn('', '', () => { T.step({ ...T.now(), tab: x.id }, 'same'); reachPane(); }); b.innerHTML = icon(ICON[x.id] || K.SIGN[x.id]); b.append(el('span', '', x.title)); b.setAttribute('role', 'tab'); b.ariaSelected = String(x === t); if (x.n) b.append(el('small', '', ar(x.n))); return b; })); if (pane === t.id && at.firstChild) return; pane = t.id; at.replaceChildren(t.make());
}
const deep = () => box?.classList.toggle('v-deep', scrollY > box.querySelector('.v-scene').offsetHeight - innerHeight * .62);

/* ---- opening, drawing again, and leaving ---- */
export async function open(words, s, kit, { fresh, alive }) {
  K = kit; const mine = words.map(w => search(w)); style(); const [A, B] = await readings(...await Promise.all(mine)); await style(); if (!alive()) return; two = [A, B];
  const shared = meet(A, B); L = P.letters(said(A), said(B)); if (A.a?.asRoot || B.a?.asRoot) L.close = false; const met = known(A) && known(B) ? gatherings(A, B).catch(() => []) : [], r = await read(A, B), early = s.tab === 'ex' ? await met : []; if (!alive()) return; const mine_ = facts = { ...r, met: early, shared };
  box = document.getElementById('versus'); if (!box) { box = el('section'); box.id = 'versus'; document.getElementById('scene').before(box); } pane = ''; box.replaceChildren(); const scene = el('div', 'v-scene'), bar = el('div', 'v-bar'), row = el('div', 'v-tabs'), names = two.map((m, k) => { const a = K.link(m.q, 'v-name v-' + 'ab'[k]); a.textContent = said(m); return a; }); row.setAttribute('role', 'tablist'); scene.append(el('div', 'v-sky'), el('div', 'v-tree'), el('div', 'v-leaves')); const up = K.btn('', 'v-up', () => scrollTo({ top: 0, behavior: smooth() })); up.innerHTML = document.querySelector('#up svg')?.outerHTML || ''; up.append(el('span', '', shared ? 'الشجرة' : 'الشجرتان')); bar.append(names[0], up, row, names[1]); box.append(scene, bar, el('div', 'v-pane')); scene.addEventListener('pointerdown', hurry); html.classList.add('at-pair'); draw(fresh); show(s.tab); addEventListener('scroll', deep, { passive: true }); deep();
  // the verses and lines that have both words are many files: the two words stand there already when they come
  if (!early.length) Promise.resolve(met).then(l => { if (!l.length || facts !== mine_ || !box?.isConnected) return; facts.met = l; const scene = box.querySelector('.v-scene'); if (SMALL()) { if (!facts.both.length) draw(false); } else { for (const n of scene.querySelectorAll('.v-stand')) n.remove(); stand(field, scene); } show(T.now().tab); });
}
export const again = s => { if (!box?.isConnected) return; draw(false); show(s.tab); };
export const turn = s => show(s.tab);
export function close() { removeEventListener('scroll', deep); planted++; rooted = ''; html.classList.remove('at-pair', 'pair-wide'); if (box) { clear(box.querySelector('.v-tree') || box, true); box.remove(); box = null; } }
