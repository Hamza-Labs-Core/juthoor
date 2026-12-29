// The big word, written once as a whole and then coloured by its parts. Set apart, the letters of this script lose their joins: each one stands higher or lower by what comes after it, and only the whole word knows that.
import { pen } from './pen.js';
const ZWJ = '\u200d';
// text: the word. parts: [{ to, joined, color }] in order: where each part ends in the text, whether its last letter joins the next one, and its colour. Answers the canvas, its size and how far down it the line stands that the letters sit on, or null when there is no canvas
export function ink(text, parts, size, dpr) {
  const c = document.createElement('canvas'), font = `${(size * dpr).toFixed(2)}px Rakkas`; let g = pen(c); g.font = font; const wide = +g.measureText(text).width; if (!(wide > 0)) return null;
  const E = size * dpr, m = g.measureText(text), side = Math.ceil(E * .3), up = Math.ceil(Math.max(E * 1.1, (m.actualBoundingBoxAscent || 0) + E * .15)), W = c.width = Math.ceil(wide) + side * 2, H = c.height = up + Math.ceil(Math.max(E * .6, (m.actualBoundingBoxDescent || 0) + E * .15)); g = pen(c); g.font = font; g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; const x0 = W - side; g.fillStyle = '#000'; g.fillText(text, x0, up);
  const cut = parts.slice(0, -1).map(p => ({ x: x0 - g.measureText(text.slice(0, p.to) + (p.joined ? ZWJ : '')).width, joined: p.joined })), D = g.getImageData?.(0, 0, W, H), a = D?.data; if (!a?.length) return null;
  // the separate pieces of ink: letters that join are one piece, and every dot and every mark is one of its own
  const N = W * H, id = new Int32Array(N), stack = new Int32Array(N), piece = [null], solid = i => a[i * 4 + 3] > 110;
  for (let s = 0; s < N; s++) {
    if (id[s] || !solid(s)) continue; const n = piece.length, q = { x0: W, x1: 0, cols: new Map() }; let top = 0; stack[top++] = s; id[s] = n;
    while (top) { const i = stack[--top], x = i % W, y = (i - x) / W; if (x < q.x0) q.x0 = x; if (x > q.x1) q.x1 = x; q.cols.set(x, (q.cols.get(x) || 0) + 1); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v, j = Y * W + X; if (X >= 0 && X < W && Y >= 0 && Y < H && !id[j] && solid(j)) { id[j] = n; stack[top++] = j; } } }
    piece.push(q);
  }
  // a piece is cut only where two letters join, at the thinnest place near by. What is left goes whole to the part that holds most of it, so a mark that leans over its neighbour keeps its own colour
  const near = E * .07, edge = E * .1; for (const q of piece) {
    if (!q) continue; const at = []; for (const k of cut) if (k.joined && k.x > q.x0 + edge && k.x < q.x1 - edge) { let best = k.x, low = 1e9; for (let x = Math.round(k.x - near); x <= k.x + near; x++) { const v = (q.cols.get(x) || 0) + Math.abs(x - k.x) * .02; if (v < low) { low = v; best = x; } } at.push(best); }
    at.sort((m, n) => n - m); const ends = [q.x1 + 1, ...at, q.x0 - 1]; q.part = new Uint8Array(q.x1 - q.x0 + 1);
    for (let k = 0; k + 1 < ends.length; k++) { const sum = parts.map(() => 0), hi = ends[k], lo = ends[k + 1]; for (const [x, v] of q.cols) if (x <= hi && x > lo) { let p = 0; while (p < cut.length && x < cut[p].x) p++; sum[p] += v; } const p = sum.indexOf(Math.max(...sum)); for (let x = Math.max(q.x0, lo + 1); x <= Math.min(q.x1, hi); x++) q.part[x - q.x0] = p; }
  }
  const col = parts.map(p => (p.color.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number)), of = i => { const x = i % W; let n = id[i]; if (!n) for (let r = 1; r < 4 && !n; r++) for (let v = -r; v <= r && !n; v++) for (let u = -r; u <= r && !n; u++) if (x + u >= 0 && x + u < W) n = id[i + v * W + u] || 0; if (!n) return 0; const q = piece[n]; return q.part[Math.max(0, Math.min(q.part.length - 1, x - q.x0))]; };
  for (let i = 0; i < N; i++) if (a[i * 4 + 3]) { const k = col[of(i)]; a[i * 4] = k[0]; a[i * 4 + 1] = k[1]; a[i * 4 + 2] = k[2]; }
  g.putImageData(D, 0, 0); return { canvas: c, up: up / dpr, w: W / dpr, h: H / dpr };
}
