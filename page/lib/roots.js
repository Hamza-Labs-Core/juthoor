// Grows roots: wandering strands that thin out, fork and turn down, the same way each time for the same word.
import { pen } from '../pen.js';
export function seeded(s) { let h = 1779033703 ^ s.length; for (const c of s) { h = Math.imul(h ^ c.codePointAt(0), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// A strand from one point to another. pull: how strongly it first heads down. Returns points {x, y, w}
export function strand(rnd, a, b, w0, w1, { wob = 1, down = .5, step = 9 } = {}) {
  const L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(6, Math.round(L / step)), c1 = { x: a.x + (b.x - a.x) * (.12 + .2 * (1 - down)), y: lerp(a.y, b.y, .3 + .35 * down) }, c2 = { x: lerp(a.x, b.x, .62), y: lerp(a.y, b.y, .72 + .2 * down) };
  const f = [1.3 + rnd(), 3 + 2 * rnd(), 7 + 4 * rnd()], ph = [rnd() * 6.3, rnd() * 6.3, rnd() * 6.3], A = Math.min(L * .055, 26) * wob, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x, y = u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y;
    const e = Math.sin(Math.PI * t) ** .6, o = e * A * (Math.sin(t * f[0] * 6.3 + ph[0]) * .6 + Math.sin(t * f[1] * 6.3 + ph[1]) * .28 + Math.sin(t * f[2] * 6.3 + ph[2]) * .12);
    pts.push({ x: x + o * .9, y: y + o * .35, w: lerp(w0, w1, t ** .7) * (1 + .1 * Math.sin(t * f[2] * 9 + ph[1])) });
  }
  return pts;
}
// Side roots of a strand, and theirs. out: list of {pts, d: order, t: when it starts to grow}
export function laterals(rnd, pts, out, { every = 26, len = 70, depth = 2, start = 0, end = 1, side = 0, t0 = 0, dir = Math.PI / 2, box } = {}) {
  let gap = every * rnd();
  for (let i = 2; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i - 1]; gap -= Math.hypot(p.x - q.x, p.y - q.y); const f = i / pts.length; if (gap > 0 || f < start || f > end) continue;
    gap = every * (.45 + 1.1 * rnd()); const s = side || (rnd() < .5 ? -1 : 1), along = Math.atan2(p.y - q.y, p.x - q.x); let g = along + s * (.75 + .6 * rnd()), w = Math.max(.35, Math.min(p.w * (.3 + .25 * rnd()), 5)), x = p.x, y = p.y;
    const n = Math.round(len * (.35 + .9 * rnd()) / 5), r = [{ x, y, w }], turn = (rnd() - .5) * .1;
    for (let k = 1; k <= n; k++) { g += turn + (rnd() - .5) * .42 + Math.sin(dir - g) * .045; x += Math.cos(g) * 5; y += Math.sin(g) * 5; if (box && (x < box[0] || x > box[2] || y < box[1] || y > box[3])) break; r.push({ x, y, w: Math.max(.3, w * (1 - k / (n + 2))) }); }
    if (r.length > 3) { const t = t0 + f; out.push({ pts: r, d: 3 - depth, t }); if (depth > 1) laterals(rnd, r, out, { every: every * .8, len: len * .45, depth: depth - 1, t0: t + .1, dir, box }); }
  }
  return out;
}
// The outline of a strand as a closed shape, so that it can taper
export function shape(ctx, pts, k = 1, off = 0) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], h = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / h, ny = (b.x - a.x) / h, w = pts[i].w * k / 2, ox = nx * off * pts[i].w, oy = ny * off * pts[i].w; L.push([pts[i].x + nx * w + ox, pts[i].y + ny * w + oy]); R.push([pts[i].x - nx * w + ox, pts[i].y - ny * w + oy]); }
  ctx.beginPath(); ctx.moveTo(...L[0]); const smooth = A => { for (let i = 1; i < A.length - 1; i++) ctx.quadraticCurveTo(...A[i], (A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2); ctx.lineTo(...A.at(-1)); }; smooth(L); R.reverse(); ctx.lineTo(...R[0]); smooth(R); ctx.closePath();
}
export const part = (pts, t) => t >= 1 ? pts : pts.slice(0, Math.max(2, Math.ceil(pts.length * t)));
export function mix(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(t))).toString(16).padStart(2, '0')).join(''); }
export function stops(list, t) { const i = clamp(t) * (list.length - 1), k = Math.min(list.length - 2, Math.floor(i)); return mix(list[k], list[k + 1], i - k); }
export const luma = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
export function fit(canvas, w, h) { const d = Math.max(.5, Math.min(devicePixelRatio || 1, 2, Math.sqrt(9e6 / (w * h)))); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; const c = pen(canvas); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); return c; }
