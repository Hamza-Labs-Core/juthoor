// Brings a spoken word to one clear loudness. The site's voice comes quiet, one word more than another, and so do the speakers' recordings. worker/voice.js uses it for the first, page/voice.js for the second. Al-Minshawi's recitation is never touched.
// The loudness is measured as broadcasters do (ITU-R BS.1770, in short blocks, since a word is short), and the few peaks that would pass the top are bent down smoothly and not cut.
export const TARGET = -14, TOP = -1;                 // LUFS, and dB under full scale
const from = db => 10 ** (db / 20);
// the two filters of the standard, for any rate of samples
function weigh(x, rate) {
  const pass = (x, b, a) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  let K = Math.tan(Math.PI * Math.min(1681.97, rate * .45) / rate), Q = .7071752, V = from(3.99984), B = V ** .4996668, d = 1 + K / Q + K * K; const y = pass(x, [(V + B * K / Q + K * K) / d, 2 * (K * K - V) / d, (V - B * K / Q + K * K) / d], [2 * (K * K - 1) / d, (1 - K / Q + K * K) / d]);
  K = Math.tan(Math.PI * 38.13547 / rate); Q = .5003270; d = 1 + K / Q + K * K; return pass(y, [1, -2, 1], [2 * (K * K - 1) / d, (1 - K / Q + K * K) / d]);
}
// samples between -1 and 1. The quiet between sounds is left out, as the standard does
export function loudness(x, rate) {
  const y = weigh(x, rate), n = Math.max(1, Math.round(rate * .1)), hop = Math.max(1, n >> 2), blocks = []; for (let i = 0; i + n <= y.length || !i; i += hop) { let s = 0; for (let k = i; k < Math.min(y.length, i + n); k++) s += y[k] * y[k]; blocks.push(s / n); }
  const db = p => -.691 + 10 * Math.log10(p || 1e-12), mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1); let l = blocks.filter(p => db(p) > -70); const gate = db(mean(l)) - 10; l = l.filter(p => db(p) > gate); return db(mean(l));
}
export function raise(x, rate, target = TARGET) {
  const top = from(TOP), n = x.length; let gain = from(Math.min(24, Math.max(-12, target - loudness(x, rate)))), y = x;
  for (let turn = 0; turn < 3; turn++) {
    // how far each sample must come down, seen 3 ms ahead, let go again over 60 ms
    const ahead = Math.round(rate * .003), rest = Math.exp(-1 / (rate * .06)), need = new Float32Array(n).fill(1); for (let i = 0; i < n; i++) { const p = Math.abs(x[i] * gain); if (p > top) need[i] = top / p; }
    const low = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 1; for (let k = i; k < Math.min(n, i + ahead); k++) if (need[k] < m) m = need[k]; low[i] = m; }
    let g = 1; y = new Float32Array(n); const step = 1 - Math.exp(-3 / Math.max(1, ahead)); for (let i = 0; i < n; i++) { g = low[i] < g ? g + (low[i] - g) * step : Math.min(low[i], 1 - (1 - g) * rest); const v = x[i] * gain * g; y[i] = v > top ? top : v < -top ? -top : v; }
    const lost = target - loudness(y, rate); if (Math.abs(lost) < .3) break; gain *= from(Math.min(3, lost));                  // what the peaks gave up is given back
  }
  return y;
}
export function wave(y, rate) { const b = new Uint8Array(44 + y.length * 2), d = new DataView(b.buffer), s = (at, t) => { for (let i = 0; i < 4; i++) b[at + i] = t.charCodeAt(i); }; s(0, 'RIFF'); d.setUint32(4, 36 + y.length * 2, true); s(8, 'WAVE'); s(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, y.length * 2, true); for (let i = 0; i < y.length; i++) d.setInt16(44 + i * 2, Math.round(y[i] * 32767), true); return b; }
// bytes: a plain wave, 16 bits, one channel, as worker/voice-makers.js keeps it. null for anything else
export function louder(bytes, type = '') {
    const b = new Uint8Array(bytes), d = new DataView(b.buffer, b.byteOffset, b.length), id = at => String.fromCharCode(...b.subarray(at, at + 4)); if (!/wav/.test(type) || id(0) !== 'RIFF' || id(36) !== 'data' || d.getUint16(22, true) !== 1 || d.getUint16(34, true) !== 16) return null;
    const rate = d.getUint32(24, true), n = Math.min(d.getUint32(40, true), b.length - 44) >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = d.getInt16(44 + i * 2, true) / 32768;
    const y = raise(x, rate); return { audio: wave(y, rate), was: loudness(x, rate), now: loudness(y, rate) };
}
