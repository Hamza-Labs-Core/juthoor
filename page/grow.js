// How a tree and its root grow. Only shapes: no colours and no drawing. The same word always grows the same tree.
import { seeded, lerp, clamp, laterals } from './lib/roots.js';

// Kinds of tree. Each word gets one from its root, so that two words rarely look alike.
export const KINDS = [
  { id: 'olive', bark: 'twist', rx: 1, ry: .96, fork: .3, lean: .7, wander: .5, clump: 1, leaf: 'thin', tone: 0, trunk: 1.12, twist: 1 },
  { id: 'oak', bark: 'furrow', rx: 1.04, ry: 1, fork: .34, lean: .25, wander: .42, clump: 1.1, leaf: 'oval', tone: 1, trunk: 1, twist: .2 },
  { id: 'acacia', bark: 'furrow', rx: 1.1, ry: .8, fork: .22, lean: .5, wander: .3, clump: .9, leaf: 'small', tone: 2, trunk: .84, twist: .3, flat: 1 },
  { id: 'fig', bark: 'smooth', rx: 1, ry: 1.02, fork: .24, lean: .35, wander: .36, clump: 1.12, leaf: 'broad', tone: 3, trunk: 1.2, twist: .4 },
  { id: 'almond', bark: 'flake', rx: .96, ry: 1, fork: .3, lean: .55, wander: .46, clump: .96, leaf: 'thin', tone: 4, trunk: .92, twist: .6, bloom: 1 },
];
export const kindOf = seed => KINDS[Math.floor(seeded('kind' + seed)() * KINDS.length)];

// Points to reach pull the nearest twig toward them, and each twig that arrives stops there (space colonization, Runions 2007)
function reach(r, nodes, goals, { step, near, stop, wander, pull = [0, 0], max = 900, block }) {
  const G = goals.map(g => ({ ...g, d: 1e9, n: -1 })), look = from => { for (const g of G) if (!g.done) for (let i = from; i < nodes.length; i++) { const d = Math.hypot(nodes[i].x - g.x, nodes[i].y - g.y); if (d < g.d) { g.d = d; g.n = i; } } }; look(0);
  for (let k = 0; k < 160 && nodes.length < max; k++) {
    const want = new Map(); for (const g of G) { if (g.done) continue; if (g.d < (g.stop || stop)) { g.done = true; if (g.key != null) nodes[g.n].key = g.key; continue; } if (g.d > near && k < 60) continue; const n = nodes[g.n], v = want.get(g.n) || [0, 0]; v[0] += (g.x - n.x) / g.d; v[1] += (g.y - n.y) / g.d; want.set(g.n, v); }
    if (!want.size) { if (G.every(g => g.done || g.d > near)) break; continue; } const from = nodes.length;
    for (const [i, v] of want) { const n = nodes[i], l = Math.hypot(...v) || 1; let dx = v[0] / l + pull[0] + (n.dx || 0) * .55 + (r() - .5) * wander, dy = v[1] / l + pull[1] + (n.dy || 0) * .55 + (r() - .5) * wander; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; const p = { x: n.x + dx * step, y: n.y + dy * step, p: i, dx, dy }; if (block?.(p)) continue; if ((n.kids || 0) > 3) continue; n.kids = (n.kids || 0) + 1; nodes.push(p); }
    if (nodes.length === from) break; look(from);
  }
  return G;
}
// A limb is as thick as all that grows beyond it asks for, thinning evenly to its tip
function thicken(nodes, tip, base, pow = .5) {
  const L = nodes.map(() => 0); for (let i = nodes.length - 1; i > 0; i--) { const n = nodes[i]; if (n.p >= 0) L[n.p] += L[i] + Math.hypot(n.x - nodes[n.p].x, n.y - nodes[n.p].y); } const top = Math.max(...L); nodes.forEach((n, i) => { n.w = tip + (base - tip) * (L[i] / top) ** pow; });
}
// Follow the thickest way through every fork, so that limbs run on and side limbs leave them
function strands(nodes) {
  const kids = nodes.map(() => []); nodes.forEach((n, i) => n.p >= 0 && kids[n.p].push(i)); const out = [], walk = (i, from, dist) => { const pts = from ? [{ ...from }] : []; let d = dist; for (;;) { const n = nodes[i]; pts.push({ x: n.x, y: n.y, w: n.w, key: n.key }); const k = kids[i]; if (!k.length) break; k.sort((a, b) => nodes[b].w - nodes[a].w); for (const s of k.slice(1)) queue.push([s, { x: n.x, y: n.y, w: Math.min(n.w * .8, nodes[s].w * 1.35) }, d]); i = k[0]; d += Math.hypot(nodes[i].x - n.x, nodes[i].y - n.y); } if (pts.length > 1) out.push({ pts, d: dist, len: d - dist }); }, queue = [];
  nodes.forEach((n, i) => { if (n.p < 0) queue.push([i, null, 0]); }); while (queue.length) walk(...queue.shift()); return out;
}
const smooth = pts => { for (let k = 0; k < 2; k++) { const q = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = t => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t) }); q.push(m(.25), m(.75)); } q.push(pts.at(-1)); pts = q; } return pts; };

// spec: { W, ground, cx, crown, half, goals: [{x, y}] , small }
export function tree(spec, seed) {
  const r = seeded('tree' + seed), K = kindOf(seed), { ground, cx, crown, half, goals, small } = spec, tall = ground - crown, base = (small ? 44 : 66) * (spec.slim || 1) * K.trunk * clamp(.72 + goals.length / 30, .72, goals.length > 50 ? 1.1 + (goals.length - 50) / 250 : 1.1), lean = (r() - .5) * 2 * K.lean * (small ? 16 : 34), nodes = [], step = small ? 7 : 10, fork = ground - tall * K.fork * (goals.length < 5 ? 1.25 : 1);
  const at = y => { const t = clamp((ground - y) / tall), s = Math.sin(t * 3.14); return cx + lean * s + Math.sin(t * 7 + r.a) * (small ? 4 : 9) * s; }; r.a = r() * 6; let y = ground + 6; nodes.push({ x: cx, y, p: -1 }); while (y > fork) { y -= step; const n = { x: at(y), y, p: nodes.length - 1, dx: 0, dy: -1 }; nodes.push(n); }
  const pts = goals.map((g, i) => ({ x: g.x, y: g.y, key: i, stop: step * 1.1 })), xs = goals.map(g => Math.abs(g.x - cx)), ys = goals.map(g => g.y), wide = Math.min(half - (small ? 6 : 34), Math.min(half - 6, Math.max(half * .5, ...xs) + (small ? 34 : 70)) * K.rx), low = Math.max(...ys, crown + tall * .4) + (small ? 6 : 12), cy = (crown + low) / 2, ry = (low - crown) / 2 * 1.04, n = small ? 260 : Math.round(460 * clamp(wide * ry / 7e4, 1, 3));
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()); let x = Math.cos(a) * d, yy = Math.sin(a) * d; if (K.flat && yy > .35) yy *= .5; pts.push({ x: clamp(cx + x * wide, 8, spec.W - 8), y: cy + yy * ry }); }
  pts.push({ x: cx, y: crown + 4, key: 'top', stop: step }); const end = nodes.at(-1), gap = Math.min(...pts.slice(goals.length, -1).map(p => Math.hypot(p.x - end.x, p.y - end.y)));   // on a tall screen the crown can start far above the fork, and the trunk must still see it
  reach(r, nodes, pts, { step, near: spec.near || Math.max(small ? 70 : 105, gap * 1.35), stop: small ? 10 : 15, wander: K.wander, pull: [0, -.04], max: small ? 900 : n > 800 ? 3600 : 2100 });
  // a goal that nothing reached still gets its twig
  const got = new Set(nodes.map(n => n.key)); goals.forEach((g, i) => { if (got.has(i)) return; let b = 0, bd = 1e9; nodes.forEach((n, k) => { const d = Math.hypot(n.x - g.x, n.y - g.y) + Math.max(0, g.y - n.y) * .5; if (d < bd) { bd = d; b = k; } }); let p = b; const m = Math.max(1, Math.round(bd / step)), a = nodes[b]; for (let k = 1; k <= m; k++) { nodes.push({ x: lerp(a.x, g.x, k / m), y: lerp(a.y, g.y, k / m) - Math.sin(k / m * 3.14) * -5, p }); p = nodes.length - 1; } nodes[p].key = i; });
  thicken(nodes, small ? 1.5 : 2, base); const leafy = new Set(nodes.map(n => n.p)), tips = nodes.filter((n, i) => !leafy.has(i) || (n.w < (small ? 3.4 : 4.6) && r() < .3)).map(n => ({ x: n.x, y: n.y, key: n.key })), S = strands(nodes).filter((s, i) => !i || s.len > (small ? 16 : 24) || s.pts.some(p => p.key != null)); S.forEach(s => { s.pts = smooth(s.pts); }); for (const q of S[0].pts) q.w *= 1 + .55 * Math.exp(-Math.max(0, ground - q.y) / (small ? 20 : 32)); const foot = []; for (let i = 28; i > 0; i--) { const t = i / 28; foot.push({ x: cx + Math.sin(t * 5 + r.a) * 5 * t, y: ground + 6 + t * (small ? 12 : 18), w: base * 1.5 * (1 - t) ** .4 + 2 }); } S[0].pts.unshift(...foot); return { kind: K, limbs: S, tips, base, at, fork };
}
// A way through given points, wandering a little, thinning from w0 to w1
function way(r, pts, step, wob) {
  const out = [], n = pts.length, P = i => pts[clamp(i, 0, n - 1)], f = [r() * 6, r() * 6, r() * 6]; let run = 0;
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], m = Math.max(2, Math.round(Math.hypot(c.x - b.x, c.y - b.y) / step)); for (let k = i ? 1 : 0; k <= m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, q = K => .5 * (2 * b[K] + (c[K] - a[K]) * t + (2 * a[K] - 5 * b[K] + 4 * c[K] - d[K]) * t2 + (3 * b[K] - a[K] - 3 * c[K] + d[K]) * t3), g = (i + t) / (n - 1), z = wob * clamp((g - .3) * 3); out.push({ x: q('x') + z * (Math.sin(run / 31 + f[0]) * .7 + Math.sin(run / 12 + f[1]) * .3), y: q('y') + z * .5 * Math.sin(run / 23 + f[2]), w: Math.max(.8, lerp(b.w, c.w, t) * (1 + .07 * Math.sin(run / 9 + f[1]))) }); run += step; } }
  return out;
}
// The root: one body. It keeps to the size of the trunk, about five times as wide, and lies behind the letters, which have a size of their own. The great roots spring from the foot of the trunk, in front of it, then run out, dive and divide.
// ROOM: how far the root reaches to each side, and how deep, on a wide screen and on a small one. spec.part: how much of that a tree has that is smaller than a tree alone on its page
const ROOM = { A: { wide: [244, 268], small: [124, 196] }, B: { wide: [300, 330], small: [152, 238] } }[globalThis.ROOTS || 'A'];
export function root(spec, seed, base) {
  const r = seeded('root' + seed), { W, H, ground, cx, exit, small } = spec, q_ = spec.part || 1, [reach_, deep] = ROOM[small ? 'small' : 'wide'].map(v => v * q_), bulb = { w: Math.max(base * 1.4, Math.min(spec.bulb.w * .72, reach_ * (small ? 1.12 : 1.3) * (q_ < 1 ? .8 : 1))), h: spec.bulb.h * .6, y: spec.bulb.y * .52 }, half = Math.min(cx, W - cx, reach_) - 4, by = ground + bulb.y, k = small ? 1 : 1.4, n = 8 + Math.floor(r() * 2), great = [], fine = [], mid = (n - 1) / 2 + (exit < cx ? -.5 : .5), run = Math.round(clamp(mid, 0, n - 1)), low = Math.min(H - 10, ground + deep);
  for (let i = 0; i < n; i++) {
    const t = clamp((i / (n - 1)) * 2 - 1 + (r() - .5) * .16, -1, 1), a = Math.abs(t), s = Math.sign(t) || 1, x1 = cx + t * bulb.w * .47, main = i === run, w = bulb.w / n * (main ? 2 : 1.15 + .75 * r()), t0 = clamp(t + (r() - .5) * .5, -1, 1), up = ground - (13 + 9 * (1 - a) + 7 * r()) * k;
    const head = [{ x: cx + t0 * base * .24, y: up, w: base * .2 }, { x: cx + t0 * base * .5, y: lerp(up, ground, .62), w: base * .34 }, { x: cx + lerp(t0 * base * .8, x1 - cx, .4 + .2 * a), y: ground + bulb.y * (.2 + .1 * (1 - a)), w: w * .8 + 7 * k }, { x: x1, y: by - bulb.h * (.02 + .34 * a * a), w: w * (1.08 - .16 * a) }];
    let tail; if (main) { const m = 4, y0 = by + bulb.h * .52; tail = [{ x: lerp(x1, cx, .4), y: y0, w: w * .8 }]; for (let q = 1; q <= m; q++) { const g = q / m, e = g * g * (3 - 2 * g); tail.push({ x: lerp(lerp(x1, cx, .4), exit, e) + (q < m ? (r() - .5) * 30 : 0), y: lerp(y0, H + 12, g), w: lerp(w * .62, small ? 9 : 12, g ** .55) }); } }
    else {   // the outer ones run away under the grass, the inner ones dive
      const room = half > bulb.w * .9, ex = cx + s * Math.min(half - 2, lerp(bulb.w * .2, half, a ** .7) * (.84 + .22 * r())), ey = room ? clamp(lerp(low, by, a ** 2.2) - r() * 40 * k, by, low) : clamp(lerp(low, by + bulb.h * .9, a ** 1.6) - r() * 34, by + bulb.h * .6, low), flat = room ? a ** 1.5 : 0, bow = room ? .8 : .5, mx = u => lerp(x1, ex, lerp(u ** bow, u ** .7, flat)), my = u => lerp(by + bulb.h * .06, ey, lerp(u, u ** 1.7, flat)), z = () => (r() - .5) * 26 * k;
      tail = [{ x: mx(.26) + z() * .3, y: my(.26) + 6, w: w * .74 }, { x: mx(.52) + z() * .8, y: my(.52) + z() * .5, w: w * .46 }, { x: mx(.78) + z(), y: my(.78) + z() * .5, w: w * .22 }, { x: ex, y: ey, w: 1.3 }];
    }
    great.push({ pts: way(r, [...head, ...tail], small ? 5 : 7, small ? 6 : 9), main, t, from: head.length, z: base * .62 + (main ? 2 : (r() - .5) * 8) });
  }
  // and one under each letter, behind the others, so that every letter lies on wood
  for (const l of spec.letters?.length ? spec.letters : [-.6, -.2, .2, .6].map(t => ({ x: cx + t * bulb.w * .6, y: ground + spec.bulb.y }))) { const d = l.x - cx, s = Math.sign(d) || (r() < .5 ? -1 : 1), y = ground + spec.bulb.y, w = (small ? 27 : 38) * Math.min(1, q_ * 1.2) * (.92 + .16 * r()), ex = cx + clamp(d * (1.25 + .5 * r()) + s * 16 * r(), -half + 6, half - 6), ey = clamp(lerp(y + 60 * k, low, .3 + .7 * r()), y + 40, low); great.push({ back: 1, t: clamp(d / half, -1, 1), z: base * .3, pts: way(r, [{ x: cx + d * .3, y: ground + 4, w: w * .8 }, { x: cx + d * .72, y: lerp(ground, y, .5), w: w * 1.05 }, { x: l.x, y, w }, { x: lerp(l.x, ex, .5) + (r() - .5) * 18, y: lerp(y, ey, .5), w: w * .5 }, { x: ex, y: ey, w: 1.3 }], small ? 4 : 5.5, 8) }); }
  const box = [Math.max(3, cx - half - 24), ground + 10, Math.min(W - 3, cx + half + 24), H]; for (const g of great) { const p = g.pts, cut = p.findIndex(q => q.y > by + bulb.h * .16 || Math.abs(q.x - cx) > bulb.w * .5), tail = p.slice(Math.max(0, cut)); if (tail.length < 6) continue; const o = []; laterals(r, tail, o, { every: (g.main ? 26 : 18) * k, len: (g.main ? 54 : 46) * k, depth: 3, t0: .1, dir: g.main ? Math.PI / 2 : Math.PI / 2 - g.t * .5, box }); fine.push(...o.map(q => ({ pts: q.pts.map(v => ({ ...v, w: v.w * (q.d ? .8 : 1.5) })), d: 60 + q.t * 120, len: q.pts.length * 5, thin: q.d }))); }
  // hairs on the shoulders of the crown
  for (const s of [-1, 1]) { const g = great[s < 0 ? 0 : n - 1].pts, o = []; laterals(r, g.slice(Math.floor(g.length * .16), Math.floor(g.length * .5)), o, { every: 15 * k, len: 24 * k, depth: 2, t0: .05, dir: s < 0 ? 2.6 : .5, box }); fine.push(...o.map(q => ({ pts: q.pts, d: 50 + q.t * 100, len: q.pts.length * 5, thin: 1 }))); }
  return { great, fine, by: ground + spec.bulb.y };
}
