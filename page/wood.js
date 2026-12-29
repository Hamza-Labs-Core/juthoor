// Paints wood from its shape: every limb raises a height map, limbs that meet flow into each other, bark is carved into the height, and light does the rest.
const N = new Float32Array(65536); { let s = 9187; for (let i = 0; i < 65536; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 374761393 | 0; N[i] = ((s ^ s >>> 13) >>> 0) / 4294967296; } }
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = (i & 255) + ((j & 255) << 8), b = (i + 1 & 255) + ((j & 255) << 8), c = (i & 255) + ((j + 1 & 255) << 8), d = (i + 1 & 255) + ((j + 1 & 255) << 8); return (N[a] + (N[b] - N[a]) * u) * (1 - v) + (N[c] + (N[d] - N[c]) * u) * v; };
export { noise };
// bark: how deep the surface is cut at an angle round the limb (a) and a distance along it (v), 0 deep to 1 high. R: radius
const BARK = {
  furrow: (a, v, R, o) => { const k = Math.max(2.2, R * .2), w = noise(a * 2 + o, v * .018) * 2.4, x = a * k + w, r = Math.abs(noise(x * 1.9 + o, v * .035) * 2 - 1), c = noise(x * 1.2 + 40, v * .11 + o); return Math.min(1, r * 1.9) * (.72 + .28 * c) * (.8 + .2 * noise(x * 7, v * .3)); },
  twist: (a, v, R, o) => { const t = a + v * .006 + noise(o, v * .012) * 1.6, f = .5 + .5 * Math.sin(t * 5 + noise(t * 2 + o, v * .02) * 5); return f ** .7 * .62 + .38 * Math.abs(noise(t * R * .32 + o, v * .045) * 2 - 1) ** .6; },
  smooth: (a, v, R, o) => .72 + .16 * noise(a * 2 + o, v * .03) + .12 * noise(a * 9, v * .5 + o) - (noise(a * 3 + o, v * .09) > .8 ? .22 : 0),
  flake: (a, v, R, o) => { const x = a * Math.max(2, R * .16) + noise(o, v * .03) * 2, y = v * .05 + noise(x, o) * 2, e = Math.min(Math.abs(noise(x * 1.6, y) - .5), Math.abs(noise(x * 1.6 + 9, y * 1.7 + 4) - .5)); return Math.min(1, .25 + e * 6) * .8 + .2 * noise(x * 6, v * .22); },
  root: (a, v, R, o) => { const x = a * Math.max(1.4, R * .2) + noise(o, v * .025) * 2, r = Math.abs(noise(x * 1.5 + o, v * .022) * 2 - 1), g = Math.abs(noise(x * 3.4 + 7, v * .05 + o) * 2 - 1); return .16 + .46 * Math.min(1, r * 2) + .24 * Math.min(1, g * 1.7) + .14 * noise(x * 5, v * .3); },
};
// limbs: [{ pts: [{x, y, w}], mat: 'bark' | 'root', z, off }]. Returns pixels for a window x0,y0,w,h (page units) at `scale`.
export function paint(limbs, { x0, y0, w, h, scale, bark, light, tones, ground, face, glow }) {
  const W = Math.ceil(w * scale), H = Math.ceil(h * scale), Z = new Float32Array(W * H).fill(-1), D = new Float32Array(W * H), M = new Uint8Array(W * H), I = new Int32Array(W * H).fill(-1), tz = new Float32Array(W * H), tu = new Float32Array(W * H), tv = new Float32Array(W * H), tr = new Float32Array(W * H), RR = new Float32Array(W * H), S = scale, UP = 90 * scale; let hit = new Int32Array(1 << 16), hits = 0;
  for (let li = 0; li < limbs.length; li++) {
    const l = limbs[li], P = l.pts, B = BARK[l.mat === 'root' ? 'root' : bark], mat = l.mat === 'root' ? 2 : 1, o = (li * 7.31 + (l.off || 0)) % 97; const lift = (l.z || 0) * S + UP; let run = l.start || 0; hits = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], ax = (a.x - x0) * S, ay = (a.y - y0) * S, bx = (b.x - x0) * S, by = (b.y - y0) * S, ra = Math.max(.5, a.w * S / 2), rb = Math.max(.5, b.w * S / 2), dx = bx - ax, dy = by - ay, LL = dx * dx + dy * dy; if (LL < 1e-6) continue; const L = Math.sqrt(LL), R = Math.max(ra, rb), X0 = Math.max(0, Math.floor(Math.min(ax, bx) - R - 1)), X1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + R + 1)), Y0 = Math.max(0, Math.floor(Math.min(ay, by) - R - 1)), Y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + R + 1));
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        let t = ((x - ax) * dx + (y - ay) * dy) / LL, low = 0; if (t < 0) { if (t < -.7) { if (i) continue; } if (i) low = .04 * S; t = 0; } else if (t > 1) { if (i < P.length - 2) { if (t > 1.7) continue; low = .04 * S; } t = 1; }
        const r = ra + (rb - ra) * t, ex = x - ax - dx * t, ey = y - ay - dy * t, q = ex * ex + ey * ey; if (q > r * r) continue; const u = Math.sqrt(q) / r * (ex * -dy + ey * dx > 0 ? 1 : -1), z = Math.sqrt(1 - u * u) * r + lift - low, k = y * W + x; if (I[k] === li) { if (z <= tz[k]) continue; } else { I[k] = li; if (hits === hit.length) { const m = new Int32Array(hits * 2); m.set(hit); hit = m; } hit[hits++] = k; }
        tz[k] = z; tr[k] = r; tu[k] = u; tv[k] = run + t * L;
      }
      run += L;
    }
    for (let h = 0; h < hits; h++) {
      const k = hit[h], z = tz[k], r = tr[k]; if (Z[k] > z + r) continue; const d = r > 2.2 ? B(Math.asin(tu[k]), tv[k] / S, r / S, o) : .6, old = Z[k]; if (old < 0) { Z[k] = z; D[k] = d; M[k] = mat; RR[k] = tr[k]; continue; } if (tr[k] > RR[k] || z > old + 3 * S) RR[k] = tr[k];
      const f = Math.min(tr[k], 24 * S) * .55, q = Math.max(0, f - Math.abs(z - old)) / f, up = q * q * f * .25, s = q * .5; if (z > old) { D[k] = d + (D[k] - d) * s; M[k] = mat; Z[k] = z + up; } else { D[k] += (d - D[k]) * s; Z[k] = old + up; }
    }
  }
  if (face) { const cx = (face.x - x0) * S, cy = (face.y - y0) * S, rx = face.w / 2 * S, ry = face.h / 2 * S; for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(H, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(W, cx + rx); x++) { const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u * u * u + v * v, k = y * W + x; if (q > 1 || Z[k] < 0) continue; const m = (1 - q) ** .7; D[k] += (.66 - D[k]) * m * .62; } }   // the letters stand where the wood is calmer
  const out = new Uint8ClampedArray(W * H * 4), [lx, ly, lz] = light, at = (x, y, z) => { if (x < 0 || y < 0 || x >= W || y >= H) return z; const v = Z[y * W + x]; return v < 0 ? z - 3 * S : v + D[y * W + x] * 0; }, amp = 2.5 * S;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, z = Z[k]; if (z < 0) continue; const deep = Math.min(1, RR[k] / (6 * S)), A = amp * deep, d = D[k], n = (i, f) => { const v = Z[i]; return v < 0 ? f : v + D[i] * A; }, c = z + d * A, l = x ? n(k - 1, c - 2.2) : c, r = x < W - 1 ? n(k + 1, c - 2.2) : c, u = y ? n(k - W, c - 2.2) : c, b = y < H - 1 ? n(k + W, c - 2.2) : c; let gx = (l - r) * .5, gy = (u - b) * .5, gz = 1; const q = 1 / Math.sqrt(gx * gx + gy * gy + 1); gx *= q; gy *= q; gz = q;
    const s6 = Math.round(5 * S), hid = Math.max(0, at(x - s6, y, z) - z) + Math.max(0, at(x + s6, y, z) - z) + Math.max(0, at(x, y - s6, z) - z) * 1.3 + Math.max(0, at(x, y + s6, z) - z) * .5, shade = 1 / (1 + hid * .05 / S), dif = Math.max(0, gx * lx + gy * ly + gz * lz), rim = Math.pow(1 - gz, 3) * Math.max(0, -gx * lx * .6 - gy * ly * .2 + .25), py = y / S + y0, soil = ground == null ? (M[k] === 2 ? 1 : 0) : Math.max(0, Math.min(1, (py - ground + 6 + 16 * (noise((x / S + x0) * .11, py * .06) - .5)) / 16)), T = tones.bark, U = tones.root, mot = noise((x / S + x0) * .06, py * .05), v = Math.min(1, (.16 + .3 * gz) * shade + dif * .78 * (.55 + .45 * shade)) * (.52 + .55 * d) * (.86 + .28 * mot);
    let i = Math.min(.999, Math.max(0, v)) * (T.length - 1), j = i | 0; i -= j; const mix = c => { const a = T[j][c] + (T[j + 1][c] - T[j][c]) * i, b = U[j][c] + (U[j + 1][c] - U[j][c]) * i; return a + (b - a) * soil; }, o = k * 4, R = rim * tones.rim[3]; let cr = mix(0) + tones.rim[0] * R, cg = mix(1) + tones.rim[1] * R, cb = mix(2) + tones.rim[2] * R;
    if (soil < 1 && tones.moss) { const m = Math.max(0, noise((x / S + x0) * .09 + 5, py * .07) - .5) * 2.2 * Math.max(0, .35 - gy) * d * (1 - soil); cr += (tones.moss[0] * (.4 + v) - cr) * m; cg += (tones.moss[1] * (.4 + v) - cg) * m; cb += (tones.moss[2] * (.4 + v) - cb) * m; }
    if (ground != null) { const t = py - ground, m = t < 0 ? Math.max(0, (t + 22) / 22) * .35 : Math.max(0, 1 - t / 30) * .5; cr *= 1 - m; cg *= 1 - m; cb *= 1 - m; }
    if (glow) { const u = (x / S + x0 - glow.x) / glow.r, q = (py - glow.y) / glow.h, m = Math.max(0, 1 - Math.sqrt(u * u + q * q)); if (m) { const e = m * m * (.25 + .75 * d) * (.35 + .65 * gz) * .62; cr += glow.c[0] * e; cg += glow.c[1] * e; cb += glow.c[2] * e; } }
    out[o] = cr; out[o + 1] = cg; out[o + 2] = cb; out[o + 3] = 255;
  }
  return { data: out, w: W, h: H };
}
// The same file runs beside the page, so that painting never holds up scrolling
if (typeof document === 'undefined' && typeof self !== 'undefined' && self.postMessage) self.onmessage = e => { const p = paint(e.data.limbs, e.data.opt); self.postMessage({ id: e.data.id, ...p }, [p.data.buffer]); };
